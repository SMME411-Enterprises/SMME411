import React from 'react';
import { 
  Wifi, 
  Radio, 
  Activity, 
  Volume2, 
  Mic
} from 'lucide-react';
import { Card } from '../../ui/Card';

export interface DispatchAlert {
  id: number | string;
  msg: string;
  time: string;
  type: 'info' | 'bounty' | 'emergency' | string;
  acknowledged?: boolean;
}

export interface TransmissionLog {
  id?: number | string;
  audioLength: string;
  time: string;
  status: string;
}

interface AgentDispatchCommsHeaderProps {
  isSosActive: boolean;
  sosCountdown: number | null;
  dispatchAlerts: DispatchAlert[];
  setDispatchAlerts: React.Dispatch<React.SetStateAction<any>>;
  isCommsOpen: boolean;
  setIsCommsOpen: (val: boolean) => void;
  cancelSosCountdown: () => void;
  triggerSosActive: () => void;
  isPttRecording: boolean;
  pttVisualizer: number[];
  pttTimer: number;
  startPttTransmission: () => void;
  stopPttTransmission: () => void;
  transmissionLogs: TransmissionLog[];
  onTriggerNotification?: (msg: string, type: 'success' | 'info' | 'alert') => void;
}

export function AgentDispatchCommsHeader({
  isSosActive,
  sosCountdown,
  dispatchAlerts,
  setDispatchAlerts,
  isCommsOpen,
  setIsCommsOpen,
  cancelSosCountdown,
  triggerSosActive,
  isPttRecording,
  pttVisualizer,
  pttTimer,
  startPttTransmission,
  stopPttTransmission,
  transmissionLogs,
  onTriggerNotification
}: AgentDispatchCommsHeaderProps) {
  return (
    <div className={`border-b border-slate-800 transition-all duration-300 ${isSosActive ? 'bg-rose-950/40 border-rose-800/40' : 'bg-slate-900/40'}`}>
      <div className="px-6 py-3 flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
        <div className="flex items-center gap-2.5">
          <span className="relative flex h-2.5 w-2.5 shrink-0">
            <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${isSosActive ? 'bg-rose-400' : 'bg-rose-500'}`}></span>
            <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${isSosActive ? 'bg-rose-400 animate-pulse' : 'bg-rose-500'}`}></span>
          </span>
          <div className="flex items-center gap-1.5">
            <Radio className={`w-4 h-4 text-rose-400 ${isSosActive ? 'animate-bounce' : ''}`} />
            <span className="font-extrabold uppercase text-slate-200 tracking-wider">Field Alerts (local):</span>
          </div>
          <div className="text-[11px] text-slate-300 max-w-md overflow-hidden truncate">
            {isSosActive ? (
              <span className="text-rose-400 font-extrabold animate-pulse uppercase">!!! TERMINAL LOCKED -- SAFETY LOCK (no alert sent anywhere) !!!</span>
            ) : sosCountdown !== null ? (
              <span className="text-amber-400 font-bold">LOCKING TERMINAL IN {sosCountdown}s...</span>
            ) : (
              <span>{dispatchAlerts.find(a => !a.acknowledged)?.msg || "No unread alerts."}</span>
            )}
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          {sosCountdown !== null ? (
            <button
              onClick={cancelSosCountdown}
              className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 rounded text-[10px] uppercase font-bold transition-all cursor-pointer"
            >
              Cancel SOS
            </button>
          ) : (
            <button
              onClick={triggerSosActive}
              className={`px-2.5 py-1 text-[10px] uppercase font-bold rounded border transition-all cursor-pointer ${
                isSosActive 
                  ? 'bg-rose-500 border-rose-600 text-white animate-pulse' 
                  : 'bg-rose-950/40 hover:bg-rose-950/70 border-rose-900/60 text-rose-400 hover:border-rose-500/50'
              }`}
            >
              {isSosActive ? 'Deactivate SOS' : '🚨 Trigger SOS'}
            </button>
          )}

          <button
            onClick={() => setIsCommsOpen(!isCommsOpen)}
            className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 rounded text-[10px] uppercase font-bold transition-colors flex items-center gap-1 cursor-pointer"
          >
            <span>{isCommsOpen ? 'Hide Console' : 'Open Comms Panel'}</span>
            <span className="bg-rose-500/25 text-rose-400 px-1 rounded-full text-[9px] font-bold">
              {dispatchAlerts.filter(a => !a.acknowledged).length}
            </span>
          </button>
        </div>
      </div>

      {isCommsOpen && (
        <div className="px-6 pb-5 border-t border-slate-800/60 grid grid-cols-1 md:grid-cols-2 gap-5 pt-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <Wifi className="w-3.5 h-3.5 text-slate-500" />
                Field Alerts (local only)
              </span>
              <button
                onClick={() => {
                  setDispatchAlerts((prev: any[]) => prev.map((a: any) => ({ ...a, acknowledged: true })));
                  if (onTriggerNotification) onTriggerNotification("All alerts marked as seen.", "info");
                }}
                className="text-[9px] text-slate-500 hover:text-slate-300 underline font-mono cursor-pointer"
              >
                Mark all seen
              </button>
            </div>

            <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
              {dispatchAlerts.map(alert => (
                <div 
                  key={alert.id}
                  className={`p-3 rounded-xl border text-[11px] leading-relaxed transition-all ${
                    alert.acknowledged 
                      ? 'bg-slate-950/30 border-slate-900 text-slate-400' 
                      : alert.type === 'emergency' 
                        ? 'bg-rose-950/20 border-rose-900/40 text-rose-200 shadow-md shadow-rose-950/5' 
                        : alert.type === 'bounty'
                          ? 'bg-amber-950/20 border-amber-900/40 text-amber-200'
                          : 'bg-slate-950 border-slate-800 text-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1 text-[9px] font-mono">
                    <span className="flex items-center gap-1">
                      <span className={`w-1.5 h-1.5 rounded-full ${
                        alert.type === 'emergency' ? 'bg-rose-500 animate-ping' :
                        alert.type === 'bounty' ? 'bg-amber-500' : 'bg-sky-400'
                      }`}></span>
                      <strong className="uppercase">{alert.type} Alert</strong>
                    </span>
                    <span className="text-slate-500">{alert.time}</span>
                  </div>
                  <p>{alert.msg}</p>

                  {!alert.acknowledged && (
                    <div className="mt-2 flex justify-end">
                      <button
                        onClick={() => {
                          setDispatchAlerts((prev: any[]) => prev.map((a: any) => a.id === alert.id ? { ...a, acknowledged: true } : a));
                          if (onTriggerNotification) onTriggerNotification("Alert marked as read.", "success");
                        }}
                        className="px-2 py-0.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded text-[9px] font-bold text-slate-300 transition-colors cursor-pointer"
                      >
                        Mark as Read
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="bg-slate-950 rounded-2xl border border-slate-800 p-4 space-y-4 flex flex-col justify-between">
            <div className="flex justify-between items-center text-[10px] text-slate-400 uppercase font-mono">
              <span>📻 PTT Timer</span>
              <span className="flex items-center gap-1 text-amber-400">
                Not connected to dispatch
              </span>
            </div>
            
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
                    TIMING: {pttTimer}s (not sent anywhere)
                  </span>
                </>
              ) : (
                <>
                  <Activity className="w-5 h-5 text-slate-600" />
                  <span className="text-[10px] text-slate-500 font-mono">
                    PTT standby. No audio is recorded.
                  </span>
                </>
              )}
            </Card>

            <div className="flex items-center gap-3">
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
                <span>{isPttRecording ? 'RELEASE' : 'HOLD TO TIME'}</span>
              </button>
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
              >
                <Mic className="w-4 h-4" />
              </button>
            </div>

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
        </div>
      )}
    </div>
  );
}
