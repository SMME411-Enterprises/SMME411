// src/components/agent/PttDispatchComms.tsx
import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Radio, Mic, Activity, Volume2, X } from 'lucide-react';
import { Card } from '../ui/Card';

interface TransmissionLog {
  id: number;
  audioLength: string;
  time: string;
  status: string;
}

interface PttDispatchCommsProps {
  isCommsOpen: boolean;
  setIsCommsOpen: (open: boolean) => void;
  isPttRecording: boolean;
  pttTimer: number;
  pttVisualizer: number[];
  transmissionLogs: TransmissionLog[];
  startPttTransmission: () => void;
  stopPttTransmission: () => void;
}

export function PttDispatchComms({
  isCommsOpen,
  setIsCommsOpen,
  isPttRecording,
  pttTimer,
  pttVisualizer,
  transmissionLogs,
  startPttTransmission,
  stopPttTransmission
}: PttDispatchCommsProps) {
  return (
    <div className="relative" id="ptt-dispatch-comms-container">
      {/* Comms Floating button */}
      <button
        onClick={() => setIsCommsOpen(!isCommsOpen)}
        className={`fixed bottom-24 right-6 p-4 rounded-full border shadow-xl flex items-center justify-center transition-all duration-300 z-40 cursor-pointer ${
          isCommsOpen 
            ? 'bg-rose-950 border-rose-800 text-rose-400' 
            : 'bg-emerald-950 border-emerald-800 text-emerald-400 hover:bg-emerald-900'
        }`}
        title="Agent Central Dispatch Comms"
      >
        <Radio className={`w-5 h-5 ${isPttRecording ? 'animate-pulse' : ''}`} />
        <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-400 rounded-full animate-ping"></span>
      </button>

      {/* Comms Drawer */}
      <AnimatePresence>
        {isCommsOpen && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.95 }}
            className="fixed bottom-36 right-6 w-80 bg-slate-900/95 border border-slate-800 backdrop-blur-md rounded-2xl shadow-2xl p-4 space-y-4 z-40 flex flex-col"
          >
            <div className="flex justify-between items-center pb-2 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Radio className="w-4 h-4 text-emerald-400" />
                <h4 className="text-xs font-mono font-black text-slate-200 uppercase tracking-widest">
                  Dispatch Comms (Local Log Only)
                </h4>
              </div>
              <button
                onClick={() => setIsCommsOpen(false)}
                className="text-slate-500 hover:text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              {/* No VOIP gateway, dispatch center, or encrypted-log mirroring
                  exists anywhere in this backend -- nothing here records
                  real audio or sends anything over the network. The timer
                  log below is kept on this device only. */}
              <div className="space-y-1">
                <div className="flex justify-between items-center font-mono text-[9px]">
                  <span className="text-slate-500">STATUS</span>
                  <span className="text-amber-400 font-bold">
                    Not connected to any dispatch system
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 font-sans leading-relaxed">
                  Hold the PTT button to time a voice report. No audio is recorded and nothing is sent anywhere -- this only logs the duration locally on this device.
                </p>
              </div>

              {/* Active voice wave simulator during transmission */}
              <Card radius="xl" padding="none" className="p-3 flex flex-col items-center justify-center min-h-[5rem] space-y-2 relative overflow-hidden">
                {isPttRecording ? (
                  <>
                    <div className="flex items-end justify-center gap-1 w-full h-8 px-4 z-10">
                      {pttVisualizer.map((height, i) => (
                        <div 
                          key={i} 
                          className="bg-emerald-500 w-1.5 rounded-full transition-all duration-150"
                          style={{ height: `${height}%` }}
                        ></div>
                      ))}
                    </div>
                    <span className="text-[10px] font-bold text-emerald-400 animate-pulse z-10">
                      TRANSMITTING: {pttTimer}s
                    </span>
                  </>
                ) : (
                  <>
                    <Activity className="w-5 h-5 text-slate-600" />
                    <span className="text-[10px] text-slate-500 font-mono">
                      No active transmission. PTT standby.
                    </span>
                  </>
                )}
              </Card>

              <div className="flex items-center gap-3">
                {/* Desktop Click-To-Toggle PTT button + Hold support */}
                <button
                  type="button"
                  onMouseDown={startPttTransmission}
                  onMouseUp={stopPttTransmission}
                  onMouseLeave={() => { if (isPttRecording) stopPttTransmission(); }}
                  onTouchStart={(e) => { e.preventDefault(); startPttTransmission(); }}
                  onTouchEnd={(e) => { e.preventDefault(); stopPttTransmission(); }}
                  className={`flex-1 py-3 px-4 font-mono font-black uppercase text-xs rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer ${
                    isPttRecording 
                      ? 'bg-rose-600 text-white shadow-lg shadow-rose-600/10' 
                      : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-500/10'
                  }`}
                >
                  <Volume2 className={`w-4 h-4 ${isPttRecording ? 'animate-bounce' : ''}`} />
                  <span>{isPttRecording ? 'RELEASE TO STOP TIMER' : 'HOLD TO TIME (PTT)'}</span>
                </button>
                
                {/* Alternative Toggle Button for easier mouse-free / keyboard trigger */}
                <button
                  onClick={() => {
                    if (isPttRecording) {
                      stopPttTransmission();
                    } else {
                      startPttTransmission();
                    }
                  }}
                  className={`p-3 border rounded-xl transition-colors cursor-pointer ${
                    isPttRecording 
                      ? 'bg-rose-950/40 border-rose-800 text-rose-400' 
                      : 'bg-slate-900 hover:bg-slate-800 border-slate-800 text-slate-400'
                  }`}
                  title={isPttRecording ? "Stop Transmission" : "Click to Toggle Transmission"}
                >
                  <Mic className="w-4 h-4" />
                </button>
              </div>

              {/* Transmission log list */}
              {transmissionLogs.length > 0 && (
                <div className="pt-2 border-t border-slate-900">
                  <span className="text-[9px] text-slate-500 block uppercase font-mono mb-1">Recent Transmissions</span>
                  <div className="space-y-1 text-[9px] font-mono text-slate-400">
                    {transmissionLogs.slice(0, 2).map((log, index) => (
                      <div key={log.id || index} className="flex justify-between bg-slate-900/50 p-1.5 rounded border border-slate-900/80">
                        <span>🎙️ TX {log.audioLength} ({log.time})</span>
                        <span className="text-emerald-400 font-bold">{log.status}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
