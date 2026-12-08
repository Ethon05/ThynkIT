#!/usr/bin/env node
/**
 * Build-time static HTML route prerenderer for THINK IT.
 *
 * Generates distinct static HTML files inside `build/` for every public route
 * plus `build/404.html` so search crawlers, AI answer engines, and social
 * link-preview scrapers immediately receive:
 *   - Unique <title>, <meta name="description">, <meta name="robots">
 *   - Self-referencing <link rel="canonical">
 *   - Complete Open Graph & Twitter card tags with raster og-image.png
 *   - Route-specific Schema.org JSON-LD (BreadcrumbList, WebPage, Service,
 *     FAQPage, OfferCatalog, AboutPage/Person, ContactPage, CollectionPage)
 *   - Clean semantic HTML inside <div id="root"> (seamlessly replaced on mount
 *     by React createRoot(...).render(...))
 *   - Optional Google Search Console verification tag via REACT_APP_GSC_VERIFICATION
 */

const fs = require("fs");
const path = require("path");

const BUILD_DIR = path.resolve(__dirname, "..", "build");
const BASE_HTML_PATH = path.join(BUILD_DIR, "index.html");
const ROUTES_PATH = path.resolve(__dirname, "..", "src", "data", "seoRoutes.json");

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeJsonLd(obj) {
  return JSON.stringify(obj).replace(/</g, "\\u003c");
}

function getCanonical(siteUrl, routePath) {
  if (!routePath || routePath === "/") return `${siteUrl}/`;
  return `${siteUrl}${routePath.replace(/\/+$/, "")}`;
}

function buildRouteSchema(siteUrl, route) {
  if (!route || route.path === "/404") return null;

  const url = getCanonical(siteUrl, route.path);
  const orgRef = { "@id": `${siteUrl}/#organization` };
  const websiteRef = { "@id": `${siteUrl}/#website` };
  const graph = [];

  if (Array.isArray(route.breadcrumbs) && route.breadcrumbs.length > 0) {
    graph.push({
      "@type": "BreadcrumbList",
      "@id": `${url}#breadcrumb`,
      itemListElement: route.breadcrumbs.map((crumb, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: crumb.name,
        item: getCanonical(siteUrl, crumb.path),
      })),
    });
  }

  const pageNodeType =
    route.pageType === "AboutPage" ||
    route.pageType === "ContactPage" ||
    route.pageType === "CollectionPage"
      ? route.pageType
      : "WebPage";

  graph.push({
    "@type": pageNodeType,
    "@id": `${url}#webpage`,
    url,
    name: route.title,
    description: route.description,
    isPartOf: websiteRef,
    about: orgRef,
    inLanguage: "en-US",
    ...(route.breadcrumbs?.length ? { breadcrumb: { "@id": `${url}#breadcrumb` } } : {}),
  });

  if (route.pageType === "Service") {
    graph.push({
      "@type": "Service",
      "@id": `${url}#service`,
      name: route.serviceName,
      serviceType: route.serviceType || route.serviceName,
      description: route.description,
      url,
      provider: orgRef,
      areaServed: ["US", "GB", "CA", "AU", "EU", "AE", "SG", "Worldwide"],
    });

    if (Array.isArray(route.faqs) && route.faqs.length > 0) {
      graph.push({
        "@type": "FAQPage",
        "@id": `${url}#faq`,
        mainEntity: route.faqs.map((faq) => ({
          "@type": "Question",
          name: faq.q,
          acceptedAnswer: {
            "@type": "Answer",
            text: faq.a,
          },
        })),
      });
    }
  }

  if (route.pageType === "OfferCatalog") {
    graph.push({
      "@type": "OfferCatalog",
      "@id": `${url}#catalog`,
      name: "THINK IT. Studio Pricing",
      url,
      itemListElement: [
        { "@type": "Offer", name: "Web — Starter", price: "1500", priceCurrency: "USD", description: "Up to 5 pages, custom Next.js / React build with Lighthouse 95+ performance." },
        { "@type": "Offer", name: "Web — Growth", price: "4000", priceCurrency: "USD", description: "Up to 15 pages or full SaaS dashboard with custom design system and 60-day warranty." },
        { "@type": "Offer", name: "Brand — Identity Lite", price: "1000", priceCurrency: "USD", description: "Primary logo, color, typography, 1-page guideline, and source files." },
        { "@type": "Offer", name: "Brand — Identity Pro", price: "3000", priceCurrency: "USD", description: "Full identity system, brand book (PDF + Figma library), and team templates." },
        { "@type": "Offer", name: "Motion + Video — Reel", price: "500", priceCurrency: "USD", description: "Up to 90s hero edit with 9:16 and 1:1 cutdowns, color grade, sound mix, and captions." },
        { "@type": "Offer", name: "Motion + Video — Launch Bundle", price: "2000", priceCurrency: "USD", description: "Hero film up to 3 min with 4–8 social cutdowns, motion graphics, and sound design." },
        { "@type": "Offer", name: "AI — Pilot", price: "2000", priceCurrency: "USD", description: "One automation or AI agent scoped, built, and evaluated in 2–3 weeks." },
        { "@type": "Offer", name: "AI — Production Build", price: "6000", priceCurrency: "USD", description: "Production-grade AI agent or workflow with RAG, tool-calling, guardrails, and observability." },
        { "@type": "Offer", name: "GSEO — Foundation (Monthly)", price: "800", priceCurrency: "USD", description: "Technical SEO audit + fixes, Schema + GSC setup, 4 content pieces/mo." },
        { "@type": "Offer", name: "GSEO — Growth (Monthly)", price: "1800", priceCurrency: "USD", description: "Topical authority, 8–12 content pieces/mo, digital PR, and AI citation tracking." },
      ],
    });
  }

  if (route.pageType === "AboutPage") {
    graph.push(
      {
        "@type": "Person",
        "@id": `${siteUrl}/about#ehteshamul-islam`,
        name: "Ehteshamul Islam",
        jobTitle: "Founder & CEO",
        worksFor: orgRef,
        sameAs: ["https://www.linkedin.com/in/ehteshamulislam/"],
      },
      {
        "@type": "Person",
        "@id": `${siteUrl}/about#shafil-al-ekram`,
        name: "Shafil Al Ekram",
        jobTitle: "Co-Founder & Lead ML Ops Engineer",
        worksFor: orgRef,
        sameAs: ["https://www.linkedin.com/in/shafil-alekram-885016221/"],
      }
    );
  }

  return {
    "@context": "https://schema.org",
    "@graph": graph,
  };
}

