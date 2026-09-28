import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'About SMME411 - Formalizing and Financing South African SMMEs',
  description: 'Learn about our mission to build a sovereign, privacy-first registry connecting local township commerce with banks, suppliers, and municipal services.',
};

export default function AboutPage() {
  return (
    <div className="py-12 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto space-y-12">
      
      {/* Header */}
      <div className="space-y-3 border-b border-slate-900 pb-8 text-center sm:text-left">
        <span className="text-emerald-400 font-mono text-xs font-bold uppercase tracking-widest block">MISSION & VISION</span>
        <h1 className="text-3xl font-black text-white sm:text-4xl">About SMME411</h1>
        <p className="text-slate-400 text-sm max-w-2xl leading-relaxed font-sans">
          Formalizing South Africa's vibrant township economy by providing merchants with verifiable digital trust, regulatory compliance pathways, and alternative credit access.
        </p>
      </div>

      {/* Philosophy Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
        <div className="space-y-4 font-mono text-xs">
          <h2 className="text-sm font-bold text-slate-200 uppercase tracking-wider text-emerald-400">The Problem We Are Solving</h2>
          <div className="space-y-3 text-slate-400 font-sans leading-relaxed text-[11px]">
            <p>
              Over 90% of township retail activity in South Africa operates entirely offline. Spaza shops, local bakeries, transport contractors, and service providers handle billions of Rand in micro-transactions, yet remain invisible to traditional credit bureaus and corporate procurement managers.
            </p>
            <p>
              Without a verifiable commercial footprint, obtaining working capital or entering corporate supply chains is impossible. This forces local merchants to rely on informal, high-risk lending structures, limiting their potential to hire staff, stabilize inventory, and scale operations.
            </p>
          </div>
        </div>

        <div className="bg-slate-900/20 border border-slate-900 p-6 sm:p-8 rounded-3xl space-y-4 font-mono text-xs">
          <h2 className="text-sm font-bold text-slate-200 uppercase tracking-wider text-emerald-400">Our Sovereign Solution</h2>
          <ul className="space-y-3.5 text-slate-400 font-sans text-[11px] list-disc pl-4 leading-relaxed">
            <li>
              <strong>Structured Compliance Verification:</strong> A guided CIPC registration and SARS tax-compliance verification workflow for merchant profiles.
            </li>
            <li>
              <strong>National Trust Graph:</strong> A distributed data network map tracking geographic operability, supplier relationships, and micro-transaction velocities.
            </li>
            <li>
              <strong>Alternative Underwriting Scorecard:</strong> A compliant credit-matching layer substituting paper assets with actual operational integrity.
            </li>
          </ul>
        </div>
      </div>

      {/* Compliance Box */}
      <div className="bg-slate-950 border border-emerald-900/30 p-8 rounded-3xl space-y-4 font-mono text-xs">
        <h3 className="text-xs font-extrabold text-emerald-400 uppercase tracking-wider flex items-center gap-2">
          <span>🔒 Compliance & Sovereignty Standpoint</span>
        </h3>
        <p className="text-[11px] text-slate-400 leading-relaxed font-sans">
          SMME411 operates in strict adherence to South Africa's <strong>Protection of Personal Information Act (POPIA)</strong>. We believe in absolute merchant data sovereignty: small business owners maintain complete ownership of their digital footprints, transaction ledgers, and credit scores. They selectively authorize third-party lenders, municipalities, or corporate procurement buyers to access specific verification dimensions as needed.
        </p>
      </div>

    </div>
  );
}
