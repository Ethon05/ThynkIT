import { Link } from "react-router-dom";
import { BRAND } from "../config/brand";
import { usePageMeta } from "../hooks/usePageMeta";

const SECTIONS = [
  {
    title: "1. Information We Collect",
    body: [
      "When you submit our contact form, we collect the details you voluntarily provide: your name, email address, company name, country or timezone, selected service, estimated budget range, expected timeline, and project brief.",
      "When you subscribe to our newsletter in the site footer, we collect your email address.",
      "We do not sell, rent, or broker your personal data to third parties.",
    ],
  },
  {
    title: "2. How We Use Your Information",
    body: [
      "We use inquiry submissions exclusively to review your project request, respond to your questions, prepare proposals, and schedule discovery calls.",
      "We use newsletter subscriptions solely to share occasional studio updates, releases, and insights. You may unsubscribe at any time by replying or emailing us.",
      "Basic server security logs (such as request rate-limiting counters) are used temporarily to protect our forms from automated spam and abuse.",
    ],
  },
  {
    title: "3. Optional Analytics & Cookies",
    body: [
      "THINK IT. does not run invasive cross-site advertising trackers. If Google Analytics 4 is enabled on the site, IP anonymization is configured and aggregated usage metrics (page views, referral sources, and conversion clicks) are used strictly to improve website performance and content.",
      "You can block or clear cookies anytime using your browser settings without restricting access to our content.",
    ],
  },
  {
    title: "4. Third-Party Services & Hosting",
    body: [
      "Our website is hosted on modern cloud infrastructure (including Vercel). When configured, project inquiries may be delivered to our studio inbox via transactional email or secure webhook providers bound by confidentiality and data-protection obligations.",
      "Embedded portfolio links and hosted video previews point to external client domains and Google Drive. Once you navigate to a third-party site, that site's own privacy policy applies.",
    ],
  },
  {
    title: "5. Data Retention & Your Rights",
    body: [
      "We retain project inquiry records only as long as reasonably necessary to communicate with you, fulfill legal obligations, or maintain active client relationships.",
      "Depending on your jurisdiction (including UK/EU GDPR, Canada PIPEDA, and California CCPA/CPRA), you may request access to, correction of, export of, or deletion of personal data we hold about you.",
    ],
  },
  {
    title: "6. Contact Us",
    body: [
      `To exercise any privacy rights or ask questions about this policy, email us directly at ${BRAND.contactEmail}. We aim to respond within 30 days.`,
    ],
  },
];

export default function Privacy() {
  usePageMeta("/privacy");

  return (
    <div data-testid="privacy-page" className="relative">
      <section className="relative pt-40 pb-16 overflow-hidden">
        <div className="aurora bg-[#00E5FF]/15 w-[600px] h-[600px] -top-40 left-1/2 -translate-x-1/2" />
        <div className="absolute inset-0 grid-bg grid-bg-fade opacity-30" />
        <div className="max-w-4xl mx-auto px-6 md:px-10 relative">
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-[#00E5FF] mb-6">
            Legal · Effective December 2026
          </p>
          <h1 className="font-heading text-4xl sm:text-5xl md:text-6xl tracking-tighter font-medium leading-[1.02]">
            Privacy Policy.
          </h1>
          <p className="mt-6 text-lg text-neutral-400 leading-relaxed max-w-2xl">
            How {BRAND.name} collects, uses, and protects your information across{" "}
            <span className="text-neutral-200">{BRAND.host}</span>.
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
            <Link to="/terms" className="hover:text-[#00E5FF] transition-colors">
              Read Terms of Service →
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
