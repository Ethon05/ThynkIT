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

function getClientIp(req) {
  const fwd = req.headers["x-forwarded-for"];
  if (typeof fwd === "string" && fwd.trim()) {
    return fwd.split(",")[0].trim();
  }
  return req.headers["x-real-ip"] || req.socket?.remoteAddress || "anonymous";
}

function checkRateLimit(ip) {
  const now = Date.now();
  const windowMs = 600 * 1000;
  const limit = 8;
  const recent = (rateBucket.get(ip) || []).filter((t) => now - t < windowMs);
  if (recent.length >= limit) {
    rateBucket.set(ip, recent);
    return false;
  }
  recent.push(now);
  rateBucket.set(ip, recent);
  return true;
}

function isPrivateOrReservedIp(ip) {
  const version = net.isIP(ip);
  if (version === 4) {
    const [a, b] = ip.split(".").map(Number);
    if (a === 0 || a === 10 || a === 127 || a >= 224) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    return false;
  }
  if (version === 6) {
    const lower = ip.toLowerCase();
    if (lower === "::1" || lower === "::") return true;
    if (lower.startsWith("fc") || lower.startsWith("fd")) return true;
    if (/^fe[89ab]/.test(lower)) return true;
    if (lower.startsWith("::ffff:")) return isPrivateOrReservedIp(lower.slice(7));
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
  if (net.isIP(host)) return !isPrivateOrReservedIp(host);
  try {
    const records = await dns.lookup(host, { all: true, verbatim: true });
    return records.length > 0 && records.every((r) => !isPrivateOrReservedIp(r.address));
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

function parseBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string") {
    if (req.body.length > 8192) throw new Error("Payload too large.");
    return JSON.parse(req.body);
  }
  return {};
}

module.exports = async function handler(req, res) {
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
  }
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "no-store");

  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST, OPTIONS");
    return res.status(405).json({ detail: "Method not allowed." });
  }

  const ip = getClientIp(req);
  if (!checkRateLimit(ip)) {
    return res.status(429).json({ detail: "Too many requests. Please try again later." });
  }

  let body;
  try {
    body = parseBody(req);
  } catch {
    return res.status(400).json({ detail: "Invalid JSON payload." });
  }

  if (body && body.website) {
    return res.status(200).json({
      id: crypto.randomUUID(),
      status: "subscribed",
      created_at: new Date().toISOString(),
    });
  }

  const rawEmail = body?.email;
  if (!isValidEmail(rawEmail)) {
    return res.status(422).json({ detail: "Please provide a valid email address." });
  }

  const subscriber = {
    id: crypto.randomUUID(),
    email: rawEmail.trim(),
    created_at: new Date().toISOString(),
  };

  const apiKey = (process.env.RESEND_API_KEY || "").trim();
  const webhookUrl = (process.env.LEAD_WEBHOOK_URL || "").trim();

  const tasks = [];
  if (apiKey) {
    const from = stripHeaderBreaks(
      process.env.RESEND_FROM || "THINK IT. Website <onboarding@resend.dev>"
    );
    tasks.push(
      fetchWithTimeout("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: [CONTACT_EMAIL],
          subject: "[THINK IT. Newsletter] New subscriber",
          html: `<p>New newsletter signup: <strong>${escapeHtml(subscriber.email)}</strong></p><p>Time: ${escapeHtml(subscriber.created_at)}</p>`,
        }),
      }).catch(() => null)
    );
  }

  if (webhookUrl && (await isSafeWebhookUrl(webhookUrl))) {
    tasks.push(
      fetchWithTimeout(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ event: "newsletter.subscribed", data: subscriber }),
      }).catch(() => null)
    );
  }

  if (tasks.length) {
    await Promise.all(tasks);
  }

  return res.status(200).json(subscriber);
};
