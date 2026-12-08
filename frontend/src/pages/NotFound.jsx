import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { usePageMeta } from "../hooks/usePageMeta";

export default function NotFound() {
  usePageMeta("/404");

  return (
    <section
      data-testid="not-found-page"
      className="relative min-h-[82vh] flex items-center pt-36 pb-24 overflow-hidden"
    >
      <div className="aurora bg-[#00E5FF]/20 w-[640px] h-[640px] -top-40 left-1/2 -translate-x-1/2" />
      <div className="absolute inset-0 grid-bg grid-bg-fade opacity-30" />

      <div className="max-w-4xl mx-auto px-6 md:px-10 relative text-center">
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-[#00E5FF] mb-6">
          404 · Not found
        </p>
        <h1 className="font-heading text-5xl sm:text-6xl md:text-7xl tracking-tighter font-medium leading-[0.98]">
          This page doesn't{" "}
          <span className="gradient-text italic font-light">exist.</span>
        </h1>
        <p className="mt-6 text-lg text-neutral-400 leading-relaxed max-w-xl mx-auto">
          The URL may have moved or been mistyped. Jump back to our core pages below.
        </p>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/"
            className="group inline-flex items-center gap-2 bg-white text-black px-7 py-3.5 rounded-full text-sm font-medium hover:bg-[#00E5FF] transition-colors"
          >
            Back to Home
            <ArrowUpRight className="w-4 h-4 group-hover:rotate-45 transition-transform" />
          </Link>
          <Link
            to="/services"
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full text-sm font-medium border border-white/15 bg-white/[0.02] hover:bg-white/[0.06] transition-colors"
          >
            Services
          </Link>
          <Link
            to="/work"
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full text-sm font-medium border border-white/15 bg-white/[0.02] hover:bg-white/[0.06] transition-colors"
          >
            Work
          </Link>
          <Link
            to="/contact"
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full text-sm font-medium border border-white/15 bg-white/[0.02] hover:bg-white/[0.06] transition-colors"
          >
            Contact
          </Link>
        </div>
      </div>
    </section>
  );
}
