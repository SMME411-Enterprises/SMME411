// src/components/mobile/MobileDashboard.tsx
import React, { useState, useEffect } from 'react';
import { 
  Award, 
  Box, 
  Plus, 
  Sparkles, 
  AlertTriangle, 
  Compass, 
  HelpCircle, 
  CheckCircle2, 
  Wifi, 
  WifiOff, 
  RefreshCw, 
  Clock, 
  ArrowUpRight, 
  Wallet 
} from 'lucide-react';
import { offlineFirstEngine, OfflineQueueItem } from '../../lib/offline-first';
import { OfflineIndicator } from '../offline/OfflineIndicator';
import { OfflineConflictResolver } from '../offline/OfflineConflictResolver';
import { automatedJourneyEngine } from '../../lib/onboarding/AutomatedJourneyEngine';

interface MobileDashboardProps {
  businessId?: string;
  onTriggerNotification?: (msg: string, type: 'success' | 'alert' | 'info') => void;
  onNavigateToTab?: (tab: string) => void;
}

export function MobileDashboard({ businessId = 'b-gugulethu-trader', onTriggerNotification, onNavigateToTab }: MobileDashboardProps) {
  // Global score & cache state
  const [score, setScore] = useState(55);
  const [weeklyChange, setWeeklyChange] = useState(15);
  const [sales, setSales] = useState<any[]>([]);
  const [pendingCount, setPendingCount] = useState(0);

  // Automated Journey states
  const [isJourneyRunning, setIsJourneyRunning] = useState(false);
  const [journeySteps, setJourneySteps] = useState<any[]>([]);
  const [currentActiveStep, setCurrentActiveStep] = useState<string | null>(null);
  const [showJourneyOverlay, setShowJourneyOverlay] = useState(false);

  // Manual Offline simulator state (for user testing)
  const [forceOffline, setForceOffline] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  // Input fields for quick action modal
  const [showModal, setShowModal] = useState<'order' | 'sale' | 'loan' | 'none'>('none');
  const [modalInput, setModalInput] = useState('');
  const [modalAmount, setModalAmount] = useState('250');
  const [modalQty, setModalQty] = useState('10');

  const handleStartAutomatedJourney = async () => {
    setIsJourneyRunning(true);
    setShowJourneyOverlay(true);
    setJourneySteps([]);
    setCurrentActiveStep(null);

    try {
      const result = await automatedJourneyEngine.runJourney(
        businessId,
        (stepId, status, data) => {
          setCurrentActiveStep(stepId);
          setJourneySteps(prev => {
            const copy = [...prev];
            const existingIdx = copy.findIndex(s => s.id === stepId);
            const stepDetail = {
              id: stepId,
              status,
              data,
              timestamp: new Date().toLocaleTimeString()
            };
            if (existingIdx >= 0) {
              copy[existingIdx] = stepDetail;
            } else {
              copy.push(stepDetail);
            }
            return copy;
          });
          
          if (status === 'completed' && stepId === '3_trust' && data?.score) {
            setScore(data.score);
            localStorage.setItem('smme411_trust_score', data.score.toString());
          }
        }
      );

      if (onTriggerNotification) {
        if (result.overallStatus === 'success') {
          onTriggerNotification("Automated Growth Journey completed successfully! Trust Score synced and Digital Certificate issued.", "success");
        } else {
          onTriggerNotification("Journey finished with some warnings.", "info");
        }
      }
    } catch (err: any) {
      if (onTriggerNotification) {
        onTriggerNotification(`Workflow Error: ${err?.message || err}`, "alert");
      }
    } finally {
      setIsJourneyRunning(false);
    }
  };

  useEffect(() => {
    const handleStatus = () => {
      if (forceOffline) {
        setIsOnline(false);
      } else {
        setIsOnline(navigator.onLine);
      }
    };

    window.addEventListener('online', handleStatus);
    window.addEventListener('offline', handleStatus);

    // Refresh score from memory
    const refreshApp = () => {
      try {
        const storedScore = localStorage.getItem('smme411_trust_score');
        if (storedScore) setScore(parseInt(storedScore));
        
        const queue = offlineFirstEngine.getQueue();
        setPendingCount(queue.filter(i => !i.synced && !itemFailed(i)).length);
      } catch {}
    };

    const itemFailed = (item: any) => item.failed || item.retries >= 5;

    refreshApp();
    window.addEventListener('offline_queue_updated', refreshApp);
    window.addEventListener('db_updated', refreshApp);

    return () => {
      window.removeEventListener('online', handleStatus);
      window.removeEventListener('offline', handleStatus);
      window.removeEventListener('offline_queue_updated', refreshApp);
      window.removeEventListener('db_updated', refreshApp);
    };
  }, [forceOffline]);

  const handleToggleOfflineSimulator = () => {
    const nextState = !forceOffline;
    setForceOffline(nextState);
    
    // Override navigator.onLine mock properties
    Object.defineProperty(navigator, 'onLine', {
      value: !nextState,
      configurable: true
    });

    window.dispatchEvent(new Event(nextState ? 'offline' : 'online'));

    if (onTriggerNotification) {
      onTriggerNotification(
        nextState 
          ? "Simulating Network Disconnect! All actions are safely saved in offline queue." 
          : "Network Restored. Switched automatically to automated syncing channels.", 
        nextState ? 'alert' : 'success'
      );
    }
  };

  const handleModalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (showModal === 'sale') {
      const amt = parseFloat(modalAmount) || 250;
      await offlineFirstEngine.queueAction('sale', {
        amount: amt,
        product: modalInput || 'Spaza Sale'
      });
      if (onTriggerNotification) {
        onTriggerNotification(`Logged sale of R ${amt}. Synced instantly if online.`, 'success');
      }
    } 
    else if (showModal === 'order') {
      const qty = parseInt(modalQty) || 10;
      const prod = modalInput || 'Maize Meal 10kg';
      await offlineFirstEngine.queueAction('order', {
        product: prod,
        qty: qty
      });
      if (onTriggerNotification) {
        onTriggerNotification(`Order queued for ${qty} packs of ${prod}.`, 'success');
      }
    }

    setShowModal('none');
    setModalInput('');
    setModalAmount('250');
    setModalQty('10');
  };

  return (
    <div className="max-w-md mx-auto bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl relative">
      {/* Offline Emulator Switcher */}
      <div className="bg-slate-950 p-3 border-b border-slate-850 flex items-center justify-between text-xs font-mono">
        <span className="text-slate-400 flex items-center gap-1.5">
          {navigator.onLine ? (
            <>
              <Wifi className="w-3.5 h-3.5 text-emerald-400" /> Web Online
            </>
          ) : (
            <>
              <WifiOff className="w-3.5 h-3.5 text-amber-500 animate-pulse" /> Offline Cache Active
            </>
          )}
        </span>
        <button
          onClick={handleToggleOfflineSimulator}
          className={`px-2.5 py-1 rounded text-[10px] font-bold ${
            forceOffline 
              ? 'bg-amber-900/40 text-amber-300 border border-amber-800/40' 
              : 'bg-slate-800 text-slate-350 hover:bg-slate-750'
          }`}
        >
          {forceOffline ? 'Disable Offline Simulator' : 'Force Offline Mode'}
        </button>
      </div>

      <div className="p-5 space-y-5">
        {/* Connection status card banner */}
        <OfflineIndicator />

        {/* Sync conflict resolution dashboard */}
        <OfflineConflictResolver />

        {/* Credibility score card */}
        <div className="bg-gradient-to-br from-indigo-900/60 to-slate-900 border border-indigo-950 p-5 rounded-2xl space-y-3 relative overflow-hidden">
          <div className="absolute right-4 top-4 bg-indigo-500/10 p-2.5 rounded-full border border-indigo-500/20">
            <Award className="w-6 h-6 text-indigo-400" />
          </div>
          
          <span className="text-[10px] uppercase tracking-widest font-mono text-indigo-300 font-bold block">Your Credibility Score</span>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-white">{score}</span>
            <span className="text-xs font-mono text-indigo-400">/ 100 [Gold Rank]</span>
          </div>
          
          <div className="flex items-center gap-1.5 text-xs text-emerald-400 font-mono">
            <Sparkles className="w-4 h-4 text-emerald-300" />
            <span>↑ +{weeklyChange} points this week</span>
          </div>
        </div>

        {/* Automated Onboarding Journey Card */}
        <div className="bg-slate-950 border border-slate-850 p-4 rounded-2xl space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-[10px] uppercase tracking-widest font-mono text-indigo-400 font-bold">Workflow Automation</span>
            <span className="text-[9px] bg-indigo-500/10 text-indigo-300 font-mono px-2 py-0.5 rounded-full border border-indigo-950">10 Core Steps</span>
          </div>
          <p className="text-xxs text-slate-400 leading-relaxed font-sans">
            Instantly execute the 10-step end-to-end automated growth pipeline for your business. Generates trust, certificates, compliance snapshots, and funding evaluations.
          </p>
          <button
            onClick={handleStartAutomatedJourney}
            disabled={isJourneyRunning}
            className={`w-full py-2.5 rounded-xl font-bold text-xs font-mono uppercase tracking-wider border transition-all flex items-center justify-center gap-2 ${
              isJourneyRunning
                ? 'bg-slate-900 text-slate-500 border-slate-850 cursor-not-allowed'
                : 'bg-indigo-600 hover:bg-indigo-500 text-white border-indigo-700 shadow-md transform hover:-translate-y-0.5 active:translate-y-0'
            }`}
          >
            {isJourneyRunning ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                Executing Pipeline...
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5 text-yellow-300" />
                1-Click Launch Journey ⚡
              </>
            )}
          </button>

          {/* Terminal Logs Overlay */}
          {showJourneyOverlay && (
            <div className="mt-3 border-t border-slate-850 pt-3 space-y-2.5">
              <div className="flex justify-between items-center text-[10px] font-mono">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <span className={`w-1.5 h-1.5 rounded-full bg-emerald-400 ${isJourneyRunning ? 'animate-ping' : ''}`} />
                  Automated Pipeline Stream
                </span>
                <button 
                  onClick={() => setShowJourneyOverlay(false)}
                  disabled={isJourneyRunning}
                  className="text-slate-500 hover:text-slate-300 disabled:opacity-50 text-[9px] uppercase font-bold"
                >
                  [Dismiss]
                </button>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 font-mono text-[10px] text-slate-350 max-h-[220px] overflow-y-auto space-y-2">
                {journeySteps.length === 0 && (
                  <div className="text-center text-slate-500 italic py-2">
                    Booting pipeline, establishing secure multi-tenant environment...
                  </div>
                )}
                {journeySteps.map((step) => {
                  const isCurrent = step.id === currentActiveStep;
                  const isCompleted = step.status === 'completed';
                  const isFailed = step.status === 'failed';
                  
                  // Label formatting
                  let textIcon = '⏳';
                  let textColor = 'text-slate-500';
                  if (isCurrent && step.status === 'running') {
                    textIcon = '⚡';
                    textColor = 'text-indigo-400 font-bold';
                  } else if (isCompleted) {
                    textIcon = '✅';
                    textColor = 'text-emerald-400';
                  } else if (isFailed) {
                    textIcon = '❌';
                    textColor = 'text-rose-400';
                  }

                  return (
                    <div key={step.id} className="space-y-1 border-b border-slate-850/30 pb-1.5 last:border-0 last:pb-0">
                      <div className="flex justify-between items-center text-[11px]">
                        <span className={`flex items-center gap-1.5 ${textColor}`}>
                          <span>{textIcon}</span>
                          <span className="capitalize">{step.id.split('_')[1]}</span>
                        </span>
                        <span className="text-[8px] text-slate-500">{step.timestamp}</span>
                      </div>
                      <div className="text-[9px] text-slate-400 leading-normal pl-4 font-sans">
                        {isCompleted && step.data ? (
                          <span>
                            Success: {JSON.stringify(step.data)}
                          </span>
                        ) : isFailed ? (
                          <span className="text-rose-350 font-mono">
                            Failed: {step.error || 'Check local compliance locks'}
                          </span>
                        ) : (
                          <span>Executing automated trade and compliance check...</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* WhatsApp-First touch buttons */}
        <div className="space-y-2">
          <h4 className="text-xs font-mono uppercase text-slate-500 tracking-wider">Quick WhatsApp Native Operations</h4>
          <div className="grid grid-cols-2 gap-2 font-semibold text-xs">
            {/* Order stock */}
            <button
              onClick={() => {
                setShowModal('order');
              }}
              className="p-4 bg-slate-950 border border-slate-850 hover:border-slate-800 active:bg-slate-900 text-slate-100 rounded-xl flex items-center justify-between text-left group transition-all"
            >
              <div className="space-y-0.5">
                <span className="text-[10px] text-indigo-400 uppercase font-mono block">Option 1</span>
                <span>📦 Order Stock</span>
              </div>
              <ArrowUpRight className="w-4 h-4 text-slate-500 group-hover:text-slate-300" />
            </button>

            {/* Log sales */}
            <button
              onClick={() => {
                setShowModal('sale');
              }}
              className="p-4 bg-slate-950 border border-slate-850 hover:border-slate-800 active:bg-slate-900 text-slate-100 rounded-xl flex items-center justify-between text-left group transition-all"
            >
              <div className="space-y-0.5">
                <span className="text-[10px] text-emerald-400 uppercase font-mono block">Option 2</span>
                <span>💰 Log Sales</span>
              </div>
              <ArrowUpRight className="w-4 h-4 text-slate-500 group-hover:text-slate-300" />
            </button>

            {/* Get loan */}
            <button
              onClick={() => {
                if (score >= 50 && onNavigateToTab) {
                  onNavigateToTab('funding');
                } else if (onTriggerNotification) {
                  onTriggerNotification("Score requires to be >= 50. Keep logging WhatsApp trades!", "alert");
                }
              }}
              className="p-4 bg-slate-950 border border-slate-850 hover:border-slate-800 active:bg-slate-900 text-slate-100 rounded-xl flex items-center justify-between text-left group transition-all"
            >
              <div className="space-y-0.5">
                <span className="text-[10px] text-amber-400 uppercase font-mono block">Option 3</span>
                <span>🏦 Get Loan</span>
              </div>
              <ArrowUpRight className="w-4 h-4 text-slate-500 group-hover:text-slate-300" />
            </button>

            {/* Help */}
            <button
              onClick={() => {
                if (onNavigateToTab) onNavigateToTab('whatsapp');
              }}
              className="p-4 bg-slate-950 border border-slate-850 hover:border-slate-800 active:bg-slate-900 text-slate-100 rounded-xl flex items-center justify-between text-left group transition-all"
            >
              <div className="space-y-0.5">
                <span className="text-[10px] text-slate-500 uppercase font-mono block">Option 4</span>
                <span>💬 WhatsApp Bot</span>
              </div>
              <ArrowUpRight className="w-4 h-4 text-slate-500 group-hover:text-slate-300" />
            </button>
          </div>
        </div>

        {/* Real-time Insights Warnings */}
        <div className="bg-slate-950 p-4 rounded-xl border border-slate-850 space-y-3">
          <h4 className="text-xs uppercase font-mono text-slate-500 tracking-wider">Automated Shop Alerts</h4>
          <div className="space-y-2 text-xs">
            <div className="flex gap-2.5 items-start p-2.5 bg-rose-950/20 border border-rose-900/35 text-rose-300 rounded-lg">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5 text-rose-400" />
              <p>⚠️ *Low Stock warning*: Maize meal (10kg) drops below safety limit of 10 packs.</p>
            </div>
            <div className="flex gap-2.5 items-start p-2.5 bg-emerald-950/20 border border-emerald-900/35 text-emerald-300 rounded-lg">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <p>🎯 *Score Goal achieved*: Earned +50 points this week via digital bookkeeping logs.</p>
            </div>
            <div className="flex gap-2.5 items-start p-2.5 bg-amber-950/20 border border-amber-900/35 text-amber-300 rounded-lg">
              <Wallet className="w-4 h-4 text-amber-400 shrink-0 mt-0.5 text-amber-400" />
              <p>💰 *Capital Credit access*: Up to R 25,000 commercial expansion credit unlocked.</p>
            </div>
          </div>
        </div>
      </div>

      {/* QUICK LOGGING MODALS (Interactive overlays styled smoothly) */}
      {showModal !== 'none' && (
        <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-6 z-40 animate-fade-in">
          <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl w-full space-y-4">
            <h5 className="font-bold text-slate-200 text-sm font-mono uppercase">
              {showModal === 'sale' ? '💰 Record Shop Cash Sale' : '📦 Order Wholesale Stock'}
            </h5>
            
            <form onSubmit={handleModalSubmit} className="space-y-3 font-mono text-xs text-slate-300">
              {showModal === 'sale' ? (
                <>
                  <div className="space-y-1">
                    <label className="text-slate-500">Sale Amount (South African Rands)</label>
                    <input 
                      type="number" 
                      value={modalAmount} 
                      onChange={(e) => setModalAmount(e.target.value)}
                      placeholder="150" 
                      className="w-full bg-slate-950 border border-slate-850 p-2 text-slate-200 rounded text-xs" 
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-slate-500">Item Sold / Customer Details</label>
                    <input 
                      type="text" 
                      value={modalInput} 
                      onChange={(e) => setModalInput(e.target.value)}
                      placeholder="Paraffin / Maize" 
                      className="w-full bg-slate-950 border border-slate-850 p-2 text-slate-200 rounded text-xs" 
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="space-y-1">
                    <label className="text-slate-500">Specify Product Category</label>
                    <input 
                      type="text" 
                      value={modalInput} 
                      onChange={(e) => setModalInput(e.target.value)}
                      placeholder="Selati White Sugar (5Kg)" 
                      className="w-full bg-slate-950 border border-slate-850 p-2 text-slate-200 rounded text-xs" 
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-slate-500">Order Quantity</label>
                    <input 
                      type="number" 
                      value={modalQty} 
                      onChange={(e) => setModalQty(e.target.value)}
                      placeholder="10" 
                      className="w-full bg-slate-950 border border-slate-850 p-2 text-slate-200 rounded text-xs" 
                    />
                  </div>
                </>
              )}

              <div className="flex items-center justify-end gap-2 pt-2 text-xs">
                <button
                  type="button"
                  onClick={() => setShowModal('none')}
                  className="px-3 py-1.5 text-slate-400 hover:text-slate-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-indigo-650 hover:bg-indigo-600 font-semibold text-white rounded"
                >
                  Log offline record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