function buildFallbackMarkup(route) {
  const bullets = Array.isArray(route.bullets) && route.bullets.length
    ? `<ul>${route.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join("")}</ul>`
    : "";

  const links = Array.isArray(route.links) && route.links.length
    ? `<nav aria-label="Section links">${route.links
        .map((l) => `<a href="${escapeHtml(l.href)}">${escapeHtml(l.label)}</a>`)
        .join(" · ")}</nav>`
    : "";

  const faqs = Array.isArray(route.faqs) && route.faqs.length
    ? `<section><h2>Frequently Asked Questions</h2>${route.faqs
        .map((f) => `<article><h3>${escapeHtml(f.q)}</h3><p>${escapeHtml(f.a)}</p></article>`)
        .join("")}</section>`
    : "";

  return [
    `<div style="background:#050505;color:#f4f4f5;font-family:Inter,system-ui,sans-serif;min-height:100vh;padding:96px 24px;">`,
    `<header style="max-width:960px;margin:0 auto 48px;"><a href="/" style="color:#ffffff;font-weight:700;text-decoration:none;letter-spacing:0.06em;">THINK IT.</a> · <a href="/services" style="color:#a1a1aa;">Services</a> · <a href="/work" style="color:#a1a1aa;">Work</a> · <a href="/pricing" style="color:#a1a1aa;">Pricing</a> · <a href="/about" style="color:#a1a1aa;">About</a> · <a href="/contact" style="color:#00E5FF;">Contact</a></header>`,
    `<main style="max-width:960px;margin:0 auto;">`,
    route.eyebrow ? `<p style="color:#00E5FF;font-size:12px;text-transform:uppercase;letter-spacing:0.2em;">${escapeHtml(route.eyebrow)}</p>` : "",
    `<h1 style="font-family:Outfit,Inter,sans-serif;font-size:48px;line-height:1.05;margin:12px 0 20px;">${escapeHtml(route.h1 || route.title)}</h1>`,
    `<p style="color:#a1a1aa;font-size:18px;line-height:1.6;max-width:720px;">${escapeHtml(route.lead || route.description)}</p>`,
    bullets,
    links,
    faqs,
    `</main>`,
    `<footer style="max-width:960px;margin:64px auto 0;color:#71717a;font-size:13px;">THINK IT. · <a href="mailto:contact@thinkit.agency" style="color:#a1a1aa;">contact@thinkit.agency</a> · London · Toronto · Bangladesh · <a href="/privacy" style="color:#a1a1aa;">Privacy</a> · <a href="/terms" style="color:#a1a1aa;">Terms</a></footer>`,
    `</div>`,
  ].join("");
}

