import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  MapPin,
  Map,
  ZoomIn,
  ZoomOut,
  CheckCircle2,
  AlertCircle,
  Navigation,
  WifiOff,
  Database,
  ShieldCheck,
  Download,
  RefreshCw,
  Crosshair
} from 'lucide-react';
import { safeStorage as localStorage } from '../../lib/safeStorage';
import { Card } from '../ui/Card';
import { StatusBadge } from '../ui/StatusBadge';
import { geocodeLocationText, projectToCanvas, haversineDistanceKm, type GeocodedPoint } from '../../lib/geo/southAfricaGeocoding';

interface Visit {
  id: string | number;
  name: string;
  location: string;
  distance: string;
  status: string;
  recommendedStock: string;
}

interface AgentGps {
  latitude: number;
  longitude: number;
  accuracy: number;
  status: 'acquiring' | 'locked' | 'fallback';
}

interface InteractiveVisitsMapProps {
  visits: any[];
  onToggleVisit: (id: any) => void;
  agentName?: string;
  area?: string;
  currentGps?: AgentGps;
  isAcquiringGps?: boolean;
  refreshAgentGps?: (selectedArea?: string) => void;
}

const CANVAS_WIDTH = 400;
const CANVAS_HEIGHT = 300;
const WALKING_KMH = 4.5;
// Soweto/Khayelitsha-scale townships are genuinely several km across --
// this is a disclosed approximation of a township's extent, not a
// surveyed ward boundary (no such boundary is tracked anywhere in this
// codebase for a live agent).
const APPROX_TOWNSHIP_RADIUS_KM = 8;

