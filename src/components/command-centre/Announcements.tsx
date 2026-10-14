import React, { useState } from 'react';
import { Megaphone, Plus, Calendar } from 'lucide-react';

export function Announcements() {
  const [announcements, setAnnouncements] = useState([
    {
      id: 1,
      title: 'Q3 Enterprise Funding Tranche Approved',
      date: '2026-08-25',
      author: 'Thabo Mokoena',
      body: 'SEFA grant of R500,000 cleared into our SMME liquidity pool. Distribution to verified spazas begins next Monday.'
    },
    {
      id: 2,
      title: 'Kazang VAS Integration Live on WhatsApp OS',
      date: '2026-08-22',
      author: 'Sipho Ndlovu',
      body: 'Merchants can now sell prepaid electricity and airtime directly via WhatsApp Bot commands.'
    }
  ]);

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
          <Megaphone className="w-5 h-5 text-amber-500" />
          Company Announcements
        </h3>
        <button
          type="button"
          onClick={() => {
            const title = prompt('Announcement Title:');
            const body = prompt('Announcement Details:');
            if (title && body) {
              setAnnouncements([
                {
                  id: Date.now(),
                  title,
                  date: new Date().toISOString().split('T')[0],
                  author: 'Executive Team',
                  body
                },
                ...announcements
              ]);
            }
          }}
          className="px-3 py-1 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          Post
        </button>
      </div>

      <div className="space-y-4">
        {announcements.map((ann) => (
          <div
            key={ann.id}
            className="p-4 rounded-xl bg-amber-50/40 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/40"
          >
            <div className="flex items-center justify-between mb-1.5">
              <h4 className="text-xs font-bold text-slate-900 dark:text-white">{ann.title}</h4>
              <span className="text-[10px] text-slate-400 font-mono flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                {ann.date}
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{ann.body}</p>
            <span className="text-[10px] text-slate-400 font-semibold block mt-2">Posted by {ann.author}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
