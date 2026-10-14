import React, { useState, useMemo, useEffect, useRef } from 'react';
import { 
  MapPin, 
  Map, 
  ZoomIn, 
  ZoomOut, 
  CheckCircle2, 
  AlertCircle, 
  Navigation,
  Eye,
  Maximize2,
  WifiOff,
  Database,
  ShieldCheck,
  Download,
  RefreshCw,
  FileSpreadsheet
} from 'lucide-react';
import { safeStorage as localStorage } from '../../lib/safeStorage';

interface Visit {
  id: number | string;
  name: string;
  location: string;
  distance: string;
  status: string;
  recommendedStock: string;
}

interface InteractiveVisitsMapProps {
  visits: any[];
  onToggleVisit: (id: any) => void;
  agentName?: string;
}

export function InteractiveVisitsMap({ visits, onToggleVisit, agentName = 'Field Agent' }: InteractiveVisitsMapProps) {
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'visited'>('all');
  const [offlineCached, setOfflineCached] = useState<boolean>(() => {
    try {
      return localStorage.getItem('soweto_map_cached') === 'true';
    } catch {
      return false;
    }
  });

  // Offline route planner states
  const [isRouteActive, setIsRouteActive] = useState<boolean>(true);
  const [routeType, setRouteType] = useState<'shortest' | 'pending-first' | 'revenue-priority'>('shortest');

  const handleToggleCache = () => {
    const newValue = !offlineCached;
    setOfflineCached(newValue);
    try {
      localStorage.setItem('soweto_map_cached', String(newValue));
    } catch (e) {
      console.warn("Failed to persist map offline cache status", e);
    }
  };

  // Hardcoded coordinates for the 4 spaza shops
  const visitCoords: Record<number, { x: number; y: number; zone: string }> = {
    1: { x: 130, y: 90, zone: "Zone 3" },
    2: { x: 280, y: 150, zone: "NY 115" },
    3: { x: 90, y: 220, zone: "Zone 4" },
    4: { x: 330, y: 230, zone: "Zone 1" }
  };

  // Dynamic current position of the signed-in field agent
  const [agentX, setAgentX] = useState<number>(100);
  const [agentY, setAgentY] = useState<number>(120);
  const currentPos = useMemo(() => ({ x: agentX, y: agentY }), [agentX, agentY]);

  // Area limits: Assigned territory zone centered at (200, 150) with radius 140
  const isWithinTerritory = useMemo(() => {
    const dist = Math.sqrt(Math.pow(agentX - 200, 2) + Math.pow(agentY - 150, 2));
    return dist <= 140;
  }, [agentX, agentY]);

  // Audit log types & state
  interface AuditLogEntry {
    id: string;
    timestamp: string;
    action: 'ENTER' | 'EXIT' | 'INITIAL';
    coordinates: { x: number; y: number };
    status: string;
    details: string;
  }

  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([
    {
      id: "init-1",
      timestamp: new Date(Date.now() - 3600000).toLocaleTimeString(),
      action: 'INITIAL',
      coordinates: { x: 100, y: 120 },
      status: "IN ZONE",
      details: "System Initialized inside assigned Soweto-Gugulethu NY 115 sector"
    }
  ]);

  // Keep track of the previous state of isWithinTerritory to detect transitions
  const prevWithinRef = useRef<boolean>(true); // (100, 120) is inside (dist ~104 <= 140)

  useEffect(() => {
    if (prevWithinRef.current !== isWithinTerritory) {
      const timestamp = new Date().toLocaleTimeString();
      const action = isWithinTerritory ? 'ENTER' : 'EXIT';
      const status = isWithinTerritory ? "IN ZONE" : "OUT OF BOUNDS";
      const details = isWithinTerritory
        ? `Entered assigned Soweto-Gugulethu NY 115 sector bounds.`
        : `Breached assigned sector grid limits. Compliance alert triggered!`;

      const newEntry: AuditLogEntry = {
        id: `log-${Date.now()}`,
        timestamp,
        action,
        coordinates: { x: agentX, y: agentY },
        status,
        details
      };

      setAuditLogs(prev => [newEntry, ...prev]);
      prevWithinRef.current = isWithinTerritory;
    }
  }, [isWithinTerritory, agentX, agentY]);

  // Calculate offline optimal route based on selection type
  const optimalRoute = useMemo(() => {
    const list = visits.map(v => ({
      ...v,
      ...(visitCoords[v.id] || { x: 150, y: 150, zone: "Unknown" })
    }));

    if (routeType === 'pending-first') {
      // Prioritize pending audits first
      return [...list].sort((a, b) => {
        if (a.status === 'pending' && b.status === 'visited') return -1;
        if (a.status === 'visited' && b.status === 'pending') return 1;
        return a.id - b.id;
      });
    } else if (routeType === 'revenue-priority') {
      // Prioritize shops with complex recommendations / high value
      return [...list].sort((a, b) => b.recommendedStock.length - a.recommendedStock.length);
    } else {
      // Nearest-neighbor TSP algorithm starting from currentPos
      const path: typeof list = [];
      let current = { x: currentPos.x, y: currentPos.y };
      const unvisited = [...list];

      while (unvisited.length > 0) {
        let bestIndex = 0;
        let bestDist = Infinity;
        for (let i = 0; i < unvisited.length; i++) {
          const d = Math.sqrt(Math.pow(unvisited[i].x - current.x, 2) + Math.pow(unvisited[i].y - current.y, 2));
          if (d < bestDist) {
            bestDist = d;
            bestIndex = i;
          }
        }
        const nextNode = unvisited.splice(bestIndex, 1)[0];
        path.push(nextNode);
        current = { x: nextNode.x, y: nextNode.y };
      }
      return path;
    }
  }, [visits, routeType, currentPos]);

  // Calculate estimated path stats
  const routeStats = useMemo(() => {
    let totalDistPx = 0;
    let current = { x: currentPos.x, y: currentPos.y };
    
    optimalRoute.forEach(node => {
      totalDistPx += Math.sqrt(Math.pow(node.x - current.x, 2) + Math.pow(node.y - current.y, 2));
      current = { x: node.x, y: node.y };
    });

    // Translate pixels to kilometers: e.g., 100px = 1.2km
    const km = (totalDistPx * 0.012).toFixed(1);
    const mins = Math.round(totalDistPx * 0.15); // e.g. 15 mins for every 100px
    return { km, mins };
  }, [optimalRoute]);

  const filteredVisits = useMemo(() => {
    return visits.map(v => ({
      ...v,
      ...(visitCoords[v.id] || { x: 150, y: 150, zone: "Unknown" })
    })).filter(v => {
      if (statusFilter === 'pending') return v.status === 'pending';
      if (statusFilter === 'visited') return v.status === 'visited';
      return true;
    });
  }, [visits, statusFilter]);

  const selectedVisit = useMemo(() => {
    return visits.find(v => v.id === selectedId);
  }, [visits, selectedId]);

  const selectedWithCoords = useMemo(() => {
    if (!selectedVisit) return null;
    return {
      ...selectedVisit,
      ...(visitCoords[selectedVisit.id] || { x: 150, y: 150, zone: "Unknown" })
    };
  }, [selectedVisit]);

  const handleZoomIn = () => setZoomLevel(prev => Math.min(2, prev + 0.25));
  const handleZoomOut = () => setZoomLevel(prev => Math.max(0.75, prev - 0.25));
  const handleResetZoom = () => setZoomLevel(1);

  return (
    <div className="bg-slate-950 border border-slate-800 rounded-3xl overflow-hidden p-5 space-y-4" id="interactive-visits-map-container">
      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-3 border-b border-slate-900">
        <div>
          <h4 className="text-xs font-mono font-extrabold text-slate-100 uppercase tracking-widest flex items-center gap-1.5">
            <Map className="w-4 h-4 text-emerald-400" />
            Tactical Territory Map
          </h4>
          <p className="text-[10px] text-slate-500 font-mono">
            Soweto-NY 115 Grid Network • GPS Live Calibration Active
          </p>
        </div>

        {/* Filters & Offline Cache Toggle */}
        <div className="flex flex-wrap items-center gap-2.5 self-stretch sm:self-auto w-full sm:w-auto">
          <button
            onClick={handleToggleCache}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[10px] font-mono font-bold tracking-tight uppercase cursor-pointer border transition-all ${
              offlineCached
                ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-400 font-extrabold shadow'
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
            id="toggle-offline-cache"
          >
            <WifiOff className="w-3.5 h-3.5" />
            <span>Map Offline Mode {offlineCached ? 'ON' : 'OFF'}</span>
          </button>

          <div className="bg-slate-900 border border-slate-800 p-1 rounded-xl flex gap-1 flex-grow sm:flex-grow-0">
            <button
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1 rounded-lg text-[10px] font-mono tracking-tight font-bold transition-all flex-grow sm:flex-grow-0 cursor-pointer ${
                statusFilter === 'all' 
                  ? 'bg-slate-800 text-emerald-400 font-extrabold shadow' 
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              All ({visits.length})
            </button>
            <button
              onClick={() => setStatusFilter('pending')}
              className={`px-3 py-1 rounded-lg text-[10px] font-mono tracking-tight font-bold transition-all flex-grow sm:flex-grow-0 cursor-pointer ${
                statusFilter === 'pending' 
                  ? 'bg-slate-800 text-amber-400 font-extrabold shadow' 
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Pending ({visits.filter(v => v.status === 'pending').length})
            </button>
            <button
              onClick={() => setStatusFilter('visited')}
              className={`px-3 py-1 rounded-lg text-[10px] font-mono tracking-tight font-bold transition-all flex-grow sm:flex-grow-0 cursor-pointer ${
                statusFilter === 'visited' 
                  ? 'bg-slate-800 text-emerald-400 font-extrabold shadow' 
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Visited ({visits.filter(v => v.status === 'visited').length})
            </button>
          </div>
        </div>
      </div>

      {/* Dynamic Proximity Alert Banner */}
      <div className={`p-3.5 rounded-2xl border transition-all duration-300 ${
        isWithinTerritory
          ? 'bg-emerald-950/20 border-emerald-500/25 text-emerald-300'
          : 'bg-rose-950/40 border-rose-500/40 text-rose-300 shadow-lg animate-pulse'
      }`} id="proximity-alert-banner">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div className="flex items-center gap-2.5">
            <div className={`p-1.5 rounded-lg ${isWithinTerritory ? 'bg-emerald-500/10' : 'bg-rose-500/15 text-rose-400'}`}>
              <AlertCircle className={`w-4 h-4 ${isWithinTerritory ? 'text-emerald-400' : 'text-rose-400 animate-bounce'}`} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-extrabold uppercase tracking-wide">
                  {isWithinTerritory ? 'Territory Lock Active' : 'Boundary Exceeded Warning!'}
                </span>
                <span className={`text-[8px] font-mono px-1.5 py-0.5 rounded uppercase font-black tracking-widest ${
                  isWithinTerritory ? 'bg-emerald-950 text-emerald-400 border border-emerald-500/20' : 'bg-rose-950 text-rose-400 border border-rose-500/30'
                }`}>
                  {isWithinTerritory ? 'IN ZONE' : 'OUT OF BOUNDS'}
                </span>
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5 font-sans leading-tight">
                {isWithinTerritory
                  ? `Field Agent is within assigned Soweto-Gugulethu NY 115 sector bounds. Signal resolution: 1.2m.`
                  : `WARNING: Field Agent has crossed the municipal sector grid limits! Coords: (${agentX}, ${agentY}).`
                }
              </p>
            </div>
          </div>

          {/* Quick simulation / Teleport Presets */}
          <div className="flex flex-wrap gap-1.5 self-end sm:self-auto font-mono text-[9px] font-bold">
            <span className="text-slate-500 self-center mr-1 uppercase">Simulate GPS:</span>
            <button
              onClick={() => { setAgentX(100); setAgentY(120); }}
              className={`px-2 py-1 rounded-lg border transition-all cursor-pointer ${
                agentX === 100 && agentY === 120
                  ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-400'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              HQ (In)
            </button>
            <button
              onClick={() => { setAgentX(200); setAgentY(150); }}
              className={`px-2 py-1 rounded-lg border transition-all cursor-pointer ${
                agentX === 200 && agentY === 150
                  ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-400'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              NY 115 Center (In)
            </button>
            <button
              onClick={() => { setAgentX(330); setAgentY(240); }}
              className={`px-2 py-1 rounded-lg border transition-all cursor-pointer ${
                agentX === 330 && agentY === 240
                  ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-400'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              Grid Edge (In)
            </button>
            <button
              onClick={() => { setAgentX(360); setAgentY(60); }}
              className={`px-2 py-1 rounded-lg border transition-all cursor-pointer ${
                agentX === 360 && agentY === 60
                  ? 'bg-rose-500/15 border-rose-500/35 text-rose-400'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              Outer Border (Out)
            </button>
          </div>
        </div>
      </div>

      {/* Main Map Box */}
      <div className="relative bg-slate-950/60 border border-slate-900 rounded-2xl overflow-hidden h-[300px] w-full select-none" id="visits-tactical-stage">
        {/* SVG Map Canvas */}
        <div 
          className="w-full h-full transition-transform duration-300 ease-out origin-center"
          style={{ transform: `scale(${zoomLevel})` }}
        >
          <svg 
            viewBox="0 0 400 300" 
            className="w-full h-full stroke-slate-800 fill-none cursor-crosshair"
            id="soweto-grid-svg"
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const clickX = ((e.clientX - rect.left) / rect.width) * 400;
              const clickY = ((e.clientY - rect.top) / rect.height) * 300;
              setAgentX(Math.round(clickX));
              setAgentY(Math.round(clickY));
            }}
          >
            {/* Ambient Background Grid Pattern */}
            <defs>
              <pattern id="grid-dots" width="20" height="20" patternUnits="userSpaceOnUse">
                <circle cx="2" cy="2" r="1" fill="#1e293b" opacity="0.6" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid-dots)" />

            {/* Assigned Territory Sector Boundary overlay */}
            <circle
              cx="200"
              cy="150"
              r="140"
              fill={isWithinTerritory ? "rgba(16, 185, 129, 0.02)" : "rgba(239, 68, 68, 0.02)"}
              stroke={isWithinTerritory ? "rgba(16, 185, 129, 0.3)" : "rgba(239, 68, 68, 0.45)"}
              strokeWidth="2"
              strokeDasharray="4 6"
              className="transition-all duration-300"
            />
            <circle
              cx="200"
              cy="150"
              r="142"
              fill="none"
              stroke={isWithinTerritory ? "rgba(16, 185, 129, 0.08)" : "rgba(239, 68, 68, 0.15)"}
              strokeWidth="1"
            />
            <text
              x="200"
              y="28"
              textAnchor="middle"
              fill={isWithinTerritory ? "#10b981" : "#ef4444"}
              fontSize="7"
              fontFamily="monospace"
              fontWeight="bold"
              opacity="0.6"
              className="transition-colors duration-300"
            >
              {isWithinTerritory ? "ASSIGNED SECTOR BOUNDARY" : "⚠️ SECTOR BOUNDARY BREACHED"}
            </text>

            {/* Simulated Grid Coordinates Axes */}
            <line x1="0" y1="150" x2="400" y2="150" stroke="#1e293b" strokeWidth="0.5" strokeDasharray="3 3" />
            <line x1="200" y1="0" x2="200" y2="300" stroke="#1e293b" strokeWidth="0.5" strokeDasharray="3 3" />

            {/* Township Street Infrastructure / Arterial Roads (glowing background paths) */}
            {/* Chris Hani Arterial Road */}
            <path 
              d="M -10,60 C 100,50 180,110 240,150 C 300,190 350,170 410,180" 
              stroke="#334155" 
              strokeWidth="4" 
              strokeLinecap="round" 
              opacity="0.8"
            />
            <path 
              d="M -10,60 C 100,50 180,110 240,150 C 300,190 350,170 410,180" 
              stroke="#10b981" 
              strokeWidth="1.2" 
              strokeLinecap="round" 
              strokeDasharray="4 4"
              opacity="0.5"
            />

            {/* Soweto Highway Secondary */}
            <path 
              d="M 50,-10 C 100,110 80,180 90,310" 
              stroke="#1e293b" 
              strokeWidth="2.5" 
              strokeLinecap="round"
            />

            {/* NY 115 Avenue */}
            <path 
              d="M 200,-10 C 240,90 280,150 280,310" 
              stroke="#334155" 
              strokeWidth="2.5" 
              strokeLinecap="round"
            />
            <path 
              d="M 200,-10 C 240,90 280,150 280,310" 
              stroke="#64748b" 
              strokeWidth="0.8" 
              strokeLinecap="round" 
              strokeDasharray="2 2"
            />

            {/* Inner Township Grid Blocks */}
            <rect x="130" y="20" width="40" height="25" rx="4" stroke="#1e293b" strokeWidth="1" fill="#090d16" opacity="0.6" />
            <rect x="250" y="40" width="35" height="30" rx="4" stroke="#1e293b" strokeWidth="1" fill="#090d16" opacity="0.6" />
            <rect x="40" y="160" width="30" height="40" rx="4" stroke="#1e293b" strokeWidth="1" fill="#090d16" opacity="0.6" />
            <rect x="140" y="220" width="50" height="30" rx="4" stroke="#1e293b" strokeWidth="1" fill="#090d16" opacity="0.6" />

            {/* Landmark Graphic: Soweto Orlando Towers representation */}
            <g transform="translate(190, 45)" className="opacity-40">
              <ellipse cx="15" cy="20" rx="10" ry="4" stroke="#475569" strokeWidth="1" />
              <path d="M 5,20 L 7,2 A 1 1 0 0 1 15,2 L 25,20" stroke="#475569" strokeWidth="1.2" />
              <ellipse cx="15" cy="2" rx="4" ry="1.5" stroke="#475569" strokeWidth="1" />
              <text x="15" y="-3" textAnchor="middle" fill="#94a3b8" fontSize="6" fontFamily="monospace" fontWeight="bold">ORLANDO TOWERS</text>
            </g>

            {/* HUD Rings & Coordinate Details */}
            <circle cx="200" cy="150" r="110" stroke="#10b981" strokeWidth="0.5" strokeDasharray="1 10" opacity="0.25" />
            <circle cx="200" cy="150" r="115" stroke="#10b981" strokeWidth="0.5" strokeDasharray="4 6" opacity="0.15" />

            {/* Street labels */}
            <text x="95" y="45" fill="#475569" fontSize="6" fontFamily="monospace" transform="rotate(-3, 95, 45)">CHRIS HANI RD</text>
            <text x="245" y="110" fill="#475569" fontSize="6" fontFamily="monospace" transform="rotate(72, 245, 110)">NY 115 AVE</text>
            <text x="350" y="285" fill="#475569" fontSize="6" fontFamily="monospace">GPS CATCH-4</text>

            {/* ROUTE DOTTED LINE: Draw animated path from current agent position to the selected spaza */}
            {selectedWithCoords && !isRouteActive && (
              <line 
                x1={currentPos.x} 
                y1={currentPos.y} 
                x2={selectedWithCoords.x} 
                y2={selectedWithCoords.y} 
                stroke="#38bdf8" 
                strokeWidth="1.5" 
                strokeDasharray="4 4" 
                className="animate-[dash_10s_linear_infinite]"
              />
            )}

            {/* MULTI-WAYPOINT OFFLINE OPTIMAL ROUTE PATH */}
            {isRouteActive && (
              <path
                d={`M ${currentPos.x} ${currentPos.y} ${optimalRoute.map(n => `L ${n.x} ${n.y}`).join(' ')}`}
                stroke="#10b981"
                strokeWidth="1.8"
                strokeDasharray="6 4"
                className="animate-route-path"
                fill="none"
              />
            )}

            {/* 1. current position dot (Gugulethu HQ/Mobile Station) */}
            <g transform={`translate(${currentPos.x}, ${currentPos.y})`} className="transition-all duration-300">
              <circle 
                cx="0" 
                cy="0" 
                r={isWithinTerritory ? "12" : "18"} 
                className={`transition-all duration-300 ${
                  isWithinTerritory 
                    ? 'fill-sky-500/15 stroke-sky-500/30 animate-ping' 
                    : 'fill-rose-500/25 stroke-rose-500/40 animate-ping'
                }`} 
              />
              <circle 
                cx="0" 
                cy="0" 
                r="6" 
                className={`${
                  isWithinTerritory ? 'fill-sky-500' : 'fill-rose-500'
                } stroke-slate-950 stroke-[1.5] transition-colors duration-300`} 
              />
              <polygon points="0,-2 2,2 -2,2" fill="#fff" transform="scale(0.8)" />
            </g>

            {/* Dynamic Spaza Markers */}
            {filteredVisits.map((v) => {
              const isSelected = selectedId === v.id;
              const isVisited = v.status === 'visited';

              return (
                <g 
                  key={v.id} 
                  transform={`translate(${v.x}, ${v.y})`}
                  className="cursor-pointer group"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedId(isSelected ? null : v.id);
                  }}
                >
                  {/* Glowing Radar Background standard animations */}
                  <circle 
                    cx="0" 
                    cy="0" 
                    r={isSelected ? "18" : "11"} 
                    className={`transition-all duration-300 ${
                      isVisited 
                        ? 'fill-emerald-500/10 stroke-emerald-500/20' 
                        : 'fill-amber-500/10 stroke-amber-500/20 animate-pulse'
                    }`} 
                  />
                  
                  {/* Pointer arrow helper */}
                  <circle 
                    cx="0" 
                    cy="0" 
                    r="4" 
                    className={`${
                      isVisited 
                        ? 'fill-emerald-400 group-hover:fill-emerald-300' 
                        : 'fill-amber-400 group-hover:fill-amber-300 animate-pulse'
                    } transition-colors stroke-slate-950 stroke-1`} 
                  />

                  {/* Waypoint Number Badge */}
                  {isRouteActive && (() => {
                    const idx = optimalRoute.findIndex(node => node.id === v.id);
                    if (idx === -1) return null;
                    return (
                      <g transform="translate(11, -11)">
                        <circle cx="0" cy="0" r="6" fill="#10b981" stroke="#090d16" strokeWidth="1" />
                        <text x="0" y="2.5" textAnchor="middle" fontSize="7" fontWeight="black" fill="#000" fontFamily="sans-serif">
                          {idx + 1}
                        </text>
                      </g>
                    );
                  })()}

                  {/* Tiny text code number on top of node */}
                  <text 
                    y="-12" 
                    textAnchor="middle" 
                    className="font-mono text-[8px] font-bold fill-slate-400 select-none group-hover:fill-slate-100 transition-colors bg-slate-950"
                  >
                    SPZ-0{v.id}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Dynamic Navigation Line Map Legend Overlay */}
        <div className="absolute top-3 left-3 bg-slate-950/85 backdrop-blur-md px-2.5 py-1.5 border border-slate-800 rounded-xl space-y-1 font-mono text-[9px] pointer-events-none">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-sky-400"></span>
            <span className="text-slate-300">Ambassador Gugulethu (HQ)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-amber-400"></span>
            <span className="text-slate-300">Pending Spaza Audit Line</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
            <span className="text-slate-300">Visited / Synced Co-ops</span>
          </div>
        </div>

        {/* Offline Cache Badge */}
        {offlineCached && (
          <div className="absolute bottom-3 left-3 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 backdrop-blur-md px-2.5 py-1.5 rounded-xl text-[10px] font-mono font-bold flex items-center gap-1.5" id="map-cached-badge">
            <Database className="w-3.5 h-3.5 text-emerald-400" />
            <span>CACHED</span>
          </div>
        )}

        {/* Zoom Controls inside Box */}
        <div className="absolute bottom-3 right-3 flex items-center bg-slate-950/92 border border-slate-800 p-1 rounded-xl shadow-lg gap-1">
          <button 
            onClick={handleZoomIn} 
            className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
            title="Zoom In"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button 
            onClick={handleZoomOut} 
            className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
            title="Zoom Out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button 
            onClick={handleResetZoom} 
            className="p-1.5 hover:bg-slate-800 text-[9.5px] font-mono text-slate-400 hover:text-white rounded-lg transition-colors px-1 cursor-pointer"
            title="Reset Scope"
          >
            1x
          </button>
        </div>

        {/* Routing GPS Coordinate HUD */}
        {selectedWithCoords && (
          <div className="absolute top-3 right-3 bg-slate-950/92 border border-slate-800 rounded-xl px-2.5 py-1.5 text-[9px] font-mono text-cyan-400 flex items-center gap-1.5 animate-pulse">
            <Navigation className="w-3 h-3 text-cyan-400" />
            <span>ROUTE LOCKED: {selectedWithCoords.distance}</span>
          </div>
        )}
      </div>

      {/* Floating Detail Dashboard Panel right below the map when a node is clicked */}
      {/* REAL-TIME OFFLINE ROUTE PLANNER CONTROLS */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 mt-2 space-y-4 font-sans" id="offline-route-planner-panel">
        <style dangerouslySetInnerHTML={{__html: `
          @keyframes route-glow-anim {
            0% { stroke-dashoffset: 0; }
            100% { stroke-dashoffset: -20; }
          }
          .animate-route-path {
            animation: route-glow-anim 1.5s linear infinite;
          }
        `}} />

        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-3 border-b border-slate-800/60">
          <div className="space-y-0.5">
            <h5 className="text-xs font-mono font-extrabold text-slate-200 uppercase tracking-widest flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Offline GPS Route Planner
            </h5>
            <p className="text-[10px] text-slate-400">
              Compute optimal walking paths completely offline using localized DSP algorithms
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsRouteActive(!isRouteActive)}
              className={`px-3 py-1.5 rounded-xl font-mono text-[9px] font-bold uppercase border transition-all cursor-pointer ${
                isRouteActive
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                  : 'bg-slate-950 border-slate-800 text-slate-500 hover:text-slate-300'
              }`}
            >
              Overlay: {isRouteActive ? 'ACTIVE' : 'MUTED'}
            </button>
          </div>
        </div>

        {/* Strategy Selector & Dynamic Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 items-stretch">
          <div className="bg-slate-950 border border-slate-800 p-3 rounded-xl space-y-2 flex flex-col justify-between">
            <span className="text-[9px] uppercase font-bold text-slate-500 block font-mono">Routing Strategy</span>
            <select
              value={routeType}
              onChange={(e: any) => setRouteType(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 p-2 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-emerald-500 font-mono"
            >
              <option value="shortest">Shortest Walk (TSP TSP-Grid)</option>
              <option value="pending-first">Pending Audits First</option>
              <option value="revenue-priority">Stock Demand Priority</option>
            </select>
          </div>

          <div className="bg-slate-950 border border-slate-800 p-3 rounded-xl space-y-1 flex flex-col justify-center text-center">
            <span className="text-[9px] uppercase font-bold text-slate-500 block font-mono">Total Planned Distance</span>
            <span className="text-xl font-black text-slate-200 font-mono">{routeStats.km} km</span>
            <span className="text-[9px] text-slate-400">based on NY 115 township grids</span>
          </div>

          <div className="bg-slate-950 border border-slate-800 p-3 rounded-xl space-y-1 flex flex-col justify-center text-center">
            <span className="text-[9px] uppercase font-bold text-slate-500 block font-mono">Est. Transit Duration</span>
            <span className="text-xl font-black text-emerald-400 font-mono">~{routeStats.mins} Mins</span>
            <span className="text-[9px] text-slate-400">at 4.5 km/h average pace</span>
          </div>
        </div>

        {/* Sequence Waypoint Checklist */}
        <div className="space-y-2 font-mono">
          <span className="text-[9px] uppercase font-bold text-slate-500 block font-mono">Sequence Waypoint Checklist</span>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {optimalRoute.map((node, idx) => {
              const isDone = node.status === 'visited';
              return (
                <div
                  key={node.id}
                  onClick={() => setSelectedId(node.id)}
                  className={`p-2.5 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-1.5 ${
                    selectedId === node.id
                      ? 'bg-emerald-950/10 border-emerald-500/40 text-slate-200'
                      : isDone
                      ? 'bg-slate-950/40 border-slate-900 text-slate-500 opacity-60'
                      : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[9px] font-black bg-slate-900 border border-slate-800 px-1.5 py-0.5 rounded text-slate-400">
                      #{idx + 1}
                    </span>
                    <span className={`text-[8.5px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded ${
                      isDone ? 'bg-emerald-950 text-emerald-400' : 'bg-amber-950 text-amber-400'
                    }`}>
                      {node.status}
                    </span>
                  </div>

                  <div className="space-y-0.5">
                    <h6 className="text-xs font-black truncate text-slate-200">{node.name}</h6>
                    <p className="text-[9px] text-slate-400 leading-tight truncate">{node.location}</p>
                  </div>

                  <div className="text-[8.5px] text-slate-500 border-t border-slate-900/50 pt-1">
                    Req: <span className="text-slate-300 font-bold">{node.recommendedStock.split(',')[0]}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {selectedWithCoords ? (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3 shadow-xl transition-all duration-300 animate-fadeIn" id="map-node-inspector-pane">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="space-y-0.5">
              <span className="text-[10px] uppercase tracking-wider font-mono font-bold text-slate-500">
                Selected Grid Node • SPZ-0{selectedWithCoords.id}
              </span>
              <h5 className="font-bold text-sm text-white">{selectedWithCoords.name}</h5>
              <p className="text-xxs text-slate-400 font-mono flex items-center gap-1 leading-snug">
                <MapPin className="w-2.5 h-2.5 text-rose-500 shrink-0" />
                {selectedWithCoords.location}
              </p>
            </div>
            
            <div className="flex items-center gap-2">
              <span className={`text-[10px] font-mono px-2.5 py-1 rounded-full font-bold uppercase ${
                selectedWithCoords.status === 'visited' 
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                  : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
              }`}>
                {selectedWithCoords.status}
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2.5 border-t border-slate-800">
            <div className="text-[10px] font-mono text-slate-400 leading-tight">
              <div>RANGE ESTIMATION: <strong className="text-slate-200">{selectedWithCoords.distance}</strong></div>
              <div className="mt-0.5">PROPOSED VELOCITY: <strong className="text-indigo-400">{selectedWithCoords.recommendedStock}</strong></div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => setSelectedId(null)}
                className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xxs font-mono font-bold transition-all cursor-pointer"
              >
                Clear Focus
              </button>
              <button
                onClick={() => onToggleVisit(selectedWithCoords.id)}
                className={`px-3 py-1.5 rounded-lg text-xxs font-mono font-bold uppercase transition-all flex items-center justify-center gap-1 h-full cursor-pointer ${
                  selectedWithCoords.status === 'visited'
                    ? 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-900'
                    : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                }`}
              >
                {selectedWithCoords.status === 'visited' ? (
                  <>
                    <AlertCircle className="w-3 h-3" />
                    <span>Undo Check</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3 h-3" />
                    <span>Check Out Visit</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="p-4 bg-slate-900/50 border border-dashed border-slate-800 rounded-2xl text-center">
          <p className="text-slate-400 text-xs font-mono">
            💡 Click on any spaza map pin (<span className="text-amber-400">●</span> or <span className="text-emerald-400">●</span>) to trigger tactical routing, calculate distance, and perform instant client check-ins.
          </p>
        </div>
      )}

      {/* Geofence Compliance Audit Log Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-4 shadow-xl" id="geofence-compliance-audit-log">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-indigo-400" />
            <div>
              <h4 className="text-xs font-black text-slate-200 uppercase tracking-wider">Territory Geofence Compliance Audit Log 📋</h4>
              <p className="text-[10px] text-slate-400 mt-0.5">Automated high-fidelity boundary verification & agent activity timestamp ledger</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                const text = JSON.stringify(auditLogs, null, 2);
                const blob = new Blob([text], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `smme411_geofence_audit_${Date.now()}.json`;
                a.click();
                URL.revokeObjectURL(url);
              }}
              className="px-2 py-1 bg-slate-800 hover:bg-slate-800 text-slate-300 border border-slate-800 rounded-lg text-xxs font-mono font-bold transition-all flex items-center gap-1.5 cursor-pointer"
              title="Download Audit Log as JSON"
            >
              <Download className="w-3 h-3 text-indigo-400" />
              <span>Export JSON</span>
            </button>
            <button
              onClick={() => {
                setAuditLogs([
                  {
                    id: "init-reset",
                    timestamp: new Date().toLocaleTimeString(),
                    action: 'INITIAL',
                    coordinates: { x: agentX, y: agentY },
                    status: isWithinTerritory ? "IN ZONE" : "OUT OF BOUNDS",
                    details: `System reset log. Currently ${isWithinTerritory ? 'inside' : 'outside'} assigned Soweto-Gugulethu NY 115 sector`
                  }
                ]);
              }}
              className="px-2 py-1 bg-slate-800 hover:bg-slate-800 text-slate-300 border border-slate-800 rounded-lg text-xxs font-mono font-bold transition-all flex items-center gap-1.5 cursor-pointer"
              title="Reset Audit Log"
            >
              <RefreshCw className="w-3 h-3 text-slate-400" />
              <span>Clear</span>
            </button>
          </div>
        </div>

        {/* Audit Log Timeline */}
        <div className="space-y-2 max-h-[180px] overflow-y-auto pr-1">
          {auditLogs.map((log) => {
            const isEnter = log.action === 'ENTER' || (log.action === 'INITIAL' && log.status === 'IN ZONE');
            return (
              <div 
                key={log.id} 
                className={`p-2.5 rounded-xl border flex items-start gap-3 transition-colors ${
                  isEnter 
                    ? 'bg-emerald-950/10 border-emerald-500/15 hover:bg-emerald-950/20' 
                    : 'bg-rose-950/10 border-rose-500/15 hover:bg-rose-950/20'
                }`}
              >
                <div className={`p-1 rounded-lg mt-0.5 ${isEnter ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'}`}>
                  <ShieldCheck className="w-3.5 h-3.5" />
                </div>
                <div className="flex-1 space-y-1">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[10px] font-mono">
                    <div className="flex items-center gap-2">
                      <span className={`px-1.5 py-0.5 rounded font-black text-[8px] tracking-wide ${
                        isEnter ? 'bg-emerald-900/40 text-emerald-400 border border-emerald-500/20' : 'bg-rose-900/40 text-rose-400 border border-rose-500/20'
                      }`}>
                        {log.action}
                      </span>
                      <span className="text-slate-300 font-bold">{agentName}</span>
                    </div>
                    <span className="text-slate-500 text-[9px]">{log.timestamp}</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{log.details}</p>
                  <div className="text-[9px] text-slate-500 font-mono flex items-center gap-2">
                    <span>GPS Grid Coords: ({log.coordinates.x}, {log.coordinates.y})</span>
                    <span>•</span>
                    <span className={isEnter ? 'text-emerald-500' : 'text-rose-500'}>{log.status}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
