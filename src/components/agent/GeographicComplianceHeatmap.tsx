// src/components/agent/GeographicComplianceHeatmap.tsx
import React, { useState, useMemo } from 'react';
import * as d3 from 'd3';
import {
  Layers,
  Sparkles,
  MapPin,
  ShieldCheck,
  Zap,
  Info,
  Filter,
  Flame,
  Award,
  CheckCircle2
} from 'lucide-react';

export interface ZoneComplianceData {
  id: string;
  name: string;
  lat: number;
  lng: number;
  eliteCount: number;
  totalMerchants: number;
  complianceDensity: number; // 0-100%
  status: 'ELITE' | 'GOLD' | 'SILVER';
  topMerchantType: string;
  lastAuditTs: string;
}

const DEFAULT_ZONES: ZoneComplianceData[] = [
  {
    id: 'z1',
    name: 'Orlando East Hub',
    lat: -26.2280,
    lng: 27.9020,
    eliteCount: 36,
    totalMerchants: 42,
    complianceDensity: 94,
    status: 'ELITE',
    topMerchantType: 'Spaza Grocery & Butchery',
    lastAuditTs: '10 mins ago'
  },
  {
    id: 'z2',
    name: 'Soweto Central Zone',
    lat: -26.2450,
    lng: 27.8580,
    eliteCount: 48,
    totalMerchants: 82,
    complianceDensity: 88,
    status: 'ELITE',
    topMerchantType: 'Wholesale & Spaza Mart',
    lastAuditTs: '4 mins ago'
  },
  {
    id: 'z3',
    name: 'Diepkloof Zone 4',
    lat: -26.2320,
    lng: 27.9150,
    eliteCount: 32,
    totalMerchants: 64,
    complianceDensity: 86,
    status: 'ELITE',
    topMerchantType: 'Fresh Produce & Corner Store',
    lastAuditTs: '18 mins ago'
  },
  {
    id: 'z4',
    name: 'Meadowlands West',
    lat: -26.2150,
    lng: 27.8820,
    eliteCount: 28,
    totalMerchants: 38,
    complianceDensity: 82,
    status: 'ELITE',
    topMerchantType: 'Fast Food & Beverage Spaza',
    lastAuditTs: '25 mins ago'
  },
  {
    id: 'z5',
    name: 'Pimville Zone 6',
    lat: -26.2620,
    lng: 27.8990,
    eliteCount: 22,
    totalMerchants: 30,
    complianceDensity: 78,
    status: 'ELITE',
    topMerchantType: 'General Spaza Retail',
    lastAuditTs: '1 hour ago'
  },
  {
    id: 'z6',
    name: 'Kliptown Heritage',
    lat: -26.2780,
    lng: 27.8920,
    eliteCount: 24,
    totalMerchants: 35,
    complianceDensity: 72,
    status: 'GOLD',
    topMerchantType: 'Informal Trader Market',
    lastAuditTs: '2 hours ago'
  },
  {
    id: 'z7',
    name: 'Dobsonville Hub',
    lat: -26.2050,
    lng: 27.8620,
    eliteCount: 19,
    totalMerchants: 28,
    complianceDensity: 68,
    status: 'GOLD',
    topMerchantType: 'Household Hardware Spaza',
    lastAuditTs: '3 hours ago'
  },
  {
    id: 'z8',
    name: 'Eldorado Park Border',
    lat: -26.2850,
    lng: 27.9250,
    eliteCount: 15,
    totalMerchants: 25,
    complianceDensity: 60,
    status: 'SILVER',
    topMerchantType: 'Corner Tuckshop',
    lastAuditTs: '4 hours ago'
  }
];

interface GeographicComplianceHeatmapProps {
  territoryName?: string;
  onSelectZone?: (zone: ZoneComplianceData) => void;
}

