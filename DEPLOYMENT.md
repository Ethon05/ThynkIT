# THINK IT. — Deployment, SEO & Email Setup Guide

Official domain: **https://www.thinkit.agency/**
Official contact email: **contact@thinkit.agency**

---

## 1. Architecture Summary

- **Frontend (`frontend/`)**: React 19 + CRACO + Tailwind CSS + Framer Motion + React Router v7 with **build-time static HTML prerendering** (`frontend/scripts/prerender.js`) producing unique `<title>`, `<meta description>`, `<link rel="canonical">`, Open Graph / Twitter cards, Schema.org JSON-LD, and crawlable semantic HTML for all 17 routes plus `404.html`.
- **Vercel Serverless API (`frontend/api/`)**:
  - `POST /api/leads` — Contact form lead capture with input validation, rate limiting (5/10 min per IP), honeypot spam protection, HTML-escaped email delivery via Resend (`RESEND_API_KEY`), and optional HTTPS webhook forwarding (`LEAD_WEBHOOK_URL`).
  - `POST /api/newsletter` — Footer newsletter signup with validation, rate limiting, and optional notifications.
  - `GET /api/metrics` — Studio impact metrics cached at the edge (`s-maxage=3600`).
- **Unified Express Server (`server.js`)**: Serves prerendered `frontend/build` routes (with true HTTP `404` on unknown paths and `301` redirects for removed legacy project slugs) plus `/api/*` on `0.0.0.0:3000`.

---

## 2. Deploy to Vercel (Recommended)

1. Push updates on a branch or PR, verify the preview deployment, then merge to `main`.
2. In **Vercel → Project Settings**:
   - **Root Directory**: `frontend`
   - **Build Command**: `yarn build` (runs `craco build && node scripts/prerender.js`)
   - **Output Directory**: `build`
3. Configure **Environment Variables** in Vercel:
   - Leave `REACT_APP_BACKEND_URL` **blank** so forms call same-origin `/api/*` serverless functions natively.
   - **Server-side (Production & Preview — never prefix with `REACT_APP_`)**:
     ```env
     CONTACT_EMAIL=contact@thinkit.agency
     CORS_ORIGINS=https://www.thinkit.agency,https://thinkit.agency
     RESEND_API_KEY=<your-resend-api-key>
     RESEND_FROM=THINK IT. Website <contact@thinkit.agency>
     LEAD_WEBHOOK_URL=https://<optional-https-crm-or-slack-webhook>
     ```
   - **Optional Public Analytics & Search Verification**:
     ```env
     REACT_APP_CONTACT_EMAIL=contact@thinkit.agency
     REACT_APP_GA_MEASUREMENT_ID=G-XXXXXXXXXX
     REACT_APP_GSC_VERIFICATION=<google-site-verification-token>
     ```

---

## 3. Email & DNS Configuration (`contact@thinkit.agency`)

Live DNS audit showed `thinkit.agency` uses **Vercel DNS** (`ns1.vercel-dns.com` / `ns2.vercel-dns.com`) with **no MX or SPF records** yet.
In **Vercel Dashboard → Domains → thinkit.agency → DNS Records**, add your mail provider's records without altering Vercel `A`/`CNAME` web records:

- **Google Workspace** (or Zoho / Fastmail):
  - **MX** record (`SMTP.GOOGLE.COM`, priority `1`)
  - **SPF TXT** (`v=spf1 include:_spf.google.com ~all` — plus `include:amazonses.com` or Resend's domain verification records if sending via Resend)
  - **DKIM TXT** from your mail provider & Resend dashboard
  - **DMARC TXT** (`_dmarc`: `v=DMARC1; p=quarantine; rua=mailto:contact@thinkit.agency`)

---

## 4. Google Search Console & Indexing Setup

1. Open [Google Search Console](https://search.google.com/search-console) and add `https://www.thinkit.agency` (Domain property via Vercel TXT record **or** URL-prefix via `REACT_APP_GSC_VERIFICATION` env var + redeploy).
2. Submit sitemap: **`https://www.thinkit.agency/sitemap.xml`** (17 verified URLs).
3. Request indexing on `/`, `/services`, `/services/web`, `/services/agents`, `/services/seo`, `/work`, `/pricing`, and `/contact`.
4. Also verify **Bing Webmaster Tools** (which feeds ChatGPT & Copilot search indexing) and submit the same `sitemap.xml`.
5. Validate rich results via Google Rich Results Test (`Service`, `FAQPage`, `BreadcrumbList`, `OfferCatalog`, `Organization`).

---

## 5. External Media Optimization (Hero Promo Video)

The homepage showreel (`HERO_VIDEO_URL` in `frontend/src/data/site.js`) now uses `preload="metadata"` to avoid blocking initial load, **however the hosted MP4 file on the external CDN is currently 176.4 MB**.
To further improve mobile Core Web Vitals & bandwidth, transcode and re-host a web-optimized version (target **6–12 MB** MP4/H.264 + optional WebM/VP9) using:

```bash
ffmpeg -i input.mp4 -c:v libx264 -crf 26 -preset slow -vf "scale=1280:-2" -movflags +faststart -c:a aac -b:a 128k thinkit-promo-720p.mp4
```

Then replace `HERO_VIDEO_URL` with the new CDN link.

---

## 6. Post-Deploy QA Checklist

- [ ] `https://www.thinkit.agency/api/metrics` returns JSON `200` (not `index.html`)
- [ ] Contact form (`POST /api/leads`) delivers inquiries to `contact@thinkit.agency`
- [ ] Newsletter (`POST /api/newsletter`) validates emails & returns `200`
- [ ] Unknown URLs (e.g. `/nonexistent-test`) return HTTP `404` with `noindex, nofollow`
- [ ] Removed project slugs (`/work/badhon-fashion`, `/work/wexler-hart`, `/work/golden-union`) return permanent redirect → `/work`
- [ ] Social preview cards render `https://www.thinkit.agency/og-image.png` (1200×630) on LinkedIn / X / Slack
- [ ] Update descriptions/status for pending client/initiative domains once deployed (`carbon8.shop`, `kotly.app`, etc.)
