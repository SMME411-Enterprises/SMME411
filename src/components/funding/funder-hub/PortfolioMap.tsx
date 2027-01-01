// src/components/funding/funder-hub/PortfolioMap.tsx
//
// No funding application or business record in this codebase carries a
// real lat/lng (confirmed via FunderApplication in FunderTypes.ts and the
// same gap already disclosed in useFieldAgentVisits.ts). This renders a
// real geographic view of the funder's live portfolio anyway, by
// geocoding each business's real location/province text against the
// township/province centroid table in southAfricaGeocoding.ts -- the
// same approach already shipped for the field agent's territory map. A
// business whose location text doesn't match anything known is listed
// separately rather than given an invented position.
import React, { useMemo, useState } from 'react';
import { MapPin, AlertTriangle } from 'lucide-react';
import { FunderApplication } from '../../../lib/funders/FunderTypes';
import { geocodeLocationText, projectToCanvas, type GeocodedPoint } from '../../../lib/geo/southAfricaGeocoding';
import { Card } from '../../ui/Card';

interface PortfolioMapProps {
  loans: FunderApplication[];
  businesses: any[];
}

const CANVAS_WIDTH = 400;
const CANVAS_HEIGHT = 300;

export function PortfolioMap({ loans, businesses }: PortfolioMapProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const businessById = useMemo(() => {
    const map = new Map<string, any>();
    businesses.forEach(b => map.set(b.id, b));
    return map;
  }, [businesses]);

  const geocodedLoans = useMemo(() => {
    return loans.map(loan => {
      const business = businessById.get(loan.businessId);
      const locationText: string | undefined = business?.location || (business?.province ? `${business.province}, South Africa` : undefined);
      const point: GeocodedPoint | null = geocodeLocationText(locationText);
      const isOverdue = !!(loan.nextPaymentDate && new Date(loan.nextPaymentDate).getTime() < Date.now());
      return {
        loan,
        locationText,
        point,
        isOverdue,
        ...(point ? projectToCanvas(point.lat, point.lng, CANVAS_WIDTH, CANVAS_HEIGHT) : { x: null, y: null })
      };
    });
  }, [loans, businessById]);

  const mappable = useMemo(() => geocodedLoans.filter(l => l.point), [geocodedLoans]);
  const unmappable = useMemo(() => geocodedLoans.filter(l => !l.point), [geocodedLoans]);

  const regionBreakdown = useMemo(() => {
    const counts = new Map<string, { label: string; count: number; outstanding: number }>();
    mappable.forEach(({ loan, point }) => {
      if (!point) return;
      const key = point.label;
      const existing = counts.get(key) || { label: point.label, count: 0, outstanding: 0 };
      existing.count += 1;
      existing.outstanding += loan.totalRemaining || loan.amount;
      counts.set(key, existing);
    });
    return Array.from(counts.values()).sort((a, b) => b.outstanding - a.outstanding);
  }, [mappable]);

  const selected = useMemo(() => geocodedLoans.find(l => l.loan.id === selectedId) || null, [geocodedLoans, selectedId]);

  if (loans.length === 0) {
    return (
      <div className="p-6 bg-slate-950 border border-dashed border-slate-800 rounded-2xl text-center">
        <p className="text-xs text-slate-500 font-mono">No active outlays to map yet.</p>
      </div>
    );
  }

  return (
    <div className="bg-slate-950 border border-slate-800 rounded-3xl overflow-hidden p-5 space-y-4" id="funder-portfolio-map-container">
      <div>
        <h4 className="text-xs font-mono font-extrabold text-slate-100 uppercase tracking-widest flex items-center gap-1.5">
          <MapPin className="w-4 h-4 text-emerald-400" />
          Portfolio Geographic Distribution
        </h4>
        <p className="text-[9px] text-slate-600 font-mono mt-0.5">
          Positions are approximate area centroids from each business's recorded location, not exact addresses.
        </p>
      </div>

      <div className="relative bg-slate-950/60 border border-slate-900 rounded-2xl overflow-hidden h-[280px] w-full select-none">
        <svg viewBox={`0 0 ${CANVAS_WIDTH} ${CANVAS_HEIGHT}`} className="w-full h-full">
          <defs>
            <pattern id="portfolio-grid-dots" width="20" height="20" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1" fill="#1e293b" opacity="0.6" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#portfolio-grid-dots)" />

          {mappable.map(({ loan, x, y, isOverdue, point }) => {
            const isSelected = selectedId === loan.id;
            return (
              <g
                key={loan.id}
                transform={`translate(${x}, ${y})`}
                className="cursor-pointer"
                onClick={() => setSelectedId(isSelected ? null : loan.id)}
              >
                <circle
                  cx="0"
                  cy="0"
                  r={isSelected ? '16' : '9'}
                  className={`transition-all duration-300 ${isOverdue ? 'fill-rose-500/15 stroke-rose-500/30' : 'fill-emerald-500/10 stroke-emerald-500/25'}`}
                />
                <circle
                  cx="0"
                  cy="0"
                  r="4"
                  className={`${isOverdue ? 'fill-rose-400' : 'fill-emerald-400'} stroke-slate-950 stroke-1`}
                  strokeDasharray={point?.precision === 'province' ? '2 1.5' : undefined}
                />
              </g>
            );
          })}
        </svg>

        <div className="absolute top-3 left-3 bg-slate-950/85 backdrop-blur-md px-2.5 py-1.5 border border-slate-800 rounded-xl space-y-1 font-mono text-[9px] pointer-events-none">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
            <span className="text-slate-300">Compliant current</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-rose-400"></span>
            <span className="text-slate-300">Overdue</span>
          </div>
          <div className="flex items-center gap-1.5 pt-0.5 border-t border-slate-900 mt-1">
            <span className="text-slate-500">Dashed ring = province-level estimate only</span>
          </div>
        </div>
      </div>

      {unmappable.length > 0 && (
        <div className="p-3 bg-slate-900/40 border border-dashed border-slate-800 rounded-xl flex items-start gap-2 text-[10px] text-slate-400">
          <AlertTriangle className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
          <span>
            {unmappable.length} account{unmappable.length === 1 ? '' : 's'} couldn't be placed on the map (no recognized township/province in their business's location):{' '}
            {unmappable.map(l => l.loan.businessName).join(', ')}.
          </span>
        </div>
      )}

      {selected?.point && (
        <Card radius="2xl" padding="sm" className="space-y-2">
          <div className="flex items-center justify-between">
            <h5 className="font-bold text-sm text-slate-100">{selected.loan.businessName}</h5>
            <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded ${selected.isOverdue ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/10'}`}>
              {selected.isOverdue ? 'Overdue' : 'Compliant'}
            </span>
          </div>
          <p className="text-[10px] text-slate-400 font-mono">
            {selected.locationText} ({selected.point.precision}-level position)
          </p>
          <p className="text-[10px] text-slate-400 font-mono">
            Outstanding: <strong className="text-slate-200">R {(selected.loan.totalRemaining || selected.loan.amount).toLocaleString()}</strong>
          </p>
        </Card>
      )}

      {regionBreakdown.length > 0 && (
        <div className="space-y-2">
          <span className="text-[9px] uppercase font-bold text-slate-500 block font-mono">Regional Concentration (by outstanding balance)</span>
          <div className="space-y-1.5">
            {regionBreakdown.map(region => {
              const maxOutstanding = regionBreakdown[0].outstanding || 1;
              const widthPct = Math.max(4, (region.outstanding / maxOutstanding) * 100);
              return (
                <div key={region.label} className="flex items-center gap-2 text-[10px] font-mono">
                  <span className="w-28 shrink-0 text-slate-400 truncate">{region.label}</span>
                  <div className="flex-1 bg-slate-900 rounded-full h-2 overflow-hidden">
                    <div className="bg-emerald-500/60 h-2 rounded-full" style={{ width: `${widthPct}%` }} />
                  </div>
                  <span className="w-10 text-right text-slate-500">{region.count}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
