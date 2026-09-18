import React, { useState } from 'react';
import { ShoppingBag, Plus, Users, ShieldCheck, CheckCircle } from 'lucide-react';

export interface StokvelPool {
  id: string;
  name: string;
  category: string;
  region: string;
  membersCount: number;
  estMonthlySavings: string;
  nextOrderDate: string;
  leadCaptain: string;
  minOrder: string;
  joined?: boolean;
}

interface StokvelsTabProps {
  triggerNotification?: (title: string, message: string, type: 'info' | 'success' | 'alert') => void;
}

export function StokvelsTab({ triggerNotification }: StokvelsTabProps) {
  const [pools, setPools] = useState<StokvelPool[]>([
    {
      id: 'pool-01',
      name: 'Western Cape Spaza Flour & Sugar Pool',
      category: 'FMCG Staple Foods',
      region: 'Gugulethu & Khayelitsha, WC',
      membersCount: 42,
      estMonthlySavings: 'R18,500 / mo',
      nextOrderDate: '2026-07-28',
      leadCaptain: 'Thokozani Nkwanyana',
      minOrder: 'R1,500',
      joined: true,
    },
    {
      id: 'pool-02',
      name: 'Gauteng Hardware & Building Materials Pool',
      category: 'Construction & Materials',
      region: 'Soweto & Tembisa, GP',
      membersCount: 29,
      estMonthlySavings: 'R34,000 / mo',
      nextOrderDate: '2026-07-30',
      leadCaptain: 'Sipho Dube',
      minOrder: 'R3,000',
      joined: false,
    },
    {
      id: 'pool-03',
      name: 'Ethekwini Salon & Beauty Wholesale Pool',
      category: 'Personal Care & Beauty',
      region: 'Umlazi & KwaMashu, KZN',
      membersCount: 18,
      estMonthlySavings: 'R12,200 / mo',
      nextOrderDate: '2026-08-02',
      leadCaptain: 'Zanele Sithole',
      minOrder: 'R800',
      joined: false,
    }
  ]);

  const [showCreatePoolModal, setShowCreatePoolModal] = useState(false);
  const [newPoolName, setNewPoolName] = useState('');
  const [newPoolCategory, setNewPoolCategory] = useState('FMCG Wholesale');
  const [newPoolRegion, setNewPoolRegion] = useState('Cape Town Metro, WC');

  const handleToggleJoinPool = (poolId: string) => {
    setPools((prev) =>
      prev.map((p) => {
        if (p.id === poolId) {
          const isJoined = !p.joined;
          if (triggerNotification) {
            triggerNotification(
              isJoined ? 'Joined Buying Pool 🛒' : 'Left Buying Pool',
              isJoined ? `You are now active in "${p.name}". Next order cycle on ${p.nextOrderDate}.` : `Opted out of "${p.name}".`,
              'info'
            );
          }
          return {
            ...p,
            joined: isJoined,
            membersCount: isJoined ? p.membersCount + 1 : p.membersCount - 1,
          };
        }
        return p;
      })
    );
  };

  const handleCreatePool = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPoolName) return;

    const newEntry: StokvelPool = {
      id: `pool-${Date.now()}`,
      name: newPoolName,
      category: newPoolCategory,
      region: newPoolRegion,
      membersCount: 1,
      estMonthlySavings: 'R8,000 / mo',
      nextOrderDate: '2026-08-10',
      leadCaptain: 'Gugulethu Spaza Traders',
      minOrder: 'R1,000',
      joined: true,
    };

    setPools([newEntry, ...pools]);
    setShowCreatePoolModal(false);
    setNewPoolName('');
    if (triggerNotification) {
      triggerNotification('Cooperative Buying Pool Created 🛒', `"${newEntry.name}" is now live for local township enterprise signups.`, 'success');
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <ShoppingBag className="text-emerald-400" size={20} />
              <span>Cooperative Bulk Buying Stokvels</span>
            </h2>
            <p className="text-xs text-slate-400">
              Combine purchasing volume with nearby township businesses to unlock tier-1 manufacturer discounts on flour, oil, cement, and FMCG staples.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowCreatePoolModal(true)}
            className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-mono font-bold text-xs uppercase rounded-xl shadow-lg cursor-pointer flex items-center gap-2 transition-all shrink-0"
          >
            <Plus size={16} />
            <span>Form Buying Pool</span>
          </button>
        </div>

        {/* Pools Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
          {pools.map((pool) => (
            <div
              key={pool.id}
              className="bg-slate-950 border border-slate-850 p-5 rounded-2xl space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-mono font-bold uppercase">
                    {pool.category}
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono flex items-center gap-1">
                    <Users size={12} className="text-indigo-400" />
                    <span>{pool.membersCount} SMMEs Joined</span>
                  </span>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-white">{pool.name}</h3>
                  <span className="text-xs text-slate-400 font-mono block mt-1">{pool.region}</span>
                </div>

                <div className="space-y-1.5 p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs font-mono">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Est. Pool Savings:</span>
                    <span className="text-emerald-400 font-bold">{pool.estMonthlySavings}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Min. Order Limit:</span>
                    <span className="text-slate-200">{pool.minOrder}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Next Order Cutoff:</span>
                    <span className="text-amber-400">{pool.nextOrderDate}</span>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-900 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1 text-[10px] text-slate-400 font-mono">
                  <ShieldCheck size={12} className="text-emerald-400 shrink-0" />
                  <span className="truncate">Captain: {pool.leadCaptain}</span>
                </div>

                <button
                  type="button"
                  onClick={() => handleToggleJoinPool(pool.id)}
                  className={`px-4 py-2 rounded-xl text-xs font-mono font-bold uppercase transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                    pool.joined
                      ? 'bg-slate-800 text-emerald-400 border border-emerald-500/30'
                      : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-md'
                  }`}
                >
                  {pool.joined ? (
                    <>
                      <CheckCircle size={14} />
                      <span>Joined</span>
                    </>
                  ) : (
                    <span>Join Pool</span>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* MODAL: FORM NEW STOKVEL POOL */}
      {showCreatePoolModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-white">Form New Cooperative Buying Pool</h3>
            <form onSubmit={handleCreatePool} className="space-y-3">
              <div>
                <label className="text-xs font-mono text-slate-300 block mb-1">Pool Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Khayelitsha Bakery Flour Bulk Buying Pool"
                  value={newPoolName}
                  onChange={(e) => setNewPoolName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-indigo-500 font-mono"
                />
              </div>

              <div>
                <label className="text-xs font-mono text-slate-300 block mb-1">Category</label>
                <select
                  value={newPoolCategory}
                  onChange={(e) => setNewPoolCategory(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white focus:outline-none font-mono"
                >
                  <option value="FMCG Wholesale">FMCG Wholesale Staples</option>
                  <option value="Construction & Hardware">Construction & Hardware</option>
                  <option value="Agri-Fresh Produce">Agri-Fresh Produce</option>
                  <option value="Salon & Beauty">Salon & Beauty</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-mono text-slate-300 block mb-1">Region / Township</label>
                <input
                  type="text"
                  required
                  value={newPoolRegion}
                  onChange={(e) => setNewPoolRegion(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white focus:outline-none font-mono"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreatePoolModal(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl text-xs font-mono font-bold uppercase cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-mono font-bold uppercase shadow-lg cursor-pointer"
                >
                  Create Pool
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
