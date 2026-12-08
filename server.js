const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const cors = require("cors");
const express = require("express");

require("dotenv").config();

const app = express();
// Always listen on port 3000 inside container (reverse proxy listens on 8080)
const PORT = 3000;
const HOST = "0.0.0.0";

// Centralized contact email routing (configure SMTP/provider credentials server-side only)
const CONTACT_EMAIL = (
  process.env.CONTACT_EMAIL ||
  process.env.LEAD_NOTIFY_EMAIL ||
  "contact@thinkit.agency"
).trim();

const rawCors = (process.env.CORS_ORIGINS || "*").trim();
const corsOrigins =
  rawCors === "*"
    ? true
    : rawCors
        .split(",")
        .map((o) => o.trim())
        .filter(Boolean);

app.use(
  cors({
    origin: corsOrigins,
    credentials: true,
  })
);
app.use(express.json({ limit: "1mb" }));

// ---------- Security Headers ----------
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  next();
});

// ---------- In-memory data stores (ephemeral runtime) ----------
const statusChecks = [];
const leads = [];
const newsletterByEmail = new Map();
const rateBucket = new Map();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isValidEmail(value) {
  return typeof value === "string" && value.length <= 254 && EMAIL_RE.test(value.trim());
}

function optionalString(value, maxLen, fieldName) {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string") {
    throw new Error(`${fieldName} must be a string`);
  }
  const trimmed = value.trim();
  if (trimmed.length > maxLen) {
    throw new Error(`${fieldName} must be at most ${maxLen} characters`);
  }
  return trimmed || null;
}

function getClientIp(req) {
  const fwd = req.headers["x-forwarded-for"];
  if (typeof fwd === "string" && fwd.trim()) {
    return fwd.split(",")[0].trim();
  }
  return req.socket?.remoteAddress || "anonymous";
}

function checkLeadRateLimit(ip) {
  const now = Date.now();
  const windowMs = 600 * 1000; // 10 minutes
  const limit = 5;
  const existing = (rateBucket.get(ip) || []).filter((t) => now - t < windowMs);
  if (existing.length >= limit) {
    rateBucket.set(ip, existing);
    return false;
  }
  existing.push(now);
  rateBucket.set(ip, existing);
  return true;
}

// ---------- API Router (/api/*) ----------
const api = express.Router();

api.get(["/", ""], (_req, res) => {
  res.json({
    message: "THINK IT. API live",
    version: "2.0",
    contact_email: CONTACT_EMAIL,
  });
});

api.post("/status", (req, res) => {
  const clientName = req.body?.client_name;
  if (typeof clientName !== "string" || !clientName.trim()) {
    return res.status(422).json({ detail: "client_name is required" });
  }
  const entry = {
    id: crypto.randomUUID(),
    client_name: clientName.trim(),
    timestamp: new Date().toISOString(),
  };
  statusChecks.push(entry);
  if (statusChecks.length > 1000) statusChecks.shift();
  return res.json(entry);
});

api.get("/status", (_req, res) => {
  res.json(statusChecks.slice(0, 1000));
});

