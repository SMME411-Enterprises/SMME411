import React, { useState } from 'react';
import { HelpCircle, ChevronDown, ChevronUp, Shield, Coins, Clock, BookOpen, Search, X } from 'lucide-react';
import { Card } from '../ui/Card';

interface FAQItem {
  id: string;
  question: string;
  answer: string;
  icon: React.ComponentType<any>;
}

const FAQ_ITEMS: FAQItem[] = [
  {
    id: 'trust-scores',
    question: 'How do Trust Scores work and how can I improve mine?',
    answer: 'Trust Scores are dynamic credibility ratings that aggregate your business verification metrics. You can improve your score by completing your CIPC registration, validating bank accounts, logging consistent daily sales in the Ledger Book, and obtaining local municipality permits. A higher score unlocks wholesale discounts and increases matching rates with verified funders.',
    icon: Shield,
  },
  {
    id: 'funding-requirements',
    question: 'What are the core requirements for securing SMME funding?',
    answer: 'While requirements depend on the specific funder, standard criteria on our platform include a Trust Score above 65, active bookkeeping records for at least 3 months, and valid BEE status. Completing specialized training pathways in the SMME Academy further enhances your funding readiness profile.',
    icon: Coins,
  },
  {
    id: 'onboarding-process',
    question: 'What is the onboarding process for first-time users?',
    answer: 'Our step-by-step 30-day onboarding journey is designed to guide informal or micro-businesses to a fully compliant, banked, and fundable status. First-time users begin by setting up their Digital SMME Passport, learning to log daily transactions, and gradually completing compliance audits to unlock wholesale inventory discounts and financial growth hubs.',
    icon: Clock,
  },
  {
    id: 'ledger-book',
    question: 'How does the digital Ledger Book assist with compliance?',
    answer: 'The digital Ledger Book converts simple daily sales entries into structured cash-flow statements. This digitized transactional history serves as formal proof of revenue for commercial banks and can be exported directly for CIPC renewals, tax assessments, and group purchasing logs.',
    icon: BookOpen,
  }
];

export function FAQSection() {
  const [openId, setOpenId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const toggleItem = (id: string) => {
    setOpenId(openId === id ? null : id);
  };

  const filteredFaqs = FAQ_ITEMS.filter((item) => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return true;
    return (
      item.question.toLowerCase().includes(query) ||
      item.answer.toLowerCase().includes(query)
    );
  });

  return (
    <section className="mt-16 pt-12 border-t border-slate-900" id="faq-section">
      <div className="max-w-4xl mx-auto space-y-8 px-4">
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 bg-indigo-500/10 border border-indigo-500/20 px-3 py-1 rounded-full text-[10px] font-bold text-indigo-300 uppercase tracking-widest">
            <HelpCircle className="w-3.5 h-3.5" /> Frequently Asked Questions
          </div>
          <h2 className="text-2xl font-black text-slate-100 tracking-tight sm:text-3xl">
            SMME Growth & Verification Portal FAQ
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 max-w-xl mx-auto">
            Got questions about compliance, trust ratings, or funding eligibility? Find answers below to help accelerate your business growth journey.
          </p>
        </div>

        {/* FAQ Search Bar */}
        <div className="max-w-md mx-auto relative mb-6">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none">
            <Search className="h-4 w-4 text-slate-500" />
          </span>
          <input
            type="text"
            placeholder="Search FAQs (e.g. onboarding, trust score, compliance)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-10 py-2.5 bg-slate-900 border border-slate-800 focus:border-indigo-500 rounded-2xl text-xs sm:text-sm text-slate-100 placeholder-slate-500 outline-none focus:ring-1 focus:ring-indigo-500 transition-all font-sans shadow-inner"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-100"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="space-y-3 max-w-3xl mx-auto">
          {filteredFaqs.length > 0 ? (
            filteredFaqs.map((item) => {
              const isOpen = openId === item.id || (searchQuery.trim().length > 0 && filteredFaqs.length === 1);
              const IconComponent = item.icon;
              return (
                <div
                  key={item.id}
                  id={`faq-item-${item.id}`}
                  className={`bg-slate-900 border transition-all duration-300 rounded-2xl overflow-hidden ${
                    isOpen 
                      ? 'border-indigo-500/40 shadow-lg shadow-indigo-950/20 bg-slate-900/80' 
                      : 'border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <button
                    onClick={() => toggleItem(item.id)}
                    className="w-full flex items-center justify-between p-5 text-left transition-colors font-sans outline-none focus:outline-none"
                    aria-expanded={isOpen}
                  >
                    <div className="flex items-center gap-3.5 pr-4">
                      <div className={`p-2 rounded-xl border transition-colors ${
                        isOpen 
                          ? 'bg-indigo-500/10 border-indigo-500/25 text-indigo-400' 
                          : 'bg-slate-950 border-slate-800 text-slate-400'
                      }`}>
                        <IconComponent className="w-4 h-4" />
                      </div>
                      <span className="font-extrabold text-xs sm:text-sm text-slate-100 hover:text-slate-100 transition-colors">
                        {item.question}
                      </span>
                    </div>
                    <div className="shrink-0 text-slate-400">
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-indigo-400" />
                      ) : (
                        <ChevronDown className="w-4 h-4 transition-transform group-hover:translate-y-0.5" />
                      )}
                    </div>
                  </button>

                  <div
                    className={`transition-all duration-300 ease-in-out ${
                      isOpen 
                        ? 'max-h-60 border-t border-slate-800 opacity-100 p-5' 
                        : 'max-h-0 opacity-0 overflow-hidden'
                    }`}
                  >
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed font-sans">
                      {item.answer}
                    </p>
                  </div>
                </div>
              );
            })
          ) : (
            <Card radius="2xl" padding="none" className="text-center py-8 space-y-2">
              <p className="text-sm font-extrabold text-slate-300">No matching questions found</p>
              <p className="text-xs text-slate-500">Try searching with other keywords like "onboarding", "compliance", "score", or "ledger".</p>
              <button
                onClick={() => setSearchQuery('')}
                className="mt-2 text-xs text-indigo-400 hover:text-indigo-300 font-bold underline cursor-pointer"
              >
                Reset Search
              </button>
            </Card>
          )}
        </div>
      </div>
    </section>
  );
}
