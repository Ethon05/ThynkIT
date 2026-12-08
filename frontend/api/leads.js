const crypto = require("crypto");
const dns = require("dns").promises;
const net = require("net");

const CONTACT_EMAIL = (
  process.env.CONTACT_EMAIL ||
  process.env.LEAD_NOTIFY_EMAIL ||
  "contact@thinkit.agency"
).trim();

const ALLOWED_ORIGINS = new Set(
  (process.env.CORS_ORIGINS || "https://www.thinkit.agency,https://thinkit.agency")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean)
);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const rateBucket = new Map();

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function stripHeaderBreaks(str) {
  return String(str || "").replace(/[\r\n]+/g, " ").trim();
}

function isValidEmail(value) {
  return typeof value === "string" && value.length <= 254 && EMAIL_RE.test(value.trim());
}

function optionalString(value, maxLen, fieldName) {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string") {
    throw new Error(`${fieldName} must be a string.`);
  }
  const trimmed = value.trim();
  if (trimmed.length > maxLen) {
    throw new Error(`${fieldName} must be at most ${maxLen} characters.`);
  }
  return trimmed || null;
}

function getClientIp(req) {
  const fwd = req.headers["x-forwarded-for"];
  if (typeof fwd === "string" && fwd.trim()) {
    return fwd.split(",")[0].trim();
  }
  return req.headers["x-real-ip"] || req.socket?.remoteAddress || "anonymous";
}

function checkRateLimit(ip) {
  const now = Date.now();
  const windowMs = 600 * 1000; // 10 minutes
  const limit = 5;
  const recent = (rateBucket.get(ip) || []).filter((t) => now - t < windowMs);
  if (recent.length >= limit) {
    rateBucket.set(ip, recent);
    return false;
  }
  recent.push(now);
  rateBucket.set(ip, recent);
  if (rateBucket.size > 2000) {
    for (const [key, times] of rateBucket.entries()) {
      if (!times.some((t) => now - t < windowMs)) rateBucket.delete(key);
    }
  }
  return true;
}

function isPrivateOrReservedIp(ip) {
  const version = net.isIP(ip);
  if (version === 4) {
    const parts = ip.split(".").map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    if (a === 169 && b === 254) return true; // link-local / cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a >= 224) return true; // multicast / reserved
    return false;
  }
  if (version === 6) {
    const lower = ip.toLowerCase();
    if (lower === "::1" || lower === "::") return true;
    if (lower.startsWith("fc") || lower.startsWith("fd")) return true; // ULA
    if (lower.startsWith("fe8") || lower.startsWith("fe9") || lower.startsWith("fea") || lower.startsWith("feb")) return true; // link-local
    if (lower.startsWith("::ffff:")) {
      return isPrivateOrReservedIp(lower.slice(7));
    }
    return false;
  }
  return true;
}

async function isSafeWebhookUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return false;
  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return false;
  }
  if (parsed.protocol !== "https:") return false;
  if (parsed.username || parsed.password) return false;
  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    !host ||
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    return false;
  }
  if (net.isIP(host)) {
    return !isPrivateOrReservedIp(host);
  }
  try {
    const records = await dns.lookup(host, { all: true, verbatim: true });
    if (!records.length) return false;
    return records.every((r) => !isPrivateOrReservedIp(r.address));
  } catch {
    return false;
  }
}

async function fetchWithTimeout(url, options, timeoutMs = 8000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal, redirect: "error" });
  } finally {
    clearTimeout(timer);
  }
}

