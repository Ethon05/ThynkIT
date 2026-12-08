import { Link } from "react-router-dom";
import { BRAND } from "../config/brand";
import { usePageMeta } from "../hooks/usePageMeta";

const SECTIONS = [
  {
    title: "1. Acceptance of Terms",
    body: [
      `By accessing or using ${BRAND.domain} (the "Site"), you agree to these Terms of Service. If you do not agree, please discontinue use of the Site.`,
    ],
  },
  {
    title: "2. Scope of Information & Estimates",
    body: [
      "Service descriptions, timelines, and pricing tiers shown on the Site are indicative references intended to help prospective clients evaluate fit. Final deliverables, fees, milestones, warranties, and ownership terms are governed exclusively by a signed written proposal, Statement of Work (SOW), or Master Services Agreement (MSA).",
    ],
  },
  {
    title: "3. Intellectual Property",
    body: [
      `All original text, vector brand marks (including the ${BRAND.name} name and brain-bulb symbol), layout design, code, and visuals published on this Site belong to ${BRAND.name} unless attributed otherwise. Client logos and trademarks featured in our portfolio archive remain the property of their respective owners.`,
      "For paid client projects, final deliverable ownership and source-code transfer follow the terms of the governing client agreement upon full payment.",
    ],
  },
  {
    title: "4. External Links & In-Progress Projects",
    body: [
      "Our portfolio and initiatives showcase links to live client websites, open-source repositories, and projects that may be undergoing deployment or updates. We are not responsible for the uptime, security, or content of third-party websites.",
    ],
  },
  {
    title: "5. Acceptable Use",
    body: [
      "You agree not to submit fraudulent inquiries, automated spam, malicious payloads, or attempt to disrupt the availability or security of this Site or its API endpoints.",
    ],
  },
  {
    title: "6. Limitation of Liability",
    body: [
      `The Site is provided "as is" and "as available" without warranties of any kind. To the fullest extent permitted by law, ${BRAND.name} is not liable for indirect, incidental, or consequential damages arising from your use of the Site.`,
    ],
  },
  {
    title: "7. Changes & Contact",
    body: [
      `We may update these Terms periodically by updating the effective date above. Questions regarding these Terms can be sent to ${BRAND.contactEmail}.`,
    ],
  },
];

export default function Terms() {
  usePageMeta("/terms");

  return (
    <div data-testid="terms-page" className="relative">
      <section className="relative pt-40 pb-16 overflow-hidden">
        <div className="aurora bg-[#0066FF]/15 w-[600px] h-[600px] -top-40 left-1/2 -translate-x-1/2" />
        <div className="absolute inset-0 grid-bg grid-bg-fade opacity-30" />
        <div className="max-w-4xl mx-auto px-6 md:px-10 relative">
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-[#00E5FF] mb-6">
            Legal · Effective December 2026
          </p>
          <h1 className="font-heading text-4xl sm:text-5xl md:text-6xl tracking-tighter font-medium leading-[1.02]">
            Terms of Service.
          </h1>
          <p className="mt-6 text-lg text-neutral-400 leading-relaxed max-w-2xl">
            Terms governing access to <span className="text-neutral-200">{BRAND.host}</span> and
            inquiries submitted to {BRAND.name}.
          </p>
        </div>
      </section>

      <section className="pb-28">
        <div className="max-w-4xl mx-auto px-6 md:px-10 space-y-6">
          {SECTIONS.map((s) => (
            <article
              key={s.title}
              className="rounded-3xl border border-white/10 bg-white/[0.02] p-8 md:p-10 space-y-4"
            >
              <h2 className="font-heading text-2xl font-medium tracking-tight text-white">
                {s.title}
              </h2>
              {s.body.map((p, idx) => (
                <p key={idx} className="text-neutral-400 leading-relaxed text-sm md:text-base">
                  {p}
                </p>
              ))}
            </article>
          ))}

          <div className="pt-6 flex flex-wrap items-center justify-between gap-4 text-xs font-mono uppercase tracking-wider text-neutral-500">
            <Link to="/privacy" className="hover:text-[#00E5FF] transition-colors">
              Read Privacy Policy →
            </Link>
            <a href={BRAND.mailto} className="hover:text-[#00E5FF] transition-colors">
              {BRAND.contactEmail}
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
