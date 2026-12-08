import { useEffect } from "react";
import { getRouteSeo, getCanonicalUrl } from "../data/seo";
import seoConfig from "../data/seoRoutes.json";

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

function setRouteSchema(schemaObj) {
  const existing = document.head.querySelector('script[data-route-schema="true"]');
  if (!schemaObj) {
    if (existing) existing.remove();
    return;
  }
  const json = JSON.stringify(schemaObj).replace(/</g, "\\u003c");
  if (existing) {
    existing.textContent = json;
    return;
  }
  const script = document.createElement("script");
  script.type = "application/ld+json";
  script.setAttribute("data-route-schema", "true");
  script.textContent = json;
  document.head.appendChild(script);
}

/**
 * Synchronizes document title, meta description, robots, canonical URL,
 * Open Graph / Twitter cards, and route-specific Schema.org JSON-LD.
 * Accepts either a route path string (e.g. "/services/web") or an options object.
 */
export function usePageMeta(input = "/") {
  const routeKey = typeof input === "string" ? input : input?.path || "/";
  const customTitle = typeof input === "object" ? input?.title : undefined;
  const customDesc = typeof input === "object" ? input?.description : undefined;
  const customRobots = typeof input === "object" ? input?.robots : undefined;
  const customNoSchema = typeof input === "object" ? Boolean(input?.noSchema) : false;

  useEffect(() => {
    const preset = getRouteSeo(routeKey);
    const fullTitle = customTitle || preset.title;
    const desc = customDesc || preset.description;
    const robots = customRobots || preset.robots;
    const canonical =
      routeKey === "/404" ? getCanonicalUrl(window.location.pathname || "/") : preset.canonical;

    document.title = fullTitle;
    setMeta("name", "description", desc);
    setMeta("name", "robots", robots);
    setMeta("property", "og:title", fullTitle);
    setMeta("property", "og:description", desc);
    setMeta("property", "og:url", canonical);
    setMeta("property", "og:image", seoConfig.ogImage);
    setMeta("property", "og:image:alt", seoConfig.ogImageAlt);
    setMeta("name", "twitter:title", fullTitle);
    setMeta("name", "twitter:description", desc);
    setMeta("name", "twitter:image", seoConfig.ogImage);
    setMeta("name", "twitter:image:alt", seoConfig.ogImageAlt);

    if (routeKey === "/404") {
      const existingCanonical = document.head.querySelector('link[rel="canonical"]');
      if (existingCanonical) existingCanonical.remove();
      setRouteSchema(null);
    } else {
      setCanonical(canonical);
      setRouteSchema(customNoSchema ? null : preset.schema);
    }
  }, [routeKey, customTitle, customDesc, customRobots, customNoSchema]);
}

export default usePageMeta;
