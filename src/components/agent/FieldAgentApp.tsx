// src/components/agent/FieldAgentApp.tsx
import React, { useState } from 'react';
import { 
  UserPlus, 
  Compass, 
  BookOpen, 
  AlertCircle, 
  CheckCircle2, 
  Navigation, 
  Send, 
  Smartphone,
  Download,
  RefreshCw,
  FileText,
  Fingerprint,
  Lock,
  Unlock,
  ShieldCheck
} from 'lucide-react';
import { offlineFirstEngine } from '../../lib/offline-first';
import { ShiftSummaryDashboard } from './ShiftSummaryDashboard';
import { InteractiveVisitsMap } from './InteractiveVisitsMap';
import { 
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';

export function FieldAgentApp({ onTriggerNotification }: { onTriggerNotification?: (msg: string, type: 'success' | 'info' | 'alert') => void }) {
  const [activeSegment, setActiveSegment] = useState<'visits' | 'onboard' | 'training'>('visits');
  
  // Dynamic offline synchronization state
  const [syncState, setSyncState] = useState<'synced' | 'pending' | 'error'>('synced');
  const [pendingCount, setPendingCount] = useState(0);

  // Biometric security simulation states
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isFingerprintScanning, setIsFingerprintScanning] = useState(false);
  const [biometricFeedback, setBiometricFeedback] = useState("Place registered finger on scanner to proceed");
  
  // Registration state
  const [ownerName, setOwnerName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [phone, setPhone] = useState('');
  const [area, setArea] = useState('Soweto');
  const [onboardSuccess, setOnboardSuccess] = useState(false);

  // Report generation state
  const [isGenerating, setIsGenerating] = useState(false);
  const [syncStep, setSyncStep] = useState<'idle' | 'extracting' | 'compiling' | 'signing'>('idle');
  
  // Track onboarding spazas in a local state list so we can compile a summary
  const [onboardedSpazas, setOnboardedSpazas] = useState<any[]>([
    { ownerName: "Lindiwe Dube", businessName: "Dube Grocery Mart", phone: "+27 82 234 5678", area: "Soweto", date: new Date(Date.now() - 3 * 3600000).toLocaleDateString(), status: "queued_sync" }
  ]);

  // Visited visits log
  const [visits, setVisits] = useState([
    { id: 1, name: "Thabo's Spaza & Paraffin", location: "Soweto Zone 3, House 492", distance: "0.4km away", status: "pending", recommendedStock: "Maize Meal 10kg, Cooking Oil 2L" },
    { id: 2, name: "Gugulethu Co-op Staples", location: "Ny 115, Gugulethu", distance: "1.2km away", status: "visited", recommendedStock: "Selati Sugar 5 horizontal packs" },
    { id: 3, name: "Sipho's Corner Stall", location: "Soweto Zone 4, House 102", distance: "1.8km away", status: "pending", recommendedStock: "Paraffin cans, Candles" },
    { id: 4, name: "Mam' Esther Spaza", location: "Soweto Zone 1, House 992", distance: "2.1km away", status: "pending", recommendedStock: "White Sugar, Fine Salt" }
  ]);

  // Weekly visit metrics and targets for the logged-in officer (Officer Gugulethu)
  const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const todayIndex = new Date().getDay();
  const todayDayName = daysOfWeek[todayIndex];

  const weeklyProgressData = [
    { day: 'Mon', target: 4, completed: 3 },
    { day: 'Tue', target: 5, completed: 5 },
    { day: 'Wed', target: 4, completed: 4 },
    { day: 'Thu', target: 5, completed: 2 },
    { day: 'Fri', target: 6, completed: 5 },
    { day: 'Sat', target: 4, completed: 3 },
    { day: 'Sun', target: 2, completed: 1 },
  ].map(item => {
    if (item.day === todayDayName) {
      return {
        ...item,
        completed: visits.filter(v => v.status === 'visited').length
      };
    }
    return item;
  });

  const totalWeeklyTarget = weeklyProgressData.reduce((acc, curr) => acc + curr.target, 0);
  const totalWeeklyCompleted = weeklyProgressData.reduce((acc, curr) => acc + curr.completed, 0);

  const checkSyncState = React.useCallback(() => {
    const queue = offlineFirstEngine.getQueue();
    const hasFailed = queue.some(item => item.failed);
    const hasPending = queue.some(item => !item.synced && !item.failed);
    
    if (hasFailed) {
      setSyncState('error');
    } else if (hasPending) {
      setSyncState('pending');
    } else {
      setSyncState('synced');
    }
    setPendingCount(queue.filter(item => !item.synced).length);
  }, []);

  React.useEffect(() => {
    checkSyncState();
    
    window.addEventListener('offline_queue_updated', checkSyncState);
    window.addEventListener('db_updated', checkSyncState);
    window.addEventListener('online', checkSyncState);
    window.addEventListener('offline', checkSyncState);
    
    return () => {
      window.removeEventListener('offline_queue_updated', checkSyncState);
      window.removeEventListener('db_updated', checkSyncState);
      window.removeEventListener('online', checkSyncState);
      window.removeEventListener('offline', checkSyncState);
    };
  }, [checkSyncState]);

  const handleBiometricAuth = () => {
    setIsFingerprintScanning(true);
    setBiometricFeedback("Scanning biometric print minutiae... 30%");
    
    setTimeout(() => {
      setBiometricFeedback("Cross-matching with cryptographic keyring... 75%");
      setTimeout(() => {
        setBiometricFeedback("Access granted! Officer Gugulethu identity verified... 100%");
        setTimeout(() => {
          setIsFingerprintScanning(false);
          setIsAuthenticated(true);
          if (onTriggerNotification) {
            onTriggerNotification("Biometric Identity Approved. Welcome, Officer!", "success");
          }
        }, 600);
      }, 700);
    }, 700);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ownerName || !businessName || !phone) {
      if (onTriggerNotification) {
        onTriggerNotification("Please fill in all spaza business fields", "alert");
      }
      return;
    }

    // Save offline using core engine
    await offlineFirstEngine.queueAction('score', {
      ownerName,
      businessName,
      phone,
      area,
      status: 'new_registration'
    });

    // Add to session list for report extraction
    const newOnboard = {
      ownerName,
      businessName,
      phone,
      area,
      date: new Date().toLocaleDateString(),
      status: "queued_sync"
    };
    setOnboardedSpazas(prev => [newOnboard, ...prev]);

    setOnboardSuccess(true);
    setOwnerName('');
    setBusinessName('');
    setPhone('');
    
    if (onTriggerNotification) {
      onTriggerNotification(`Offline record saved! Registration for ${businessName} will sync immediately once online.`, "success");
    }

    setTimeout(() => {
      setOnboardSuccess(false);
    }, 4000);
  };

  const handleToggleVisit = (id: number) => {
    setVisits(prev => prev.map(v => v.id === id ? { ...v, status: v.status === 'visited' ? 'pending' : 'visited' } : v));
    if (onTriggerNotification) {
      onTriggerNotification("Visit status updated", "info");
    }
  };

  const handleDownloadReport = () => {
    setIsGenerating(true);
    setSyncStep('extracting');
    
    // Simulate staggered offline sync compilation step progression with synchronization animation
    setTimeout(() => {
      setSyncStep('compiling');
      setTimeout(() => {
        setSyncStep('signing');
        setTimeout(() => {
          // compile final report content
          const dateStr = new Date().toLocaleDateString();
          const timeStr = new Date().toLocaleTimeString();
          const reportContent = `========================================================================\n` +
                                `                       TOWOWNSHIP TRADER OS REPORT                        \n` +
                                `                    SMME411 FIELD AMBASSADOR MANUAL RUN                  \n` +
                                `========================================================================\n` +
                                `Generated At  : ${dateStr} - ${timeStr}\n` +
                                `Operator Catch: Gugulethu & Soweto South Central Catchment (Zone 4)\n` +
                                `Database Sync : OFFLINE ENCRYPTED QUEUE STATUS\n` +
                                `Verification  : BOUNTY ELIGIBLE INTEGRITY LOG\n` +
                                `------------------------------------------------------------------------\n\n` +
                                `[1] DAILY VISITOR FIELD CHECK-INS\n` +
                                `------------------------------------------------------------------------\n` +
                                `Total Assigned Leads: ${visits.length}\n` +
                                `Completed/Visited   : ${visits.filter(v => v.status === 'visited').length}\n` +
                                `Pending/Remaining   : ${visits.filter(v => v.status === 'pending').length}\n\n` +
                                `VISIT STATUS DETAIL LOG:\n` +
                                visits.map((v, i) => {
                                  return `  Lead #${i+1}: ${v.name}\n` +
                                         `  Location: ${v.location}\n` +
                                         `  Distance: ${v.distance}\n` +
                                         `  Status  : ${v.status.toUpperCase() === 'VISITED' ? '✅ CHECKED OUT' : '⏳ PENDING VISIT'}\n` +
                                         `  Procurement Recommendation: ${v.recommendedStock}\n`;
                                }).join('\n------------------------------------------------------------------------\n') + '\n' +
                                `========================================================================\n\n` +
                                `[2] SPARK PROTOCOL RETAIL ONBOARDINGS\n` +
                                `------------------------------------------------------------------------\n` +
                                `Session Registered Retailers: ${onboardedSpazas.length}\n\n` +
                                `LIST OF NEWLY ONBOARDED HIGH-TRUST RETAIL SHOPS:\n` +
                                (onboardedSpazas.length > 0 
                                  ? onboardedSpazas.map((spaza, idx) => {
                                      return `  Registered Shop #${idx + 1}:\n` +
                                             `  Name      : ${spaza.businessName}\n` +
                                             `  Owner     : ${spaza.ownerName}\n` +
                                             `  Phone     : ${spaza.phone}\n` +
                                             `  Territory : ${spaza.area}\n` +
                                             `  Timestamp : ${spaza.date}\n` +
                                             `  Sync Queue: ${spaza.status === 'queued_sync' ? '🔒 SECURE OFFLINE QUEUE (AWAITING SATELLITE CELLULAR REROUTING)' : '✓ SYNCHRONIZED'}\n`;
                                    }).join('\n------------------------------------------------------------------------\n')
                                  : "  [No newly onboarded shops listed for this shift]") + '\n' +
                                `========================================================================\n\n` +
                                `[3] AMBASSADOR COMPENSATION BOUNTY SUMMARY\n` +
                                `------------------------------------------------------------------------\n` +
                                `Registered Spazas Pending Rewards: ${onboardedSpazas.filter(s => s.status === 'queued_sync').length}\n` +
                                `Pre-calculated Bounty Credit     : R${onboardedSpazas.length * 350}\n` +
                                `Recommended Procurement Pools     : Maize Meal Co-op Staples, Fine Salt, Sugars\n` +
                                `------------------------------------------------------------------------\n` +
                                `                      * SECURITY MANDATE WARNING *\n` +
                                `This report is confidential and intended solely for verification of SEFA / SEDA\n` +
                                `funding disbursement parameters. Do not disperse unredacted phone numbers publically.\n` +
                                `========================================================================\n`;

          const blob = new Blob([reportContent], { type: 'text/plain;charset=utf-8' });
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = `TS_Trader_Daily_Ambassador_Report_${new Date().toISOString().slice(0, 10)}.txt`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          URL.revokeObjectURL(url);
          
          setIsGenerating(false);
          setSyncStep('idle');
          if (onTriggerNotification) {
            onTriggerNotification("Territory report successfully generated & downloaded!", "success");
          }
        }, 1000);
      }, 1000);
    }, 1000);
  };

  if (!isAuthenticated) {
    return (
      <div className="field-agent-app bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl p-6">
        {/* Biometric Gate Header */}
        <div className="text-center py-6 space-y-3">
          <div className="inline-flex items-center justify-center bg-slate-950 border border-slate-800 rounded-2xl p-3 shadow-inner">
            <Lock className="w-8 h-8 text-emerald-400 animate-pulse" />
          </div>
          <div className="space-y-1">
            <h3 className="text-lg font-mono font-bold text-slate-100 uppercase tracking-wider">
              Secure Officer Gateway
            </h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              Township Trader OS Field Ambassador Node requires local identity validation to unlock regional database caching.
            </p>
          </div>
        </div>

        {/* Biometric Scanner Interactive Board */}
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 flex flex-col items-center justify-center space-y-6">
          <div className="relative flex items-center justify-center">
            {/* Concentric rotating border rings for scanning simulation */}
            <div className={`absolute w-28 h-28 rounded-full border-2 border-dashed ${
              isFingerprintScanning 
                ? 'border-emerald-400 animate-spin' 
                : 'border-slate-800'
            }`}></div>
            <div className={`absolute w-24 h-24 rounded-full border border-double ${
              isFingerprintScanning 
                ? 'border-emerald-500 animate-pulse' 
                : 'border-slate-850'
            }`}></div>
            <button
              onClick={handleBiometricAuth}
              disabled={isFingerprintScanning}
              className={`relative z-10 w-20 h-20 rounded-full flex items-center justify-center shadow-lg transition-all ${
                isFingerprintScanning 
                  ? 'bg-emerald-950 border-2 border-emerald-400 text-emerald-400 scale-95' 
                  : 'bg-slate-900 border border-slate-800 text-slate-350 hover:text-emerald-400 hover:border-emerald-500/50 hover:bg-slate-850 active:scale-95'
              }`}
            >
              <Fingerprint className={`w-10 h-10 ${isFingerprintScanning ? 'animate-pulse' : ''}`} />
            </button>
          </div>

          <div className="text-center space-y-2">
            <p className={`text-xs font-mono min-h-[2.5rem] flex items-center justify-center px-4 ${
              isFingerprintScanning ? 'text-emerald-400 font-bold animate-pulse' : 'text-slate-400'
            }`}>
              {biometricFeedback}
            </p>
            {!isFingerprintScanning && (
              <button
                onClick={handleBiometricAuth}
                className="px-4 py-2 bg-emerald-600/10 hover:bg-emerald-600/20 border border-emerald-500/20 hover:border-emerald-500/50 text-emerald-300 font-mono text-[11px] rounded-lg transition-colors"
              >
                Authenticate with Fingerprint
              </button>
            )}
          </div>
        </div>

        {/* Footer info lock lines to look clean and professional */}
        <div className="mt-6 flex items-center justify-between text-[11px] text-slate-500 font-mono">
          <span className="flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            Biometric Enclave Active
          </span>
          <span>Bounty ID: 411-AMB</span>
        </div>
      </div>
    );
  }

  return (
    <div className="field-agent-app bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl">
      {/* Header */}
      <div className="bg-gradient-to-r from-emerald-600 to-teal-700 p-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase font-mono tracking-widest text-emerald-100 bg-emerald-800/50 px-2 py-1 rounded">
                Field Officer Mode
              </span>
              {/* Option to re-lock terminal for simple testing */}
              <button
                onClick={() => {
                  setIsAuthenticated(false);
                  setBiometricFeedback("Place registered finger on scanner to proceed");
                  if (onTriggerNotification) {
                    onTriggerNotification("Terminal locked successfully.", "info");
                  }
                }}
                title="Lock Terminal"
                className="text-emerald-200 hover:text-white transition-colors"
              >
                <Lock className="w-3.5 h-3.5" />
              </button>
            </div>
            <h3 className="text-xl font-bold text-white mt-1">Ambassador Territory Hub</h3>
          </div>
          
          <div className="flex items-center gap-2">
            {/* Sync State Indicator Pill */}
            <div 
              onClick={async () => {
                if (onTriggerNotification) {
                  onTriggerNotification("Manually triggering high-priority offline sync...", "info");
                }
                const res = await offlineFirstEngine.syncNow();
                checkSyncState();
                if (onTriggerNotification) {
                  if (res.syncedCount > 0) {
                    onTriggerNotification(`Successfully synced ${res.syncedCount} queued registration(s)!`, "success");
                  } else {
                    onTriggerNotification("Offline queue remains unchanged or already synced.", "info");
                  }
                }
              }}
              title="Click to force sync now"
              className="group flex items-center gap-1.5 px-2.5 py-1 bg-slate-950 border border-slate-800 rounded-full cursor-pointer select-none hover:bg-slate-900 transition-colors"
            >
              <span className={`w-2 h-2 rounded-full relative shrink-0 ${
                syncState === 'synced' ? 'bg-emerald-400' :
                syncState === 'pending' ? 'bg-amber-400 animate-pulse' :
                'bg-rose-500'
              }`}>
                {syncState !== 'synced' && (
                  <span className={`absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping ${
                    syncState === 'pending' ? 'bg-amber-400' : 'bg-rose-500'
                  }`}></span>
                )}
              </span>
              <span className={`text-[10px] font-mono tracking-tight capitalize ${
                syncState === 'synced' ? 'text-emerald-300' :
                syncState === 'pending' ? 'text-amber-300 font-bold' :
                'text-rose-300 font-bold'
              }`}>
                {syncState === 'synced' ? 'Synced' :
                 syncState === 'pending' ? `Pending (${pendingCount})` :
                 'Sync Error'}
              </span>
              <RefreshCw className="w-2.5 h-2.5 text-slate-400 group-hover:rotate-180 transition-transform duration-500" />
            </div>

            <Smartphone className="w-8 h-8 text-emerald-200 shrink-0" />
          </div>
        </div>
        <p className="text-xs text-emerald-100 mt-2">
          Gugulethu & Soweto South Central Catchment (Zone 4)
        </p>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-3 border-b border-slate-800 bg-slate-900/60 font-mono text-xs">
        <button
          onClick={() => setActiveSegment('visits')}
          className={`py-4 text-center border-b-2 flex items-center justify-center gap-2 ${
            activeSegment === 'visits' ? 'border-emerald-500 text-emerald-400 font-bold bg-slate-950/20' : 'border-transparent text-slate-400 hover:text-slate-300'
          }`}
        >
          <Compass className="w-3.5 h-3.5" />
          Visits ({visits.filter(v => v.status === 'pending').length})
        </button>
        <button
          onClick={() => setActiveSegment('onboard')}
          className={`py-4 text-center border-b-2 flex items-center justify-center gap-2 ${
            activeSegment === 'onboard' ? 'border-emerald-500 text-emerald-400 font-bold bg-slate-950/20' : 'border-transparent text-slate-400 hover:text-slate-300'
          }`}
        >
          <UserPlus className="w-3.5 h-3.5" />
          Onboard Spaza
        </button>
        <button
          onClick={() => setActiveSegment('training')}
          className={`py-4 text-center border-b-2 flex items-center justify-center gap-2 ${
            activeSegment === 'training' ? 'border-emerald-500 text-emerald-400 font-bold bg-slate-950/20' : 'border-transparent text-slate-400 hover:text-slate-300'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          Training
        </button>
      </div>

      <div className="p-6">
        {/* Territory Visits */}
        {activeSegment === 'visits' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-slate-400 font-mono">
              <span>🎯 Target Visits Today</span>
              <span>Online Map Synchronization ready</span>
            </div>

            {/* Visual Visit Progress Chart (using Recharts) */}
            <div className="bg-slate-950 border border-slate-800 p-4 rounded-2xl space-y-3">
              <div className="flex justify-between items-center">
                <div>
                  <h4 className="text-xs font-mono font-semibold text-slate-200 uppercase tracking-wider">
                    Officer Gugulethu - Performance Analytics
                  </h4>
                  <p className="text-[10px] text-slate-400 font-mono">
                    Weekly Visit Targets vs. Real-Time Completed Progress
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-[10px] uppercase font-mono tracking-widest text-emerald-400 bg-emerald-950/40 border border-emerald-900/50 px-2 py-0.5 rounded">
                    {Math.round((totalWeeklyCompleted / totalWeeklyTarget) * 100)}% Target Met
                  </span>
                </div>
              </div>

              {/* Chart visualization */}
              <div className="w-full h-44 -ml-4">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={weeklyProgressData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorCompleted" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0.0}/>
                      </linearGradient>
                      <linearGradient id="colorTarget" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#64748b" stopOpacity={0.15}/>
                        <stop offset="95%" stopColor="#64748b" stopOpacity={0.0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.4} vertical={false} />
                    <XAxis dataKey="day" stroke="#64748b" fontSize={9} tickLine={false} axisLine={false} />
                    <YAxis stroke="#64748b" fontSize={9} tickLine={false} axisLine={false} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#090d16', border: '1px solid #1e293b', borderRadius: '8px' }}
                      labelStyle={{ color: '#94a3b8', fontFamily: 'monospace', fontSize: '10px' }}
                      itemStyle={{ color: '#f8fafc', fontSize: '10px', padding: '1px 0' }}
                    />
                    <Area type="monotone" name="Completed" dataKey="completed" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorCompleted)" />
                    <Area type="monotone" name="Weekly Target" dataKey="target" stroke="#64748b" strokeWidth={1} strokeDasharray="3 3" fillOpacity={1} fill="url(#colorTarget)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <div className="flex justify-between items-center text-[10px] font-mono text-slate-500 pt-1 border-t border-slate-900">
                <span>Completed: <strong className="text-emerald-400">{totalWeeklyCompleted}</strong> visits</span>
                <span>Weekly Target: <strong className="text-slate-300">{totalWeeklyTarget}</strong> visits</span>
              </div>
            </div>

            {/* Daily Shift Summary D3 Dashboard Component */}
            <ShiftSummaryDashboard 
              visits={visits} 
              onboardedSpazas={onboardedSpazas} 
            />

            {/* Interactive GPS/GIS Spaza Map HUD */}
            <InteractiveVisitsMap 
              visits={visits} 
              onToggleVisit={handleToggleVisit} 
            />

            <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
              {visits.map(v => (
                <div key={v.id} className="bg-slate-950 border border-slate-800 p-4 rounded-xl flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-full ${v.status === 'visited' ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
                      <h4 className="font-semibold text-sm text-slate-200">{v.name}</h4>
                    </div>
                    <p className="text-xs text-slate-400 flex items-center gap-1">
                      <Navigation className="w-3 h-3 text-emerald-400 inline" />
                      {v.location} ({v.distance})
                    </p>
                    <p className="text-[11px] font-mono text-indigo-400 bg-indigo-950/30 border border-indigo-900/50 px-2 py-0.5 rounded-md inline-block mt-1">
                      📦 Pool recommendation: {v.recommendedStock}
                    </p>
                  </div>
                  <button
                    onClick={() => handleToggleVisit(v.id)}
                    className={`px-3 py-1.5 text-xs font-mono rounded ${
                      v.status === 'visited' 
                        ? 'bg-slate-800 text-slate-400 hover:bg-slate-700' 
                        : 'bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 text-emerald-300'
                    }`}
                  >
                    {v.status === 'visited' ? 'Undo Check' : 'Check Visit'}
                  </button>
                </div>
              ))}
            </div>

            {/* Daily Report Generator Card */}
            <div className="mt-6 border-t border-slate-800 pt-6">
              <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-5 space-y-4">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <h4 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
                       <FileText className="w-4 h-4 text-emerald-400" />
                      Daily Ambassador Shift Report
                    </h4>
                    <p className="text-xs text-slate-400">
                      Generate and fetch encrypted compliance manifest of your territory visits and new shop registrations.
                    </p>
                  </div>
                  <span className="text-[10px] bg-slate-900 border border-slate-800 text-slate-400 font-mono px-2 py-0.5 rounded">
                     Offline Sync Enabled
                  </span>
                </div>

                {/* Progress Indicators/Stats inside Report section */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-center text-xs font-mono">
                  <div className="bg-slate-900/60 p-2.5 rounded-lg border border-slate-900">
                    <span className="text-slate-500 block text-[10px] uppercase">Visits Completed</span>
                    <span className="text-emerald-400 font-bold font-sans text-base">
                      {visits.filter(v => v.status === 'visited').length} / {visits.length}
                    </span>
                  </div>
                  <div className="bg-slate-900/60 p-2.5 rounded-lg border border-slate-900">
                    <span className="text-slate-500 block text-[10px] uppercase">New Onboardings</span>
                    <span className="text-emerald-400 font-bold font-sans text-base">
                      {onboardedSpazas.length}
                    </span>
                  </div>
                  <div className="bg-slate-900/60 p-2.5 rounded-lg border border-slate-900 col-span-2 sm:col-span-1">
                    <span className="text-slate-500 block text-[10px] uppercase">Ref Bounty Est.</span>
                    <span className="text-teal-400 font-bold font-sans text-base">
                      R {onboardedSpazas.length * 350}
                    </span>
                  </div>
                </div>

                {/* Generating/Synchronizing Interactive Loading State */}
                {isGenerating && (
                  <div className="bg-emerald-950/20 border border-emerald-900/50 p-4 rounded-xl space-y-3 animate-pulse">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="text-emerald-400 flex items-center gap-2 font-bold select-none">
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        {syncStep === 'extracting' && 'Extracting secure database records...'}
                        {syncStep === 'compiling' && 'Compiling cryptographic daily summary...'}
                        {syncStep === 'signing' && 'Signing compliance report card...'}
                      </span>
                      <span className="text-emerald-400 text-[10px] font-bold">
                        {syncStep === 'extracting' && '30%'}
                        {syncStep === 'compiling' && '65%'}
                        {syncStep === 'signing' && '95%'}
                      </span>
                    </div>
                    {/* Simulated Loading Bar */}
                    <div className="w-full bg-slate-950 rounded-full h-1.5 overflow-hidden">
                      <div 
                        className="bg-emerald-500 h-1.5 rounded-full transition-all duration-700 ease-out"
                        style={{ 
                          width: syncStep === 'extracting' ? '30%' : syncStep === 'compiling' ? '65%' : syncStep === 'signing' ? '95%' : '0%' 
                        }}
                      ></div>
                    </div>
                  </div>
                )}

                {/* Button Action */}
                {!isGenerating && (
                  <button
                    onClick={handleDownloadReport}
                    className="w-full py-3 bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-slate-700 transition-colors text-slate-200 hover:text-emerald-300 font-semibold text-xs font-mono rounded-xl flex items-center justify-center gap-2 shadow-sm"
                  >
                    <Download className="w-4 h-4 text-emerald-400" />
                    Compile & Download Summary Manifest
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Onboarding Form */}
        {activeSegment === 'onboard' && (
          <div className="space-y-4">
            <h4 className="text-sm font-semibold text-slate-200">Register New High-Trust Retail Spaza Shop</h4>
            <p className="text-xs text-slate-400">
              No internet connection required. Registration uses the local sandbox queue and auto-synchronizes over-the-air once cellular range is detected.
            </p>

            {onboardSuccess && (
              <div className="p-3 bg-emerald-950/30 border border-emerald-800/50 rounded-xl flex items-center gap-2 text-emerald-300 text-xs">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                Spaza logged offline successfully! Synced pending verification.
              </div>
            )}

            <form onSubmit={handleRegister} className="space-y-4 text-xs font-mono">
              <div className="space-y-1">
                <label className="text-slate-400 block">Owner Full Name</label>
                <input
                  type="text"
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  placeholder="Thabo Lethebe"
                  className="w-full bg-slate-950 border border-slate-850 p-2.5 rounded-lg text-slate-200 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-slate-400 block">Business Trade Name</label>
                <input
                  type="text"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="Soweto Central Staples"
                  className="w-full bg-slate-950 border border-slate-850 p-2.5 rounded-lg text-slate-200 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-slate-400 block">WhatsApp Phone Number</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+27 76 888 3000"
                  className="w-full bg-slate-950 border border-slate-850 p-2.5 rounded-lg text-slate-200 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-slate-400 block">Territory Area</label>
                  <select
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-850 p-2.5 rounded-lg text-slate-200 focus:border-emerald-500 focus:outline-none"
                  >
                    <option>Soweto</option>
                    <option>Gugulethu</option>
                    <option>Khayelitsha</option>
                    <option>Tembisa</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-slate-400 block">Estimated Sales / Month</label>
                  <select className="w-full bg-slate-950 border border-slate-850 p-2.5 rounded-lg text-slate-200 focus:border-emerald-500 focus:outline-none">
                    <option>R 0 - Profit Starters</option>
                    <option>R 5,000 - R 15,000</option>
                    <option>R 15,000 - R 50,000</option>
                    <option>R 50,000+</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 transition-colors text-white font-semibold rounded-lg flex items-center justify-center gap-2 mt-4"
              >
                <Send className="w-4 h-4" />
                Queue Onboard Record
              </button>
            </form>
          </div>
        )}

        {/* Training courses downloads guide */}
        {activeSegment === 'training' && (
          <div className="space-y-4">
            <h4 className="text-sm font-semibold text-slate-200">Zone Ambassador Training Center</h4>
            <p className="text-xs text-slate-400">
              Download materials to present to Spaza Shop owners as reference booklets. Helps explain procurement pooling.
            </p>

            <div className="space-y-2 font-mono text-xs text-slate-350">
              <a href="#" className="p-3 bg-slate-950 border border-slate-850 rounded-lg flex items-center justify-between hover:bg-slate-900 transition-colors">
                <span>📄 How to onboard Spazas</span>
                <span className="text-xs text-emerald-400 font-semibold">[Download PDF]</span>
              </a>
              <a href="#" className="p-3 bg-slate-950 border border-slate-850 rounded-lg flex items-center justify-between hover:bg-slate-900 transition-colors">
                <span>📄 Explaining the Trust Score rules</span>
                <span className="text-xs text-emerald-400 font-semibold">[Download PDF]</span>
              </a>
              <a href="#" className="p-3 bg-slate-950 border border-slate-850 rounded-lg flex items-center justify-between hover:bg-slate-900 transition-colors">
                <span>📄 DFI funding application guidelines</span>
                <span className="text-xs text-emerald-400 font-semibold">[Download PDF]</span>
              </a>
            </div>

            <div className="p-3 bg-indigo-950/20 border border-indigo-900/40 rounded-xl flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
              <p className="text-[11px] text-indigo-300">
                ⭐ *Ambassador Earn Tip*: Every time a spaza shop you register records at least 5 WhatsApp sales in a row, you receive R350 SEFA integration referral bounty automatically.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
