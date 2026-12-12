import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Radio, 
  X, 
  Lock, 
  Plus, 
  Trash, 
  Shirt, 
  CheckCircle2, 
  AlertCircle, 
  Activity, 
  Download, 
  FileText,
  AlertTriangle,
  Building2,
  MapPin,
  ShieldAlert
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, Cell, CartesianGrid, XAxis, YAxis, Tooltip, Legend } from 'recharts';
import { exportNfcAuditLogToJson, exportNfcAuditLogToPdf } from '../NfcComplianceAuditTrail';

interface AgentHardwareNfcModalProps {
  isOpen: boolean;
  onClose: () => void;
  nfcState: 'idle' | 'scanning' | 'processing' | 'success' | 'error';
  nfcMode: 'single' | 'batch';
  setNfcMode: (mode: 'single' | 'batch') => void;
  setNfcLog: React.Dispatch<React.SetStateAction<string[]>>;
  showAddCredForm: boolean;
  setShowAddCredForm: (val: boolean) => void;
  vaultCredentials: any[];
  setVaultCredentials: (creds: any[]) => void;
  selectedNfcBadge: string;
  setSelectedNfcBadge: (id: string) => void;
  newOfficer: string;
  setNewOfficer: (val: string) => void;
  newAgency: string;
  setNewAgency: (val: string) => void;
  newRole: string;
  setNewRole: (val: string) => void;
  newBadgeId: string;
  setNewBadgeId: (val: string) => void;
  newStatus: 'ACTIVE' | 'EXPIRED' | 'REVOKED';
  setNewStatus: (val: 'ACTIVE' | 'EXPIRED' | 'REVOKED') => void;
  newColor: string;
  setNewColor: (val: string) => void;
  batchScanResults: any[];
  batchFilter: 'ALL' | 'ACTIVE' | 'EXPIRED' | 'REVOKED';
  setBatchFilter: (val: 'ALL' | 'ACTIVE' | 'EXPIRED' | 'REVOKED') => void;
  nfcProgress: number;
  nfcLog: string[];
  nfcAuditTrail: any[];
  area: string;
  onTriggerNotification?: (msg: string, type: 'success' | 'info' | 'alert') => void;
  handleStartNfcScan: () => void;
  handleStartBatchNfcScan: () => void;
  setNfcState: (state: 'idle' | 'scanning' | 'processing' | 'success' | 'error') => void;
}

