// src/components/agent/SyncConflictResolver.tsx
import React, { useState, useEffect } from 'react';
import { 
  AlertTriangle, 
  GitMerge, 
  Trash2, 
  Check, 
  ArrowRight, 
  RefreshCw, 
  ShieldAlert, 
  Copy, 
  Sparkles, 
  Clock, 
  MapPin, 
  Phone, 
  Store, 
  User, 
  CheckCircle2, 
  Layers,
  ChevronDown,
  ChevronUp,
  Sliders,
  HelpCircle,
  FileCheck
} from 'lucide-react';
import { offlineFirstEngine, OfflineQueueItem, OfflineConflict } from '../../lib/offline-first';

export interface SyncConflictItem {
  id: string;
  type: 'DUPLICATE_PHONE' | 'DUPLICATE_NAME' | 'VERSION_DIVERGENCE' | 'GEO_MISMATCH';
  severity: 'HIGH' | 'MEDIUM';
  title: string;
  description: string;
  detectedAt: string;
  recordA: {
    id: string;
    source: 'Local Device Queue' | 'Existing Database' | 'Earlier Patrol Draft';
    timestamp: string;
    businessName: string;
    ownerName: string;
    phone: string;
    area: string;
    gpsCoordinates?: string;
    category?: string;
    notes?: string;
    nfcBadge?: string;
  };
  recordB: {
    id: string;
    source: 'Incoming Field Submission' | 'Server Reconciled' | 'Recent Offline Scan';
    timestamp: string;
    businessName: string;
    ownerName: string;
    phone: string;
    area: string;
    gpsCoordinates?: string;
    category?: string;
    notes?: string;
    nfcBadge?: string;
  };
}

interface SyncConflictResolverProps {
  onConflictsResolved?: () => void;
  onTriggerNotification?: (msg: string, type: 'info' | 'success' | 'alert') => void;
  onForceSync?: () => void;
}

