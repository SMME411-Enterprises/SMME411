import React, { useEffect, useState, useCallback } from 'react';
import { ShoppingBag, Plus, Users, ShieldCheck, CheckCircle, AlertTriangle } from 'lucide-react';
import { ModalShell } from '../ui/ModalShell';
import { Card } from '../ui/Card';
import { BusinessInfo } from '../../types';
import { stokvelNetwork, StokvelPool } from '../../lib/network/stokvels';

interface StokvelsTabProps {
  businessInfo?: BusinessInfo;
  triggerNotification?: (title: string, message: string, type: 'info' | 'success' | 'alert') => void;
}

export function StokvelsTab({ businessInfo, triggerNotification }: StokvelsTabProps) {
  const [pools, setPools] = useState<StokvelPool[]>([]);
  const [myPoolIds, setMyPoolIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [joinBusy, setJoinBusy] = useState<string | null>(null);

  const [showCreatePoolModal, setShowCreatePoolModal] = useState(false);
  const [newPoolName, setNewPoolName] = useState('');
  const [newPoolCategory, setNewPoolCategory] = useState('FMCG Wholesale');
  const [newPoolRegion, setNewPoolRegion] = useState('');
  const [newPoolMinOrder, setNewPoolMinOrder] = useState('');
  const [newPoolNextOrderDate, setNewPoolNextOrderDate] = useState('');
  const [newPoolSavingsEstimate, setNewPoolSavingsEstimate] = useState('');
  const [creating, setCreating] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    const [poolList, memberships] = await Promise.all([
      stokvelNetwork.listPools(),
      businessInfo?.id ? stokvelNetwork.getOwnMemberships() : Promise.resolve<string[]>([])
    ]);
    setPools(poolList);
    setMyPoolIds(new Set(memberships));
    setLoading(false);
  }, [businessInfo?.id]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleToggleJoinPool = async (pool: StokvelPool) => {
    if (!businessInfo?.id) return;
    const isJoined = myPoolIds.has(pool.id);
    setJoinBusy(pool.id);
    try {
      if (isJoined) {
        await stokvelNetwork.leavePool(pool.id);
        setMyPoolIds((prev) => {
          const next = new Set(prev);
          next.delete(pool.id);
          return next;
        });
        setPools((prev) => prev.map((p) => (p.id === pool.id ? { ...p, membersCount: Math.max(0, p.membersCount - 1) } : p)));
        triggerNotification?.('Left Buying Pool', `Opted out of "${pool.name}".`, 'info');
      } else {
        await stokvelNetwork.joinPool(pool.id);
        setMyPoolIds((prev) => new Set(prev).add(pool.id));
        setPools((prev) => prev.map((p) => (p.id === pool.id ? { ...p, membersCount: p.membersCount + 1 } : p)));
        triggerNotification?.(
          'Joined Buying Pool 🛒',
          `You are now active in "${pool.name}".${pool.nextOrderDate ? ` Next order cycle on ${pool.nextOrderDate}.` : ''}`,
          'success'
        );
      }
    } catch (err: any) {
      triggerNotification?.('Could Not Update Membership', err.message || 'Please try again.', 'alert');
    } finally {
      setJoinBusy(null);
    }
  };

  const handleCreatePool = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPoolName.trim() || !newPoolRegion.trim()) return;

    setCreating(true);
    try {
      const pool = await stokvelNetwork.createPool({
        name: newPoolName.trim(),
        category: newPoolCategory,
        region: newPoolRegion.trim(),
        minOrder: newPoolMinOrder.trim() || undefined,
        nextOrderDate: newPoolNextOrderDate || undefined,
        savingsEstimate: newPoolSavingsEstimate.trim() || undefined
      });
      setPools((prev) => [pool, ...prev]);
      setMyPoolIds((prev) => new Set(prev).add(pool.id));
      setShowCreatePoolModal(false);
      setNewPoolName('');
      setNewPoolRegion('');
      setNewPoolMinOrder('');
      setNewPoolNextOrderDate('');
      setNewPoolSavingsEstimate('');
      triggerNotification?.('Cooperative Buying Pool Created 🛒', `"${pool.name}" is now live for local township enterprise signups.`, 'success');
    } catch (err: any) {
      triggerNotification?.('Could Not Create Pool', err.message || 'Please try again.', 'alert');
    } finally {
      setCreating(false);
    }
  };

  if (!businessInfo?.id) {
    return (
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-8 shadow-xl text-center space-y-2">
        <ShoppingBag className="mx-auto text-slate-600" size={32} />
        <p className="text-sm text-slate-400">Complete your business profile to browse and join cooperative buying pools.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
              <ShoppingBag className="text-emerald-400" size={20} />
              <span>Cooperative Bulk Buying Stokvels</span>
            </h2>
            <p className="text-xs text-slate-400">
              Combine purchasing volume with nearby township businesses to unlock bulk discounts on flour, oil, cement, and FMCG staples.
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

        {loading ? (
          <div className="p-8 text-center text-xs font-mono text-slate-400 animate-pulse">Loading buying pools...</div>
        ) : pools.length === 0 ? (
          <div className="p-8 text-center text-xs font-mono text-slate-400 border border-dashed border-slate-800 rounded-2xl">
            No cooperative buying pools yet. Be the first to form one.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
            {pools.map((pool) => {
              const isJoined = myPoolIds.has(pool.id);
              return (
                <div
                  key={pool.id}
                  className="bg-slate-950 border border-slate-800 p-5 rounded-2xl space-y-4 flex flex-col justify-between"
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
                      <h3 className="text-sm font-bold text-slate-100">{pool.name}</h3>
                      <span className="text-xs text-slate-400 font-mono block mt-1">{pool.region}</span>
                    </div>

                    <Card radius="xl" padding="none" className="space-y-1.5 p-3 text-xs font-mono">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Captain's Savings Estimate:</span>
                        {pool.savingsEstimate ? (
                          <span className="text-emerald-400 font-bold">{pool.savingsEstimate}</span>
                        ) : (
                          <span className="text-slate-500">Not provided</span>
                        )}
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Min. Order Limit:</span>
                        <span className="text-slate-200">{pool.minOrder || 'Not set'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Next Order Cutoff:</span>
                        <span className="text-amber-400">{pool.nextOrderDate || 'Not scheduled'}</span>
                      </div>
                    </Card>
                  </div>

                  <div className="pt-2 border-t border-slate-900 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1 text-[10px] text-slate-400 font-mono">
                      <ShieldCheck size={12} className="text-emerald-400 shrink-0" />
                      <span className="truncate">Captain: {pool.leadCaptain}</span>
                    </div>

                    <button
                      type="button"
                      disabled={joinBusy === pool.id}
                      onClick={() => handleToggleJoinPool(pool)}
                      className={`px-4 py-2 rounded-xl text-xs font-mono font-bold uppercase transition-all cursor-pointer flex items-center gap-1.5 shrink-0 disabled:opacity-50 ${
                        isJoined
                          ? 'bg-slate-800 text-emerald-400 border border-emerald-500/30'
                          : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-md'
                      }`}
                    >
                      {isJoined ? (
                        <>
                          <CheckCircle size={14} />
                          <span>Joined</span>
                        </>
                      ) : (
                        <span>{joinBusy === pool.id ? 'Joining...' : 'Join Pool'}</span>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* MODAL: FORM NEW STOKVEL POOL */}
      <ModalShell
        isOpen={showCreatePoolModal}
        onClose={() => setShowCreatePoolModal(false)}
        maxWidth="md"
        closeOnBackdropClick={false}
        panelClassName="p-6 space-y-4 shadow-2xl"
      >
            <h3 className="text-base font-bold text-slate-100">Form New Cooperative Buying Pool</h3>
            <form onSubmit={handleCreatePool} className="space-y-3">
              <div>
                <label className="text-xs font-mono text-slate-300 block mb-1">Pool Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Khayelitsha Bakery Flour Bulk Buying Pool"
                  value={newPoolName}
                  onChange={(e) => setNewPoolName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-100 focus:outline-none focus:border-indigo-500 font-mono"
                />
              </div>

              <div>
                <label className="text-xs font-mono text-slate-300 block mb-1">Category</label>
                <select
                  value={newPoolCategory}
                  onChange={(e) => setNewPoolCategory(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-100 focus:outline-none font-mono"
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
                  placeholder="e.g. Gugulethu & Khayelitsha, WC"
                  value={newPoolRegion}
                  onChange={(e) => setNewPoolRegion(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-100 focus:outline-none font-mono"
                />
              </div>

              <div>
                <label className="text-xs font-mono text-slate-300 block mb-1">Min. Order Limit (optional)</label>
                <input
                  type="text"
                  placeholder="e.g. R1,500"
                  value={newPoolMinOrder}
                  onChange={(e) => setNewPoolMinOrder(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-100 focus:outline-none font-mono"
                />
              </div>

              <div>
                <label className="text-xs font-mono text-slate-300 block mb-1">Next Order Cutoff Date (optional)</label>
                <input
                  type="date"
                  value={newPoolNextOrderDate}
                  onChange={(e) => setNewPoolNextOrderDate(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-100 focus:outline-none font-mono"
                />
              </div>

              <div>
                <label className="text-xs font-mono text-slate-300 block mb-1">Your Savings Estimate (optional)</label>
                <input
                  type="text"
                  placeholder="e.g. R8,000 / mo -- your own estimate, shown as-is to members"
                  value={newPoolSavingsEstimate}
                  onChange={(e) => setNewPoolSavingsEstimate(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-100 focus:outline-none font-mono"
                />
                <span className="text-[10px] text-slate-500 flex items-center gap-1 mt-1">
                  <AlertTriangle size={10} />
                  <span>Shown to members as your own estimate, not a calculated figure.</span>
                </span>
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
                  disabled={creating}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-mono font-bold uppercase shadow-lg cursor-pointer disabled:opacity-50"
                >
                  {creating ? 'Creating...' : 'Create Pool'}
                </button>
              </div>
            </form>
      </ModalShell>
    </div>
  );
}