async function forwardViaResend(lead) {
  const apiKey = (process.env.RESEND_API_KEY || "").trim();
  if (!apiKey) return { attempted: false, ok: false };

  const from = stripHeaderBreaks(
    process.env.RESEND_FROM || "THINK IT. Website <onboarding@resend.dev>"
  );
  const subject = stripHeaderBreaks(
    `[THINK IT. Inquiry] ${lead.service || "New Project"} — ${lead.name}`
  ).slice(0, 180);

  const rows = [
    ["Name", lead.name],
    ["Email", lead.email],
    ["Company", lead.company || "—"],
    ["Country / Timezone", lead.country || "—"],
    ["Service", lead.service || "—"],
    ["Budget", lead.budget || "—"],
    ["Timeline", lead.timeline || "—"],
    ["Received", lead.created_at],
  ]
    .map(
      ([k, v]) =>
        `<tr><td style="padding:6px 12px;color:#666;font-weight:600;border-bottom:1px solid #eee;">${escapeHtml(k)}</td><td style="padding:6px 12px;color:#111;border-bottom:1px solid #eee;">${escapeHtml(v)}</td></tr>`
    )
    .join("");

  const html = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;color:#111;">
      <h2 style="margin:0 0 12px;">New project inquiry — THINK IT.</h2>
      <table style="width:100%;border-collapse:collapse;margin-bottom:16px;">${rows}</table>
      <h3 style="margin:16px 0 6px;font-size:14px;color:#444;">Project brief</h3>
      <p style="white-space:pre-wrap;background:#f7f7f7;padding:14px;border-radius:8px;line-height:1.6;">${escapeHtml(lead.message)}</p>
    </div>
  `;

  try {
    const resp = await fetchWithTimeout("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [CONTACT_EMAIL],
        reply_to: stripHeaderBreaks(lead.email),
        subject,
        html,
      }),
    });
    return { attempted: true, ok: resp.ok };
  } catch {
    return { attempted: true, ok: false };
  }
}

async function forwardViaWebhook(lead) {
  const webhookUrl = (process.env.LEAD_WEBHOOK_URL || "").trim();
  if (!webhookUrl) return { attempted: false, ok: false };
  const safe = await isSafeWebhookUrl(webhookUrl);
  if (!safe) {
    console.warn("[THINK IT. API] Skipped LEAD_WEBHOOK_URL because it failed URL safety checks.");
    return { attempted: false, ok: false };
  }
  try {
    const resp = await fetchWithTimeout(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event: "lead.created", data: lead }),
    });
    return { attempted: true, ok: resp.ok };
  } catch {
    return { attempted: true, ok: false };
  }
}

function applyCors(req, res) {
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
  }
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "no-store");
}

function parseBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string") {
    if (req.body.length > 32768) {
      throw new Error("Payload too large.");
    }
    return JSON.parse(req.body);
  }
  return {};
}

module.exports = async function handler(req, res) {
  applyCors(req, res);

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST, OPTIONS");
    return res.status(405).json({ detail: "Method not allowed." });
  }

  const ip = getClientIp(req);
  if (!checkRateLimit(ip)) {
    return res.status(429).json({
      detail: `Too many submissions. Please try again in a few minutes or email ${CONTACT_EMAIL}.`,
    });
  }

  let body;
  try {
    body = parseBody(req);
  } catch {
    return res.status(400).json({ detail: "Invalid JSON payload." });
  }

  // Silent honeypot guard for automated spam bots
  if (body && body.website) {
    return res.status(200).json({
      id: crypto.randomUUID(),
      status: "received",
      created_at: new Date().toISOString(),
    });
  }

  const rawName = body?.name;
  const rawEmail = body?.email;
  const rawMessage = body?.message;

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
    company = optionalString(body?.company, 160, "company");
    budget = optionalString(body?.budget, 80, "budget");
    service = optionalString(body?.service, 120, "service");
    country = optionalString(body?.country, 100, "country");
    timeline = optionalString(body?.timeline, 80, "timeline");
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

  const [emailResult, webhookResult] = await Promise.all([
    forwardViaResend(lead),
    forwardViaWebhook(lead),
  ]);

  if (
    (emailResult.attempted || webhookResult.attempted) &&
    !emailResult.ok &&
    !webhookResult.ok
  ) {
    console.error("[THINK IT. API] Configured lead delivery channel failed for id:", lead.id);
    return res.status(502).json({
      detail: `Delivery failed temporarily. Please email ${CONTACT_EMAIL} directly.`,
    });
  }

  console.info(
    `[THINK IT. API] Lead received id=${lead.id} service=${lead.service || "unspecified"} delivered=${emailResult.ok || webhookResult.ok}`
  );

  return res.status(200).json({
    id: lead.id,
    status: "received",
    routed_to: CONTACT_EMAIL,
    created_at: lead.created_at,
  });
};