export function SyncConflictResolver({
  onConflictsResolved,
  onTriggerNotification,
  onForceSync
}: SyncConflictResolverProps) {
  const [conflicts, setConflicts] = useState<SyncConflictItem[]>([]);
  const [activeConflictId, setActiveConflictId] = useState<string | null>(null);
  const [isResolving, setIsResolving] = useState<boolean>(false);
  const [customMergeValues, setCustomMergeValues] = useState<Record<string, any>>({});

  // Scan local queue and conflicts registry
  const detectConflicts = () => {
    try {
      const queue = offlineFirstEngine.getQueue();
      const detected: SyncConflictItem[] = [];

      // 1. Check for duplicate phone numbers in queue
      const phoneMap = new Map<string, OfflineQueueItem[]>();
      queue.forEach(item => {
        const phone = item.data?.phone?.replace(/\s+/g, '');
        if (phone && phone.length >= 8) {
          const list = phoneMap.get(phone) || [];
          list.push(item);
          phoneMap.set(phone, list);
        }
      });

      phoneMap.forEach((items, phone) => {
        if (items.length > 1) {
          const itemA = items[0];
          const itemB = items[1];
          detected.push({
            id: `conf-phone-${itemA.id}-${itemB.id}`,
            type: 'DUPLICATE_PHONE',
            severity: 'HIGH',
            title: `Duplicate Phone Number Detected (${phone})`,
            description: `Two offline registration attempts share mobile number ${phone} with divergent trader credentials.`,
            detectedAt: itemB.timestamp || new Date().toISOString(),
            recordA: {
              id: itemA.id,
              source: 'Local Device Queue',
              timestamp: itemA.timestamp,
              businessName: itemA.data?.businessName || 'Spaza Merchant A',
              ownerName: itemA.data?.ownerName || 'Unknown Owner',
              phone: itemA.data?.phone || phone,
              area: itemA.data?.area || 'Soweto Zone 4',
              gpsCoordinates: itemA.data?.gpsCoordinates || '-26.248501, 27.854012',
              category: itemA.data?.category || 'Spaza & General Dealer',
              notes: itemA.data?.contactNotes || itemA.data?.businessDescription || 'Initial offline onboarding record',
              nfcBadge: itemA.data?.nfcBadge || 'RSA-AMB-411-GUGULETHU'
            },
            recordB: {
              id: itemB.id,
              source: 'Incoming Field Submission',
              timestamp: itemB.timestamp,
              businessName: itemB.data?.businessName || 'Spaza Merchant B',
              ownerName: itemB.data?.ownerName || 'Unknown Owner',
              phone: itemB.data?.phone || phone,
              area: itemB.data?.area || 'Soweto Zone 4',
              gpsCoordinates: itemB.data?.gpsCoordinates || '-26.249210, 27.853980',
              category: itemB.data?.category || 'Spaza & Retail',
              notes: itemB.data?.contactNotes || itemB.data?.businessDescription || 'Updated field scan record',
              nfcBadge: itemB.data?.nfcBadge || 'RSA-AMB-411-GUGULETHU'
            }
          });
        }
      });

      // 2. Check for duplicate business names in queue
      const nameMap = new Map<string, OfflineQueueItem[]>();
      queue.forEach(item => {
        const name = item.data?.businessName?.trim().toLowerCase();
        if (name && name.length >= 3) {
          const list = nameMap.get(name) || [];
          list.push(item);
          nameMap.set(name, list);
        }
      });

      nameMap.forEach((items, name) => {
        if (items.length > 1 && !detected.some(d => d.recordA.id === items[0].id && d.recordB.id === items[1].id)) {
          const itemA = items[0];
          const itemB = items[1];
          detected.push({
            id: `conf-name-${itemA.id}-${itemB.id}`,
            type: 'DUPLICATE_NAME',
            severity: 'MEDIUM',
            title: `Matching Business Name (${items[0].data?.businessName})`,
            description: `Multiple queue records identify '${items[0].data?.businessName}' with different contact numbers or timestamps.`,
            detectedAt: itemB.timestamp || new Date().toISOString(),
            recordA: {
              id: itemA.id,
              source: 'Earlier Patrol Draft',
              timestamp: itemA.timestamp,
              businessName: itemA.data?.businessName,
              ownerName: itemA.data?.ownerName,
              phone: itemA.data?.phone,
              area: itemA.data?.area || 'Soweto',
              gpsCoordinates: itemA.data?.gpsCoordinates,
              category: itemA.data?.category,
              notes: itemA.data?.contactNotes || itemA.data?.businessDescription
            },
            recordB: {
              id: itemB.id,
              source: 'Incoming Field Submission',
              timestamp: itemB.timestamp,
              businessName: itemB.data?.businessName,
              ownerName: itemB.data?.ownerName,
              phone: itemB.data?.phone,
              area: itemB.data?.area || 'Soweto',
              gpsCoordinates: itemB.data?.gpsCoordinates,
              category: itemB.data?.category,
              notes: itemB.data?.contactNotes || itemB.data?.businessDescription
            }
          });
        }
      });

      // 3. Check engine conflicts registry
      const engineConflicts = offlineFirstEngine.getConflicts();
      engineConflicts.filter(c => !c.resolved).forEach(c => {
        detected.push({
          id: c.id,
          type: 'VERSION_DIVERGENCE',
          severity: 'HIGH',
          title: `Server Ledger Divergence: ${c.localData?.businessName || c.localData?.product || 'Queue Record'}`,
          description: `Server copy was modified by Central Dispatch while offline device held un-synced edits.`,
          detectedAt: c.timestamp,
          recordA: {
            id: `local-${c.id}`,
            source: 'Local Device Queue',
            timestamp: c.timestamp,
            businessName: c.localData?.businessName || c.localData?.product || 'Local Version',
            ownerName: c.localData?.ownerName || 'Local Agent Edit',
            phone: c.localData?.phone || '082 123 4567',
            area: c.localData?.area || 'Soweto Central',
            gpsCoordinates: c.localData?.gpsCoordinates || '-26.2485, 27.8540',
            notes: c.localData?.notes || 'Local draft entries'
          },
          recordB: {
            id: `server-${c.id}`,
            source: 'Server Reconciled',
            timestamp: new Date().toISOString(),
            businessName: c.serverData?.businessName || c.serverData?.product || 'Server Master Record',
            ownerName: c.serverData?.ownerName || 'Central HQ Dispatcher',
            phone: c.serverData?.phone || '082 999 8888',
            area: c.serverData?.area || 'Soweto Central',
            gpsCoordinates: c.serverData?.gpsCoordinates || '-26.2489, 27.8545',
            notes: c.serverData?.notes || 'Server centralized update'
          }
        });
      });

      setConflicts(detected);
      if (detected.length > 0 && !activeConflictId) {
        setActiveConflictId(detected[0].id);
        initializeCustomMerge(detected[0]);
      }
    } catch (e) {
      console.warn('Error detecting sync conflicts:', e);
    }
  };

  const initializeCustomMerge = (conflict: SyncConflictItem) => {
    setCustomMergeValues({
      businessName: conflict.recordB.businessName || conflict.recordA.businessName,
      ownerName: conflict.recordB.ownerName || conflict.recordA.ownerName,
      phone: conflict.recordB.phone || conflict.recordA.phone,
      area: conflict.recordB.area || conflict.recordA.area,
      gpsCoordinates: conflict.recordB.gpsCoordinates || conflict.recordA.gpsCoordinates,
      category: conflict.recordB.category || conflict.recordA.category,
      notes: `${conflict.recordA.notes || ''} [Merged]: ${conflict.recordB.notes || ''}`.trim()
    });
  };

  useEffect(() => {
    detectConflicts();
    window.addEventListener('offline_queue_updated', detectConflicts);
    window.addEventListener('offline_conflicts_updated', detectConflicts);
    return () => {
      window.removeEventListener('offline_queue_updated', detectConflicts);
      window.removeEventListener('offline_conflicts_updated', detectConflicts);
    };
  }, []);

  const handleSelectConflict = (conflict: SyncConflictItem) => {
    setActiveConflictId(conflict.id);
    initializeCustomMerge(conflict);
  };

  // 1. Resolve by keeping Record A
  const handleKeepRecordA = (conflict: SyncConflictItem) => {
    setIsResolving(true);
    setTimeout(() => {
      // Remove record B from queue
      if (conflict.recordB.id.startsWith('off-')) {
        offlineFirstEngine.removeQueueItem(conflict.recordB.id);
      }
      // If it's an engine conflict, resolve it
      if (conflict.id.startsWith('conf-')) {
        offlineFirstEngine.resolveConflict(conflict.id, 'local');
      }

      setConflicts(prev => prev.filter(c => c.id !== conflict.id));
      setActiveConflictId(null);
      setIsResolving(false);

      if (onTriggerNotification) {
        onTriggerNotification(`Conflict resolved! Retained Record A (${conflict.recordA.businessName}) and dismissed duplicate.`, 'success');
      }
      if (onConflictsResolved) onConflictsResolved();
    }, 400);
  };

  // 2. Resolve by keeping Record B (Latest)
  const handleKeepRecordB = (conflict: SyncConflictItem) => {
    setIsResolving(true);
    setTimeout(() => {
      // Remove record A from queue
      if (conflict.recordA.id.startsWith('off-')) {
        offlineFirstEngine.removeQueueItem(conflict.recordA.id);
      }
      // If it's an engine conflict, resolve it
      if (conflict.id.startsWith('conf-')) {
        offlineFirstEngine.resolveConflict(conflict.id, 'server');
      }

      setConflicts(prev => prev.filter(c => c.id !== conflict.id));
      setActiveConflictId(null);
      setIsResolving(false);

      if (onTriggerNotification) {
        onTriggerNotification(`Conflict resolved! Updated with latest Record B (${conflict.recordB.businessName}).`, 'success');
      }
      if (onConflictsResolved) onConflictsResolved();
    }, 400);
  };

  // 3. Resolve by Merging custom attributes
  const handleMergeRecords = (conflict: SyncConflictItem) => {
    setIsResolving(true);
    setTimeout(() => {
      // Update record A with merged values
      if (conflict.recordA.id.startsWith('off-')) {
        offlineFirstEngine.updateQueueItem(conflict.recordA.id, {
          businessName: customMergeValues.businessName,
          ownerName: customMergeValues.ownerName,
          phone: customMergeValues.phone,
          area: customMergeValues.area,
          gpsCoordinates: customMergeValues.gpsCoordinates,
          category: customMergeValues.category,
          contactNotes: customMergeValues.notes,
          conflictResolved: true,
          mergedAt: new Date().toISOString()
        });
      }

      // Remove the duplicate record B
      if (conflict.recordB.id.startsWith('off-')) {
        offlineFirstEngine.removeQueueItem(conflict.recordB.id);
      }

      // If it's an engine conflict, resolve as merged
      if (conflict.id.startsWith('conf-')) {
        offlineFirstEngine.resolveConflict(conflict.id, 'merge', customMergeValues);
      }

      setConflicts(prev => prev.filter(c => c.id !== conflict.id));
      setActiveConflictId(null);
      setIsResolving(false);

      if (onTriggerNotification) {
        onTriggerNotification(`Successfully merged fields into a unified verified record for ${customMergeValues.businessName}!`, 'success');
      }
      if (onConflictsResolved) onConflictsResolved();
    }, 500);
  };

  // 4. Dismiss conflict without merging
  const handleDismissConflict = (conflict: SyncConflictItem) => {
    setConflicts(prev => prev.filter(c => c.id !== conflict.id));
    setActiveConflictId(null);
    if (onTriggerNotification) {
      onTriggerNotification(`Conflict alert dismissed. Queue records remain unaltered.`, 'info');
    }
  };

  // Helper to trigger a realistic simulated conflict for agent testing
  const handleSimulateConflict = () => {
    // 1. Enqueue two slightly divergent records with same phone
    const testPhone = `082 ${Math.floor(100 + Math.random() * 900)} ${Math.floor(1000 + Math.random() * 9000)}`;
    offlineFirstEngine.queueAction('sale', {
      businessName: 'Mama Thabo Super Spaza',
      ownerName: 'Thabo Ndlovu',
      phone: testPhone,
      area: 'Soweto Zone 4',
      businessDescription: 'Bulk cold drinks, maize meal & prepaid electricity tokens',
      gpsCoordinates: '-26.248501, 27.854012',
      category: 'General Dealer Spaza'
    });

    setTimeout(() => {
      offlineFirstEngine.queueAction('sale', {
        businessName: 'Mama Thabo Fresh Corner Store',
        ownerName: 'Thabo S. Ndlovu',
        phone: testPhone,
        area: 'Soweto Zone 4 Hub',
        businessDescription: 'Wholesale maize, baked goods and Kazang merchant voucher terminal',
        gpsCoordinates: '-26.249110, 27.853900',
        category: 'Spaza & Kazang Hub'
      });
      detectConflicts();
      if (onTriggerNotification) {
        onTriggerNotification('Simulated duplicate offline queue records generated for conflict resolution test!', 'alert');
      }
    }, 200);
  };

  const activeConflict = conflicts.find(c => c.id === activeConflictId) || conflicts[0];

  return (
    <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-5 font-mono shadow-2xl relative overflow-hidden">
      
      {/* Background ambient accent */}
      <div className="absolute top-0 right-0 w-80 h-80 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />

      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4 relative z-10">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-amber-500/10 border border-amber-500/30 rounded-xl text-amber-400">
            <GitMerge className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-extrabold text-white uppercase tracking-wider">
                Sync Conflict & Duplicate Resolver
              </h3>
              <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                conflicts.length > 0 
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 animate-pulse' 
                  : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
              }`}>
                {conflicts.length} {conflicts.length === 1 ? 'Conflict' : 'Conflicts'} Detected
              </span>
            </div>
            <p className="text-[11px] text-slate-400 font-sans mt-0.5">
              Inspect overlapping offline draft submissions, compare diverging fields, and merge clean records before force sync.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={detectConflicts}
            className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
            title="Re-scan local storage queue for conflicts"
          >
            <RefreshCw className="w-3.5 h-3.5 text-slate-400" />
            <span>Re-Scan</span>
          </button>

          {conflicts.length === 0 && (
            <button
              type="button"
              onClick={handleSimulateConflict}
              className="px-3 py-1.5 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
              title="Generate a duplicate test submission to test the conflict resolver UI"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>Simulate Test Conflict</span>
            </button>
          )}

          {onForceSync && (
            <button
              type="button"
              onClick={onForceSync}
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-md shadow-emerald-600/20"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-white" />
              <span>Force Re-Sync</span>
            </button>
          )}
        </div>
      </div>

      {/* Main content body */}
      {conflicts.length === 0 ? (
        <div className="py-8 px-6 bg-slate-900/50 border border-slate-800 rounded-xl text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mx-auto text-emerald-400">
            <Check className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wide">
              Zero Queue Conflicts Detected
            </h4>
            <p className="text-[11px] text-slate-400 font-sans max-w-md mx-auto">
              All queued offline registrations have unique identifiers and non-conflicting biometric & contact records. Ready for cloud reconciliation.
            </p>
          </div>
          <div className="pt-2">
            <button
              type="button"
              onClick={handleSimulateConflict}
              className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-800 border border-slate-700 text-slate-300 rounded-xl text-[11px] font-bold transition-all inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>Generate Sample Conflict (Test Mode)</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          
          {/* Conflict item selector tabs if multiple */}
          {conflicts.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin">
              <span className="text-[10px] text-slate-400 uppercase font-black shrink-0">Select Issue:</span>
              {conflicts.map((c, idx) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handleSelectConflict(c)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 shrink-0 transition-all cursor-pointer border ${
                    activeConflictId === c.id
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                      : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                  }`}
                >
                  <AlertTriangle className="w-3 h-3 text-amber-400" />
                  <span>#{idx + 1}: {c.recordA.businessName.substring(0, 16)}...</span>
                </button>
              ))}
            </div>
          )}

          {activeConflict && (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-4">
              
              {/* Conflict metadata card */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 bg-amber-950/20 border border-amber-900/40 rounded-xl">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5 animate-pulse" />
                  <div className="space-y-0.5">
                    <div className="text-xs font-extrabold text-amber-200">
                      {activeConflict.title}
                    </div>
                    <div className="text-[10px] text-amber-300/80 font-sans">
                      {activeConflict.description}
                    </div>
                  </div>
                </div>

                <div className="text-[10px] text-slate-400 font-mono shrink-0 sm:text-right">
                  <span>Detected: {new Date(activeConflict.detectedAt).toLocaleTimeString()}</span>
                </div>
              </div>

              {/* Side-by-Side Comparison Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                
                {/* RECORD A */}
                <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3 relative group">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-indigo-400" />
                      <span className="text-[11px] font-bold text-indigo-300 uppercase">
                        Record A ({activeConflict.recordA.source})
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-500 font-mono">
                      ID: {activeConflict.recordA.id}
                    </span>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div>
                      <span className="text-[9px] text-slate-500 uppercase font-black block">Business Name</span>
                      <span className="font-bold text-white flex items-center gap-1.5">
                        <Store className="w-3.5 h-3.5 text-indigo-400" />
                        {activeConflict.recordA.businessName}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <span className="text-[9px] text-slate-500 uppercase font-black block">Owner / Trader</span>
                        <span className="text-slate-200 flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-slate-400" />
                          {activeConflict.recordA.ownerName}
                        </span>
                      </div>
                      <div>
                        <span className="text-[9px] text-slate-500 uppercase font-black block">Phone Number</span>
                        <span className="text-amber-300 font-bold flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-amber-400" />
                          {activeConflict.recordA.phone}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <span className="text-[9px] text-slate-500 uppercase font-black block">Patrol Area</span>
                        <span className="text-slate-300 flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" />
                          {activeConflict.recordA.area}
                        </span>
                      </div>
                      <div>
                        <span className="text-[9px] text-slate-500 uppercase font-black block">GPS Coordinates</span>
                        <span className="text-slate-400 text-[10px] truncate block">
                          {activeConflict.recordA.gpsCoordinates || '-26.2485, 27.8540'}
                        </span>
                      </div>
                    </div>

                    {activeConflict.recordA.notes && (
                      <div className="p-2 bg-slate-900 rounded-lg border border-slate-800 text-[10px] text-slate-400">
                        <span className="text-slate-500 font-bold block mb-0.5">Notes / Description:</span>
                        {activeConflict.recordA.notes}
                      </div>
                    )}
                  </div>

                  <div className="pt-2 border-t border-slate-800">
                    <button
                      type="button"
                      disabled={isResolving}
                      onClick={() => handleKeepRecordA(activeConflict)}
                      className="w-full py-2 bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 text-indigo-200 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5 text-indigo-400" />
                      <span>Keep Record A (Dismiss Record B)</span>
                    </button>
                  </div>
                </div>

                {/* RECORD B */}
                <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3 relative group">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-400" />
                      <span className="text-[11px] font-bold text-emerald-300 uppercase">
                        Record B ({activeConflict.recordB.source})
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-500 font-mono">
                      ID: {activeConflict.recordB.id}
                    </span>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div>
                      <span className="text-[9px] text-slate-500 uppercase font-black block">Business Name</span>
                      <span className="font-bold text-white flex items-center gap-1.5">
                        <Store className="w-3.5 h-3.5 text-emerald-400" />
                        {activeConflict.recordB.businessName}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <span className="text-[9px] text-slate-500 uppercase font-black block">Owner / Trader</span>
                        <span className="text-slate-200 flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-slate-400" />
                          {activeConflict.recordB.ownerName}
                        </span>
                      </div>
                      <div>
                        <span className="text-[9px] text-slate-500 uppercase font-black block">Phone Number</span>
                        <span className="text-amber-300 font-bold flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-amber-400" />
                          {activeConflict.recordB.phone}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <span className="text-[9px] text-slate-500 uppercase font-black block">Patrol Area</span>
                        <span className="text-slate-300 flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" />
                          {activeConflict.recordB.area}
                        </span>
                      </div>
                      <div>
                        <span className="text-[9px] text-slate-500 uppercase font-black block">GPS Coordinates</span>
                        <span className="text-slate-400 text-[10px] truncate block">
                          {activeConflict.recordB.gpsCoordinates || '-26.2492, 27.8539'}
                        </span>
                      </div>
                    </div>

                    {activeConflict.recordB.notes && (
                      <div className="p-2 bg-slate-900 rounded-lg border border-slate-800 text-[10px] text-slate-400">
                        <span className="text-slate-500 font-bold block mb-0.5">Notes / Description:</span>
                        {activeConflict.recordB.notes}
                      </div>
                    )}
                  </div>

                  <div className="pt-2 border-t border-slate-800">
                    <button
                      type="button"
                      disabled={isResolving}
                      onClick={() => handleKeepRecordB(activeConflict)}
                      className="w-full py-2 bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-200 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Keep Record B (Dismiss Record A)</span>
                    </button>
                  </div>
                </div>

              </div>

              {/* Custom Field-by-Field Merge Form */}
              <div className="bg-slate-950 p-4 rounded-xl border border-indigo-900/40 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <div className="flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-indigo-400" />
                    <span className="text-xs font-bold text-indigo-300 uppercase">
                      Intelligent Field Merge Editor
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-500 font-sans">
                    Combines selected verified fields into a single canonical record
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="space-y-1">
                    <label className="text-[9px] text-slate-400 uppercase font-black block">
                      Canonical Business Name
                    </label>
                    <input
                      type="text"
                      value={customMergeValues.businessName || ''}
                      onChange={(e) => setCustomMergeValues(prev => ({ ...prev, businessName: e.target.value }))}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-200 text-xs focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[9px] text-slate-400 uppercase font-black block">
                      Canonical Owner Name
                    </label>
                    <input
                      type="text"
                      value={customMergeValues.ownerName || ''}
                      onChange={(e) => setCustomMergeValues(prev => ({ ...prev, ownerName: e.target.value }))}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-200 text-xs focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[9px] text-slate-400 uppercase font-black block">
                      Verified Contact Phone
                    </label>
                    <input
                      type="text"
                      value={customMergeValues.phone || ''}
                      onChange={(e) => setCustomMergeValues(prev => ({ ...prev, phone: e.target.value }))}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-200 text-xs focus:outline-none focus:border-indigo-500 font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="space-y-1">
                    <label className="text-[9px] text-slate-400 uppercase font-black block">
                      Patrol Area & GPS Coordinates
                    </label>
                    <input
                      type="text"
                      value={customMergeValues.area || ''}
                      onChange={(e) => setCustomMergeValues(prev => ({ ...prev, area: e.target.value }))}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-200 text-xs focus:outline-none focus:border-indigo-500"
                      placeholder="Catchment Area"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[9px] text-slate-400 uppercase font-black block">
                      Merged Operations Notes
                    </label>
                    <input
                      type="text"
                      value={customMergeValues.notes || ''}
                      onChange={(e) => setCustomMergeValues(prev => ({ ...prev, notes: e.target.value }))}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-200 text-xs focus:outline-none focus:border-indigo-500"
                      placeholder="Combined field notes"
                    />
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => handleDismissConflict(activeConflict)}
                    className="text-xs text-slate-400 hover:text-slate-200 transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-slate-500" />
                    <span>Dismiss Conflict Alert</span>
                  </button>

                  <button
                    type="button"
                    disabled={isResolving}
                    onClick={() => handleMergeRecords(activeConflict)}
                    className="px-5 py-2.5 bg-gradient-to-r from-indigo-600 to-emerald-600 hover:from-indigo-500 hover:to-emerald-500 text-white rounded-xl text-xs font-black transition-all flex items-center gap-2 cursor-pointer shadow-lg shadow-indigo-600/20"
                  >
                    <FileCheck className="w-4 h-4 text-white" />
                    <span>Save Merged Record & Clear Conflict</span>
                  </button>
                </div>
              </div>

            </div>
          )}

        </div>
      )}

    </div>
  );
}
