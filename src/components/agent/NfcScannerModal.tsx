// src/components/agent/NfcScannerModal.tsx
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Radio, X, Shield, Lock, CheckCircle2, AlertTriangle, 
  RefreshCw, Volume2, VolumeX, Plus, Trash2, Cpu, 
  FileSpreadsheet, Filter, Key, Activity, Sparkles, 
  Smartphone, Award, Flame, Terminal 
} from 'lucide-react';

export interface PresetBadge {
  id: string;
  name: string;
  role: string;
  tier: string;
  status: string;
  issuedAt?: string;
  isCustom?: boolean;
}

export interface BatchBadgeItem {
  id: string;
  name: string;
  role: string;
  category: string;
  status: 'valid' | 'invalid' | 'revoked';
}

export interface BatchScanSummaryItem {
  badge: BatchBadgeItem;
  status: 'VERIFIED' | 'REJECTED';
  timestamp: string;
  hash: string;
}

export interface BatchAuditTrailItem {
  id: number | string;
  badgeId: string;
  holderName: string;
  timestamp: string;
  status: string;
  cryptoSignature: string;
  errorCode?: string;
  errorMessage?: string;
}

export interface NfcScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  nfcState: 'idle' | 'scanning' | 'processing' | 'success' | 'error';
  setNfcState: (state: 'idle' | 'scanning' | 'processing' | 'success' | 'error') => void;
  nfcProgress: number;
  nfcMode: 'single' | 'batch';
  setNfcMode: (mode: 'single' | 'batch') => void;
  nfcLog: string[];
  customNfcTagId?: string;
  setCustomNfcTagId?: (val: string) => void;
  presetBadges?: PresetBadge[];
  setPresetBadges?: React.Dispatch<React.SetStateAction<PresetBadge[]>>;
  selectedPresetIndex?: number;
  setSelectedPresetIndex?: (idx: number) => void;
  batchBadges?: BatchBadgeItem[];
  setBatchBadges?: React.Dispatch<React.SetStateAction<BatchBadgeItem[]>>;
  batchTotalCount?: number;
  setBatchTotalCount?: (cnt: number) => void;
  batchDelayMs?: number;
  setBatchDelayMs?: (delay: number) => void;
  batchCategoryFilter?: string;
  setBatchCategoryFilter?: (cat: string) => void;
  batchScanSummary?: BatchScanSummaryItem[];
  batchScanAuditTrail?: BatchAuditTrailItem[];
  handleStartNfcScan: () => void;
  handleStartBatchNfcScan: () => void;
  isNfcSoundMuted?: boolean;
  setIsNfcSoundMuted?: (muted: boolean) => void;
}

