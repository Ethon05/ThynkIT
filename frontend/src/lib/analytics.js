/**
 * Optional, privacy-conscious Google Analytics 4 hooks.
 * Remains completely dormant unless REACT_APP_GA_MEASUREMENT_ID is configured at build time.
 */

const GA_ID_RE = /^G-[A-Z0-9]{6,16}$/i;
const MEASUREMENT_ID = (process.env.REACT_APP_GA_MEASUREMENT_ID || "").trim();

let initialized = false;

export function initAnalytics() {
  if (initialized || typeof window === "undefined" || typeof document === "undefined") return;
  if (!GA_ID_RE.test(MEASUREMENT_ID)) return;

  initialized = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    window.dataLayer.push(arguments);
  };
  window.gtag("js", new Date());
  window.gtag("config", MEASUREMENT_ID, {
    send_page_view: false,
    anonymize_ip: true,
  });

  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(MEASUREMENT_ID)}`;
  document.head.appendChild(script);
}

export function trackPageView(path) {
  if (typeof window === "undefined" || typeof window.gtag !== "function") return;
  if (!GA_ID_RE.test(MEASUREMENT_ID)) return;
  window.gtag("event", "page_view", {
    page_path: path || window.location.pathname,
    page_location: window.location.href,
    page_title: document.title,
  });
}

export function trackEvent(eventName, params = {}) {
  if (typeof window === "undefined" || typeof window.gtag !== "function") return;
  if (!GA_ID_RE.test(MEASUREMENT_ID)) return;
  window.gtag("event", eventName, params);
}
