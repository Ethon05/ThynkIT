# THINK IT. — Deployment & Email Setup Guide

Official domain: **https://www.thinkit.agency/**
Official contact email: **contact@thinkit.agency**
Brand system: **Intelligence Evolved** (`#000000`, `#FFFFFF`, `#2563EB`, `#EDF0F3`)

---

## 1. Architecture Summary

- **Frontend (`frontend/`)**: React 19 + CRACO + Tailwind CSS + Framer Motion + React Router v7 (multi-page SPA with lazy-loaded routes).
- **Preview / Unified Server (`server.js`)**: Express API (`/api/*`) + serves compiled `frontend/build` static output on `0.0.0.0:3000` with `301` redirects for removed legacy portfolio slugs.
- **Production Hosting**: Live domain `www.thinkit.agency` is served by **Vercel** (nameservers `ns1.vercel-dns.com`, `ns2.vercel-dns.com`). `frontend/vercel.json` is preserved intact.

---

## 2. Deploy Frontend to Vercel

1. Push the updated repository on a feature branch (e.g. `feat/think-it-rebrand`) and open a Pull Request to preview the deployment before merging to `main`.
2. In **Vercel → Project Settings**:
   - **Root Directory**: `frontend`
   - **Build Command**: `npm run build` (uses `NODE_ENV=production BABEL_ENV=production FAST_REFRESH=false craco build`)
   - **Output Directory**: `build`
3. Configure environment variables in Vercel:
   ```env
   REACT_APP_CONTACT_EMAIL=contact@thinkit.agency
   REACT_APP_BACKEND_URL=https://<your-api-host>   # no trailing slash
   ```
4. Verify the preview URL across desktop & mobile, then merge to `main` to deploy to `https://www.thinkit.agency/`.

---

## 3. Deploy API Server (Node/Express)

If hosting `server.js` directly (Railway, Render, Fly.io, VPS):
- **Build**: `npm run build`
- **Start**: `node server.js`
- **Environment Variables** (server-side only — never expose SMTP secrets in frontend):
  ```env
  CORS_ORIGINS=https://www.thinkit.agency,https://thinkit.agency
  CONTACT_EMAIL=contact@thinkit.agency
  LEAD_NOTIFY_EMAIL=contact@thinkit.agency
  SMTP_HOST=<your-smtp-host>
  SMTP_PORT=587
  SMTP_USER=<your-smtp-user>
  SMTP_PASS=<your-app-password>
  SMTP_FROM=contact@thinkit.agency
  ```

---

## 4. Email & DNS Configuration (`contact@thinkit.agency`)

Live DNS audit confirmed `thinkit.agency` uses **Vercel DNS** (`ns1.vercel-dns.com` / `ns2.vercel-dns.com`) and currently has **no MX records** (`ENODATA`).
To activate `contact@thinkit.agency`, pick a mail provider and add its DNS records in **Vercel Dashboard → Domains → thinkit.agency → DNS Records**:

- **Google Workspace** (recommended): Add Google MX record (`SMTP.GOOGLE.COM`, priority `1`), SPF TXT (`v=spf1 include:_spf.google.com ~all`), DKIM TXT from Google Admin Console, and DMARC TXT (`v=DMARC1; p=quarantine; rua=mailto:contact@thinkit.agency`).
- **Zoho Mail / Fastmail / cPanel Email**: Add the provider's exact MX, SPF, DKIM, and DMARC TXT records inside Vercel DNS without altering the Vercel `A` / `CNAME` web records (`216.198.79.1`, `64.29.17.1`).
- Once live, test inbound + outbound delivery to `contact@thinkit.agency` and wire server-side SMTP/Resend/Postmark credentials into your API host so `/api/leads` forwards inquiries automatically.

---

## 5. Pre-Launch QA Checklist

- [ ] Homepage hero headline renders immediately (`Think smarter. Create better. Innovate further.`) and showreel autoplays muted
- [ ] All routes return HTTP `200`: `/`, `/services`, `/services/:slug` (9 pages), `/work`, `/pricing`, `/about`, `/contact`
- [ ] Legacy removed project paths redirect (`301`) to `/work`
- [ ] Client logos render cleanly with proper contrast (Assetsnext on white, Carbon8 on black, Jigsaw/TMIX/ReviewMattrs/Kotly on dark)
- [ ] ReviewMattrs & Kotly appear under **Our Initiatives**, strictly separated from client work
- [ ] Verify live copy/status for `https://www.carbon8.shop/` and `https://www.kotly.app/` once DNS resolves
- [ ] All email links & form notices display `contact@thinkit.agency` (`mailto:contact@thinkit.agency`)
- [ ] Contact form handles valid submit, validation (`422`), honeypot bots, and rate-limiting (`429` after 5 submits / 10 min)
- [ ] Newsletter subscription handles valid email, duplicate idempotency, and invalid email (`422`)

---

## 6. Rollback Instructions

- **Vercel**: Open **Deployments** → locate the previous production deployment → click `...` → **Promote to Production** (instant rollback).
- **GitHub / Git**: Revert the merge commit (`git revert -m 1 <merge-sha> && git push origin main`) to restore the prior codebase cleanly without rewriting history.