export function NfcScannerModal({
  isOpen,
  onClose,
  nfcState,
  setNfcState,
  nfcProgress,
  nfcMode,
  setNfcMode,
  nfcLog,
  customNfcTagId = '',
  setCustomNfcTagId,
  presetBadges = [
    { id: 'ZA-FIELD-8841', name: 'Sgt. Gugulethu Mkhize', role: 'Compliance Officer', tier: 'Tier 3', status: 'ACTIVE' },
    { id: 'ZA-FIELD-7720', name: 'Insp. Thabo Molefe', role: 'Inspector', tier: 'Tier 2', status: 'ACTIVE' },
  ],
  selectedPresetIndex = 0,
  setSelectedPresetIndex,
  batchBadges = [],
  batchTotalCount = 3,
  setBatchTotalCount,
  batchDelayMs = 500,
  setBatchDelayMs,
  batchCategoryFilter = 'ALL',
  setBatchCategoryFilter,
  batchScanSummary = [],
  batchScanAuditTrail = [],
  handleStartNfcScan,
  handleStartBatchNfcScan,
  isNfcSoundMuted = false,
  setIsNfcSoundMuted,
}: NfcScannerModalProps) {
  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm font-mono"
        id="nfc-scanner-modal-overlay"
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
              className="text-slate-500 hover:text-slate-300 transition-colors p-1 rounded-lg hover:bg-slate-900 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Modal Body */}
          <div className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
            {/* Scan Mode Tabs */}
            {nfcState === 'idle' && (
              <div className="flex border border-slate-800 rounded-xl p-1 bg-slate-950">
                <button
                  type="button"
                  onClick={() => setNfcMode('single')}
                  className={`flex-1 py-1.5 text-center text-xs font-bold rounded-lg transition-all cursor-pointer ${
                    nfcMode === 'single'
                      ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Single Badge Scan
                </button>
                <button
                  type="button"
                  onClick={() => setNfcMode('batch')}
                  className={`flex-1 py-1.5 text-center text-xs font-bold rounded-lg transition-all cursor-pointer ${
                    nfcMode === 'batch'
                      ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Batch Compliance Scan
                </button>
              </div>
            )}

            {/* Badge Selection Dropdown (Only shown when idle in single mode) */}
            {nfcState === 'idle' && nfcMode === 'single' && (
              <div className="space-y-2.5 bg-slate-950/60 p-3.5 rounded-xl border border-slate-800">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-400 font-bold uppercase tracking-wider text-[10px]">Select NFC Target Badge</span>
                  {setIsNfcSoundMuted && (
                    <button
                      type="button"
                      onClick={() => setIsNfcSoundMuted(!isNfcSoundMuted)}
                      className="text-slate-500 hover:text-slate-300 flex items-center gap-1 text-[10px] cursor-pointer"
                    >
                      {isNfcSoundMuted ? <VolumeX className="w-3 h-3 text-rose-400" /> : <Volume2 className="w-3 h-3 text-emerald-400" />}
                      {isNfcSoundMuted ? 'Muted' : 'Audio On'}
                    </button>
                  )}
                </div>

                <select
                  value={selectedPresetIndex}
                  onChange={(e) => setSelectedPresetIndex?.(Number(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-800 text-slate-200 text-xs rounded-lg px-3 py-2 font-mono focus:border-emerald-500 focus:outline-none"
                >
                  {presetBadges.map((badge, idx) => (
                    <option key={badge.id} value={idx}>
                      {badge.name} ({badge.role}) - {badge.id}
                    </option>
                  ))}
                </select>

                <div className="text-[11px] space-y-1 bg-slate-900/80 p-2.5 rounded-lg border border-slate-800">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Badge ID:</span>
                    <span className="text-emerald-400 font-bold">{presetBadges[selectedPresetIndex]?.id}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Holder:</span>
                    <span className="text-slate-300">{presetBadges[selectedPresetIndex]?.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Status:</span>
                    <span className={presetBadges[selectedPresetIndex]?.status === 'ACTIVE' ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                      {presetBadges[selectedPresetIndex]?.status}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Graphic NFC Target/Phone Contact Area */}
            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 flex flex-col items-center justify-center relative overflow-hidden text-center space-y-3 min-h-[12rem]">
              {/* Visual pulse rings */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-20">
                <div className={`w-32 h-32 rounded-full border border-emerald-500/50 ${nfcState === 'scanning' ? 'animate-ping' : ''}`}></div>
                <div className={`w-20 h-20 rounded-full border border-emerald-400/40 ${nfcState === 'scanning' ? 'animate-pulse' : ''}`}></div>
              </div>

              {nfcState === 'idle' && (
                <>
                  <div className="w-14 h-14 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 z-10 shadow-lg shadow-emerald-500/5">
                    <Radio className="w-7 h-7" />
                  </div>
                  <div className="z-10 space-y-1">
                    <h5 className="text-xs font-bold text-slate-200 uppercase tracking-wider">Ready for Handshake</h5>
                    <p className="text-[11px] text-slate-500 max-w-xs mx-auto">
                      Hold NFC ID card or uniform badge against back of tablet terminal
                    </p>
                  </div>
                </>
              )}

              {nfcState === 'scanning' && (
                <>
                  <div className="w-14 h-14 rounded-full bg-emerald-500/20 border border-emerald-400 flex items-center justify-center text-emerald-400 z-10 animate-spin">
                    <RefreshCw className="w-7 h-7" />
                  </div>
                  <div className="z-10 space-y-1">
                    <h5 className="text-xs font-bold text-emerald-400 uppercase tracking-wider">Reading NFC Transponder...</h5>
                    <p className="text-[11px] text-slate-400 font-mono">
                      Exchanging AES-256 cryptographic handshakes
                    </p>
                  </div>
                </>
              )}

              {nfcState === 'success' && (
                <>
                  <div className="w-14 h-14 rounded-full bg-emerald-500/20 border border-emerald-400 flex items-center justify-center text-emerald-400 z-10">
                    <CheckCircle2 className="w-7 h-7" />
                  </div>
                  <div className="z-10 space-y-1">
                    <h5 className="text-xs font-bold text-emerald-400 uppercase tracking-wider">Authentication Verified</h5>
                    <p className="text-[11px] text-slate-300">
                      NFC Badge cryptographically bound and validated on ledger
                    </p>
                  </div>
                </>
              )}

              {nfcState === 'error' && (
                <>
                  <div className="w-14 h-14 rounded-full bg-rose-500/20 border border-rose-400 flex items-center justify-center text-rose-400 z-10">
                    <AlertTriangle className="w-7 h-7" />
                  </div>
                  <div className="z-10 space-y-1">
                    <h5 className="text-xs font-bold text-rose-400 uppercase tracking-wider">Authentication Failed</h5>
                    <p className="text-[11px] text-slate-400">
                      Revoked or mismatched cryptographic key signature
                    </p>
                  </div>
                </>
              )}
            </div>

            {/* Simulated progress bar */}
            {(nfcState === 'scanning' || nfcState === 'processing') && (
              <div className="space-y-1">
                <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                  <span>Cryptographic Handshake</span>
                  <span>{nfcProgress}%</span>
                </div>
                <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden border border-slate-800">
                  <div 
                    className="bg-emerald-500 h-full transition-all duration-150"
                    style={{ width: `${nfcProgress}%` }}
                  ></div>
                </div>
              </div>
            )}

            {/* Live Terminal Log Board */}
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 font-mono text-[10px] space-y-1 max-h-32 overflow-y-auto">
              <div className="text-slate-500 font-bold uppercase tracking-wider text-[9px] pb-1 border-b border-slate-900 flex justify-between">
                <span>Terminal Log Stream</span>
                <span className="text-emerald-500/80">ONLINE</span>
              </div>
              {nfcLog.map((log, i) => (
                <div key={i} className="text-slate-400 leading-tight">
                  {log}
                </div>
              ))}
            </div>

            {/* Trigger Button inside modal */}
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
    </AnimatePresence>
  );
}