export function InteractiveVisitsMap({ visits, onToggleVisit, agentName = 'Field Agent', area, currentGps, isAcquiringGps, refreshAgentGps }: InteractiveVisitsMapProps) {
  const [selectedId, setSelectedId] = useState<string | number | null>(null);
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'visited'>('all');
  const [offlineCached, setOfflineCached] = useState<boolean>(() => {
    try {
      return localStorage.getItem('field_agent_map_cached') === 'true';
    } catch {
      return false;
    }
  });

  const [isRouteActive, setIsRouteActive] = useState<boolean>(true);
  const [routeType, setRouteType] = useState<'shortest' | 'pending-first' | 'revenue-priority'>('shortest');

  const handleToggleCache = () => {
    const newValue = !offlineCached;
    setOfflineCached(newValue);
    try {
      localStorage.setItem('field_agent_map_cached', String(newValue));
    } catch (e) {
      console.warn('Failed to persist map offline cache status', e);
    }
  };

  // Real position of the signed-in agent, projected from the same GPS
  // coordinates useFieldAgentGps.ts already captures (browser geolocation,
  // or its disclosed regional fallback) -- this used to be independent
  // fake pixel state (agentX/agentY) with no connection to any real
  // location at all.
  const agentPoint = useMemo(() => {
    if (currentGps) return projectToCanvas(currentGps.latitude, currentGps.longitude, CANVAS_WIDTH, CANVAS_HEIGHT);
    const fallback = geocodeLocationText(area);
    if (fallback) return projectToCanvas(fallback.lat, fallback.lng, CANVAS_WIDTH, CANVAS_HEIGHT);
    return { x: CANVAS_WIDTH / 2, y: CANVAS_HEIGHT / 2 };
  }, [currentGps, area]);

  // The agent's assigned area, geocoded once -- used as the territory
  // center. Only a township-precision match makes a meaningful boundary;
  // a province-level match (hundreds of km wide) or no match at all means
  // there's no real boundary to show, so the geofence feature is hidden
  // rather than drawing a circle that means nothing.
  const territoryCenter: GeocodedPoint | null = useMemo(() => {
    const point = geocodeLocationText(area);
    return point && point.precision === 'township' ? point : null;
  }, [area]);

  const territoryCenterOnCanvas = useMemo(
    () => (territoryCenter ? projectToCanvas(territoryCenter.lat, territoryCenter.lng, CANVAS_WIDTH, CANVAS_HEIGHT) : null),
    [territoryCenter]
  );

  // null = "not applicable" (no real territory center to compare against),
  // never fabricated true/false.
  const isWithinTerritory: boolean | null = useMemo(() => {
    if (!territoryCenter || !currentGps) return null;
    return haversineDistanceKm(currentGps.latitude, currentGps.longitude, territoryCenter.lat, territoryCenter.lng) <= APPROX_TOWNSHIP_RADIUS_KM;
  }, [territoryCenter, currentGps]);

  interface AuditLogEntry {
    id: string;
    timestamp: string;
    action: 'ENTER' | 'EXIT' | 'INITIAL';
    coords: { lat: number; lng: number } | null;
    status: string;
    details: string;
  }

  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([
    {
      id: 'init-1',
      timestamp: new Date().toLocaleTimeString(),
      action: 'INITIAL',
      coords: currentGps ? { lat: currentGps.latitude, lng: currentGps.longitude } : null,
      status: isWithinTerritory === null ? 'N/A' : isWithinTerritory ? 'IN ZONE' : 'OUT OF BOUNDS',
      details: `Map session started for ${area || 'an unassigned area'}.`
    }
  ]);

  const prevWithinRef = useRef<boolean | null>(isWithinTerritory);
  useEffect(() => {
    if (prevWithinRef.current !== isWithinTerritory && isWithinTerritory !== null) {
      const timestamp = new Date().toLocaleTimeString();
      const action = isWithinTerritory ? 'ENTER' : 'EXIT';
      const status = isWithinTerritory ? 'IN ZONE' : 'OUT OF BOUNDS';
      const details = isWithinTerritory
        ? `Entered the approximate ${area} territory radius (~${APPROX_TOWNSHIP_RADIUS_KM}km).`
        : `Moved outside the approximate ${area} territory radius (~${APPROX_TOWNSHIP_RADIUS_KM}km).`;

      setAuditLogs(prev => [
        {
          id: `log-${Date.now()}`,
          timestamp,
          action,
          coords: currentGps ? { lat: currentGps.latitude, lng: currentGps.longitude } : null,
          status,
          details
        },
        ...prev
      ]);
      prevWithinRef.current = isWithinTerritory;
    }
  }, [isWithinTerritory, currentGps, area]);

  // Each visit is geocoded from its real location/province text -- no
  // per-business lat/lng exists anywhere in this codebase (confirmed in
  // useFieldAgentVisits.ts, which already shows "Distance unavailable"
  // for the same reason). A visit whose location text matches nothing
  // known is kept off the map rather than given an invented position.
  const geocodedVisits = useMemo(() => {
    return visits.map(v => {
      const point = geocodeLocationText(v.location);
      return {
        ...v,
        point,
        ...(point ? projectToCanvas(point.lat, point.lng, CANVAS_WIDTH, CANVAS_HEIGHT) : { x: null, y: null })
      };
    });
  }, [visits]);

  const mappableVisits = useMemo(() => geocodedVisits.filter(v => v.point), [geocodedVisits]);
  const unmappableVisits = useMemo(() => geocodedVisits.filter(v => !v.point), [geocodedVisits]);

  const filteredVisits = useMemo(() => {
    return mappableVisits.filter(v => {
      if (statusFilter === 'pending') return v.status === 'pending';
      if (statusFilter === 'visited') return v.status === 'visited';
      return true;
    });
  }, [mappableVisits, statusFilter]);

  // Nearest-neighbor route over real Haversine distances between the
  // agent's real position and each visit's geocoded point -- this used to
  // run the same algorithm over fake pixel coordinates.
  const optimalRoute = useMemo(() => {
    if (routeType === 'pending-first') {
      return [...mappableVisits].sort((a, b) => {
        if (a.status === 'pending' && b.status === 'visited') return -1;
        if (a.status === 'visited' && b.status === 'pending') return 1;
        return 0; // stable: don't invent an ordering between same-status visits
      });
    } else if (routeType === 'revenue-priority') {
      return [...mappableVisits].sort((a, b) => b.recommendedStock.length - a.recommendedStock.length);
    } else {
      const path: typeof mappableVisits = [];
      const unvisited = [...mappableVisits];
      let current = currentGps ? { lat: currentGps.latitude, lng: currentGps.longitude } : territoryCenter;

      while (unvisited.length > 0) {
        let bestIndex = 0;
        let bestDist = Infinity;
        for (let i = 0; i < unvisited.length; i++) {
          const d = current ? haversineDistanceKm(current.lat, current.lng, unvisited[i].point.lat, unvisited[i].point.lng) : 0;
          if (d < bestDist) {
            bestDist = d;
            bestIndex = i;
          }
        }
        const nextNode = unvisited.splice(bestIndex, 1)[0];
        path.push(nextNode);
        current = { lat: nextNode.point.lat, lng: nextNode.point.lng };
      }
      return path;
    }
  }, [mappableVisits, routeType, currentGps, territoryCenter]);

  const routeStats = useMemo(() => {
    let totalKm = 0;
    let current = currentGps ? { lat: currentGps.latitude, lng: currentGps.longitude } : territoryCenter;

    optimalRoute.forEach(node => {
      if (current) totalKm += haversineDistanceKm(current.lat, current.lng, node.point.lat, node.point.lng);
      current = { lat: node.point.lat, lng: node.point.lng };
    });

    const mins = Math.round((totalKm / WALKING_KMH) * 60);
    return { km: totalKm.toFixed(1), mins };
  }, [optimalRoute, currentGps, territoryCenter]);

  const selectedVisit = useMemo(() => geocodedVisits.find(v => v.id === selectedId) || null, [geocodedVisits, selectedId]);

  const handleZoomIn = () => setZoomLevel(prev => Math.min(2, prev + 0.25));
  const handleZoomOut = () => setZoomLevel(prev => Math.max(0.75, prev - 0.25));
  const handleResetZoom = () => setZoomLevel(1);

  const gpsStatusLabel =
    isAcquiringGps ? 'Acquiring GPS…' :
    currentGps?.status === 'locked' ? 'Live GPS' :
    currentGps?.status === 'fallback' ? 'Approx. GPS (fallback)' :
    'GPS unavailable';

  return (
    <div className="bg-slate-950 border border-slate-800 rounded-3xl overflow-hidden p-5 space-y-4" id="interactive-visits-map-container">
      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-3 border-b border-slate-900">
        <div>
          <h4 className="text-xs font-mono font-extrabold text-slate-100 uppercase tracking-widest flex items-center gap-1.5">
            <Map className="w-4 h-4 text-emerald-400" />
            Territory Map
          </h4>
          <p className="text-[10px] text-slate-500 font-mono">
            {area || 'Unassigned area'} • {gpsStatusLabel}
          </p>
          <p className="text-[9px] text-slate-600 font-mono mt-0.5">
            Positions are approximate area centroids from each visit's recorded location, not exact addresses.
          </p>
        </div>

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
                statusFilter === 'all' ? 'bg-slate-800 text-emerald-400 font-extrabold shadow' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              All ({mappableVisits.length})
            </button>
            <button
              onClick={() => setStatusFilter('pending')}
              className={`px-3 py-1 rounded-lg text-[10px] font-mono tracking-tight font-bold transition-all flex-grow sm:flex-grow-0 cursor-pointer ${
                statusFilter === 'pending' ? 'bg-slate-800 text-amber-400 font-extrabold shadow' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Pending ({mappableVisits.filter(v => v.status === 'pending').length})
            </button>
            <button
              onClick={() => setStatusFilter('visited')}
              className={`px-3 py-1 rounded-lg text-[10px] font-mono tracking-tight font-bold transition-all flex-grow sm:flex-grow-0 cursor-pointer ${
                statusFilter === 'visited' ? 'bg-slate-800 text-emerald-400 font-extrabold shadow' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Visited ({mappableVisits.filter(v => v.status === 'visited').length})
            </button>
          </div>
        </div>
      </div>

      {/* Territory Proximity Banner -- only shown when there's a real boundary to compare against */}
      {isWithinTerritory !== null && (
        <div
          className={`p-3.5 rounded-2xl border transition-all duration-300 ${
            isWithinTerritory ? 'bg-emerald-950/20 border-emerald-500/25 text-emerald-300' : 'bg-rose-950/40 border-rose-500/40 text-rose-300 shadow-lg animate-pulse'
          }`}
          id="proximity-alert-banner"
        >
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div className="flex items-center gap-2.5">
              <div className={`p-1.5 rounded-lg ${isWithinTerritory ? 'bg-emerald-500/10' : 'bg-rose-500/15 text-rose-400'}`}>
                <AlertCircle className={`w-4 h-4 ${isWithinTerritory ? 'text-emerald-400' : 'text-rose-400 animate-bounce'}`} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-extrabold uppercase tracking-wide">
                    {isWithinTerritory ? 'Within assigned area' : 'Outside assigned area'}
                  </span>
                  <span
                    className={`text-[8px] font-mono px-1.5 py-0.5 rounded uppercase font-black tracking-widest ${
                      isWithinTerritory ? 'bg-emerald-950 text-emerald-400 border border-emerald-500/20' : 'bg-rose-950 text-rose-400 border border-rose-500/30'
                    }`}
                  >
                    {isWithinTerritory ? 'IN ZONE' : 'OUT OF BOUNDS'}
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 mt-0.5 font-sans leading-tight">
                  {isWithinTerritory
                    ? `Within ~${APPROX_TOWNSHIP_RADIUS_KM}km of ${area}'s approximate center.`
                    : `More than ~${APPROX_TOWNSHIP_RADIUS_KM}km from ${area}'s approximate center.`}
                </p>
              </div>
            </div>

            <button
              onClick={() => refreshAgentGps && refreshAgentGps(area)}
              disabled={isAcquiringGps}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-800 bg-slate-900 text-slate-300 text-[10px] font-mono font-bold uppercase hover:text-slate-100 hover:border-slate-700 transition-all cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3 h-3 ${isAcquiringGps ? 'animate-spin' : ''}`} />
              Refresh GPS
            </button>
          </div>
        </div>
      )}

      {/* Main Map Box */}
      <div className="relative bg-slate-950/60 border border-slate-900 rounded-2xl overflow-hidden h-[300px] w-full select-none" id="visits-tactical-stage">
        <div className="w-full h-full transition-transform duration-300 ease-out origin-center" style={{ transform: `scale(${zoomLevel})` }}>
          <svg viewBox={`0 0 ${CANVAS_WIDTH} ${CANVAS_HEIGHT}`} className="w-full h-full stroke-slate-800 fill-none" id="field-agent-territory-svg">
            <defs>
              <pattern id="grid-dots" width="20" height="20" patternUnits="userSpaceOnUse">
                <circle cx="2" cy="2" r="1" fill="#1e293b" opacity="0.6" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid-dots)" />

            {/* Assigned territory radius -- centered on the agent's real
                geocoded area, not a fixed canvas point */}
            {territoryCenterOnCanvas && (
              <>
                <circle
                  cx={territoryCenterOnCanvas.x}
                  cy={territoryCenterOnCanvas.y}
                  r="60"
                  fill={isWithinTerritory ? 'rgba(16, 185, 129, 0.02)' : 'rgba(239, 68, 68, 0.02)'}
                  stroke={isWithinTerritory ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.45)'}
                  strokeWidth="2"
                  strokeDasharray="4 6"
                  className="transition-all duration-300"
                />
                <text
                  x={territoryCenterOnCanvas.x}
                  y={Math.max(territoryCenterOnCanvas.y - 64, 10)}
                  textAnchor="middle"
                  fill={isWithinTerritory ? '#10b981' : '#ef4444'}
                  fontSize="7"
                  fontFamily="monospace"
                  fontWeight="bold"
                  opacity="0.6"
                >
                  ~{APPROX_TOWNSHIP_RADIUS_KM}KM APPROX. {area?.toUpperCase()} RADIUS
                </text>
              </>
            )}

            {/* ROUTE LINE from the selected visit back to the agent */}
            {selectedVisit?.point && !isRouteActive && (
              <line
                x1={agentPoint.x}
                y1={agentPoint.y}
                x2={selectedVisit.x}
                y2={selectedVisit.y}
                stroke="#38bdf8"
                strokeWidth="1.5"
                strokeDasharray="4 4"
                className="animate-[dash_10s_linear_infinite]"
              />
            )}

            {/* MULTI-WAYPOINT ROUTE PATH */}
            {isRouteActive && optimalRoute.length > 0 && (
              <path
                d={`M ${agentPoint.x} ${agentPoint.y} ${optimalRoute.map(n => `L ${n.x} ${n.y}`).join(' ')}`}
                stroke="#10b981"
                strokeWidth="1.8"
                strokeDasharray="6 4"
                className="animate-route-path"
                fill="none"
              />
            )}

            {/* Agent's real position */}
            <g transform={`translate(${agentPoint.x}, ${agentPoint.y})`} className="transition-all duration-300">
              <circle
                cx="0"
                cy="0"
                r={isWithinTerritory === false ? '18' : '12'}
                className={`transition-all duration-300 ${
                  isWithinTerritory === false ? 'fill-rose-500/25 stroke-rose-500/40 animate-ping' : 'fill-sky-500/15 stroke-sky-500/30 animate-ping'
                }`}
              />
              <circle cx="0" cy="0" r="6" className={`${isWithinTerritory === false ? 'fill-rose-500' : 'fill-sky-500'} stroke-slate-950 stroke-[1.5] transition-colors duration-300`} />
              <polygon points="0,-2 2,2 -2,2" fill="#fff" transform="scale(0.8)" />
            </g>

            {/* Visit markers */}
            {filteredVisits.map((v, visitIdx) => {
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
                  <circle
                    cx="0"
                    cy="0"
                    r={isSelected ? '18' : '11'}
                    className={`transition-all duration-300 ${isVisited ? 'fill-emerald-500/10 stroke-emerald-500/20' : 'fill-amber-500/10 stroke-amber-500/20 animate-pulse'}`}
                  />
                  <circle cx="0" cy="0" r="4" className={`${isVisited ? 'fill-emerald-400 group-hover:fill-emerald-300' : 'fill-amber-400 group-hover:fill-amber-300 animate-pulse'} transition-colors stroke-slate-950 stroke-1`} />

                  {isRouteActive &&
                    (() => {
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

                  <text y="-12" textAnchor="middle" className="font-mono text-[8px] font-bold fill-slate-400 select-none group-hover:fill-slate-100 transition-colors">
                    #{visitIdx + 1}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="absolute top-3 left-3 bg-slate-950/85 backdrop-blur-md px-2.5 py-1.5 border border-slate-800 rounded-xl space-y-1 font-mono text-[9px] pointer-events-none">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-sky-400"></span>
            <span className="text-slate-300">{agentName} (you)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-amber-400"></span>
            <span className="text-slate-300">Pending visit</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
            <span className="text-slate-300">Visited / checked</span>
          </div>
        </div>

        {offlineCached && (
          <div className="absolute bottom-3 left-3 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 backdrop-blur-md px-2.5 py-1.5 rounded-xl text-[10px] font-mono font-bold flex items-center gap-1.5" id="map-cached-badge">
            <Database className="w-3.5 h-3.5 text-emerald-400" />
            <span>CACHED</span>
          </div>
        )}

        <div className="absolute bottom-3 right-3 flex items-center bg-slate-950/92 border border-slate-800 p-1 rounded-xl shadow-lg gap-1">
          <button onClick={handleZoomIn} className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-slate-100 rounded-lg transition-colors cursor-pointer" title="Zoom In">
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button onClick={handleZoomOut} className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-slate-100 rounded-lg transition-colors cursor-pointer" title="Zoom Out">
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button onClick={handleResetZoom} className="p-1.5 hover:bg-slate-800 text-[9.5px] font-mono text-slate-400 hover:text-slate-100 rounded-lg transition-colors px-1 cursor-pointer" title="Reset Scope">
            1x
          </button>
        </div>

        {selectedVisit?.point && (
          <div className="absolute top-3 right-3 bg-slate-950/92 border border-slate-800 rounded-xl px-2.5 py-1.5 text-[9px] font-mono text-cyan-400 flex items-center gap-1.5 animate-pulse">
            <Navigation className="w-3 h-3 text-cyan-400" />
            <span>
              ~{haversineDistanceKm(currentGps?.latitude ?? selectedVisit.point.lat, currentGps?.longitude ?? selectedVisit.point.lng, selectedVisit.point.lat, selectedVisit.point.lng).toFixed(1)}km away
            </span>
          </div>
        )}
      </div>

      {unmappableVisits.length > 0 && (
        <div className="p-3 bg-slate-900/40 border border-dashed border-slate-800 rounded-xl flex items-start gap-2 text-[10px] text-slate-400">
          <Crosshair className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
          <span>
            {unmappableVisits.length} visit{unmappableVisits.length === 1 ? '' : 's'} couldn't be placed on the map (no recognized township/province in their location text): {unmappableVisits.map(v => v.name).join(', ')}.
          </span>
        </div>
      )}

      {/* Route Planner */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 mt-2 space-y-4 font-sans" id="offline-route-planner-panel">
        <style
          dangerouslySetInnerHTML={{
            __html: `
          @keyframes route-glow-anim {
            0% { stroke-dashoffset: 0; }
            100% { stroke-dashoffset: -20; }
          }
          .animate-route-path {
            animation: route-glow-anim 1.5s linear infinite;
          }
        `
          }}
        />

        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-3 border-b border-slate-800/60">
          <div className="space-y-0.5">
            <h5 className="text-xs font-mono font-extrabold text-slate-200 uppercase tracking-widest flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Route Planner
            </h5>
            <p className="text-[10px] text-slate-400">Nearest-neighbor route over real distances between geocoded areas -- an estimate, not a turn-by-turn walking route.</p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsRouteActive(!isRouteActive)}
              className={`px-3 py-1.5 rounded-xl font-mono text-[9px] font-bold uppercase border transition-all cursor-pointer ${
                isRouteActive ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'bg-slate-950 border-slate-800 text-slate-500 hover:text-slate-300'
              }`}
            >
              Overlay: {isRouteActive ? 'ACTIVE' : 'MUTED'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 items-stretch">
          <div className="bg-slate-950 border border-slate-800 p-3 rounded-xl space-y-2 flex flex-col justify-between">
            <span className="text-[9px] uppercase font-bold text-slate-500 block font-mono">Routing Strategy</span>
            <select
              value={routeType}
              onChange={(e: any) => setRouteType(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 p-2 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-emerald-500 font-mono"
            >
              <option value="shortest">Shortest Route (nearest-neighbor)</option>
              <option value="pending-first">Pending Visits First</option>
              <option value="revenue-priority">Stock Demand Priority</option>
            </select>
          </div>

          <div className="bg-slate-950 border border-slate-800 p-3 rounded-xl space-y-1 flex flex-col justify-center text-center">
            <span className="text-[9px] uppercase font-bold text-slate-500 block font-mono">Total Planned Distance</span>
            <span className="text-xl font-black text-slate-200 font-mono">{routeStats.km} km</span>
            <span className="text-[9px] text-slate-400">great-circle distance between area centroids</span>
          </div>

          <div className="bg-slate-950 border border-slate-800 p-3 rounded-xl space-y-1 flex flex-col justify-center text-center">
            <span className="text-[9px] uppercase font-bold text-slate-500 block font-mono">Est. Walking Duration</span>
            <span className="text-xl font-black text-emerald-400 font-mono">~{routeStats.mins} Mins</span>
            <span className="text-[9px] text-slate-400">at {WALKING_KMH} km/h average pace</span>
          </div>
        </div>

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
                    selectedId === node.id ? 'bg-emerald-950/10 border-emerald-500/40 text-slate-200' : isDone ? 'bg-slate-950/40 border-slate-900 text-slate-500 opacity-60' : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[9px] font-black bg-slate-900 border border-slate-800 px-1.5 py-0.5 rounded text-slate-400">#{idx + 1}</span>
                    <span className={`text-[8.5px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded ${isDone ? 'bg-emerald-950 text-emerald-400' : 'bg-amber-950 text-amber-400'}`}>{node.status}</span>
                  </div>

                  <div className="space-y-0.5">
                    <h6 className="text-xs font-black truncate text-slate-200">{node.name}</h6>
                    <p className="text-[9px] text-slate-400 leading-tight truncate">{node.location}</p>
                  </div>

                  <div className="text-[8.5px] text-slate-500 border-t border-slate-900/50 pt-1">
                    Sector: <span className="text-slate-300 font-bold">{node.recommendedStock.split(',')[0]}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {selectedVisit ? (
        <Card radius="2xl" padding="sm" className="space-y-3 shadow-xl transition-all duration-300 animate-fadeIn" id="map-node-inspector-pane">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="space-y-0.5">
              <span className="text-[10px] uppercase tracking-wider font-mono font-bold text-slate-500">Selected Visit</span>
              <h5 className="font-bold text-sm text-slate-100">{selectedVisit.name}</h5>
              <p className="text-xxs text-slate-400 font-mono flex items-center gap-1 leading-snug">
                <MapPin className="w-2.5 h-2.5 text-rose-500 shrink-0" />
                {selectedVisit.location}
                {selectedVisit.point && <span className="text-slate-600">({selectedVisit.point.precision}-level position)</span>}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <StatusBadge tone={selectedVisit.status === 'visited' ? 'success' : 'warning'} size="sm" label={selectedVisit.status} />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2.5 border-t border-slate-800">
            <div className="text-[10px] font-mono text-slate-400 leading-tight">
              <div>SECTOR: <strong className="text-indigo-400">{selectedVisit.recommendedStock}</strong></div>
            </div>

            <div className="flex gap-2">
              <button onClick={() => setSelectedId(null)} className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xxs font-mono font-bold transition-all cursor-pointer">
                Clear Focus
              </button>
              <button
                onClick={() => onToggleVisit(selectedVisit.id)}
                className={`px-3 py-1.5 rounded-lg text-xxs font-mono font-bold uppercase transition-all flex items-center justify-center gap-1 h-full cursor-pointer ${
                  selectedVisit.status === 'visited' ? 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-slate-100 hover:bg-slate-900' : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                }`}
              >
                {selectedVisit.status === 'visited' ? (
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
        </Card>
      ) : (
        <div className="p-4 bg-slate-900/50 border border-dashed border-slate-800 rounded-2xl text-center">
          <p className="text-slate-400 text-xs font-mono">
            💡 Click any visit marker (<span className="text-amber-400">●</span> or <span className="text-emerald-400">●</span>) to see its details and check it out.
          </p>
        </div>
      )}

      {/* Territory Activity Log */}
      <Card radius="2xl" padding="sm" className="space-y-4 shadow-xl" id="geofence-compliance-audit-log">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-indigo-400" />
            <div>
              <h4 className="text-xs font-black text-slate-200 uppercase tracking-wider">Territory Activity Log</h4>
              <p className="text-[10px] text-slate-400 mt-0.5">Real GPS enter/exit events for the assigned area, this session only.</p>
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
                a.download = `smme411_territory_log_${Date.now()}.json`;
                a.click();
                URL.revokeObjectURL(url);
              }}
              className="px-2 py-1 bg-slate-800 hover:bg-slate-800 text-slate-300 border border-slate-800 rounded-lg text-xxs font-mono font-bold transition-all flex items-center gap-1.5 cursor-pointer"
              title="Download Activity Log as JSON"
            >
              <Download className="w-3 h-3 text-indigo-400" />
              <span>Export JSON</span>
            </button>
            <button
              onClick={() => {
                setAuditLogs([
                  {
                    id: 'init-reset',
                    timestamp: new Date().toLocaleTimeString(),
                    action: 'INITIAL',
                    coords: currentGps ? { lat: currentGps.latitude, lng: currentGps.longitude } : null,
                    status: isWithinTerritory === null ? 'N/A' : isWithinTerritory ? 'IN ZONE' : 'OUT OF BOUNDS',
                    details: `Log reset for ${area || 'an unassigned area'}.`
                  }
                ]);
              }}
              className="px-2 py-1 bg-slate-800 hover:bg-slate-800 text-slate-300 border border-slate-800 rounded-lg text-xxs font-mono font-bold transition-all flex items-center gap-1.5 cursor-pointer"
              title="Reset Activity Log"
            >
              <RefreshCw className="w-3 h-3 text-slate-400" />
              <span>Clear</span>
            </button>
          </div>
        </div>

        <div className="space-y-2 max-h-[180px] overflow-y-auto pr-1">
          {auditLogs.map((log) => {
            const isEnter = log.action === 'ENTER' || (log.action === 'INITIAL' && log.status === 'IN ZONE');
            return (
              <div key={log.id} className={`p-2.5 rounded-xl border flex items-start gap-3 transition-colors ${isEnter ? 'bg-emerald-950/10 border-emerald-500/15 hover:bg-emerald-950/20' : 'bg-rose-950/10 border-rose-500/15 hover:bg-rose-950/20'}`}>
                <div className={`p-1 rounded-lg mt-0.5 ${isEnter ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'}`}>
                  <ShieldCheck className="w-3.5 h-3.5" />
                </div>
                <div className="flex-1 space-y-1">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[10px] font-mono">
                    <div className="flex items-center gap-2">
                      <span className={`px-1.5 py-0.5 rounded font-black text-[8px] tracking-wide ${isEnter ? 'bg-emerald-900/40 text-emerald-400 border border-emerald-500/20' : 'bg-rose-900/40 text-rose-400 border border-rose-500/20'}`}>{log.action}</span>
                      <span className="text-slate-300 font-bold">{agentName}</span>
                    </div>
                    <span className="text-slate-500 text-[9px]">{log.timestamp}</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{log.details}</p>
                  <div className="text-[9px] text-slate-500 font-mono flex items-center gap-2">
                    <span>{log.coords ? `GPS: ${log.coords.lat.toFixed(4)}, ${log.coords.lng.toFixed(4)}` : 'GPS: unavailable'}</span>
                    <span>•</span>
                    <span className={isEnter ? 'text-emerald-500' : 'text-rose-500'}>{log.status}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