api.post("/leads", (req, res) => {
  const ip = getClientIp(req);
  if (!checkLeadRateLimit(ip)) {
    return res.status(429).json({
      detail: `Too many submissions. Please try again in a few minutes or email ${CONTACT_EMAIL}.`,
    });
  }

  // Honeypot guard — silently return 200 without storing bot payload
  if (req.body?.website) {
    return res.json({
      id: crypto.randomUUID(),
      name: String(req.body?.name || ""),
      email: String(req.body?.email || ""),
      company: null,
      budget: null,
      service: null,
      message: String(req.body?.message || ""),
      created_at: new Date().toISOString(),
    });
  }

  const rawName = req.body?.name;
  const rawEmail = req.body?.email;
  const rawMessage = req.body?.message;

  if (typeof rawName !== "string" || rawName.trim().length < 1 || rawName.trim().length > 120) {
    return res.status(422).json({ detail: "Name must be between 1 and 120 characters." });
  }
  if (!isValidEmail(rawEmail)) {
    return res.status(422).json({ detail: "Please provide a valid email address." });
  }
  if (
    typeof rawMessage !== "string" ||
    rawMessage.trim().length < 5 ||
    rawMessage.trim().length > 4000
  ) {
    return res.status(422).json({ detail: "Message must be between 5 and 4000 characters." });
  }

  let company = null;
  let budget = null;
  let service = null;
  let country = null;
  let timeline = null;
  try {
    company = optionalString(req.body?.company, 160, "company");
    budget = optionalString(req.body?.budget, 80, "budget");
    service = optionalString(req.body?.service, 120, "service");
    country = optionalString(req.body?.country, 100, "country");
    timeline = optionalString(req.body?.timeline, 80, "timeline");
  } catch (err) {
    return res.status(422).json({ detail: err.message });
  }

  const lead = {
    id: crypto.randomUUID(),
    name: rawName.trim(),
    email: rawEmail.trim(),
    company,
    country,
    budget,
    service,
    timeline,
    message: rawMessage.trim(),
    routed_to: CONTACT_EMAIL,
    created_at: new Date().toISOString(),
  };

  leads.unshift(lead);
  if (leads.length > 500) leads.pop();

  console.info(
    `[THINK IT. API] New lead captured id=${lead.id} service=${lead.service || "unspecified"} (destination=${CONTACT_EMAIL})`
  );

  return res.json({
    id: lead.id,
    status: "received",
    routed_to: CONTACT_EMAIL,
    created_at: lead.created_at,
  });
});

api.get("/leads", (req, res) => {
  const expectedToken = (process.env.ADMIN_API_TOKEN || "").trim();
  if (!expectedToken) {
    return res.status(403).json({ detail: "Lead listing is disabled." });
  }
  const auth = req.headers.authorization || "";
  const provided = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  const a = Buffer.from(provided);
  const b = Buffer.from(expectedToken);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(401).json({ detail: "Unauthorized." });
  }
  return res.json(leads.slice(0, 500));
});

api.post("/newsletter", (req, res) => {
  if (req.body?.website) {
    return res.json({
      id: crypto.randomUUID(),
      status: "subscribed",
      created_at: new Date().toISOString(),
    });
  }
  const rawEmail = req.body?.email;
  if (!isValidEmail(rawEmail)) {
    return res.status(422).json({ detail: "Please provide a valid email address." });
  }
  const normalized = rawEmail.trim().toLowerCase();
  const existing = newsletterByEmail.get(normalized);
  if (existing) {
    return res.json(existing);
  }
  const subscriber = {
    id: crypto.randomUUID(),
    email: rawEmail.trim(),
    created_at: new Date().toISOString(),
  };
  newsletterByEmail.set(normalized, subscriber);
  return res.json(subscriber);
});

api.get("/metrics", (_req, res) => {
  res.setHeader("Cache-Control", "public, max-age=3600");
  res.json({
    projects_completed: 45,
    videos_delivered: 30,
    ai_workflows: 10,
    revenue_driven: 200,
  });
});

api.use((_req, res) => {
  res.status(404).json({ detail: "API route not found" });
});

app.use("/api", api);

// ---------- Legacy Removed Portfolio Redirects (301 -> /work) ----------
const REMOVED_PROJECT_PATHS = new Set([
  "/work/badhon-fashion",
  "/work/wexler-hart",
  "/work/wexlar-hart",
  "/work/golden-union",
  "/projects/badhon-fashion",
  "/projects/wexler-hart",
  "/projects/wexlar-hart",
  "/projects/golden-union",
]);

app.use((req, res, next) => {
  const normalized = req.path.toLowerCase().replace(/\/+$/, "");
  if (REMOVED_PROJECT_PATHS.has(normalized)) {
    return res.redirect(301, "/work");
  }
  return next();
});

