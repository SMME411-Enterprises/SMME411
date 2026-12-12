// src/components/knowledge/KnowledgeBase.tsx
import React, { useState, useMemo } from 'react';
import { 
  BookOpen, 
  Search, 
  Sparkles, 
  FileText, 
  Building2, 
  Coins, 
  ShieldCheck, 
  Bookmark, 
  BookmarkCheck, 
  ExternalLink,
  ChevronRight,
  Copy,
  Check,
  Award
} from 'lucide-react';

export interface KnowledgeArticle {
  id: string;
  category: 'funding' | 'tax' | 'cipc' | 'legal' | 'procurement' | 'analytics';
  title: string;
  summary: string;
  readTime: string;
  verifiedBy: string;
  content: {
    overview: string;
    keySteps: string[];
    requiredDocuments: string[];
    penaltiesOrBenefits: string;
    officialPortalLink?: string;
  };
  promptForAI: string;
  isPopular?: boolean;
}

export const KNOWLEDGE_ARTICLES: KnowledgeArticle[] = [
  {
    id: 'art-d3-trust-growth-manual',
    category: 'analytics',
    title: 'User Manual: D3 Trust Score Growth Analytics & Compliance Spikes',
    summary: 'Comprehensive user guide on interpreting D3 visual trust score trajectories, tracking monthly compliance milestones, and triggering high-impact compliance spikes.',
    readTime: '4 min read',
    verifiedBy: 'SMME411 Data Engineering & Compliance Office',
    isPopular: true,
    content: {
      overview: 'The D3 Trust Score Growth Analytics Dashboard utilizes D3.js vector animation technology to map your business creditworthiness over time. Rather than presenting a static credit number, the engine charts historical progression, highlighting monthly milestones (such as bank statement parsing and POS integration) and instantaneous compliance spikes (+70 to +140 pts) triggered by CIPC annual return submissions and SARS Tax Compliance Pin verifications.',
      keySteps: [
        'Navigate to Trust System > "Trust Growth (D3 Analytics)" tab or visit /trust-growth.',
        'Select your enterprise profile from the dropdown.',
        'Review the D3 area curve showing score growth trajectory over 6m, 12m, or All-Time windows.',
        'Click purple glowing Compliance Spike nodes to inspect specific high-impact events (+120 pts for CIPC filing or +110 pts for SARS Tax Pin).',
        'Use the "Simulate Compliance Spike" button to test how upcoming compliance actions directly boost your creditworthiness score live on the graph.',
        'Toggle Grid and Callout overlays to export or print visual audit reports for bank loan applications.'
      ],
      requiredDocuments: [
        'CIPC Enterprise Number & Registration Certificate',
        'Active SARS Tax Compliance Status (TCS) Pin',
        '90-Day Digital Cashflow / Bank Statements',
        'B-BBEE Sworn Affidavit (Level 1 EME)'
      ],
      penaltiesOrBenefits: 'Consistently maintaining a positive trust score growth slope unlocks SEFA micro-grant facilities, Nedbank/Absa merchant loans, and preferential municipal procurement vendor slots.',
      officialPortalLink: '/trust-growth'
    },
    promptForAI: 'Coach Thokozani, how do I analyze my D3 Trust Score Growth chart and trigger a compliance spike?'
  },
  {
    id: 'art-cipc-1',
    category: 'cipc',
    title: 'CIPC Annual Return Filing & Deregistration Avoidance Guide',
    summary: 'Step-by-step instructions for filing CIPC annual returns within 30 days of anniversary date to avoid corporate deregistration penalties.',
    readTime: '3 min read',
    verifiedBy: 'CIPC BizPortal Official Standard',
    isPopular: true,
    content: {
      overview: 'All registered Companies (Pty Ltd) and Close Corporations (CC) in South Africa are required by the Companies Act No. 71 of 2008 to file annual returns with CIPC every 12 months. This is separate from SARS tax returns and confirms your company is actively trading.',
      keySteps: [
        'Log in to CIPC BizPortal (bizportal.gov.za) using Director ID and password.',
        'Navigate to "Annual Returns" and input Enterprise Number (e.g., K2024/123456/07).',
        'Declare Annual Turnover category (e.g., R0 - R1 Million costs R100 filing fee).',
        'Submit Financial Accountability Supplement (FAS) or Financial Statements.',
        'Pay filing fee via debit/credit card or CIPC customer account.',
        'Download instant CIPC Certificate of Confirmation.'
      ],
      requiredDocuments: [
        'Director DHA Smart ID / Passport copy',
        'Annual Turnover Summary or Audited/Reviewed AFS',
        'CIPC Customer Code'
      ],
      penaltiesOrBenefits: 'Failure to file for 2 consecutive years results in automatic CIPC deregistration ("Bona Vacantia"), freezing bank accounts and forfeiting company assets to the State.',
      officialPortalLink: 'https://www.bizportal.gov.za'
    },
    promptForAI: 'Coach Thokozani, how do I file CIPC annual returns and check if my company status is active?'
  },
  {
    id: 'art-tax-1',
    category: 'tax',
    title: 'SARS Tax Compliance Pin & EMP201 Payroll Guide',
    summary: 'How to obtain an active SARS Tax Clearance Pin on eFiling and manage monthly EMP201 PAYE/UIF/SDL returns.',
    readTime: '4 min read',
    verifiedBy: 'SARS eFiling Regulatory Framework',
    isPopular: true,
    content: {
      overview: 'An active SARS Tax Compliance Status (TCS) Pin is essential for government tender bidding, SEFA funding applications, and corporate B2B supply contracts. It proves your enterprise is tax compliant.',
      keySteps: [
        'Log into SARS eFiling portal (sarsefiling.co.za).',
        'Select "Tax Status" > "Tax Compliance Status" > "Activation".',
        'Request Tax Compliance Pin for "Good Standing" or "Tender".',
        'SARS instantly validates EMP201, VAT201, and Income Tax filing status.',
        'If compliant, a 6-character Tax Pin is issued valid for 12 months.'
      ],
      requiredDocuments: [
        'Registered Income Tax Number',
        'Up-to-date Provisional Tax & EMP201 declarations',
        'eFiling Login credentials'
      ],
      penaltiesOrBenefits: 'Non-compliant status blocks government procurement eligibility and SEFA micro-loans. Late EMP201 payments incur an automatic 10% penalty.',
      officialPortalLink: 'https://www.sarsefiling.co.za'
    },
    promptForAI: 'Coach Thokozani, what are the steps to fix an outstanding SARS EMP201 return and get my Tax Pin?'
  },
  {
    id: 'art-fund-1',
    category: 'funding',
    title: 'SEFA Micro-Finance Grant & Township Funding Guide',
    summary: 'Complete requirements for SEFA micro-loans (R50,000 to R250,000) for township retail, manufacturing, and services.',
    readTime: '5 min read',
    verifiedBy: 'Small Enterprise Finance Agency (SEFA)',
    isPopular: true,
    content: {
      overview: 'The Small Enterprise Finance Agency (SEFA) provides direct micro-finance loans, purchase order funding, and equipment grants specifically tailored for South African SMMEs and township enterprises.',
      keySteps: [
        'Ensure CIPC Pty Ltd registration is active and compliant.',
        'Compile 3-month verified bank statement or digital transaction log.',
        'Prepare Director DHA ID copies and B-BBEE Level 1 Sworn Affidavit.',
        'Draft simple cash flow projection or purchase order details.',
        'Submit application package via SEFA Online Portal or AI Business Manager.'
      ],
      requiredDocuments: [
        'CIPC Registration Certificate (CoR14.3)',
        'Active SARS Tax Clearance Pin',
        '3 Months Bank Statements',
        'B-BBEE Sworn Affidavit',
        'Owner Certified DHA ID Copy'
      ],
      penaltiesOrBenefits: 'Unlocks low-interest micro-capital with up to 12-month grace periods and non-repayable grant equipment subsidies.',
      officialPortalLink: 'https://www.sefa.org.za'
    },
    promptForAI: 'Coach Thokozani, help me prepare my SEFA funding application package step by step.'
  },
  {
    id: 'art-cipc-2',
    category: 'cipc',
    title: 'CIPC Beneficial Ownership (BO) Disclosure Mandate',
    summary: 'Compliance rules for registering directorship voting rights and ultimate beneficial owners under General Laws Amendment Act.',
    readTime: '3 min read',
    verifiedBy: 'CIPC Anti-Money-Laundering Compliance',
    content: {
      overview: 'Since May 2023, CIPC requires all companies to declare individuals who hold 5% or more direct/indirect voting rights or shareholding. This aligns SA with international FATF Anti-Money Laundering standards.',
      keySteps: [
        'Log into CIPC E-Services and select "Beneficial Ownership Register".',
        'Capture shareholder full names, ID/passport numbers, and percentage holdings.',
        'Upload Share Register and Director Certified IDs.',
        'Sign digital declaration form.'
      ],
      requiredDocuments: [
        'Company Share Register',
        'Certified ID copies of all shareholders holding >= 5%',
        'Mandate letter if filed by representative'
      ],
      penaltiesOrBenefits: 'Failure to disclose beneficial owners attracts administrative fines up to R1,000,000 or 5 years imprisonment under the Companies Act.',
      officialPortalLink: 'https://www.cipc.co.za'
    },
    promptForAI: 'Coach Thokozani, how do I capture CIPC Beneficial Ownership for my company?'
  },
  {
    id: 'art-legal-1',
    category: 'legal',
    title: 'B-BBEE Level 1 Sworn Affidavit Exemption for SMMEs',
    summary: 'How EMEs with turnover under R10 Million obtain instant Level 1 B-BBEE status without expensive audits.',
    readTime: '2 min read',
    verifiedBy: 'dtic B-BBEE Commission Guidelines',
    content: {
      overview: 'Exempted Micro Enterprises (EMEs) with an annual turnover under R10,000,000 do not require expensive B-BBEE verification agency audits. A simple Commissioner of Oaths sworn affidavit grants instant Level 1 status (if 100% Black owned) or Level 2 (if >= 51% Black owned).',
      keySteps: [
        'Download official dtic B-BBEE EME Sworn Affidavit template.',
        'Fill in enterprise name, CIPC registration number, and ownership percentage.',
        'Take document to SAPS station or Commissioner of Oaths for stamping.',
        'Upload verified affidavit to your Business Passport.'
      ],
      requiredDocuments: [
        'Official dtic Sworn Affidavit Form',
        'CIPC Certificate',
        'Director DHA ID'
      ],
      penaltiesOrBenefits: 'Grants 135% B-BBEE procurement recognition for corporate buyers and qualifies for government tenders.',
      officialPortalLink: 'https://www.bbbeecommission.co.za'
    },
    promptForAI: 'Coach Thokozani, generate a B-BBEE Level 1 Sworn Affidavit template for my business.'
  },
  {
    id: 'art-procure-1',
    category: 'procurement',
    title: 'Central Supplier Database (CSD) Registration Guide',
    summary: 'How South African SMMEs register on Treasury CSD to supply government departments and municipalities.',
    readTime: '4 min read',
    verifiedBy: 'National Treasury CSD Portal',
    content: {
      overview: 'The Central Supplier Database (CSD) is National Treasury’s single repository of verified suppliers to organs of state. Registration is free and mandatory for municipal or provincial supply contracts.',
      keySteps: [
        'Visit csd.gov.za and create supplier account.',
        'Add CIPC company registration number and director details.',
        'Link bank account (CSD auto-verifies account details with SA banks).',
        'Link SARS Tax Pin and select commodity codes (e.g. Catering, Goods, Transport).'
      ],
      requiredDocuments: [
        'CIPC Pty Ltd Number',
        'Bank Account Confirmation Letter',
        'SARS Tax Pin',
        'B-BBEE Sworn Affidavit'
      ],
      penaltiesOrBenefits: 'Enables direct eligibility for municipal quotation requests and government purchase order financing.',
      officialPortalLink: 'https://www.csd.gov.za'
    },
    promptForAI: 'Coach Thokozani, guide me on completing National Treasury CSD supplier registration.'
  }
];