export function GeographicComplianceHeatmap({
  territoryName = 'Soweto Catchment',
  onSelectZone
}: GeographicComplianceHeatmapProps) {
  const [filterMode, setFilterMode] = useState<'all' | 'elite_only' | 'high_volume'>('all');
  const [selectedZone, setSelectedZone] = useState<ZoneComplianceData | null>(DEFAULT_ZONES[0]);
  const [hoveredZone, setHoveredZone] = useState<ZoneComplianceData | null>(null);

  // SVG viewport dimensions
  const svgWidth = 680;
  const svgHeight = 360;

  // Filtered dataset
  const zones = useMemo(() => {
    if (filterMode === 'elite_only') {
      return DEFAULT_ZONES.filter(z => z.complianceDensity >= 80);
    }
    if (filterMode === 'high_volume') {
      return DEFAULT_ZONES.filter(z => z.totalMerchants >= 35);
    }
    return DEFAULT_ZONES;
  }, [filterMode]);

  // D3 Projection and Path Generator
  const projection = useMemo(() => {
    return d3.geoMercator()
      .center([27.8920, -26.2420]) // Soweto geographic center
      .scale(165000)
      .translate([svgWidth / 2, svgHeight / 2]);
  }, [svgWidth, svgHeight]);

  // Geo Graticule Generator
  const graticuleLines = useMemo(() => {
    const graticule = d3.geoGraticule().step([0.02, 0.02]);
    const pathGenerator = d3.geoPath().projection(projection);
    return pathGenerator(graticule());
  }, [projection]);

  // Projected Zone Positions
  const projectedZones = useMemo(() => {
    return zones.map(zone => {
      const coords = projection([zone.lng, zone.lat]);
      const x = coords ? coords[0] : 0;
      const y = coords ? coords[1] : 0;
      return { ...zone, x, y };
    });
  }, [zones, projection]);

  // D3 Convex Hull Boundary Polygon around zones
  const boundaryPath = useMemo(() => {
    if (projectedZones.length < 3) return null;
    const points: [number, number][] = projectedZones.map(z => [z.x, z.y]);
    const hull = d3.polygonHull(points);
    if (!hull) return null;

    const lineGenerator = d3.line()
      .x(d => d[0])
      .y(d => d[1])
      .curve(d3.curveCatmullRomClosed.alpha(0.5));

    return lineGenerator(hull);
  }, [projectedZones]);

  // Color scale mapping density to hex color
  const getColorForDensity = (density: number) => {
    if (density >= 85) return '#10b981'; // Emerald 500
    if (density >= 75) return '#06b6d4'; // Cyan 500
    if (density >= 65) return '#f59e0b'; // Amber 500
    return '#64748b'; // Slate 500
  };

  const activeZone = hoveredZone || selectedZone || DEFAULT_ZONES[0];

  return (
    <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-4 font-mono text-slate-100 shadow-2xl relative overflow-hidden">
      
      {/* Header Controls Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-emerald-950 border border-emerald-800/60 rounded-lg text-emerald-400">
              <Flame className="w-4 h-4 text-emerald-400 animate-pulse" />
            </div>
            <div>
              <h3 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-2">
                Geographic Compliance Heatmap (D3 Geo-Layer)
                <span className="text-[9px] px-2 py-0.5 rounded bg-indigo-950 border border-indigo-800/60 text-indigo-300 font-bold">
                  DENSITY SCORE ENGINE
                </span>
              </h3>
              <p className="text-[10.5px] text-slate-400 font-sans mt-0.5">
                Visualizing density of merchants with <strong className="text-emerald-400">ELITE</strong> compliance status across {territoryName}.
              </p>
            </div>
          </div>
        </div>

        {/* Filter Presets */}
        <div className="flex items-center gap-1.5 bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs shrink-0">
          <button
            onClick={() => setFilterMode('all')}
            className={`px-2.5 py-1 rounded-lg font-bold transition-all ${
              filterMode === 'all'
                ? 'bg-emerald-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            All Zones ({DEFAULT_ZONES.length})
          </button>
          <button
            onClick={() => setFilterMode('elite_only')}
            className={`px-2.5 py-1 rounded-lg font-bold transition-all ${
              filterMode === 'elite_only'
                ? 'bg-emerald-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            ELITE Density (≥80%)
          </button>
          <button
            onClick={() => setFilterMode('high_volume')}
            className={`px-2.5 py-1 rounded-lg font-bold transition-all ${
              filterMode === 'high_volume'
                ? 'bg-emerald-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            High Volume
          </button>
        </div>
      </div>

      {/* Main Map SVG Container & Active Details Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
        
        {/* Left 2 Cols: D3 Interactive Geo SVG Heatmap */}
        <div className="lg:col-span-2 bg-slate-900/90 border border-slate-800/80 rounded-xl p-3 relative overflow-hidden flex flex-col justify-between min-h-[360px]">
          
          {/* Top Overlay Legend Badges */}
          <div className="absolute top-4 left-4 z-10 flex items-center gap-2 bg-slate-950/80 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-800 text-[10px] font-mono">
            <span className="flex items-center gap-1 text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
              ELITE Density Peak
            </span>
            <span className="text-slate-600">|</span>
            <span className="text-slate-400">Projection: Mercator S.A.</span>
          </div>

          <svg
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            className="w-full h-full min-h-[320px] select-none"
          >
            {/* SVG Radial Gradients for Heat Aura Effect */}
            <defs>
              {projectedZones.map(z => {
                const color = getColorForDensity(z.complianceDensity);
                return (
                  <radialGradient key={z.id} id={`heat-gradient-${z.id}`} cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor={color} stopOpacity={0.8} />
                    <stop offset="40%" stopColor={color} stopOpacity={0.4} />
                    <stop offset="80%" stopColor={color} stopOpacity={0.1} />
                    <stop offset="100%" stopColor={color} stopOpacity={0} />
                  </radialGradient>
                );
              })}

              <pattern id="grid-pattern" width="20" height="20" patternUnits="userSpaceOnUse">
                <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#1e293b" strokeWidth="0.5" opacity="0.4" />
              </pattern>
            </defs>

            {/* Background Map Grid */}
            <rect width={svgWidth} height={svgHeight} fill="url(#grid-pattern)" />

            {/* D3 Geo Graticule Grid Lines */}
            {graticuleLines && (
              <path
                d={graticuleLines}
                fill="none"
                stroke="#334155"
                strokeWidth="0.5"
                strokeDasharray="2 2"
                opacity={0.5}
              />
            )}

            {/* D3 Smooth Convex Boundary Polygon */}
            {boundaryPath && (
              <path
                d={boundaryPath}
                fill="rgba(16, 185, 129, 0.03)"
                stroke="#10b981"
                strokeWidth="1.5"
                strokeDasharray="4 4"
                opacity={0.6}
              />
            )}

            {/* Radial Density Heat Auras */}
            {projectedZones.map(z => {
              const radius = Math.max(30, (z.complianceDensity / 100) * 65);
              const isSelected = activeZone.id === z.id;
              return (
                <circle
                  key={`aura-${z.id}`}
                  cx={z.x}
                  cy={z.y}
                  r={radius}
                  fill={`url(#heat-gradient-${z.id})`}
                  className="transition-all duration-300"
                  opacity={isSelected ? 0.95 : 0.6}
                />
              );
            })}

            {/* Interactive Zone Pins & Pulsing Rings */}
            {projectedZones.map(z => {
              const color = getColorForDensity(z.complianceDensity);
              const isSelected = activeZone.id === z.id;
              const isElite = z.complianceDensity >= 80;

              return (
                <g
                  key={`node-${z.id}`}
                  className="cursor-pointer group"
                  onClick={() => {
                    setSelectedZone(z);
                    if (onSelectZone) onSelectZone(z);
                  }}
                  onMouseEnter={() => setHoveredZone(z)}
                  onMouseLeave={() => setHoveredZone(null)}
                >
                  {/* Outer Pulsing Ping for High Density ELITE */}
                  {isElite && (
                    <circle
                      cx={z.x}
                      cy={z.y}
                      r={isSelected ? 22 : 16}
                      fill="none"
                      stroke={color}
                      strokeWidth="1.5"
                      className="animate-ping"
                      opacity={0.4}
                    />
                  )}

                  {/* Outer Halo */}
                  <circle
                    cx={z.x}
                    cy={z.y}
                    r={isSelected ? 14 : 10}
                    fill="#0f172a"
                    stroke={color}
                    strokeWidth={isSelected ? 3 : 2}
                  />

                  {/* Inner Node Core */}
                  <circle
                    cx={z.x}
                    cy={z.y}
                    r={isSelected ? 6 : 4}
                    fill={color}
                  />

                  {/* Zone Label Text */}
                  <text
                    x={z.x}
                    y={z.y - 16}
                    textAnchor="middle"
                    fill={isSelected ? '#ffffff' : '#cbd5e1'}
                    fontSize={isSelected ? "11px" : "9.5px"}
                    fontWeight={isSelected ? "bold" : "medium"}
                    fontFamily="monospace"
                    className="drop-shadow-md"
                  >
                    {z.name.replace(' Hub', '').replace(' Zone', '')} ({z.complianceDensity}%)
                  </text>
                </g>
              );
            })}
          </svg>

          {/* D3 Spectrum Heatmap Legend Bar */}
          <div className="bg-slate-950/90 border border-slate-800 p-2.5 rounded-xl flex items-center justify-between text-[10px] font-mono mt-2">
            <span className="text-slate-400 font-bold uppercase flex items-center gap-1">
              <Zap className="w-3 h-3 text-emerald-400" />
              ELITE Density Spectrum
            </span>
            <div className="flex items-center gap-2">
              <span className="text-slate-500">60% (Silver)</span>
              <div className="w-32 h-2.5 rounded-full bg-gradient-to-r from-slate-500 via-amber-500 via-cyan-500 to-emerald-500 border border-slate-800" />
              <span className="text-emerald-400 font-bold">100% (Elite Peak)</span>
            </div>
          </div>

        </div>

        {/* Right Col: Active Zone Deep Insights Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-4 flex flex-col justify-between">
          
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-[10px] uppercase font-bold text-slate-400 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                Zone Density Inspector
              </span>
              <span className={`px-2 py-0.5 rounded text-[10px] font-black border uppercase ${
                activeZone.status === 'ELITE' ? 'bg-emerald-950 text-emerald-400 border-emerald-800' :
                activeZone.status === 'GOLD' ? 'bg-amber-950 text-amber-400 border-amber-800' :
                'bg-slate-800 text-slate-300 border-slate-700'
              }`}>
                {activeZone.status} GRADE
              </span>
            </div>

            <div>
              <h4 className="text-base font-black text-white flex items-center gap-1.5">
                {activeZone.name}
              </h4>
              <p className="text-[11px] text-slate-400 font-sans mt-0.5">
                Coordinates: <strong className="text-slate-300 font-mono">{activeZone.lat.toFixed(4)}, {activeZone.lng.toFixed(4)}</strong>
              </p>
            </div>

            {/* Primary Density Gauge */}
            <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-400 font-bold">ELITE Compliance Density</span>
                <span className="text-emerald-400 font-black text-sm">{activeZone.complianceDensity}%</span>
              </div>
              <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden border border-slate-800">
                <div
                  className="bg-emerald-500 h-full transition-all duration-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]"
                  style={{ width: `${activeZone.complianceDensity}%` }}
                />
              </div>
              <p className="text-[10px] text-slate-500 font-sans">
                {activeZone.eliteCount} of {activeZone.totalMerchants} merchants achieve full Tier-1 compliance audit scores.
              </p>
            </div>

            {/* Quick Metrics */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800">
                <span className="text-[9.5px] text-slate-500 block uppercase">ELITE Merchants</span>
                <strong className="text-emerald-400 text-sm font-black">{activeZone.eliteCount}</strong>
              </div>
              <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800">
                <span className="text-[9.5px] text-slate-500 block uppercase">Total In Catchment</span>
                <strong className="text-slate-200 text-sm font-black">{activeZone.totalMerchants}</strong>
              </div>
            </div>

            <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 text-[11px] space-y-1">
              <span className="text-[9.5px] text-slate-500 block uppercase font-mono">Dominant Merchant Category</span>
              <p className="text-slate-200 font-semibold">{activeZone.topMerchantType}</p>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[10px] text-slate-500">
            <span>Last Field Inspection:</span>
            <span className="text-slate-300 font-bold">{activeZone.lastAuditTs}</span>
          </div>

        </div>

      </div>

    </div>
  );
}

export default GeographicComplianceHeatmap;