export function AgentHardwareNfcModal({
  isOpen,
  onClose,
  nfcState,
  nfcMode,
  setNfcMode,
  setNfcLog,
  showAddCredForm,
  setShowAddCredForm,
  vaultCredentials,
  setVaultCredentials,
  selectedNfcBadge,
  setSelectedNfcBadge,
  newOfficer,
  setNewOfficer,
  newAgency,
  setNewAgency,
  newRole,
  setNewRole,
  newBadgeId,
  setNewBadgeId,
  newStatus,
  setNewStatus,
  newColor,
  setNewColor,
  batchScanResults,
  batchFilter,
  setBatchFilter,
  nfcProgress,
  nfcLog,
  nfcAuditTrail,
  area,
  onTriggerNotification,
  handleStartNfcScan,
  handleStartBatchNfcScan,
  setNfcState
}: AgentHardwareNfcModalProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm font-mono"
        >
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 15 }}
            transition={{ type: 'spring', damping: 25, stiffness: 350 }}
            className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl relative"
          >
            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-slate-800 bg-slate-950 flex items-center justify-between">
              <span className="text-xs font-extrabold text-slate-300 uppercase tracking-widest flex items-center gap-2">
                <Radio className="w-4 h-4 text-emerald-400 animate-pulse" />
                Hardware NFC Receiver Unit
              </span>
              <button 
                onClick={onClose}
                className="text-slate-500 hover:text-slate-100 transition-colors p-1 cursor-pointer"
                title="Cancel Scan"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-5">
              {/* Scan Mode Tabs */}
              {nfcState === 'idle' && (
                <div className="grid grid-cols-2 gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800 text-center font-mono">
                  <button
                    type="button"
                    onClick={() => {
                      setNfcMode('single');
                      setNfcLog([
                        `[NFC Core] Handshake engine ready. Standby...`,
                        `[Enclave] Securing hardware-bound cryptographic keys...`
                      ]);
                    }}
                    className={`py-1.5 text-[10px] font-black uppercase rounded-lg transition-all cursor-pointer ${
                      nfcMode === 'single'
                        ? 'bg-indigo-600/25 text-slate-100 border border-indigo-500/40'
                        : 'text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    Single Badge Scan
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setNfcMode('batch');
                      setNfcLog([
                        `[NFC Core] Multi-array receiver calibrated. Standby...`,
                        `[Enclave] Allocating sequential handshake buffers...`
                      ]);
                    }}
                    className={`py-1.5 text-[10px] font-black uppercase rounded-lg transition-all cursor-pointer ${
                      nfcMode === 'batch'
                        ? 'bg-indigo-600/25 text-slate-100 border border-indigo-500/40'
                        : 'text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    Batch NFC Scan
                  </button>
                </div>
              )}

              {/* Badge Selection Dropdown */}
              {nfcState === 'idle' && nfcMode === 'single' && (
                <div className="space-y-3 bg-slate-950/50 p-4 border border-slate-800 rounded-xl max-h-[18rem] overflow-y-auto">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-slate-300 uppercase tracking-widest font-extrabold flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-indigo-400" />
                      Credential Vault
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowAddCredForm(!showAddCredForm)}
                      className="text-[9px] font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-1 bg-indigo-950/40 border border-indigo-900/50 px-2 py-0.5 rounded-lg transition-all"
                    >
                      <Plus className="w-3 h-3" />
                      {showAddCredForm ? "View Vault" : "Add Custom ID"}
                    </button>
                  </div>
                  <p className="text-[9px] text-amber-400/90 leading-relaxed">
                    Self-declared, stored only on this device -- not verified against CIPC, SARS, or any other government database.
                  </p>

                  {showAddCredForm ? (
                    <form 
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!newOfficer || !newRole || !newBadgeId) {
                          if (onTriggerNotification) onTriggerNotification("Please fill in all badge fields", "info");
                          return;
                        }
                        const id = `cred-${Math.floor(1000 + Math.random() * 9000)}`;
                        const newCred = {
                          id,
                          badgeId: newBadgeId,
                          officer: newOfficer,
                          role: newRole,
                          agency: newAgency,
                          status: newStatus,
                          // A locally-generated reference string, not a real
                          // cryptographic signature -- this vault isn't
                          // verified against any government ID system.
                          keySignature: `local-ref-${newOfficer.toLowerCase().replace(/\s+/g, '-')}-${Math.floor(10000 + Math.random() * 90000)}`,
                          color: newColor
                        };
                        const updated = [...vaultCredentials, newCred];
                        setVaultCredentials(updated);
                        window.localStorage.setItem('trader_os_credential_vault', JSON.stringify(updated));
                        setSelectedNfcBadge(id);
                        setShowAddCredForm(false);
                        setNewOfficer('');
                        setNewRole('');
                        setNewBadgeId('');
                        setNewStatus('ACTIVE');
                        setNewColor('emerald');
                        if (onTriggerNotification) onTriggerNotification(`Added ${newOfficer} to Vault!`, "success");
                      }}
                      className="space-y-2.5 pt-1 text-[10px] font-sans"
                    >
                      <div className="grid grid-cols-2 gap-2 font-sans">
                        <div>
                          <label className="text-slate-400 block mb-0.5 font-mono text-[9px]">OFFICER NAME</label>
                          <input 
                            type="text" 
                            placeholder="Officer Lindiwe" 
                            value={newOfficer}
                            onChange={(e) => setNewOfficer(e.target.value)}
                            className="w-full bg-slate-900 border border-slate-800 rounded-lg p-1.5 text-slate-100 focus:outline-none focus:border-indigo-500 font-sans"
                          />
                        </div>
                        <div>
                          <label className="text-slate-400 block mb-0.5 font-mono text-[9px]">AGENCY / DEPT</label>
                          <select 
                            value={newAgency}
                            onChange={(e) => setNewAgency(e.target.value)}
                            className="w-full bg-slate-900 border border-slate-800 rounded-lg p-1.5 text-white focus:outline-none focus:border-indigo-500 font-sans"
                          >
                            <option value="CIPC">CIPC</option>
                            <option value="SARS">SARS</option>
                            <option value="SEFA">SEFA</option>
                            <option value="CoCT">CoCT</option>
                            <option value="SAPS">SAPS</option>
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 font-sans">
                        <div>
                          <label className="text-slate-400 block mb-0.5 font-mono text-[9px]">ROLE / TITLE</label>
                          <input 
                            type="text" 
                            placeholder="Senior Auditor" 
                            value={newRole}
                            onChange={(e) => setNewRole(e.target.value)}
                            className="w-full bg-slate-900 border border-slate-800 rounded-lg p-1.5 text-white focus:outline-none focus:border-indigo-500 font-sans"
                          />
                        </div>
                        <div>
                          <label className="text-slate-400 block mb-0.5 font-mono text-[9px]">BADGE SERIAL NO</label>
                          <input 
                            type="text" 
                            placeholder="RSA-AMB-102-LIND" 
                            value={newBadgeId}
                            onChange={(e) => setNewBadgeId(e.target.value)}
                            className="w-full bg-slate-900 border border-slate-800 rounded-lg p-1.5 text-white focus:outline-none focus:border-indigo-500 font-sans font-mono uppercase"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 font-sans">
                        <div>
                          <label className="text-slate-400 block mb-0.5 font-mono text-[9px]">SECURITY STATUS</label>
                          <select 
                            value={newStatus}
                            onChange={(e) => setNewStatus(e.target.value as any)}
                            className="w-full bg-slate-900 border border-slate-800 rounded-lg p-1.5 text-white focus:outline-none focus:border-indigo-500 font-sans"
                          >
                            <option value="ACTIVE">ACTIVE</option>
                            <option value="EXPIRED">EXPIRED</option>
                            <option value="REVOKED">REVOKED</option>
                          </select>
                        </div>
                        <div>
                          <label className="text-slate-400 block mb-0.5 font-mono text-[9px]">THEME COLOR</label>
                          <select 
                            value={newColor}
                            onChange={(e) => setNewColor(e.target.value)}
                            className="w-full bg-slate-900 border border-slate-800 rounded-lg p-1.5 text-white focus:outline-none focus:border-indigo-500 font-sans"
                          >
                            <option value="emerald">Emerald (SEFA)</option>
                            <option value="blue">Blue (SARS)</option>
                            <option value="indigo">Indigo (CIPC)</option>
                            <option value="red">Red (Revoked/SAPS)</option>
                            <option value="amber">Amber (Warning)</option>
                          </select>
                        </div>
                      </div>

                      <div className="flex gap-2 pt-1 font-sans">
                        <button
                          type="button"
                          onClick={() => setShowAddCredForm(false)}
                          className="flex-1 bg-slate-900 border border-slate-800 text-slate-400 font-bold py-1.5 rounded-lg text-xs"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-1.5 rounded-lg text-xs"
                        >
                          Save to Vault
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="grid grid-cols-1 gap-2">
                      {/* Non-compliance Top Alert Banner */}
                      {vaultCredentials.some(c => c.status !== 'ACTIVE') && (
                        <div className="p-2.5 bg-amber-950/40 border border-amber-500/60 rounded-xl text-amber-200 text-[10px] flex items-center justify-between gap-2 shadow-[0_0_12px_rgba(245,158,11,0.15)] mb-1">
                          <div className="flex items-center gap-2 min-w-0">
                            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 animate-pulse" />
                            <div className="min-w-0">
                              <strong className="block font-bold text-amber-300">NON-COMPLIANCE WARNING</strong>
                              <span className="text-[9px] text-amber-400/90 truncate block">
                                {vaultCredentials.filter(c => c.status !== 'ACTIVE').length} officer credential(s) in Vault are EXPIRED or REVOKED.
                              </span>
                            </div>
                          </div>
                          <span className="px-2 py-0.5 bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[8px] font-black rounded uppercase shrink-0">
                            ACTION REQUIRED
                          </span>
                        </div>
                      )}

                      {vaultCredentials.map((cred) => {
                        const isSelected = selectedNfcBadge === cred.id;
                        const isExpired = cred.status === 'EXPIRED';
                        const isRevoked = cred.status === 'REVOKED';
                        const isNonCompliant = isExpired || isRevoked;

                        const badgeColorClass = 
                          cred.color === 'emerald' ? 'emerald' :
                          cred.color === 'blue' ? 'blue' :
                          cred.color === 'indigo' ? 'indigo' :
                          cred.color === 'red' ? 'red' : 'amber';

                        return (
                          <div
                            key={cred.id}
                            onClick={() => setSelectedNfcBadge(cred.id)}
                            className={`p-2.5 border rounded-xl text-left text-[10px] transition-all cursor-pointer relative overflow-hidden ${
                              isRevoked
                                ? 'border-rose-500/80 bg-rose-950/30 text-rose-100 ring-1 ring-rose-500/40 hover:border-rose-400 shadow-[0_0_10px_rgba(244,63,94,0.15)]'
                                : isExpired
                                  ? 'border-amber-500/70 bg-amber-950/20 text-amber-100 ring-1 ring-amber-500/30 hover:border-amber-400 shadow-[0_0_10px_rgba(245,158,11,0.12)]'
                                  : isSelected
                                    ? 'border-indigo-500 bg-indigo-950/25 shadow-[0_0_12px_rgba(99,102,241,0.15)] text-white'
                                    : 'border-slate-800 bg-slate-900/40 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className={`p-1.5 rounded-lg border ${
                                  isRevoked
                                    ? 'bg-rose-950 border-rose-600 text-rose-400 animate-bounce'
                                    : isExpired
                                      ? 'bg-amber-950 border-amber-600 text-amber-400 animate-pulse'
                                      : isSelected 
                                        ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400' 
                                        : 'bg-slate-950 border-slate-800 text-slate-500'
                                }`}>
                                  {isRevoked ? <ShieldAlert className="w-4 h-4" /> : isExpired ? <AlertTriangle className="w-4 h-4" /> : <Shirt className="w-4 h-4" />}
                                </div>
                                <div className="min-w-0 leading-tight">
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-bold text-slate-200 truncate">{cred.officer}</span>
                                    <span className={`px-1 py-0.2 rounded text-[7px] font-bold uppercase ${
                                      badgeColorClass === 'emerald' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                                      badgeColorClass === 'blue' ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' :
                                      badgeColorClass === 'indigo' ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20' :
                                      badgeColorClass === 'red' ? 'bg-red-500/10 text-red-400 border border-red-500/20' :
                                      'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                                    }`}>
                                      {cred.agency}
                                    </span>
                                  </div>
                                  <span className="text-[8px] text-slate-400 block truncate font-sans">{cred.role}</span>
                                  <span className="text-[7.5px] opacity-75 font-mono block mt-0.5 truncate text-slate-400">ID: {cred.badgeId}</span>
                                </div>
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                {isRevoked ? (
                                  <span className="px-1.5 py-0.5 text-[8px] font-black bg-rose-950 border border-rose-500 text-rose-300 rounded uppercase flex items-center gap-1 shadow-[0_0_8px_rgba(244,63,94,0.4)]">
                                    <AlertCircle className="w-3 h-3 text-rose-400 animate-bounce shrink-0" />
                                    REVOKED
                                  </span>
                                ) : isExpired ? (
                                  <span className="px-1.5 py-0.5 text-[8px] font-black bg-amber-950 border border-amber-500 text-amber-300 rounded uppercase flex items-center gap-1 shadow-[0_0_8px_rgba(245,158,11,0.3)]">
                                    <AlertTriangle className="w-3 h-3 text-amber-400 animate-pulse shrink-0" />
                                    EXPIRED
                                  </span>
                                ) : (
                                  <span className="px-1.5 py-0.5 text-[7.5px] font-bold border rounded uppercase tracking-wide bg-emerald-950/40 text-emerald-400 border-emerald-900/40">
                                    ACTIVE
                                  </span>
                                )}

                                {!['cred-gugulethu', 'cred-thabo', 'cred-zama', 'cred-revoked'].includes(cred.id) && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      const updated = vaultCredentials.filter(c => c.id !== cred.id);
                                      setVaultCredentials(updated);
                                      window.localStorage.setItem('trader_os_credential_vault', JSON.stringify(updated));
                                      if (selectedNfcBadge === cred.id) {
                                        setSelectedNfcBadge('cred-gugulethu');
                                      }
                                      if (onTriggerNotification) onTriggerNotification("Badge removed from Vault", "info");
                                    }}
                                    className="p-1 hover:bg-slate-800 rounded text-slate-500 hover:text-red-400 transition-colors"
                                    title="Delete Credential"
                                  >
                                    <Trash className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>

                            {/* Warning Indicator Hazard Banner Pill */}
                            {isRevoked && (
                              <div className="mt-1.5 px-2 py-0.5 bg-rose-950/80 border border-rose-800 rounded text-[8px] font-bold text-rose-300 flex items-center gap-1">
                                <ShieldAlert className="w-2.5 h-2.5 text-rose-400 shrink-0" />
                                <span>SECURITY ALERT: OFFICER ACCESS REVOKED - DO NOT DEPLOY</span>
                              </div>
                            )}
                            {isExpired && (
                              <div className="mt-1.5 px-2 py-0.5 bg-amber-950/80 border border-amber-800 rounded text-[8px] font-bold text-amber-300 flex items-center gap-1">
                                <AlertTriangle className="w-2.5 h-2.5 text-amber-400 shrink-0" />
                                <span>COMPLIANCE WARNING: CREDENTIAL EXPIRED - RE-AUTHORIZATION REQUIRED</span>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Batch Scan Setup */}
              {nfcState === 'idle' && nfcMode === 'batch' && (
                <div className="space-y-3 bg-slate-950/50 p-4 border border-slate-800 rounded-xl max-h-[18rem] overflow-y-auto">
                  <span className="text-[10px] text-slate-300 uppercase tracking-widest font-extrabold flex items-center gap-1.5">
                    <Radio className="w-3.5 h-3.5 text-emerald-400" />
                    Induction Array Calibration
                  </span>
                  <p className="text-[10px] text-slate-400 leading-normal font-sans">
                    Batch scanning matches <strong>all registered smart ID badges</strong> in your local vault against the receiver proximity field simultaneously.
                  </p>
                  
                  <div className="space-y-1.5 pt-1 border-t border-slate-900">
                    <span className="text-[8px] text-slate-500 uppercase tracking-wider font-extrabold block mb-1">Target Coupling Pool:</span>
                    {vaultCredentials.map((cred) => (
                      <div key={cred.id} className="p-2 bg-slate-900/40 border border-slate-800 rounded-lg flex items-center justify-between text-[10px]">
                        <div>
                          <span className="text-slate-200 font-bold block">{cred.officer}</span>
                          <span className="text-[8px] text-slate-500 font-mono">ID: {cred.badgeId}</span>
                        </div>
                        <span className={`px-1.5 py-0.5 text-[8px] font-bold uppercase rounded ${
                          cred.status === 'ACTIVE' ? 'bg-emerald-950/30 text-emerald-400' : 'bg-rose-950/30 text-rose-400'
                        }`}>
                          {cred.agency} • {cred.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Batch Scan Summary List */}
              {nfcState === 'success' && nfcMode === 'batch' && batchScanResults.length > 0 && (
                <div className="space-y-2 bg-slate-950/60 p-4 border border-emerald-500/30 rounded-xl animate-fade-in max-h-[16rem] overflow-y-auto">
                  <span className="text-[9px] text-emerald-400 uppercase tracking-widest font-black flex items-center gap-1.5 border-b border-emerald-500/20 pb-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    RECOGNIZED BATCH IDS IN VAULT
                  </span>
                  <div className="divide-y divide-slate-900 space-y-1.5 pt-1.5">
                    {batchScanResults.map((result) => (
                      <div key={result.id} className="flex items-center justify-between text-[10px] py-1">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-slate-200 font-bold truncate">{result.officer}</span>
                            <span className="text-[8px] px-1 bg-slate-900 border border-slate-800 rounded font-black text-slate-400 uppercase">{result.agency}</span>
                          </div>
                          <span className="text-[8px] font-mono text-slate-500 block truncate mt-0.5">ID: {result.badgeId}</span>
                        </div>
                        <span className={`px-1.5 py-0.5 text-[8px] font-black rounded uppercase ${
                          result.verified 
                            ? 'bg-emerald-950/40 text-emerald-400 border border-emerald-900/40' 
                            : 'bg-rose-950/40 text-rose-400 border border-rose-900/40'
                        }`}>
                          {result.verified ? 'VERIFIED' : result.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Batch Scan Chart */}
              {nfcState === 'success' && nfcMode === 'batch' && batchScanResults.length > 0 && (
                <div className="space-y-4">
                  {/* Status Distribution */}
                  <div className="space-y-3 bg-slate-950/60 p-4 border border-slate-800 rounded-xl animate-fade-in font-mono">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-2">
                      <span className="text-[9px] text-slate-400 uppercase tracking-widest font-black flex items-center gap-1.5">
                        <Activity className="w-4 h-4 text-indigo-400 shrink-0" />
                        BATCH STATUS DISTRIBUTION
                      </span>
                      <div className="flex gap-1 bg-slate-900 p-0.5 rounded-lg border border-slate-800 self-start sm:self-auto">
                        {(['ALL', 'ACTIVE', 'EXPIRED', 'REVOKED'] as const).map((status) => (
                          <button
                            key={status}
                            type="button"
                            onClick={() => setBatchFilter(status)}
                            className={`px-2 py-0.5 text-[8px] font-black uppercase rounded transition-all cursor-pointer ${
                              batchFilter === status
                                ? 'bg-indigo-600/25 text-white border border-indigo-500/40'
                                : 'text-slate-500 hover:text-slate-300 border border-transparent'
                            }`}
                          >
                            {status}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="w-full h-36 pt-1">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart 
                          data={[
                            { name: 'ACTIVE', count: batchScanResults.filter(r => r.status === 'ACTIVE').length, fill: '#10b981' },
                            { name: 'EXPIRED', count: batchScanResults.filter(r => r.status === 'EXPIRED').length, fill: '#f59e0b' },
                            { name: 'REVOKED', count: batchScanResults.filter(r => r.status === 'REVOKED').length, fill: '#ef4444' }
                          ].filter(item => batchFilter === 'ALL' || item.name === batchFilter)} 
                          margin={{ top: 10, right: 10, left: -30, bottom: 0 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.3} vertical={false} />
                          <XAxis dataKey="name" stroke="#64748b" fontSize={9} tickLine={false} axisLine={false} />
                          <YAxis stroke="#64748b" fontSize={9} tickLine={false} axisLine={false} allowDecimals={false} />
                          <Tooltip 
                            contentStyle={{ backgroundColor: '#090d16', border: '1px solid #1e293b', borderRadius: '8px' }}
                            labelStyle={{ color: '#94a3b8', fontFamily: 'monospace', fontSize: '9px' }}
                            itemStyle={{ color: '#f8fafc', fontSize: '9px', padding: '1px 0' }}
                          />
                          <Bar dataKey="count" radius={[4, 4, 0, 0]} maxBarSize={30}>
                            {
                              [
                                { name: 'ACTIVE', fill: '#10b981' },
                                { name: 'EXPIRED', fill: '#f59e0b' },
                                { name: 'REVOKED', fill: '#ef4444' }
                              ].filter(item => batchFilter === 'ALL' || item.name === batchFilter)
                              .map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.fill} />
                              ))
                            }
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Recharts Agency Compliance Breakdown Section */}
                  <div className="space-y-3 bg-slate-950/80 p-4 border border-indigo-500/30 rounded-xl animate-fade-in font-mono shadow-[0_0_15px_rgba(99,102,241,0.1)]">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                      <span className="text-[9px] text-indigo-300 uppercase tracking-widest font-black flex items-center gap-1.5">
                        <Building2 className="w-4 h-4 text-indigo-400 shrink-0" />
                        AGENCY COMPLIANCE BREAKDOWN (CIPC / SARS / SEFA)
                      </span>
                      <span className="text-[8px] bg-indigo-950 border border-indigo-800 text-indigo-300 px-2 py-0.5 rounded font-black">
                        RECHARTS VISUALIZATION
                      </span>
                    </div>

                    {/* Agency Chart */}
                    <div className="w-full h-40 pt-1">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart 
                          data={Array.from(new Set(['CIPC', 'SARS', 'SEFA', ...batchScanResults.map(r => r.agency || 'CIPC')])).map(agency => {
                            const items = batchScanResults.filter(r => (r.agency || 'CIPC') === agency);
                            const compliant = items.filter(r => r.verified || r.status === 'ACTIVE').length;
                            const nonCompliant = items.filter(r => !r.verified || r.status !== 'ACTIVE').length;
                            const total = items.length;
                            return {
                              agency,
                              Compliant: compliant,
                              NonCompliant: nonCompliant,
                              total
                            };
                          }).filter(a => a.total > 0)}
                          margin={{ top: 10, right: 10, left: -25, bottom: 0 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.3} vertical={false} />
                          <XAxis dataKey="agency" stroke="#94a3b8" fontSize={9} tickLine={false} axisLine={false} />
                          <YAxis stroke="#94a3b8" fontSize={9} tickLine={false} axisLine={false} allowDecimals={false} />
                          <Tooltip 
                            contentStyle={{ backgroundColor: '#090d16', border: '1px solid #334155', borderRadius: '8px' }}
                            labelStyle={{ color: '#818cf8', fontWeight: 'bold', fontSize: '9px' }}
                            itemStyle={{ fontSize: '9px', padding: '1px 0' }}
                          />
                          <Legend wrapperStyle={{ fontSize: '8.5px', paddingTop: '4px' }} />
                          <Bar dataKey="Compliant" name="Compliant Badges" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={25} />
                          <Bar dataKey="NonCompliant" name="Non-Compliant (Expired/Revoked)" fill="#ef4444" radius={[4, 4, 0, 0]} maxBarSize={25} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>

                    {/* Agency Summary Pass Rate Cards */}
                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-900">
                      {['CIPC', 'SARS', 'SEFA'].map(agencyName => {
                        const items = batchScanResults.filter(r => (r.agency || 'CIPC') === agencyName);
                        const compliant = items.filter(r => r.verified || r.status === 'ACTIVE').length;
                        const total = items.length;
                        const passRate = total > 0 ? Math.round((compliant / total) * 100) : 100;
                        return (
                          <div key={agencyName} className="p-2 bg-slate-900/60 border border-slate-800 rounded-lg text-[9px] space-y-1">
                            <div className="flex justify-between items-center">
                              <span className="font-bold text-slate-200">{agencyName}</span>
                              <span className={`px-1 py-0.2 text-[7.5px] font-black rounded ${passRate === 100 ? 'bg-emerald-950 text-emerald-400 border border-emerald-800/50' : 'bg-rose-950 text-rose-400 border border-rose-800/50'}`}>
                                {passRate}% PASS
                              </span>
                            </div>
                            <div className="text-[8px] text-slate-400 flex justify-between">
                              <span>Verified: <strong className="text-emerald-400">{compliant}</strong></span>
                              <span>Failed: <strong className="text-rose-400">{total - compliant}</strong></span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* Graphic NFC Target/Phone Contact Area */}
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-6 flex flex-col items-center justify-center relative min-h-[11rem] overflow-hidden">
                {nfcState === 'scanning' && (
                  <>
                    <div className="absolute w-36 h-36 border border-emerald-500/20 rounded-full animate-ping opacity-75"></div>
                    <div className="absolute w-28 h-28 border border-emerald-500/35 rounded-full animate-pulse"></div>
                  </>
                )}
                {nfcState === 'processing' && (
                  <div className="absolute w-32 h-32 border border-dashed border-amber-500/40 rounded-full animate-spin"></div>
                )}
                
                <div className="relative z-10 flex flex-col items-center text-center space-y-3">
                  <div className={`p-4 rounded-2xl border transition-all ${
                    nfcState === 'success' 
                      ? 'bg-emerald-950 border-emerald-500/50 text-emerald-400 scale-105' 
                      : nfcState === 'error'
                        ? 'bg-rose-950 border-rose-500/50 text-rose-400 scale-105'
                        : nfcState === 'scanning'
                          ? 'bg-emerald-950/20 border-emerald-800/40 text-emerald-300 animate-pulse'
                          : nfcState === 'processing'
                            ? 'bg-amber-950/20 border-amber-800/40 text-amber-300'
                            : 'bg-slate-900 border-slate-800 text-slate-400'
                  }`}>
                    <Shirt className="w-10 h-10" />
                  </div>

                  <div>
                    {nfcState === 'idle' && (
                      <>
                        <h5 className="text-xs font-bold text-slate-200">Awaiting Handshake</h5>
                        <p className="text-[10px] text-slate-500 mt-1 max-w-[240px]">
                          Hold your uniform NFC patch or secure smart ID card near your device's upper camera module.
                        </p>
                      </>
                    )}
                    {nfcState === 'scanning' && (
                      <>
                        <h5 className="text-xs font-bold text-emerald-400 animate-pulse">Coupling Detected</h5>
                        <p className="text-[10px] text-emerald-500/80 mt-1">
                          Transferring radio waves (13.56 MHz)... {nfcProgress}%
                        </p>
                      </>
                    )}
                    {nfcState === 'success' && (
                      <div className="space-y-2 animate-fade-in flex flex-col items-center text-center">
                        <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-950/90 border border-emerald-500/80 text-emerald-400 font-extrabold text-xs uppercase tracking-wider mb-0.5 shadow-[0_0_15px_rgba(16,185,129,0.3)]">
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 animate-bounce" />
                          <span>Status: Verified</span>
                        </div>
                        <h5 className="text-xs font-extrabold text-emerald-400 uppercase tracking-wider">
                          {nfcMode === 'single' ? 'Credential Authenticated' : 'Batch Cryptographic Handshake Verified'}
                        </h5>
                        <p className="text-[10.5px] text-slate-300 font-medium leading-relaxed max-w-xs">
                          {nfcMode === 'single'
                            ? `NFC badge ID ${(vaultCredentials.find(c => c.id === selectedNfcBadge) || vaultCredentials[0])?.badgeId || 'ZA-OFFICER'} matched against your local Credential Vault. This is a local simulation only, not a real lookup against any CIPC or government registry.`
                            : 'Multiple officer uniform badges matched against your local Credential Vault. This is a local simulation only, not a real lookup against any CIPC or government ledger.'}
                        </p>
                      </div>
                    )}
                    {nfcState === 'error' && (
                      <div className="space-y-2 animate-fade-in flex flex-col items-center text-center">
                        <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-rose-950/90 border border-rose-500/80 text-rose-400 font-extrabold text-xs uppercase tracking-wider mb-0.5 shadow-[0_0_15px_rgba(244,63,94,0.3)]">
                          <AlertCircle className="w-4 h-4 text-rose-400 animate-pulse" />
                          <span>Status: Security Error</span>
                        </div>
                        <h5 className="text-xs font-extrabold text-rose-400 uppercase tracking-wider">
                          Cryptographic Handshake Failed
                        </h5>
                        <p className="text-[10.5px] text-rose-300 font-medium leading-relaxed max-w-xs">
                          [ERR_CRYPTO_EXPIRED] Invalid decryption key signature or revoked officer credential. Handshake rejected by security protocol.
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {(nfcState === 'scanning' || nfcState === 'processing') && (
                  <div className="absolute bottom-0 left-0 right-0 h-1 bg-slate-900">
                    <div 
                      className="h-full bg-emerald-500 transition-all duration-300"
                      style={{ width: `${nfcProgress}%` }}
                    ></div>
                  </div>
                )}
              </div>

              {/* Live Terminal Log Board */}
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 h-24 overflow-y-auto font-mono text-[9px] text-slate-400 space-y-1">
                {nfcLog.map((log, index) => (
                  <div key={index} className="leading-normal flex items-start gap-1">
                    <span className="text-slate-600 shrink-0">[{new Date().toLocaleTimeString().slice(0, 8)}]</span>
                    <span className={log.includes('✓') || log.includes('success') ? 'text-emerald-400 font-bold' : log.includes('❌') || log.includes('REJECTED') ? 'text-rose-400 font-bold' : log.includes('🔑') ? 'text-amber-400' : 'text-slate-300'}>{log}</span>
                  </div>
                ))}
              </div>

              {/* Audit Trail -- these are local-device simulation
                  results (matched against the Credential Vault above,
                  not any real NFC hardware or government registry; see
                  the "local simulation only" notice shown after each
                  scan). */}
              <div className="space-y-2 border-t border-slate-800/60 pt-4">
                <div className="flex items-center justify-between">
                  <span className="text-[9px] text-slate-400 uppercase tracking-wider font-extrabold flex items-center gap-1">
                    <FileText className="w-3.5 h-3.5 text-indigo-400" />
                    Simulated Scan Log (Local Device Only)
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => exportNfcAuditLogToPdf(nfcAuditTrail, area, onTriggerNotification)}
                      className="text-[8px] font-mono bg-indigo-950/80 hover:bg-indigo-900 text-indigo-300 border border-indigo-700/60 px-2 py-0.5 rounded flex items-center gap-1 cursor-pointer transition-colors shadow-sm"
                      title="Generate Printable PDF Report"
                    >
                      <Download className="w-2.5 h-2.5 text-indigo-400" />
                      <span>Export PDF</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => exportNfcAuditLogToJson(nfcAuditTrail, area, onTriggerNotification)}
                      className="text-[8px] font-mono bg-slate-950 hover:bg-slate-900 text-emerald-400 border border-slate-800 px-2 py-0.5 rounded flex items-center gap-1 cursor-pointer transition-colors"
                      title="Download Audit Log JSON"
                    >
                      <Download className="w-2.5 h-2.5 text-emerald-400" />
                      <span>Export JSON</span>
                    </button>
                    <span className="text-[8px] font-mono bg-indigo-950/50 text-indigo-300 border border-indigo-900/40 px-1.5 py-0.5 rounded">
                      {nfcAuditTrail.length} RECORDS
                    </span>
                  </div>
                </div>
                <div className="bg-slate-950 border border-slate-800 rounded-xl max-h-32 overflow-y-auto divide-y divide-slate-900/60 font-mono text-[9px]">
                  {nfcAuditTrail.map((audit) => (
                    <div key={audit.id} className="p-2 flex items-start justify-between gap-2 hover:bg-slate-900/40 transition-colors">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-white font-bold">{audit.officer}</span>
                          <span className="text-slate-500 text-[8px]">({audit.role})</span>
                        </div>
                        <div className="text-[8px] text-slate-500 flex items-center gap-1.5 flex-wrap">
                          <span>ID: {audit.badgeId}</span>
                          <span>•</span>
                          <span>{new Date(audit.timestamp).toLocaleTimeString()}</span>
                          {audit.location && (
                            <>
                              <span>•</span>
                              <span className="inline-flex items-center gap-1 text-indigo-300 bg-indigo-950/60 px-1 py-0.2 rounded border border-indigo-900/40 text-[7.5px]">
                                <MapPin className="w-2.5 h-2.5 text-indigo-400" />
                                {audit.location}
                              </span>
                            </>
                          )}
                          <span className="text-amber-400/90 text-[7.5px] font-bold">SIM</span>
                        </div>
                        {audit.status === 'FAILED' && audit.errorMessage && (
                          <div className="text-[8px] text-rose-400 font-semibold mt-0.5">
                            ERR: {audit.errorCode} - {audit.errorMessage}
                          </div>
                        )}
                      </div>
                      <span className={`px-1.5 py-0.5 text-[8px] font-extrabold border rounded-md uppercase tracking-wider shrink-0 ${
                        audit.status === 'VERIFIED'
                          ? 'bg-emerald-950/40 text-emerald-400 border-emerald-900/60'
                          : 'bg-rose-950/40 text-rose-400 border-rose-900/60'
                      }`}>
                        {audit.status === 'VERIFIED' ? 'MATCHED VAULT' : 'NO MATCH'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-2 px-3 border border-slate-800 text-slate-400 hover:text-white bg-slate-950/40 hover:bg-slate-900 rounded-lg text-xs font-bold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                {nfcState === 'idle' && (
                  <button
                    type="button"
                    onClick={nfcMode === 'single' ? handleStartNfcScan : handleStartBatchNfcScan}
                    className="flex-1 py-2 px-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition-all shadow-lg shadow-emerald-600/10 cursor-pointer"
                  >
                    {nfcMode === 'single' ? 'Simulate NFC Tap' : 'Simulate Batch Scan'}
                  </button>
                )}
                {nfcState === 'scanning' && (
                  <button
                    disabled
                    type="button"
                    className="flex-1 py-2 px-3 bg-slate-800 text-slate-500 rounded-lg text-xs font-bold cursor-not-allowed"
                  >
                    Scanning...
                  </button>
                )}
                {(nfcState === 'success' || nfcState === 'error') && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      setNfcState('idle');
                    }}
                    className={`flex-1 py-2 px-3 text-white rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      nfcState === 'success' ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-slate-800 hover:bg-slate-700'
                    }`}
                  >
                    Close
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
