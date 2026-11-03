// src/components/admin/FieldAgentTelemetryPanel.tsx
import React, { useState } from 'react';
import { 
  MapPin, 
  ShieldCheck, 
  Radio, 
  Camera, 
  UserCheck, 
  AlertTriangle, 
  Mic, 
  MicOff, 
  Crosshair,
  Compass,
  CheckCircle,
  Navigation
} from 'lucide-react';
import { 
  GeoFenceVerificationEngine, 
  FieldVerificationSession, 
  TownshipWardBoundary 
} from '../../lib/verification/GeoFenceVerificationEngine';

interface FieldAgentTelemetryPanelProps {
  triggerNotification?: (title: string, message: string, type?: 'success' | 'info' | 'alert') => void;
}

export const FieldAgentTelemetryPanel: React.FC<FieldAgentTelemetryPanelProps> = ({ triggerNotification }) => {
  const [sessions, setSessions] = useState<FieldVerificationSession[]>(GeoFenceVerificationEngine.getSessions());
  const [wards] = useState<TownshipWardBoundary[]>(GeoFenceVerificationEngine.TOWNSHIP_WARDS);
  const [isPttActive, setIsPttActive] = useState(false);
  const [selectedSession, setSelectedSession] = useState<FieldVerificationSession | null>(sessions[0] || null);

  const handleTogglePtt = () => {
    const nextState = !isPttActive;
    setIsPttActive(nextState);
    if (nextState) {
      if (triggerNotification) {
        triggerNotification("PTT Demo Toggled 🎙️", "Demo state only -- no real audio/radio channel exists in this app.", "info");
      }
    } else {
      if (triggerNotification) {
        triggerNotification("PTT Channel Muted", "Dispatch microphone muted.", "info");
      }
    }
  };

  const handleSimulateFieldAudit = () => {
    const newSession = GeoFenceVerificationEngine.createVerificationAudit({
      targetBusinessName: 'Sakhile Hardware & Spares (Pty) Ltd',
      agentName: 'Bongani Sithole (Ward 22 Inspector)',
      ward: 'GP-TEMBISA-03 (Tembisa Commercial Corridor)',
      distanceToPremisesMeters: 8,
      geoFenceStatus: 'INSIDE_PREMISES'
    });

    setSessions(GeoFenceVerificationEngine.getSessions());
    setSelectedSession(newSession);

    // Demo only: no real GPS/EXIF/DHA check ran and no trust score changed --
    // see GeoFenceVerificationEngine's module comment.
    if (triggerNotification) {
      triggerNotification("Demo Audit Added 📍", "Simulated session added for UI testing -- no real GPS, EXIF, or DHA biometric check was performed, and no trust score was changed.", "info");
    }
  };

  return (
    <div className="space-y-6" id="field-agent-telemetry">
      {/* Header Banner */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 backdrop-blur-md shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
              <MapPin className="w-4 h-4" />
            </div>
            <h2 className="text-lg font-black text-slate-100 tracking-tight">Field Agent Geo-Fencing & Proof-of-Presence Telemetry</h2>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-amber-500/20 text-amber-300 border border-amber-500/30">
              DEMO -- NOT CONNECTED TO REAL GPS/EXIF/DHA
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Preview of planned on-site audit tracking (GPS geo-fencing, camera EXIF inspection, DHA biometric matching). None of these checks are wired to a real device, photo, or government API yet -- every session below is simulated and does not affect any business's real Trust Passport.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* PTT Push-to-Talk Button */}
          <button
            onClick={handleTogglePtt}
            className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold font-mono uppercase transition-all shadow-lg ${
              isPttActive
                ? 'bg-rose-600 text-white animate-pulse shadow-rose-900/40 ring-2 ring-rose-400'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
            }`}
          >
            {isPttActive ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5 text-slate-400" />}
            {isPttActive ? 'PTT Transmitting...' : 'Hold to Talk (PTT)'}
          </button>

          <button
            onClick={handleSimulateFieldAudit}
            className="flex items-center gap-2 px-3 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all shadow-lg shadow-indigo-900/30"
          >
            <Navigation className="w-3.5 h-3.5" />
            Add Demo Audit Session
          </button>
        </div>
      </div>

      {/* Main Grid: Wards Map & Audit Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Live Field Audits Table */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-slate-900/70 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                <Radio className="w-4 h-4 text-amber-400" />
                Demo Proof-of-Presence Sessions
              </h3>
              <span className="text-[10px] font-mono text-amber-400 flex items-center gap-1">
                <AlertTriangle className="w-3 h-3" />
                No Live GPS Stream Connected
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300 font-mono">
                <thead className="bg-slate-950/60 text-[10px] text-slate-400 uppercase border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-4">Audit ID</th>
                    <th className="py-3 px-4">Field Agent</th>
                    <th className="py-3 px-4">Business / Ward</th>
                    <th className="py-3 px-4">Geo-Fence</th>
                    <th className="py-3 px-4">EXIF & DHA</th>
                    <th className="py-3 px-4">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {sessions.map((session) => (
                    <tr 
                      key={session.id} 
                      onClick={() => setSelectedSession(session)}
                      className={`hover:bg-slate-800/40 cursor-pointer transition-colors ${
                        selectedSession?.id === session.id ? 'bg-indigo-950/20 ring-1 ring-inset ring-indigo-500/30' : ''
                      }`}
                    >
                      <td className="py-3 px-4 font-bold text-slate-100">{session.id}</td>
                      <td className="py-3 px-4 text-slate-300">
                        <span>{session.agentName.split(' ')[0]} {session.agentName.split(' ')[1]}</span>
                        <span className="text-[10px] text-slate-500 block">{session.agentId}</span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-slate-100 font-bold block">{session.targetBusinessName}</span>
                        <span className="text-[10px] text-indigo-400">{session.ward}</span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-col">
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold w-fit ${
                            session.geoFenceStatus === 'INSIDE_PREMISES'
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                              : session.geoFenceStatus === 'NEARBY'
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                              : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                          }`}>
                            <MapPin className="w-2.5 h-2.5" />
                            {session.distanceToPremisesMeters}m ({session.geoFenceStatus})
                          </span>
                          <span className="text-[9px] text-slate-500 mt-0.5">±{session.gpsCoordinates.accuracyMeters}m accuracy</span>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5 text-[10px]">
                          <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 flex items-center gap-1" title="Demo data -- no real photo was inspected">
                            <Camera className="w-2.5 h-2.5" /> EXIF (demo)
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700 flex items-center gap-1" title="Demo data -- no real DHA biometric check ran">
                            <UserCheck className="w-2.5 h-2.5" /> DHA (demo)
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <button
                          onClick={(e) => { e.stopPropagation(); setSelectedSession(session); }}
                          className="text-[10px] text-indigo-400 hover:text-indigo-300 underline font-bold"
                        >
                          Inspect
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Township Wards Grid */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 shadow-xl">
            <h4 className="text-xs font-mono font-bold uppercase text-slate-400 mb-3 flex items-center gap-2">
              <Compass className="w-3.5 h-3.5 text-indigo-400" /> Registered Township Geo-Fence Corridors
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {wards.map((ward) => (
                <div key={ward.wardCode} className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80 font-mono text-[11px]">
                  <span className="font-bold text-slate-100 block truncate">{ward.name}</span>
                  <span className="text-[10px] text-slate-500 block">{ward.wardCode} • {ward.province}</span>
                  <div className="flex items-center justify-between mt-1 text-[10px] text-emerald-400">
                    <span>Radius: {ward.radiusKm} km</span>
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Col: Selected Session Cryptographic Attestation Inspector */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-4">
              <h4 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-indigo-400" />
                Proof-of-Presence Dossier (Demo)
              </h4>
              <span className="text-[10px] font-mono text-amber-300 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">
                Simulated Session
              </span>
            </div>

            {selectedSession ? (
              <div className="space-y-4 text-xs font-mono">
                <div>
                  <span className="text-[10px] text-slate-500 uppercase block">Target Enterprise</span>
                  <span className="font-bold text-slate-100 text-sm block">{selectedSession.targetBusinessName}</span>
                  <span className="text-slate-400 text-[11px]">{selectedSession.targetBusinessId}</span>
                </div>

                <div className="p-3 bg-slate-950/70 rounded-xl border border-slate-800 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Auditing Officer:</span>
                    <span className="text-slate-100 font-bold">{selectedSession.agentName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">GPS Coordinates:</span>
                    <span className="text-indigo-300 font-bold">
                      {selectedSession.gpsCoordinates.latitude}, {selectedSession.gpsCoordinates.longitude}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Distance to Pin:</span>
                    <span className="text-emerald-400 font-bold">{selectedSession.distanceToPremisesMeters} meters</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Device Hardware:</span>
                    <span className="text-slate-300 truncate max-w-[140px]">
                      {selectedSession.exifMetadataProof.cameraModel}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">DHA Live Biometrics:</span>
                    <span className="text-amber-300 font-bold">NOT CHECKED (demo)</span>
                  </div>
                </div>

                <div>
                  <span className="text-[10px] text-slate-500 uppercase block mb-1">On-Chain Attestation Hash</span>
                  <div className="p-2.5 bg-slate-950 rounded-lg border border-slate-800/80 text-[10px] text-indigo-400 break-all select-all font-mono">
                    {selectedSession.attestationHash}
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-12 text-slate-500 text-xs">
                Select an audit session to inspect cryptographic telemetry.
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-slate-800 mt-4">
            <div className="flex items-center gap-2 text-[11px] text-amber-300 font-mono">
              <AlertTriangle className="w-3.5 h-3.5" />
              Demo only -- does not change any business's real Trust Passport
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