function replaceMetaContent(html, attr, key, value) {
  const escaped = escapeHtml(value);
  const pattern = new RegExp(
    `(<meta\\s+[^>]*${attr}="${key}"[^>]*content=")[^"]*("[^>]*>)`,
    "i"
  );
  if (pattern.test(html)) {
    return html.replace(pattern, `$1${escaped}$2`);
  }
  const reversePattern = new RegExp(
    `(<meta\\s+[^>]*content=")[^"]*("[^>]*${attr}="${key}"[^>]*>)`,
    "i"
  );
  if (reversePattern.test(html)) {
    return html.replace(reversePattern, `$1${escaped}$2`);
  }
  return html.replace("</head>", `<meta ${attr}="${key}" content="${escaped}" /></head>`);
}

function renderRouteHtml(baseHtml, config, route) {
  const is404 = route.path === "/404";
  const canonical = getCanonical(config.siteUrl, route.path);
  const robots = route.robots || config.defaultRobots;

  let html = baseHtml;

  // Replace <title>
  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(route.title)}</title>`);

  // Replace meta tags
  html = replaceMetaContent(html, "name", "description", route.description);
  html = replaceMetaContent(html, "name", "robots", robots);
  html = replaceMetaContent(html, "property", "og:title", route.title);
  html = replaceMetaContent(html, "property", "og:description", route.description);
  html = replaceMetaContent(html, "property", "og:url", is404 ? `${config.siteUrl}/` : canonical);
  html = replaceMetaContent(html, "property", "og:image", config.ogImage);
  html = replaceMetaContent(html, "property", "og:image:alt", config.ogImageAlt);
  html = replaceMetaContent(html, "name", "twitter:title", route.title);
  html = replaceMetaContent(html, "name", "twitter:description", route.description);
  html = replaceMetaContent(html, "name", "twitter:image", config.ogImage);
  html = replaceMetaContent(html, "name", "twitter:image:alt", config.ogImageAlt);

  // Replace or remove canonical on 404
  if (is404) {
    html = html.replace(/<link\s+rel="canonical"[^>]*\/?>/i, "");
  } else {
    html = html.replace(
      /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
      `<link rel="canonical" href="${escapeHtml(canonical)}" />`
    );
  }

  // Optional Google Search Console verification tag
  const gscToken = (process.env.REACT_APP_GSC_VERIFICATION || "").trim();
  if (gscToken && /^[A-Za-z0-9_-]{10,120}$/.test(gscToken)) {
    html = html.replace(
      "</head>",
      `<meta name="google-site-verification" content="${escapeHtml(gscToken)}" /></head>`
    );
  }

  // Remove any pre-existing data-route-schema before injecting fresh block
  html = html.replace(/<script[^>]*data-route-schema="true"[^>]*>[\s\S]*?<\/script>/gi, "");

  const schemaObj = buildRouteSchema(config.siteUrl, route);
  if (schemaObj) {
    const schemaTag = `<script type="application/ld+json" data-route-schema="true">${safeJsonLd(schemaObj)}</script>`;
    html = html.replace("</head>", `${schemaTag}</head>`);
  }

  // Inject clean semantic fallback inside <div id="root">
  const fallback = buildFallbackMarkup(route);
  html = html.replace(/<div id="root"><\/div>/i, `<div id="root">${fallback}</div>`);

  return html;
}

function main() {
  if (!fs.existsSync(BASE_HTML_PATH)) {
    console.error("[prerender] build/index.html not found. Run craco build first.");
    process.exit(1);
  }
  const baseHtml = fs.readFileSync(BASE_HTML_PATH, "utf8");
  const config = JSON.parse(fs.readFileSync(ROUTES_PATH, "utf8"));
  const routes = Object.values(config.routes);

  let count = 0;
  for (const route of routes) {
    const rendered = renderRouteHtml(baseHtml, config, route);
    let outFile;
    if (route.path === "/") {
      outFile = BASE_HTML_PATH;
    } else if (route.path === "/404") {
      outFile = path.join(BUILD_DIR, "404.html");
    } else {
      const cleanRel = route.path.replace(/^\/+|\/+$/g, "");
      const outDir = path.resolve(BUILD_DIR, cleanRel);
      if (!outDir.startsWith(BUILD_DIR + path.sep)) {
        throw new Error(`Unsafe route output path: ${route.path}`);
      }
      fs.mkdirSync(outDir, { recursive: true });
      outFile = path.join(outDir, "index.html");
    }
    fs.writeFileSync(outFile, rendered, "utf8");
    count += 1;
  }

  console.log(`[prerender] Generated ${count} static HTML route files inside build/`);
}

main();
