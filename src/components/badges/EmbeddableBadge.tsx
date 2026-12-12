// src/components/badges/EmbeddableBadge.tsx

import React, { useState, useEffect } from 'react';
import { Copy, Check, Share2, Sparkles, Shield, Award, CheckCircle } from 'lucide-react';
import { certificationLevels, CertificationLevel } from '../../lib/certificates/CertificationLevels';
import { supabase } from '../../lib/db/supabase';

interface EmbeddableBadgeProps {
  businessId: string;
  size?: 'small' | 'medium' | 'large';
  initialLevel?: CertificationLevel;
}

export function EmbeddableBadge({ businessId, size = 'medium', initialLevel = CertificationLevel.MEMBER }: EmbeddableBadgeProps) {
  // The badge previously let anyone click through to ANY tier (including
  // Elite) and copy/share an embed code and social posts claiming that
  // grade, completely independent of the business's real certification_level.
  // earnedLevel tracks what was actually certified; selectedLevel is
  // clamped so a business can never generate a badge for a tier it hasn't
  // actually earned.
  const [earnedLevel, setEarnedLevel] = useState<CertificationLevel>(CertificationLevel.MEMBER);
  const [selectedLevel, setSelectedLevel] = useState<CertificationLevel>(initialLevel);
  const [copied, setCopied] = useState(false);
  const [businessName, setBusinessName] = useState('Gugulethu Spaza Traders');

  const levelRank = (level: CertificationLevel) => certificationLevels.findIndex(l => l.level === level);

  useEffect(() => {
    async function loadBusiness() {
      const { data } = await supabase.from('businesses').select('*').eq('id', businessId).single();
      if (data) {
        setBusinessName(data.name || data.business_name || 'Gugulethu Spaza Traders');
        const real = (data.certification_level as CertificationLevel) || CertificationLevel.MEMBER;
        setEarnedLevel(real);
        setSelectedLevel(prev => (levelRank(prev) > levelRank(real) ? real : prev));
      }
    }
    loadBusiness();

    // Listen for db updates to stay in sync
    const handleDbUpdate = () => {
      loadBusiness();
    };
    window.addEventListener('db_updated', handleDbUpdate);
    return () => {
      window.removeEventListener('db_updated', handleDbUpdate);
    };
  }, [businessId]);

  const levelDef = certificationLevels.find(l => l.level === selectedLevel) || certificationLevels[0];

  const embedCode = `<iframe src="https://ais-pre-u6kuxxhcmg4dvpuhqs6af6-768924482935.europe-west2.run.app/badge/${businessId}?level=${selectedLevel}" title="SMME411 ${levelDef.name} Badge" width="260" height="200" style="border:none; border-radius:12px; background:transparent;"></iframe>`;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(embedCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const shareToFacebook = () => {
    window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent('https://smme411.biz/verify/' + businessId)}`, '_blank');
  };

  const shareToLinkedIn = () => {
    window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent('https://smme411.biz/verify/' + businessId)}`, '_blank');
  };

  const shareToTwitter = () => {
    window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(`Check out our verified ${levelDef.name} credentials on SMME411 portal! `)}&url=${encodeURIComponent('https://smme411.biz/verify/' + businessId)}`, '_blank');
  };

  // Helper icons/badges based on level
  const renderBadgeVisual = (level: CertificationLevel) => {
    switch (level) {
      case CertificationLevel.MEMBER:
        return (
          <div className="flex flex-col items-center justify-center p-4 rounded-xl border border-blue-500/30 bg-radial from-blue-950/20 to-slate-900 w-44 h-44 text-center select-none shadow-lg relative overflow-hidden">
            <div className="absolute top-0 right-0 w-8 h-8 bg-blue-500/10 rounded-bl-full border-l border-b border-blue-500/20"></div>
            <Award className="w-12 h-12 text-blue-400 mb-2 animate-pulse" />
            <span className="text-[10px] font-mono tracking-widest text-blue-300 font-bold">SMME411</span>
            <span className="text-xs font-semibold text-slate-100 uppercase tracking-tight mt-1">MEMBER</span>
            <span className="text-[9px] font-medium text-blue-400 mt-2 bg-blue-500/10 px-2 py-0.5 rounded-full border border-blue-500/20">Registered</span>
          </div>
        );
      case CertificationLevel.VERIFIED:
        return (
          <div className="flex flex-col items-center justify-center p-4 rounded-xl border border-emerald-500/40 bg-radial from-emerald-950/20 to-slate-900 w-44 h-44 text-center select-none shadow-lg relative overflow-hidden">
            <div className="absolute top-0 right-0 w-8 h-8 bg-emerald-500/10 rounded-bl-full border-l border-b border-emerald-500/20"></div>
            <CheckCircle className="w-12 h-12 text-emerald-400 mb-2" />
            <span className="text-[10px] font-mono tracking-widest text-emerald-400 font-bold">SMME411</span>
            <span className="text-xs font-bold text-slate-100 uppercase tracking-tight mt-1">VERIFIED</span>
            <span className="text-[8px] text-emerald-300/80 font-mono mt-2 uppercase tracking-wider">Identity & CIPC</span>
          </div>
        );
      case CertificationLevel.TRUSTED:
        return (
          <div className="flex flex-col items-center justify-center p-4 rounded-xl border border-amber-500/40 bg-radial from-amber-950/20 to-slate-900 w-44 h-44 text-center select-none shadow-lg relative overflow-hidden">
            <div className="absolute top-0 right-0 w-8 h-8 bg-amber-500/10 rounded-bl-full border-l border-b border-amber-500/20"></div>
            <Shield className="w-12 h-12 text-amber-400 mb-2" />
            <span className="text-[10px] font-mono tracking-widest text-amber-400 font-bold">SMME411</span>
            <span className="text-xs font-bold text-slate-100 uppercase tracking-tight mt-1">TRUSTED</span>
            <span className="text-[8px] text-amber-300 font-mono mt-1 bg-amber-500/15 border border-amber-500/30 px-1.5 py-0.5 rounded-md">Audited Ledger</span>
          </div>
        );
      case CertificationLevel.ELITE:
        return (
          <div className="flex flex-col items-center justify-center p-4 rounded-xl border border-purple-500 bg-radial from-purple-950/30 via-slate-950 to-slate-900 w-44 h-44 text-center select-none shadow-xl relative overflow-hidden">
            <div className="absolute -inset-1.5 bg-gradient-to-r from-purple-500/20 to-indigo-500/20 blur pointer-events-none opacity-40"></div>
            <Sparkles className="w-12 h-12 text-purple-400 mb-2 animate-bounce" />
            <span className="text-[10px] font-mono tracking-widest text-purple-300 font-bold">SMME411 ELITE</span>
            <span className="text-xs font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-300 light:from-purple-600 light:to-pink-600 uppercase tracking-wider mt-1">PREMIER</span>
            <span className="text-[7.5px] font-mono mt-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white px-2 py-0.5 rounded-full uppercase tracking-wider border border-purple-400/40">Verification</span>
          </div>
        );
    }
  };

  return (
    <div id="embeddable-badge-widget" className="bg-slate-950/50 border border-slate-800/80 rounded-2xl p-5 md:p-6 shadow-2xl relative overflow-hidden backdrop-blur-md">
      <div className="absolute top-0 left-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-2xl pointer-events-none"></div>
      
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        {/* Visual Badge Preview Column */}
        <div className="col-span-1 md:col-span-4 flex flex-col items-center justify-center">
          <span className="text-xxs uppercase tracking-widest font-mono text-slate-500 mb-3">Live Badge Preview</span>
          {renderBadgeVisual(selectedLevel)}
          <span className="text-slate-400 font-medium text-xs mt-3 truncate max-w-[180px]">{businessName}</span>
        </div>

        {/* Configurations & Instructions Column */}
        <div className="col-span-1 md:col-span-8 space-y-4">
          <div>
            <h4 className="text-sm font-semibold text-slate-200 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-indigo-400" /> Badge Grade
            </h4>
            <div className="flex flex-wrap gap-2 mt-2">
              {certificationLevels.map((l) => {
                const earned = levelRank(l.level) <= levelRank(earnedLevel);
                return (
                  <button
                    key={l.level}
                    disabled={!earned}
                    onClick={() => earned && setSelectedLevel(l.level)}
                    title={earned ? undefined : `Not yet earned -- requires ${l.name} certification`}
                    className={`px-3 py-1.5 rounded-lg text-xxs transition-all font-mono border ${
                      !earned
                        ? 'bg-slate-950 border-slate-900 text-slate-700 cursor-not-allowed'
                        : selectedLevel === l.level
                        ? 'bg-indigo-600/25 border-indigo-500 text-white shadow-md'
                        : 'bg-slate-900 border-slate-800 hover:bg-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {l.name}
                  </button>
                );
              })}
            </div>
            <p className="text-[9px] font-mono text-slate-600 mt-1.5">Only certification tiers this business has actually earned can be selected.</p>
          </div>

          <div className="space-y-1.5">
            <span className="text-xxs font-mono text-slate-400">Embed Frame HTML Code:</span>
            <div className="flex items-center gap-2 bg-slate-900/90 border border-slate-800 rounded-xl p-2 pl-3">
              <code className="text-[10px] font-mono text-slate-300 select-all overflow-x-auto whitespace-nowrap scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent flex-1">
                {embedCode}
              </code>
              <button
                onClick={copyToClipboard}
                className="bg-indigo-600/90 hover:bg-indigo-600 text-white rounded-lg p-2 text-xs font-medium transition-colors flex items-center justify-center gap-1 shrink-0"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline text-[10px] pr-0.5">{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-900 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-1">
              <Share2 className="w-3.5 h-3.5 text-indigo-400" />
              <span className="text-xxs font-mono text-slate-400">Boost trust on social media:</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={shareToLinkedIn}
                className="bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[10px] px-2.5 py-1.5 rounded-lg text-slate-300 hover:text-white transition-all flex items-center gap-1.5"
              >
                <svg className="w-3.5 h-3.5 fill-[#0A66C2]" viewBox="0 0 24 24"><path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/></svg> LinkedIn
              </button>
              <button
                onClick={shareToTwitter}
                className="bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[10px] px-2.5 py-1.5 rounded-lg text-slate-300 hover:text-white transition-all flex items-center gap-1.5"
              >
                <svg className="w-3.5 h-3.5 fill-[#1DA1F2]" viewBox="0 0 24 24"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg> Twitter/X
              </button>
              <button
                onClick={shareToFacebook}
                className="bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[10px] px-2.5 py-1.5 rounded-lg text-slate-300 hover:text-white transition-all flex items-center gap-1.5"
              >
                <svg className="w-3.5 h-3.5 fill-[#1877F2]" viewBox="0 0 24 24"><path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c4.56-.93 8-4.96 8-9.75z" /></svg> Facebook
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