export interface KnowledgeBaseProps {
  onAskAI?: (promptText: string) => void;
  onNavigateToTab?: (tab: string) => void;
}

export function KnowledgeBase({ onAskAI, onNavigateToTab }: KnowledgeBaseProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedArticle, setSelectedArticle] = useState<KnowledgeArticle | null>(null);
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>(['art-cipc-1', 'art-fund-1']);
  const [copiedLink, setCopiedLink] = useState(false);

  const filteredArticles = useMemo(() => {
    return KNOWLEDGE_ARTICLES.filter((article) => {
      const matchesCategory = selectedCategory === 'all' || article.category === selectedCategory;
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        article.title.toLowerCase().includes(q) ||
        article.summary.toLowerCase().includes(q) ||
        article.verifiedBy.toLowerCase().includes(q) ||
        article.content.overview.toLowerCase().includes(q);

      return matchesCategory && matchesSearch;
    });
  }, [searchQuery, selectedCategory]);

  const toggleBookmark = (id: string) => {
    setBookmarkedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const categories = [
    { id: 'all', label: 'All Guides', icon: <BookOpen className="w-3.5 h-3.5" /> },
    { id: 'analytics', label: 'User Manuals & Analytics', icon: <Sparkles className="w-3.5 h-3.5 text-blue-400" /> },
    { id: 'funding', label: 'SMME Funding & Grants', icon: <Coins className="w-3.5 h-3.5 text-amber-400" /> },
    { id: 'tax', label: 'Tax & SARS Compliance', icon: <FileText className="w-3.5 h-3.5 text-emerald-400" /> },
    { id: 'cipc', label: 'CIPC Company Rules', icon: <Building2 className="w-3.5 h-3.5 text-indigo-400" /> },
    { id: 'legal', label: 'B-BBEE & Labor Legal', icon: <ShieldCheck className="w-3.5 h-3.5 text-purple-400" /> },
    { id: 'procurement', label: 'Supplier Procurement', icon: <Award className="w-3.5 h-3.5 text-sky-400" /> }
  ];

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-8 space-y-6 text-xs shadow-2xl relative overflow-hidden">
      <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-indigo-600/30 border border-indigo-500/40 flex items-center justify-center text-2xl shadow-inner shrink-0 text-white font-bold">
            📚
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xxs font-mono font-bold text-indigo-400 uppercase tracking-widest block">
                SMME Knowledge Base Repository
              </span>
              <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-300 text-[10px] font-mono font-bold rounded-full border border-emerald-500/30">
                Verified Regulatory Standards
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-100 tracking-tight mt-0.5">
              Local Funding, CIPC, SARS & Procurement Intelligence
            </h2>
          </div>
        </div>

        <div className="text-slate-400 text-xxs font-mono flex items-center gap-2 bg-slate-950 p-2.5 rounded-xl border border-slate-800">
          <Sparkles className="w-4 h-4 text-indigo-400 shrink-0" />
          <span>Consult Coach Thokozani AI Manager directly from any guide.</span>
        </div>
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-4 top-3.5" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search funding guides, SARS tax filing deadlines, CIPC annual returns, B-BBEE affidavits..."
          className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-11 pr-4 py-3 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 font-sans shadow-inner"
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery('')}
            className="absolute right-3 top-3 text-slate-400 hover:text-slate-100 p-1"
          >
            ✕
          </button>
        )}
      </div>

      {/* Category Pills */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-3">
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setSelectedCategory(cat.id)}
            className={`px-3.5 py-2 text-xs font-mono font-bold rounded-xl transition flex items-center gap-2 cursor-pointer ${
              selectedCategory === cat.id
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                : 'bg-slate-950 text-slate-400 hover:text-slate-100 border border-slate-800'
            }`}
          >
            {cat.icon}
            <span>{cat.label}</span>
          </button>
        ))}
      </div>

      {/* Articles Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredArticles.map((art) => {
          const isBookmarked = bookmarkedIds.includes(art.id);
          return (
            <div
              key={art.id}
              className="bg-slate-950 border border-slate-800 hover:border-indigo-500/50 rounded-2xl p-4 transition flex flex-col justify-between space-y-4 group relative"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-bold text-indigo-400 bg-indigo-500/10 px-2.5 py-0.5 rounded-full border border-indigo-500/20 uppercase">
                    {art.category}
                  </span>
                  <div className="flex items-center gap-2">
                    {art.isPopular && (
                      <span className="text-[9px] font-mono font-bold text-amber-300 bg-amber-500/20 px-2 py-0.5 rounded border border-amber-500/30">
                        POPULAR
                      </span>
                    )}
                    <button
                      onClick={() => toggleBookmark(art.id)}
                      className="text-slate-400 hover:text-indigo-400 transition cursor-pointer p-1"
                      title={isBookmarked ? 'Remove bookmark' : 'Bookmark article'}
                    >
                      {isBookmarked ? (
                        <BookmarkCheck className="w-4 h-4 text-indigo-400" />
                      ) : (
                        <Bookmark className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <h3 className="text-sm font-bold text-slate-100 group-hover:text-indigo-300 transition leading-snug">
                  {art.title}
                </h3>

                <p className="text-slate-400 text-xxs leading-relaxed line-clamp-3">
                  {art.summary}
                </p>
              </div>

              <div className="space-y-3 pt-2 border-t border-slate-900">
                <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono">
                  <span>{art.readTime}</span>
                  <span className="truncate max-w-[140px] text-slate-400">{art.verifiedBy}</span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setSelectedArticle(art)}
                    className="py-2 bg-slate-900 hover:bg-slate-800 text-slate-200 rounded-xl transition text-xxs font-bold border border-slate-700 flex items-center justify-center gap-1 cursor-pointer"
                  >
                    Read Guide <ChevronRight className="w-3 h-3" />
                  </button>

                  <button
                    onClick={() => onAskAI?.(art.promptForAI)}
                    className="py-2 bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-200 rounded-xl transition text-xxs font-bold border border-indigo-500/40 flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3 text-indigo-300" /> Ask AI
                  </button>
                </div>
              </div>
            </div>
          );
        })}

        {filteredArticles.length === 0 && (
          <div className="col-span-full p-10 bg-slate-950 border border-slate-800 rounded-2xl text-center space-y-3">
            <BookOpen className="w-8 h-8 text-slate-600 mx-auto" />
            <p className="text-slate-300 font-bold">No articles match your search criteria.</p>
            <p className="text-slate-500 text-xxs">Try clearing the search query or selecting "All Guides".</p>
            <button
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('all');
              }}
              className="px-4 py-2 bg-indigo-600 text-white text-xs font-bold rounded-xl transition"
            >
              Reset Filters
            </button>
          </div>
        )}
      </div>

      {/* Reader Modal */}
      {selectedArticle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 sm:p-8 max-w-2xl w-full shadow-2xl space-y-6 relative max-h-[85vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-slate-800 pb-4">
              <div className="space-y-1">
                <span className="text-xxs font-mono font-bold text-indigo-400 uppercase bg-indigo-500/10 px-2.5 py-0.5 rounded-full border border-indigo-500/20">
                  {selectedArticle.category} Guide
                </span>
                <h3 className="text-lg font-bold text-slate-100 tracking-tight pt-1">
                  {selectedArticle.title}
                </h3>
              </div>
              <button
                onClick={() => setSelectedArticle(null)}
                className="text-slate-400 hover:text-slate-100 p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 text-xs text-slate-300">
              <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                <p className="font-bold text-slate-100">Overview:</p>
                <p className="leading-relaxed text-slate-300">{selectedArticle.content.overview}</p>
              </div>

              <div className="space-y-2">
                <p className="font-bold text-slate-100">Step-by-Step Action Plan:</p>
                <ol className="space-y-1.5 list-decimal pl-5 text-slate-300">
                  {selectedArticle.content.keySteps.map((step, idx) => (
                    <li key={idx}>{step}</li>
                  ))}
                </ol>
              </div>

              <div className="p-3.5 bg-indigo-950/30 border border-indigo-500/20 rounded-xl space-y-1.5">
                <p className="font-bold text-indigo-200">Required Documents:</p>
                <ul className="list-disc pl-5 space-y-1 text-slate-300">
                  {selectedArticle.content.requiredDocuments.map((doc, idx) => (
                    <li key={idx}>{doc}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-slate-800 pt-4">
              {selectedArticle.content.officialPortalLink && (
                <a
                  href={selectedArticle.content.officialPortalLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1 font-mono"
                >
                  Official Portal <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
              <button
                onClick={() => {
                  const prompt = selectedArticle.promptForAI;
                  setSelectedArticle(null);
                  if (onAskAI) onAskAI(prompt);
                }}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer shadow-lg shadow-indigo-600/30"
              >
                <Sparkles className="w-3.5 h-3.5 text-indigo-200" /> Consult Coach Thokozani
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default KnowledgeBase;
