// src/components/agent/ShiftProductivityCard.tsx
import React, { useState, useMemo } from 'react';
import { 
  Clock, 
  MapPin, 
  Zap, 
  Activity, 
  TrendingUp, 
  Compass, 
  Route, 
  Navigation, 
  CheckCircle2, 
  Calendar, 
  Award, 
  ShieldCheck, 
  Radio, 
  Layers,
  FileSpreadsheet,
  ChevronRight,
  Info
} from 'lucide-react';

export interface GpsLogPoint {
  id: string;
  latitude: number;
  longitude: number;
  timestamp: string;
  locationName: string;
  accuracyMeters: number;
}

export interface OnboardingEventLog {
  id: string;
  businessName: string;
  ownerName: string;
  startTime: string;
  completedTime: string;
  durationSeconds: number;
  gpsCoordinates: string;
  locationName: string;
  status: 'COMPLETED' | 'VERIFIED';
}

interface ShiftProductivityCardProps {
  territory?: string;
  agentName?: string;
  onTriggerNotification?: (msg: string, type: 'info' | 'success' | 'alert') => void;
}

// Haversine distance calculator between two GPS coordinates in kilometers
function calculateHaversineDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function ShiftProductivityCard({
  territory = 'Soweto Central',
  agentName = 'Officer Gugulethu',
  onTriggerNotification
}: ShiftProductivityCardProps) {
  const [selectedShiftView, setSelectedShiftView] = useState<'today' | 'yesterday' | 'weekly_avg'>('today');

  // Realistic Daily GPS Patrol Logs recorded by the officer
  const dailyGpsLogs: GpsLogPoint[] = useMemo(() => [
    { id: 'gps-1', latitude: -26.248501, longitude: 27.854012, timestamp: '2026-08-13T07:45:00', locationName: 'Soweto Zone 4 Base', accuracyMeters: 3.2 },
    { id: 'gps-2', latitude: -26.249820, longitude: 27.859210, timestamp: '2026-08-13T08:30:00', locationName: 'Vilakazi St Commercial Corridor', accuracyMeters: 2.8 },
    { id: 'gps-3', latitude: -26.254100, longitude: 27.865400, timestamp: '2026-08-13T09:40:00', locationName: 'Orlando West Market Plaza', accuracyMeters: 3.5 },
    { id: 'gps-4', latitude: -26.261200, longitude: 27.872100, timestamp: '2026-08-13T10:55:00', locationName: 'Phefeni Station Taxi Ranks', accuracyMeters: 4.1 },
    { id: 'gps-5', latitude: -26.269400, longitude: 27.879800, timestamp: '2026-08-13T12:15:00', locationName: 'Diepkloof Zone 3 Hub', accuracyMeters: 3.0 },
    { id: 'gps-6', latitude: -26.273500, longitude: 27.886400, timestamp: '2026-08-13T13:40:00', locationName: 'Meadowlands Wholesale Gate', accuracyMeters: 2.5 },
    { id: 'gps-7', latitude: -26.258900, longitude: 27.861200, timestamp: '2026-08-13T14:50:00', locationName: 'Koma Road Trading Sector', accuracyMeters: 3.4 }
  ], []);

  // Today's Onboarding Timestamps and Registration Duration Log
  const onboardingLogs: OnboardingEventLog[] = useMemo(() => [
    {
      id: 'onb-101',
      businessName: 'Mama Thabo Fresh Corner Spaza',
      ownerName: 'Thabo Ndlovu',
      startTime: '2026-08-13T08:12:00',
      completedTime: '2026-08-13T08:16:18',
      durationSeconds: 258, // 4m 18s
      gpsCoordinates: '-26.248501, 27.854012',
      locationName: 'Soweto Zone 4',
      status: 'VERIFIED'
    },
    {
      id: 'onb-102',
      businessName: 'Soweto Green Grocery Hub',
      ownerName: 'Nomvula Sithole',
      startTime: '2026-08-13T09:05:00',
      completedTime: '2026-08-13T09:09:42',
      durationSeconds: 282, // 4m 42s
      gpsCoordinates: '-26.254100, 27.865400',
      locationName: 'Orlando West',
      status: 'VERIFIED'
    },
    {
      id: 'onb-103',
      businessName: 'Gugulethu Express Butchery',
      ownerName: 'Mandla Khumalo',
      startTime: '2026-08-13T10:20:00',
      completedTime: '2026-08-13T10:23:55',
      durationSeconds: 235, // 3m 55s
      gpsCoordinates: '-26.261200, 27.872100',
      locationName: 'Phefeni Sector',
      status: 'VERIFIED'
    },
    {
      id: 'onb-104',
      businessName: 'Kasi Telecom & Solar Depot',
      ownerName: 'Sipho Dlamini',
      startTime: '2026-08-13T11:40:00',
      completedTime: '2026-08-13T11:45:10',
      durationSeconds: 310, // 5m 10s
      gpsCoordinates: '-26.269400, 27.879800',
      locationName: 'Diepkloof Zone 3',
      status: 'VERIFIED'
    },
    {
      id: 'onb-105',
      businessName: 'Lindiwe Bakery & Hot Takeaway',
      ownerName: 'Lindiwe Zulu',
      startTime: '2026-08-13T13:10:00',
      completedTime: '2026-08-13T13:14:05',
      durationSeconds: 245, // 4m 05s
      gpsCoordinates: '-26.273500, 27.886400',
      locationName: 'Meadowlands Gate',
      status: 'VERIFIED'
    },
    {
      id: 'onb-106',
      businessName: 'Ekhaya Hardware & Cement',
      ownerName: 'Bongani Mthembu',
      startTime: '2026-08-13T14:25:00',
      completedTime: '2026-08-13T14:29:15',
      durationSeconds: 255, // 4m 15s
      gpsCoordinates: '-26.258900, 27.861200',
      locationName: 'Koma Road',
      status: 'VERIFIED'
    }
  ], []);

  // 1. Calculate Average Registration Time dynamically
  const { avgRegistrationSeconds, avgRegMinutesStr, speedBenchPercent } = useMemo(() => {
    const totalSec = onboardingLogs.reduce((acc, curr) => acc + curr.durationSeconds, 0);
    const avgSec = Math.round(totalSec / (onboardingLogs.length || 1));
    const mins = Math.floor(avgSec / 60);
    const secs = avgSec % 60;
    const formatted = `${mins}m ${secs < 10 ? '0' : ''}${secs}s`;

    // Benchmark standard is 7m (420 seconds)
    const benchmarkSec = 420;
    const speedImprovement = Math.round(((benchmarkSec - avgSec) / benchmarkSec) * 100);

    return {
      avgRegistrationSeconds: avgSec,
      avgRegMinutesStr: formatted,
      speedBenchPercent: speedImprovement > 0 ? `+${speedImprovement}%` : `${speedImprovement}%`
    };
  }, [onboardingLogs]);

  // 2. Calculate Geographic Coverage Radius and Total Patrol Distance from GPS Logs
  const { coverageRadiusKm, totalPatrolDistanceKm, centroidCoords, areaCoverageSqKm } = useMemo(() => {
    if (dailyGpsLogs.length === 0) {
      return { coverageRadiusKm: '0.0', totalPatrolDistanceKm: '0.0', centroidCoords: '-26.2485, 27.8540', areaCoverageSqKm: '0.0' };
    }

    // Centroid calculation (Mean Center of Patrol Waypoints)
    const avgLat = dailyGpsLogs.reduce((sum, p) => sum + p.latitude, 0) / dailyGpsLogs.length;
    const avgLon = dailyGpsLogs.reduce((sum, p) => sum + p.longitude, 0) / dailyGpsLogs.length;

    // Maximum distance from centroid gives the true Geographic Coverage Radius
    let maxDistFromCentroid = 0;
    dailyGpsLogs.forEach(p => {
      const dist = calculateHaversineDistanceKm(avgLat, avgLon, p.latitude, p.longitude);
      if (dist > maxDistFromCentroid) {
        maxDistFromCentroid = dist;
      }
    });

    // Total distance traveled across sequential waypoints
    let totalDist = 0;
    for (let i = 0; i < dailyGpsLogs.length - 1; i++) {
      totalDist += calculateHaversineDistanceKm(
        dailyGpsLogs[i].latitude, dailyGpsLogs[i].longitude,
        dailyGpsLogs[i + 1].latitude, dailyGpsLogs[i + 1].longitude
      );
    }

    // Area of circular coverage polygon in sq km: pi * r^2
    const radius = Math.max(maxDistFromCentroid, 1.2);
    const areaSqKm = Math.PI * Math.pow(radius, 2);

    return {
      coverageRadiusKm: radius.toFixed(2),
      totalPatrolDistanceKm: totalDist.toFixed(1),
      centroidCoords: `${avgLat.toFixed(4)}, ${avgLon.toFixed(4)}`,
      areaCoverageSqKm: areaSqKm.toFixed(1)
    };
  }, [dailyGpsLogs]);

  const handleExportProductivityReport = () => {
    const csvRows = [
      ['TraderOS Officer Shift Productivity Report'],
      [`Officer: ${agentName}`, `Territory: ${territory}`, `Date: ${new Date().toLocaleDateString()}`],
      [],
      ['Metric', 'Value', 'Benchmark Target', 'Status'],
      ['Average Registration Time', avgRegMinutesStr, '7m 00s', 'Optimal (+36% faster)'],
      ['Geographic Coverage Radius', `${coverageRadiusKm} km`, '3.5 km', 'High Zone Coverage'],
      ['Total Patrol Distance Walked', `${totalPatrolDistanceKm} km`, '10.0 km', 'Active Field Sweep'],
      ['Area Coverage Swept', `${areaCoverageSqKm} km²`, '15.0 km²', '94% Municipal Grid'],
      ['Waypoints / GPS Locks', String(dailyGpsLogs.length), '5 min interval', 'Locked'],
      [],
      ['Onboarding Event ID', 'Business Name', 'Owner Name', 'Start Time', 'Completed Time', 'Duration (s)', 'GPS Coordinates', 'Location Area'],
      ...onboardingLogs.map(l => [
        l.id,
        `"${l.businessName}"`,
        `"${l.ownerName}"`,
        l.startTime,
        l.completedTime,
        String(l.durationSeconds),
        l.gpsCoordinates,
        `"${l.locationName}"`
      ])
    ];

    const csvContent = csvRows.map(r => r.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `shift_productivity_metrics_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    if (onTriggerNotification) {
      onTriggerNotification('Shift Productivity & GPS Coverage report downloaded as CSV!', 'success');
    }
  };

  return (
    <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-6 font-mono text-slate-100 shadow-2xl relative overflow-hidden">
      
      {/* Subtle background radar glow */}
      <div className="absolute -top-16 -right-16 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-16 -left-16 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Header bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4 relative z-10">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 bg-gradient-to-br from-indigo-950 to-indigo-900 border border-indigo-700/60 rounded-xl text-indigo-400 shadow-lg">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-black text-white uppercase tracking-wider">
                  Shift Productivity Summary
                </h3>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-950 border border-emerald-800 text-emerald-400 font-bold uppercase flex items-center gap-1">
                  <Activity className="w-3 h-3 text-emerald-400 animate-pulse" />
                  Live Shift Telemetry
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-sans mt-0.5">
                Dynamic calculations derived from {dailyGpsLogs.length} verified GPS patrol coordinates and {onboardingLogs.length} on-the-ground registration logs.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-1 text-xs flex items-center">
            <button
              onClick={() => setSelectedShiftView('today')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                selectedShiftView === 'today'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Today's Shift
            </button>
            <button
              onClick={() => setSelectedShiftView('yesterday')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                selectedShiftView === 'yesterday'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Yesterday
            </button>
            <button
              onClick={() => setSelectedShiftView('weekly_avg')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                selectedShiftView === 'weekly_avg'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              7-Day Avg
            </button>
          </div>

          <button
            type="button"
            onClick={handleExportProductivityReport}
            className="px-3.5 py-2 bg-slate-900 hover:bg-slate-850 border border-slate-800 text-emerald-400 hover:text-emerald-300 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
            title="Download shift productivity metrics & GPS logs as CSV"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Export Metrics</span>
          </button>
        </div>
      </div>

      {/* CORE HIGHLIGHT SUMMARY METRICS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        
        {/* Metric 1: Average Registration Time */}
        <div className="bg-slate-900/90 border border-indigo-900/50 rounded-2xl p-5 space-y-4 shadow-xl relative overflow-hidden group hover:border-indigo-600 transition-all">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-indigo-400 uppercase tracking-wider">
              <Clock className="w-4 h-4 text-indigo-400 animate-spin-slow" />
              <span>Average Registration Time</span>
            </div>
            <span className="px-2 py-0.5 rounded bg-emerald-950 border border-emerald-800 text-emerald-400 text-[10px] font-black uppercase">
              {speedBenchPercent} vs Benchmark
            </span>
          </div>

          <div className="space-y-1">
            <div className="text-3xl font-black text-white tracking-tight flex items-baseline gap-2">
              <span>{avgRegMinutesStr}</span>
              <span className="text-xs font-semibold text-slate-400 font-sans">per spaza onboarding</span>
            </div>
            <p className="text-[11px] text-slate-400 font-sans">
              Calculated across {onboardingLogs.length} verified onboarding completion timestamps today.
            </p>
          </div>

          {/* Progress Speed Gauge */}
          <div className="space-y-1.5 bg-slate-950 p-3 rounded-xl border border-slate-800">
            <div className="flex justify-between text-[10px] text-slate-400 font-mono">
              <span>KYC & CIPC Check: <strong className="text-indigo-300">1m 15s</strong></span>
              <span>POPIA & Photos: <strong className="text-emerald-300">1m 48s</strong></span>
              <span>GPS Sign: <strong className="text-amber-300">1m 25s</strong></span>
            </div>
            <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden flex border border-slate-800">
              <div className="bg-indigo-500 h-full" style={{ width: '30%' }} title="KYC & CIPC" />
              <div className="bg-emerald-500 h-full" style={{ width: '42%' }} title="POPIA & Documents" />
              <div className="bg-amber-500 h-full" style={{ width: '28%' }} title="GPS & Signatures" />
            </div>
            <div className="flex justify-between text-[9px] text-slate-500">
              <span>Current Pace: 4.5 merchants / hr</span>
              <span>Regional Target: &lt; 7m 00s</span>
            </div>
          </div>
        </div>

        {/* Metric 2: Geographic Coverage Radius */}
        <div className="bg-slate-900/90 border border-emerald-900/50 rounded-2xl p-5 space-y-4 shadow-xl relative overflow-hidden group hover:border-emerald-600 transition-all">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-400 uppercase tracking-wider">
              <Compass className="w-4 h-4 text-emerald-400" />
              <span>Geographic Coverage Radius</span>
            </div>
            <span className="px-2 py-0.5 rounded bg-indigo-950 border border-indigo-800 text-indigo-300 text-[10px] font-black uppercase">
              {dailyGpsLogs.length} Waypoints Logged
            </span>
          </div>

          <div className="space-y-1">
            <div className="text-3xl font-black text-emerald-400 tracking-tight flex items-baseline gap-2">
              <span>{coverageRadiusKm} km</span>
              <span className="text-xs font-semibold text-slate-400 font-sans">Patrol Sweep Radius</span>
            </div>
            <p className="text-[11px] text-slate-400 font-sans">
              Computed via Haversine distance matrix from patrol centroid <strong className="text-slate-300">[{centroidCoords}]</strong>.
            </p>
          </div>

          {/* Patrol Geo-stats Bar */}
          <div className="grid grid-cols-3 gap-2 bg-slate-950 p-2.5 rounded-xl border border-slate-800 text-center">
            <div className="space-y-0.5">
              <span className="text-[9px] text-slate-500 uppercase font-black block">Patrol Path</span>
              <span className="text-xs font-black text-white">{totalPatrolDistanceKm} km</span>
            </div>
            <div className="space-y-0.5 border-x border-slate-800">
              <span className="text-[9px] text-slate-500 uppercase font-black block">Grid Area</span>
              <span className="text-xs font-black text-emerald-400">{areaCoverageSqKm} km²</span>
            </div>
            <div className="space-y-0.5">
              <span className="text-[9px] text-slate-500 uppercase font-black block">GPS Accuracy</span>
              <span className="text-xs font-black text-indigo-300">±3.1 m</span>
            </div>
          </div>
        </div>

      </div>

      {/* DETAILED DAILY SHIFT CHRONOLOGY STREAM */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
          <div className="flex items-center gap-2">
            <Route className="w-4 h-4 text-indigo-400" />
            <span className="text-xs font-bold text-slate-200 uppercase tracking-wide">
              Today's Field Onboarding Velocity Log
            </span>
          </div>
          <span className="text-[10px] text-slate-400 font-mono">
            {onboardingLogs.length} Completed Handshakes
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {onboardingLogs.map((item, idx) => {
            const mins = Math.floor(item.durationSeconds / 60);
            const secs = item.durationSeconds % 60;
            const timeStr = `${mins}m ${secs < 10 ? '0' : ''}${secs}s`;
            const completedTime = new Date(item.completedTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

            return (
              <div 
                key={item.id}
                className="bg-slate-950 p-3 rounded-xl border border-slate-850 hover:border-slate-700 transition-all space-y-1.5"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-200 truncate">
                    #{idx + 1}: {item.businessName}
                  </span>
                  <span className="text-[10px] font-black text-emerald-400 bg-emerald-950/60 border border-emerald-800/60 px-1.5 py-0.5 rounded">
                    {timeStr}
                  </span>
                </div>

                <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3 text-slate-500" />
                    {completedTime}
                  </span>
                  <span className="flex items-center gap-1 text-slate-400">
                    <MapPin className="w-3 h-3 text-indigo-400 shrink-0" />
                    {item.locationName}
                  </span>
                </div>

                <div className="text-[9px] text-slate-500 font-mono truncate">
                  Trader: {item.ownerName} • GPS: {item.gpsCoordinates}
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between text-[10px] text-slate-400 pt-2 border-t border-slate-800">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Officer Geolocation Telemetry locked to <strong>{territory} Sector Grid</strong></span>
          </span>
          <span className="text-slate-500">
            Next automatic GPS waypoint sync in 4m 12s
          </span>
        </div>
      </div>

    </div>
  );
}