// ---------- Static Frontend Build + Assets ----------
const frontendBuildDir = path.resolve(__dirname, "frontend", "build");
const frontendPublicDir = path.resolve(__dirname, "frontend", "public");
const rootPublicAssetsDir = path.resolve(__dirname, "public", "assets");

const KNOWN_ROUTES = new Set([
  "/",
  "/services",
  "/services/web",
  "/services/brand",
  "/services/motion",
  "/services/video",
  "/services/data",
  "/services/ml",
  "/services/seo",
  "/services/automation",
  "/services/agents",
  "/work",
  "/pricing",
  "/about",
  "/contact",
  "/privacy",
  "/terms",
]);

function resolvePrerenderedFile(routePath) {
  const clean = routePath === "/" ? "/" : routePath.replace(/\/+$/, "").toLowerCase();
  if (!KNOWN_ROUTES.has(clean)) return null;
  const candidate =
    clean === "/"
      ? path.join(frontendBuildDir, "index.html")
      : path.resolve(frontendBuildDir, clean.slice(1), "index.html");
  if (!candidate.startsWith(frontendBuildDir + path.sep) && candidate !== path.join(frontendBuildDir, "index.html")) {
    return null;
  }
  return fs.existsSync(candidate) ? candidate : null;
}

if (fs.existsSync(frontendBuildDir)) {
  app.use(
    "/static",
    express.static(path.join(frontendBuildDir, "static"), {
      maxAge: "1y",
      immutable: true,
    })
  );
  app.use(express.static(frontendBuildDir, { maxAge: "1d", index: false, redirect: false }));
}

// Fallback asset mounts for brand identity PDF & client logos
if (fs.existsSync(rootPublicAssetsDir)) {
  app.use("/assets", express.static(rootPublicAssetsDir, { maxAge: "1d" }));
}

app.get("/robots.txt", (_req, res) => {
  const candidates = [
    path.join(frontendBuildDir, "robots.txt"),
    path.join(frontendPublicDir, "robots.txt"),
    path.join(__dirname, "robots.txt"),
  ];
  const file = candidates.find((p) => fs.existsSync(p));
  if (file) return res.type("text/plain").sendFile(file);
  return res.status(404).send("robots.txt not found");
});

app.get("/sitemap.xml", (_req, res) => {
  const candidates = [
    path.join(frontendBuildDir, "sitemap.xml"),
    path.join(frontendPublicDir, "sitemap.xml"),
    path.join(__dirname, "sitemap.xml"),
  ];
  const file = candidates.find((p) => fs.existsSync(p));
  if (file) return res.type("application/xml").sendFile(file);
  return res.status(404).send("sitemap.xml not found");
});

// ---------- Prerendered Multi-Page Routes + True HTTP 404 ----------
app.get(/^(?!\/api(?:\/|$)).*/, (req, res) => {
  const indexHtml = path.join(frontendBuildDir, "index.html");
  if (!fs.existsSync(indexHtml)) {
    return res
      .status(503)
      .type("text/plain")
      .send("Frontend build missing. Run `npm run build` first.");
  }

  const normalized = req.path === "/" ? "/" : req.path.replace(/\/+$/, "").toLowerCase();
  res.setHeader("Cache-Control", "no-cache");

  if (KNOWN_ROUTES.has(normalized)) {
    const prerendered = resolvePrerenderedFile(normalized);
    return res.sendFile(prerendered || indexHtml);
  }

  const notFoundHtml = path.join(frontendBuildDir, "404.html");
  return res.status(404).sendFile(fs.existsSync(notFoundHtml) ? notFoundHtml : indexHtml);
});

// Error handler
app.use((err, _req, res, _next) => {
  if (err?.type === "entity.parse.failed") {
    return res.status(400).json({ detail: "Invalid JSON payload" });
  }
  console.error("[THINK IT. API] Unhandled error:", err);
  return res.status(500).json({ detail: "Internal server error" });
});

app.listen(PORT, HOST, () => {
  console.log(`THINK IT. server listening on http://${HOST}:${PORT}`);
});
