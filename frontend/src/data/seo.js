import seoConfig from "./seoRoutes.json";

const SITE_URL = seoConfig.siteUrl;

export function getCanonicalUrl(routePath) {
  if (!routePath || routePath === "/") return `${SITE_URL}/`;
  const normalized = routePath.startsWith("/") ? routePath : `/${routePath}`;
  return `${SITE_URL}${normalized.replace(/\/+$/, "")}`;
}

export function buildRouteSchema(route) {
  if (!route || route.path === "/404") return null;

  const url = getCanonicalUrl(route.path);
  const orgRef = { "@id": `${SITE_URL}/#organization` };
  const websiteRef = { "@id": `${SITE_URL}/#website` };
  const graph = [];

  // BreadcrumbList
  if (Array.isArray(route.breadcrumbs) && route.breadcrumbs.length > 0) {
    graph.push({
      "@type": "BreadcrumbList",
      "@id": `${url}#breadcrumb`,
      itemListElement: route.breadcrumbs.map((crumb, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: crumb.name,
        item: getCanonicalUrl(crumb.path),
      })),
    });
  }

  // WebPage subtype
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

  // Individual Service + FAQPage schema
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

  // OfferCatalog on /pricing (exact verified USD pricing tiers)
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

  // AboutPage founder Person nodes
  if (route.pageType === "AboutPage") {
    graph.push(
      {
        "@type": "Person",
        "@id": `${SITE_URL}/about#ehteshamul-islam`,
        name: "Ehteshamul Islam",
        jobTitle: "Founder & CEO",
        worksFor: orgRef,
        sameAs: ["https://www.linkedin.com/in/ehteshamulislam/"],
      },
      {
        "@type": "Person",
        "@id": `${SITE_URL}/about#shafil-al-ekram`,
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

export function getRouteSeo(routePath) {
  const normalized =
    !routePath || routePath === "/"
      ? "/"
      : `/${routePath.replace(/^\/+|\/+$/g, "").toLowerCase()}`;
  const entry = seoConfig.routes[normalized] || seoConfig.routes["/"];
  return {
    ...entry,
    canonical: getCanonicalUrl(entry.path),
    robots: entry.robots || seoConfig.defaultRobots,
    ogImage: seoConfig.ogImage,
    ogImageAlt: seoConfig.ogImageAlt,
    schema: buildRouteSchema(entry),
  };
}

export default seoConfig;
