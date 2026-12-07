import { useEffect } from "react";
import { BRAND } from "../config/brand";

function setMeta(attr, key, content) {
  if (!content) return;
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function setCanonical(href) {
  let el = document.head.querySelector('link[rel="canonical"]');
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", "canonical");
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
}

export function usePageMeta({ title, description, path = "/" }) {
  useEffect(() => {
    const fullTitle = title
      ? `${title} — ${BRAND.name}`
      : `${BRAND.name} — ${BRAND.tagline}`;
    const desc =
      description ||
      `${BRAND.name} is a creative technology studio building production-grade websites, brand systems, motion, video, data, and AI solutions. ${BRAND.positioning}`;
    const normalizedPath = path.startsWith("/") ? path : `/${path}`;
    const canonical =
      normalizedPath === "/"
        ? BRAND.domain
        : `${BRAND.domain.replace(/\/$/, "")}${normalizedPath}`;

    document.title = fullTitle;
    setMeta("name", "description", desc);
    setMeta("property", "og:title", fullTitle);
    setMeta("property", "og:description", desc);
    setMeta("property", "og:url", canonical);
    setMeta("name", "twitter:title", fullTitle);
    setMeta("name", "twitter:description", desc);
    setCanonical(canonical);
  }, [title, description, path]);
}

export default usePageMeta;
