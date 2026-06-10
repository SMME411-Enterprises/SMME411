import React, { useState, useMemo } from 'react';
import { 
  MapPin, 
  Map, 
  ZoomIn, 
  ZoomOut, 
  CheckCircle2, 
  AlertCircle, 
  Navigation,
  Eye,
  Maximize2
} from 'lucide-react';

interface Visit {
  id: number;
  name: string;
  location: string;
  distance: string;
  status: string;
  recommendedStock: string;
}

interface InteractiveVisitsMapProps {
  visits: Visit[];
  onToggleVisit: (id: number) => void;
}

export function InteractiveVisitsMap({ visits, onToggleVisit }: InteractiveVisitsMapProps) {
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'visited'>('all');

  // Hardcoded coordinates for the 4 spaza shops
  const visitCoords: Record<number, { x: number; y: number; zone: string }> = {
    1: { x: 130, y: 90, zone: "Zone 3" },
    2: { x: 280, y: 150, zone: "NY 115" },
    3: { x: 90, y: 220, zone: "Zone 4" },
    4: { x: 330, y: 230, zone: "Zone 1" }
  };

  // Static current position of the Field Ambassador (Officer Gugulethu)
  const currentPos = { x: 50, y: 60 };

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

        {/* Filters */}
        <div className="flex items-center gap-1.5 self-stretch sm:self-auto">
          <div className="bg-slate-900 border border-slate-850 p-1 rounded-xl flex gap-1 w-full sm:w-auto">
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
                  ? 'bg-slate-800 text-emerald-450 font-extrabold shadow' 
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Visited ({visits.filter(v => v.status === 'visited').length})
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
            className="w-full h-full stroke-slate-800 fill-none"
            id="soweto-grid-svg"
          >
            {/* Ambient Background Grid Pattern */}
            <defs>
              <pattern id="grid-dots" width="20" height="20" patternUnits="userSpaceOnUse">
                <circle cx="2" cy="2" r="1" fill="#1e293b" opacity="0.6" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid-dots)" />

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
            {selectedWithCoords && (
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

            {/* 1. current position dot (Gugulethu HQ/Mobile Station) */}
            <g transform={`translate(${currentPos.x}, ${currentPos.y})`}>
              <circle cx="0" cy="0" r="10" className="fill-sky-500/15 stroke-sky-500/30 animate-ping" />
              <circle cx="0" cy="0" r="5" className="fill-sky-500 stroke-slate-950 stroke-[1.5]" />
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
                  onClick={() => setSelectedId(isSelected ? null : v.id)}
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

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2.5 border-t border-slate-850">
            <div className="text-[10px] font-mono text-slate-400 leading-tight">
              <div>RANGE ESTIMATION: <strong className="text-slate-200">{selectedWithCoords.distance}</strong></div>
              <div className="mt-0.5">PROPOSED VELOCITY: <strong className="text-indigo-400">{selectedWithCoords.recommendedStock}</strong></div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => setSelectedId(null)}
                className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-750 text-slate-300 rounded-lg text-xxs font-mono font-bold transition-all cursor-pointer"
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
    </div>
  );
}
