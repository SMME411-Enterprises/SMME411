// src/components/agent/ShiftSummaryDashboard.tsx
import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { 
  Trophy, 
  MapPin, 
  CheckCircle, 
  TrendingUp, 
  Percent, 
  Users,
  Zap
} from 'lucide-react';

interface VisitItem {
  id: number;
  name: string;
  location: string;
  distance: string;
  status: string;
  recommendedStock: string;
}

interface OnboardedSpaza {
  ownerName: string;
  businessName: string;
  phone: string;
  area: string;
  date: string;
  status: string;
}

interface ShiftSummaryDashboardProps {
  visits: VisitItem[];
  onboardedSpazas: OnboardedSpaza[];
}

interface TerritoryData {
  territory: string;
  attempted: number;
  registered: number;
}

export function ShiftSummaryDashboard({ visits, onboardedSpazas }: ShiftSummaryDashboardProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  
  // Local dimensions state for responsiveness
  const [dimensions, setDimensions] = useState({ width: 500, height: 260 });
  const [hoveredData, setHoveredData] = useState<{
    territory: string;
    type: 'attempted' | 'registered';
    val: number;
    x: number;
    y: number;
  } | null>(null);

  // Monitor element resizing for desktop-first and fluid mobile scaling
  useEffect(() => {
    if (!containerRef.current) return;
    
    const resizeObserver = new ResizeObserver((entries) => {
      if (!entries || entries.length === 0) return;
      const { width } = entries[0].contentRect;
      // Subtract margins/padding and constrain heights
      const chartWidth = Math.max(300, width - 16);
      const chartHeight = chartWidth > 450 ? 250 : 200;
      setDimensions({ width: chartWidth, height: chartHeight });
    });

    resizeObserver.observe(containerRef.current);
    return () => resizeObserver.disconnect();
  }, []);

  // Compute metrics
  const totalAttemptedCount = visits.filter(v => v.status === 'visited').length;
  const totalRegisteredCount = onboardedSpazas.length;
  const conversionRate = totalAttemptedCount > 0 
    ? Math.round((totalRegisteredCount / totalAttemptedCount) * 100) 
    : 0;

  // Process data for the D3 chart
  const territories = ['Soweto', 'Gugulethu', 'Khayelitsha', 'Tembisa'];
  
  const chartData: TerritoryData[] = territories.map(territory => {
    // Count attempted visits matching this territory
    const attempted = visits.filter(v => {
      const locationMatch = v.location.toLowerCase().includes(territory.toLowerCase());
      return v.status === 'visited' && locationMatch;
    }).length;

    // Count successfully registered shops in this area
    const registered = onboardedSpazas.filter(s => 
      s.area.toLowerCase() === territory.toLowerCase()
    ).length;

    return {
      territory,
      attempted,
      registered
    };
  });

  // Render D3 Visualization inside useEffect
  useEffect(() => {
    if (!svgRef.current || chartData.length === 0) return;

    // Clear previous elements
    const svgElement = d3.select(svgRef.current);
    svgElement.selectAll('*').remove();

    const { width, height } = dimensions;
    const margin = { top: 25, right: 20, bottom: 35, left: 35 };
    const chartWidth = width - margin.left - margin.right;
    const chartHeight = height - margin.top - margin.bottom;

    // Create primary group
    const svg = svgElement
      .attr('width', width)
      .attr('height', height)
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    // Add Gradients for exquisite branding styling (Emerald and Indigo Slate tones)
    const defs = svgElement.append('defs');

    // Attempted Bars Gradient (Indigo Slate)
    const attemptGrad = defs.append('linearGradient')
      .attr('id', 'attemptGrad')
      .attr('x1', '0%')
      .attr('y1', '0%')
      .attr('x2', '0%')
      .attr('y2', '100%');
    attemptGrad.append('stop').attr('offset', '0%').attr('stop-color', '#6366f1');
    attemptGrad.append('stop').attr('offset', '100%').attr('stop-color', '#4f46e5');

    // Registered Bars Gradient (Emerald Gold)
    const successGrad = defs.append('linearGradient')
      .attr('id', 'successGrad')
      .attr('x1', '0%')
      .attr('y1', '0%')
      .attr('x2', '0%')
      .attr('y2', '100%');
    successGrad.append('stop').attr('offset', '0%').attr('stop-color', '#10b981');
    successGrad.append('stop').attr('offset', '100%').attr('stop-color', '#059669');

    // Scales
    const xScale0 = d3.scaleBand()
      .domain(territories)
      .rangeRound([0, chartWidth])
      .paddingInner(0.25);

    const xScale1 = d3.scaleBand()
      .domain(['attempted', 'registered'])
      .rangeRound([0, xScale0.bandwidth()])
      .padding(0.08);

    // Max count calculation for Y scale alignment (ensure at least 5 for empty or starting states)
    const maxVal = d3.max(chartData, d => Math.max(d.attempted, d.registered)) || 0;
    const yScale = d3.scaleLinear()
      .domain([0, Math.max(5, maxVal + 1)])
      .range([chartHeight, 0]);

    // X-Axis
    svg.append('g')
      .attr('class', 'x-axis')
      .attr('transform', `translate(0,${chartHeight})`)
      .call(d3.axisBottom(xScale0).tickSize(0).tickPadding(8))
      .call(g => g.select('.domain').attr('stroke', '#334155').attr('stroke-width', 1))
      .call(g => g.selectAll('.tick text')
        .attr('fill', '#94a3b8')
        .attr('font-size', '9px')
        .attr('font-weight', 'bold')
        .attr('font-family', 'var(--font-mono, monospace)')
      );

    // Y-Axis
    svg.append('g')
      .attr('class', 'y-axis')
      .call(d3.axisLeft(yScale).ticks(5).tickSize(-chartWidth).tickPadding(8))
      .call(g => g.select('.domain').remove()) // hide outer line
      .call(g => g.selectAll('.tick line')
        .attr('stroke', '#1e293b')
        .attr('stroke-opacity', 0.6)
        .attr('stroke-dasharray', '2,2')
      )
      .call(g => g.selectAll('.tick text')
        .attr('fill', '#64748b')
        .attr('font-size', '9px')
        .attr('font-weight', '600')
        .attr('font-family', 'monospace')
      );

    // Draw bars & animate on enter
    const territoryGroup = svg.selectAll('.territory-g')
      .data(chartData)
      .enter()
      .append('g')
      .attr('class', 'territory-g')
      .attr('transform', d => `translate(${xScale0(d.territory)}, 0)`);

    // Draw Attempted Visits Bars
    territoryGroup.append('rect')
      .attr('x', xScale1('attempted') || 0)
      .attr('width', xScale1.bandwidth())
      .attr('y', chartHeight) // start from bottom for animation
      .attr('height', 0)
      .attr('fill', 'url(#attemptGrad)')
      .attr('rx', 3) // rounded top edges
      .attr('class', 'cursor-pointer transition-opacity duration-150 hover:opacity-90')
      .on('mouseenter', function (event, d) {
        const [mx, my] = d3.pointer(event, svgElement.node());
        setHoveredData({
          territory: d.territory,
          type: 'attempted',
          val: d.attempted,
          x: mx,
          y: my - 15
        });
      })
      .on('mousemove', function (event) {
        const [mx, my] = d3.pointer(event, svgElement.node());
        setHoveredData(prev => prev ? { ...prev, x: mx, y: my - 15 } : null);
      })
      .on('mouseleave', () => setHoveredData(null))
      .transition()
      .duration(850)
      .ease(d3.easeCubicOut)
      .attr('y', d => yScale(d.attempted))
      .attr('height', d => chartHeight - yScale(d.attempted));

    // Draw Successfully Registered Bars
    territoryGroup.append('rect')
      .attr('x', xScale1('registered') || 0)
      .attr('width', xScale1.bandwidth())
      .attr('y', chartHeight)
      .attr('height', 0)
      .attr('fill', 'url(#successGrad)')
      .attr('rx', 3)
      .attr('class', 'cursor-pointer transition-opacity duration-150 hover:opacity-90')
      .on('mouseenter', function (event, d) {
        const [mx, my] = d3.pointer(event, svgElement.node());
        setHoveredData({
          territory: d.territory,
          type: 'registered',
          val: d.registered,
          x: mx,
          y: my - 15
        });
      })
      .on('mousemove', function (event) {
        const [mx, my] = d3.pointer(event, svgElement.node());
        setHoveredData(prev => prev ? { ...prev, x: mx, y: my - 15 } : null);
      })
      .on('mouseleave', () => setHoveredData(null))
      .transition()
      .duration(950)
      .ease(d3.easeCubicOut)
      .attr('y', d => yScale(d.registered))
      .attr('height', d => chartHeight - yScale(d.registered));

  }, [dimensions, visits, onboardedSpazas]);

  return (
    <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-5 shadow-2xl relative" id="d3-shift-summary-dashboard">
      
      {/* Decorative subtle background gradient corner glow */}
      <div className="absolute top-0 right-0 w-36 h-36 bg-gradient-radial from-emerald-500/5 to-transparent pointer-events-none rounded-full" />
      
      {/* Header section detailing high craft */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="flex h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <h4 className="text-xs font-mono font-extrabold text-slate-100 uppercase tracking-wider">
              Shift Pulse & Conversion (D3)
            </h4>
          </div>
          <p className="text-[10px] text-slate-400 font-mono leading-relaxed">
            Successfully onboarding registered spazas against attempted regional checking patrols
          </p>
        </div>

        {/* Dynamic conversion efficiency badge */}
        <div className="flex items-center gap-1.5 self-start sm:self-center bg-slate-900 border border-slate-800 text-slate-300 font-mono text-[9px] font-black px-2.5 py-1 rounded-lg">
          <Percent className="w-3 h-3 text-emerald-400" />
          Onboard Rate: <span className="text-emerald-400 font-bold">{conversionRate}%</span>
        </div>
      </div>

      {/* Grid containing overall metrics and D3 canvas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        
        {/* Metric Cards - 4 Columns */}
        <div className="lg:col-span-4 grid grid-cols-2 lg:grid-cols-1 gap-3">
          
          <div className="bg-slate-900/60 border border-slate-900 px-4 py-3 pb-3.5 rounded-xl space-y-1 text-left relative overflow-hidden">
            <div className="absolute right-2 top-2 text-[#6366f1]/25 select-none font-black font-mono text-xs">
              VOL
            </div>
            <span className="text-[8px] text-indigo-400 block font-mono font-bold uppercase tracking-wider">
              Attempted Visits
            </span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-xl font-mono font-black text-white">{totalAttemptedCount}</span>
              <span className="text-[10px] text-slate-500 font-mono">patrols</span>
            </div>
            <div className="w-full bg-slate-950/80 h-1 rounded-full overflow-hidden">
              <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${Math.min(100, (totalAttemptedCount/8)*100)}%` }} />
            </div>
          </div>

          <div className="bg-slate-900/60 border border-slate-900 px-4 py-3 pb-3.5 rounded-xl space-y-1 text-left relative overflow-hidden">
            <div className="absolute right-2 top-2 text-emerald-500/20 select-none font-black font-semi text-xs">
              REG
            </div>
            <span className="text-[8px] text-emerald-400 block font-mono font-bold uppercase tracking-wider">
              Onboarded Spazas
            </span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-xl font-mono font-black text-emerald-400">{totalRegisteredCount}</span>
              <span className="text-[10px] text-slate-500 font-mono">registered</span>
            </div>
            <div className="w-full bg-slate-950/80 h-1 rounded-full overflow-hidden">
              <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${Math.min(100, (totalRegisteredCount/5)*100)}%` }} />
            </div>
          </div>

        </div>

        {/* Interactive D3 Canvas Center - 8 Columns */}
        <div className="lg:col-span-8 bg-slate-980/50 border border-slate-900/80 rounded-xl p-3 relative overflow-hidden flex flex-col items-center justify-center">
          
          {/* Custom drawing ref container */}
          <div ref={containerRef} className="w-full relative min-h-[210px] flex items-center justify-center">
            <svg ref={svgRef} className="max-w-full select-none" />
            
            {/* Custom high-contrast D3 hover tooltip */}
            {hoveredData && (
              <div 
                className="absolute bg-slate-950/95 border border-slate-800 text-[10px] font-mono rounded-lg p-2.5 shadow-xl pointer-events-none z-30 space-y-1 block transition-all"
                style={{
                  left: `${hoveredData.x}px`,
                  top: `${hoveredData.y}px`,
                  transform: 'translate(-50%, -100%)'
                }}
              >
                <div className="flex items-center gap-1.5 border-b border-slate-900 pb-1 font-bold text-slate-300">
                  <MapPin className="w-3 w-3 text-slate-400" />
                  <span>{hoveredData.territory} Zone</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className={`w-1.5 h-1.5 rounded-full ${hoveredData.type === 'attempted' ? 'bg-indigo-400' : 'bg-emerald-400'}`} />
                  <span className="capitalize">{hoveredData.type}:</span>
                  <strong className={hoveredData.type === 'attempted' ? 'text-indigo-300' : 'text-emerald-400'}>
                    {hoveredData.val} {hoveredData.val === 1 ? 'unit' : 'units'}
                  </strong>
                </div>
              </div>
            )}
          </div>

          {/* D3 chart legend */}
          <div className="flex items-center justify-center gap-5 text-[9px] font-mono text-slate-500 mt-2 border-t border-slate-900 pt-2.5 w-full">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded bg-indigo-500" />
              <span>Attempted Shift Visits</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded bg-emerald-500" />
              <span>Registered High-Trust Shops</span>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
