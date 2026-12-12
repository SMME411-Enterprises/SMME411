import React, { useState, useEffect, useRef } from 'react';
import * as d3 from 'd3';
import {
  TrendingUp,
  Award,
  ShieldCheck,
  Zap,
  Calendar,
  Building2,
  FileCheck,
  CheckCircle2,
  Sparkles,
  ArrowUpRight,
  Filter,
  Download,
  Plus,
  Activity,
  Info,
  ChevronRight,
  RefreshCw,
  Layers,
  Check,
  FileText
} from 'lucide-react';
import { Card } from '../ui/Card';

export interface TrustDataPoint {
  id: string;
  date: Date;
  dateStr: string;
  monthLabel: string;
  score: number;
  delta: number;
  isMilestone: boolean;
  isSpike: boolean;
  eventTitle: string;
  eventCategory: 'cipc' | 'sars' | 'bank' | 'pos' | 'grant' | 'bbbee';
  description: string;
  verifiedBy: string;
}

export interface BusinessTrustProfile {
  id: string;
  name: string;
  registrationNumber: string;
  location: string;
  province: string;
  currentScore: number;
  level: string;
  levelBadgeColor: string;
  timeline: TrustDataPoint[];
}

const SAMPLE_BUSINESSES: BusinessTrustProfile[] = [
  {
    id: 'b-gugulethu-trader',
    name: 'Gugulethu Spaza Traders',
    registrationNumber: '2023/485938/07',
    location: 'Gugulethu, Cape Town',
    province: 'Western Cape',
    currentScore: 785,
    level: 'SILVER',
    levelBadgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    timeline: [
      { id: 'm-1', date: new Date('2025-08-01'), dateStr: '2025-08-01', monthLabel: 'Aug 2025', score: 320, delta: 0, isMilestone: true, isSpike: false, eventTitle: 'Initial Registration', eventCategory: 'cipc', description: 'Business account opened & Smart ID verified', verifiedBy: 'DHA Biometric System' },
      { id: 'm-2', date: new Date('2025-09-15'), dateStr: '2025-09-15', monthLabel: 'Sep 2025', score: 350, delta: 30, isMilestone: false, isSpike: false, eventTitle: 'Phone & Address Verified', eventCategory: 'bank', description: 'Township address & cell number validated via RICA', verifiedBy: 'RICA Network' },
      { id: 'm-3', date: new Date('2025-10-10'), dateStr: '2025-10-10', monthLabel: 'Oct 2025', score: 470, delta: 120, isMilestone: true, isSpike: true, eventTitle: 'CIPC Annual Return Filed', eventCategory: 'cipc', description: 'Submitted CIPC annual confirmation & FAS supplement', verifiedBy: 'CIPC BizPortal' },
      { id: 'm-4', date: new Date('2025-11-20'), dateStr: '2025-11-20', monthLabel: 'Nov 2025', score: 510, delta: 40, isMilestone: false, isSpike: false, eventTitle: 'Lesaka POS Terminal Linked', eventCategory: 'pos', description: 'Connected digital township POS device for real-time sales logging', verifiedBy: 'Lesaka VAS Gateway' },
      { id: 'm-5', date: new Date('2025-12-15'), dateStr: '2025-12-15', monthLabel: 'Dec 2025', score: 540, delta: 30, isMilestone: true, isSpike: false, eventTitle: 'Bank Statement Parsed', eventCategory: 'bank', description: 'Uploaded 6 months 90-day cashflow bank statements', verifiedBy: 'Nedbank Open Banking' },
      { id: 'm-6', date: new Date('2026-01-25'), dateStr: '2026-01-25', monthLabel: 'Jan 2026', score: 650, delta: 110, isMilestone: true, isSpike: true, eventTitle: 'SARS Tax Compliance Pin Issued', eventCategory: 'sars', description: 'Issued 12-month Good Standing Tax Compliance Pin', verifiedBy: 'SARS eFiling' },
      { id: 'm-7', date: new Date('2026-03-05'), dateStr: '2026-03-05', monthLabel: 'Mar 2026', score: 680, delta: 30, isMilestone: false, isSpike: false, eventTitle: 'Municipal Permit Approved', eventCategory: 'cipc', description: 'City of Cape Town informal trading license issued', verifiedBy: 'CoCT Municipality' },
      { id: 'm-8', date: new Date('2026-04-18'), dateStr: '2026-04-18', monthLabel: 'Apr 2026', score: 710, delta: 30, isMilestone: true, isSpike: false, eventTitle: 'B-BBEE Level 1 Affidavit', eventCategory: 'bbbee', description: 'EMEs Sworn Affidavit uploaded & verified', verifiedBy: 'DTI B-BBEE Registry' },
      { id: 'm-9', date: new Date('2026-06-12'), dateStr: '2026-06-12', monthLabel: 'Jun 2026', score: 785, delta: 75, isMilestone: true, isSpike: true, eventTitle: 'SEFA Micro-Grant Qualified', eventCategory: 'grant', description: 'Approved for R150,000 SEFA micro-grant facility', verifiedBy: 'SEFA Capital Hub' }
    ]
  },
  {
    id: 'b-soweto-mart',
    name: 'Dube Grocery Mart CC',
    registrationNumber: '2021/104928/08',
    location: 'Soweto, Johannesburg',
    province: 'Gauteng',
    currentScore: 840,
    level: 'GOLD',
    levelBadgeColor: 'bg-amber-400/20 text-amber-300 border-amber-400/40',
    timeline: [
      { id: 'sm-1', date: new Date('2025-08-01'), dateStr: '2025-08-01', monthLabel: 'Aug 2025', score: 450, delta: 0, isMilestone: true, isSpike: false, eventTitle: 'Close Corporation Migrated', eventCategory: 'cipc', description: 'CIPC CIPC enterprise profile migrated to SMME411', verifiedBy: 'CIPC Hub' },
      { id: 'sm-2', date: new Date('2025-10-05'), dateStr: '2025-10-05', monthLabel: 'Oct 2025', score: 580, delta: 130, isMilestone: true, isSpike: true, eventTitle: 'SARS EMP201 Payroll Cleared', eventCategory: 'sars', description: 'Resolved EMP201 payroll backlogs with zero penalties', verifiedBy: 'SARS eFiling' },
      { id: 'sm-3', date: new Date('2025-12-01'), dateStr: '2025-12-01', monthLabel: 'Dec 2025', score: 620, delta: 40, isMilestone: true, isSpike: false, eventTitle: 'Supplier Credit Line Linked', eventCategory: 'pos', description: 'Linked R80,000 trade credit account with Kasi Bulk Traders', verifiedBy: 'Kasi Bulk Traders' },
      { id: 'sm-4', date: new Date('2026-02-14'), dateStr: '2026-02-14', monthLabel: 'Feb 2026', score: 750, delta: 130, isMilestone: true, isSpike: true, eventTitle: '3-Year Audited Financial Statements', eventCategory: 'bank', description: 'Independent review AFS uploaded & verified', verifiedBy: 'SAICA Chartered Auditor' },
      { id: 'sm-5', date: new Date('2026-05-10'), dateStr: '2026-05-10', monthLabel: 'May 2026', score: 840, delta: 90, isMilestone: true, isSpike: true, eventTitle: 'Gold Accreditation Seal Earned', eventCategory: 'grant', description: 'Earned official SMME411 Gold Certificate of Excellence', verifiedBy: 'Trust Engine v2.4' }
    ]
  },
  {
    id: 'b-khayelitsha-cafe',
    name: 'Khayelitsha Coffee & Tech Hub',
    registrationNumber: '2022/918234/07',
    location: 'Khayelitsha, Cape Town',
    province: 'Western Cape',
    currentScore: 920,
    level: 'ELITE',
    levelBadgeColor: 'bg-purple-500/20 text-purple-300 border-purple-500/40',
    timeline: [
      { id: 'kh-1', date: new Date('2025-08-01'), dateStr: '2025-08-01', monthLabel: 'Aug 2025', score: 520, delta: 0, isMilestone: true, isSpike: false, eventTitle: 'Tech Incubator Intake', eventCategory: 'cipc', description: 'Enrolled in Township Tech Incubation Program', verifiedBy: 'WCED Tech Hub' },
      { id: 'kh-2', date: new Date('2025-10-15'), dateStr: '2025-10-15', monthLabel: 'Oct 2025', score: 660, delta: 140, isMilestone: true, isSpike: true, eventTitle: 'Co-Investment Grant Approved', eventCategory: 'grant', description: 'Secured R350k matching grant from IDC Innovation Fund', verifiedBy: 'IDC Capital' },
      { id: 'kh-3', date: new Date('2026-01-10'), dateStr: '2026-01-10', monthLabel: 'Jan 2026', score: 800, delta: 140, isMilestone: true, isSpike: true, eventTitle: 'ISO 9001 Quality Standard', eventCategory: 'bbbee', description: 'Attained preliminary ISO compliance certification', verifiedBy: 'SABS Institute' },
      { id: 'kh-4', date: new Date('2026-06-01'), dateStr: '2026-06-01', monthLabel: 'Jun 2026', score: 920, delta: 120, isMilestone: true, isSpike: true, eventTitle: 'Elite Tier Certificate Issued', eventCategory: 'grant', description: 'Top 1% rated SMME in Western Cape township ecosystem', verifiedBy: 'SMME411 Board' }
    ]
  }
];

export const TrustGrowthD3Dashboard: React.FC = () => {
  const [selectedBizId, setSelectedBizId] = useState<string>('b-gugulethu-trader');
  const [timeframe, setTimeframe] = useState<'6m' | '12m' | 'all'>('all');
  const [filterCategory, setFilterCategory] = useState<'all' | 'spikes' | 'milestones'>('all');
  const [selectedPoint, setSelectedPoint] = useState<TrustDataPoint | null>(null);
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [showSpikeCallouts, setShowSpikeCallouts] = useState<boolean>(true);
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const [customPoints, setCustomPoints] = useState<Record<string, TrustDataPoint[]>>({});

  const svgRef = useRef<SVGSVGElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Active profile
  const baseProfile = SAMPLE_BUSINESSES.find(b => b.id === selectedBizId) || SAMPLE_BUSINESSES[0];
  
  // Combine base timeline with any dynamically simulated points
  const activeTimeline = React.useMemo(() => {
    const extra = customPoints[selectedBizId] || [];
    const combined = [...baseProfile.timeline, ...extra];
    return combined.sort((a, b) => a.date.getTime() - b.date.getTime());
  }, [baseProfile, customPoints, selectedBizId]);

  // Filtered timeline based on timeframe & event category
  const displayedTimeline = React.useMemo(() => {
    let filtered = [...activeTimeline];
    
    if (timeframe === '6m') {
      const sixMonthsAgo = new Date();
      sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 8); // approximate window
      filtered = filtered.filter(p => p.date >= sixMonthsAgo);
    }

    if (filterCategory === 'spikes') {
      filtered = filtered.filter(p => p.isSpike);
    } else if (filterCategory === 'milestones') {
      filtered = filtered.filter(p => p.isMilestone);
    }

    return filtered;
  }, [activeTimeline, timeframe, filterCategory]);

  const currentScore = activeTimeline.length > 0 ? activeTimeline[activeTimeline.length - 1].score : baseProfile.currentScore;
  const initialScore = activeTimeline.length > 0 ? activeTimeline[0].score : 300;
  const totalGrowth = currentScore - initialScore;
  const spikePoints = activeTimeline.filter(p => p.isSpike);
  const totalSpikes = spikePoints.length;
  const avgSpikeDelta = totalSpikes > 0
    ? Math.round(spikePoints.reduce((sum, p) => sum + p.delta, 0) / totalSpikes)
    : 0;

  const milestonePoints = activeTimeline.filter(p => p.isMilestone);
  const avgDaysBetweenMilestones = milestonePoints.length > 1
    ? Math.round(
        (milestonePoints[milestonePoints.length - 1].date.getTime() - milestonePoints[0].date.getTime()) /
          (1000 * 60 * 60 * 24) /
          (milestonePoints.length - 1)
      )
    : null;

  // D3 Chart Rendering Engine
  useEffect(() => {
    if (!svgRef.current || !containerRef.current || displayedTimeline.length < 2) return;

    // Clear previous elements
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    // Dimensions
    const containerWidth = containerRef.current.clientWidth || 800;
    const height = 400;
    const margin = { top: 40, right: 40, bottom: 50, left: 60 };
    const innerWidth = containerWidth - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    // Set SVG attributes
    svg
      .attr('width', containerWidth)
      .attr('height', height)
      .attr('viewBox', `0 0 ${containerWidth} ${height}`);

    const g = svg
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    // Scales
    const xScale = d3
      .scaleTime()
      .domain(d3.extent(displayedTimeline, d => d.date) as [Date, Date])
      .range([0, innerWidth]);

    const yMin = Math.max(0, (d3.min(displayedTimeline, d => d.score) || 300) - 50);
    const yMax = Math.min(1000, (d3.max(displayedTimeline, d => d.score) || 800) + 70);

    const yScale = d3
      .scaleLinear()
      .domain([yMin, yMax])
      .range([innerHeight, 0]);

    // Gradient definition for area under curve
    const defs = svg.append('defs');
    
    const areaGradient = defs
      .append('linearGradient')
      .attr('id', 'trust-area-gradient')
      .attr('x1', '0%')
      .attr('y1', '0%')
      .attr('x2', '0%')
      .attr('y2', '100%');

    areaGradient
      .append('stop')
      .attr('offset', '0%')
      .attr('stop-color', '#3b82f6') // blue-500
      .attr('stop-opacity', 0.35);

    areaGradient
      .append('stop')
      .attr('offset', '100%')
      .attr('stop-color', '#1e1b4b') // slate/indigo dark
      .attr('stop-opacity', 0.0);

    // Filter for glowing compliance spike dots
    const glowFilter = defs.append('filter').attr('id', 'glow').attr('x', '-50%').attr('y', '-50%').attr('width', '200%').attr('height', '200%');
    glowFilter.append('feGaussianBlur').attr('stdDeviation', '4').attr('result', 'coloredBlur');
    const feMerge = glowFilter.append('feMerge');
    feMerge.append('feMergeNode').attr('in', 'coloredBlur');
    feMerge.append('feMergeNode').attr('in', 'SourceGraphic');

    // Gridlines
    if (showGrid) {
      const yAxisGrid = d3.axisLeft(yScale).tickSize(-innerWidth).tickFormat(() => '').ticks(6);
      g.append('g')
        .attr('class', 'gridline')
        .call(yAxisGrid)
        .selectAll('line')
        .attr('stroke', '#334155')
        .attr('stroke-dasharray', '3,3')
        .attr('stroke-opacity', 0.4);

      const xAxisGrid = d3.axisBottom(xScale).tickSize(-innerHeight).tickFormat(() => '').ticks(6);
      g.append('g')
        .attr('class', 'gridline')
        .attr('transform', `translate(0,${innerHeight})`)
        .call(xAxisGrid)
        .selectAll('line')
        .attr('stroke', '#334155')
        .attr('stroke-dasharray', '3,3')
        .attr('stroke-opacity', 0.4);
    }

    // Axes
    const xAxis = d3.axisBottom(xScale).ticks(6).tickFormat(d3.timeFormat('%b %Y') as any);
    const yAxis = d3.axisLeft(yScale).ticks(6).tickFormat(d => `${d} pts`);

    g.append('g')
      .attr('transform', `translate(0,${innerHeight})`)
      .call(xAxis)
      .selectAll('text')
      .attr('fill', '#94a3b8')
      .attr('font-size', '11px')
      .attr('font-family', 'monospace')
      .attr('dy', '1.2em');

    g.append('g')
      .call(yAxis)
      .selectAll('text')
      .attr('fill', '#94a3b8')
      .attr('font-size', '11px')
      .attr('font-family', 'monospace');

    // Remove domain axis lines for modern floating look
    g.selectAll('.domain').attr('stroke', '#475569').attr('stroke-width', '1');

    // Area generator
    const area = d3
      .area<TrustDataPoint>()
      .x(d => xScale(d.date))
      .y0(innerHeight)
      .y1(d => yScale(d.score))
      .curve(d3.curveMonotoneX);

    g.append('path')
      .datum(displayedTimeline)
      .attr('fill', 'url(#trust-area-gradient)')
      .attr('d', area);

    // Line generator
    const line = d3
      .line<TrustDataPoint>()
      .x(d => xScale(d.date))
      .y(d => yScale(d.score))
      .curve(d3.curveMonotoneX);

    const path = g
      .append('path')
      .datum(displayedTimeline)
      .attr('fill', 'none')
      .attr('stroke', '#60a5fa') // blue-400
      .attr('stroke-width', 3.5)
      .attr('d', line);

    // Path animation
    const totalLength = path.node()?.getTotalLength() || 0;
    path
      .attr('stroke-dasharray', `${totalLength} ${totalLength}`)
      .attr('stroke-dashoffset', totalLength)
      .transition()
      .duration(1200)
      .ease(d3.easeCubicOut)
      .attr('stroke-dashoffset', 0);

    // Render Vertical Compliance Spike Accent Lines
    displayedTimeline.forEach(pt => {
      if (pt.isSpike) {
        g.append('line')
          .attr('x1', xScale(pt.date))
          .attr('y1', yScale(pt.score))
          .attr('x2', xScale(pt.date))
          .attr('y2', innerHeight)
          .attr('stroke', '#a855f7') // purple-500
          .attr('stroke-width', 1.5)
          .attr('stroke-dasharray', '4,4')
          .attr('opacity', 0.7);

        if (showSpikeCallouts) {
          // Spike badge callout
          const calloutGroup = g.append('g')
            .attr('transform', `translate(${xScale(pt.date)}, ${yScale(pt.score) - 22})`);

          calloutGroup.append('rect')
            .attr('x', -28)
            .attr('y', -10)
            .attr('width', 56)
            .attr('height', 18)
            .attr('rx', 9)
            .attr('fill', '#9333ea')
            .attr('stroke', '#c084fc')
            .attr('stroke-width', 1);

          calloutGroup.append('text')
            .attr('x', 0)
            .attr('y', 2)
            .attr('text-anchor', 'middle')
            .attr('fill', '#ffffff')
            .attr('font-size', '10px')
            .attr('font-weight', 'bold')
            .attr('font-family', 'monospace')
            .text(`+${pt.delta} pts`);
        }
      }
    });

    // Render Data Point Nodes
    const nodes = g.selectAll('.data-node')
      .data(displayedTimeline)
      .enter()
      .append('g')
      .attr('class', 'data-node')
      .attr('transform', d => `translate(${xScale(d.date)}, ${yScale(d.score)})`)
      .style('cursor', 'pointer')
      .on('click', (_, d) => setSelectedPoint(d));

    // Outer ring for milestones
    nodes.filter(d => d.isMilestone)
      .append('circle')
      .attr('r', d => d.isSpike ? 9 : 7)
      .attr('fill', d => d.isSpike ? '#a855f7' : '#3b82f6')
      .attr('opacity', 0.3)
      .attr('filter', 'url(#glow)');

    // Core circle
    nodes.append('circle')
      .attr('r', d => d.isSpike ? 6 : d.isMilestone ? 5 : 3.5)
      .attr('fill', d => d.isSpike ? '#e9d5ff' : d.isMilestone ? '#93c5fd' : '#ffffff')
      .attr('stroke', d => d.isSpike ? '#9333ea' : d.isMilestone ? '#1d4ed8' : '#475569')
      .attr('stroke-width', 2);

    // Handle Window Resize
    const handleResize = () => {
      if (!containerRef.current) return;
      const newWidth = containerRef.current.clientWidth;
      svg.attr('width', newWidth);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [displayedTimeline, showGrid, showSpikeCallouts]);

  // Simulate a new compliance action
  const handleSimulateComplianceSpike = () => {
    setIsSimulating(true);

    setTimeout(() => {
      const lastPoint = activeTimeline[activeTimeline.length - 1];
      const newDate = new Date(lastPoint.date);
      newDate.setDate(newDate.getDate() + 25);

      const spikesList: Array<{ title: string; delta: number; cat: 'cipc' | 'sars' | 'bank' | 'pos' | 'grant' | 'bbbee'; desc: string }> = [
        { title: 'SARS Tax Compliance Pin Renewed', delta: 95, cat: 'sars', desc: 'Verified 2026/2027 active tax clearance status on SARS eFiling' },
        { title: 'CIPC Annual Accountability Statement', delta: 110, cat: 'cipc', desc: 'FAS financial accountability supplement submitted to CIPC' },
        { title: 'SEFA Micro-Loan Facility Drawdown', delta: 85, cat: 'grant', desc: 'R250k working capital facility approved by SEFA Credit Committee' },
        { title: 'Township Wallet POS Integration', delta: 70, cat: 'pos', desc: 'Integrated real-time contactless merchant payment terminal' }
      ];

      const chosen = spikesList[Math.floor(Math.random() * spikesList.length)];
      const newScore = Math.min(990, lastPoint.score + chosen.delta);

      const newPoint: TrustDataPoint = {
        id: `sim-${Date.now()}`,
        date: newDate,
        dateStr: newDate.toISOString().split('T')[0],
        monthLabel: newDate.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
        score: newScore,
        delta: chosen.delta,
        isMilestone: true,
        isSpike: true,
        eventTitle: chosen.title,
        eventCategory: chosen.cat,
        description: chosen.desc,
        verifiedBy: 'Simulated Event (Demo)'
      };

      setCustomPoints(prev => ({
        ...prev,
        [selectedBizId]: [...(prev[selectedBizId] || []), newPoint]
      }));

      setSelectedPoint(newPoint);
      setIsSimulating(false);
    }, 800);
  };

  return (
    <div className="space-y-6 text-slate-100 font-sans">
      {/* Header Banner */}
      <Card radius="2xl" padding="md" className="relative backdrop-blur-xl">
        <div className="absolute -right-10 -top-10 w-60 h-60 bg-blue-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute right-40 bottom-0 w-40 h-40 bg-purple-500/10 rounded-full blur-2xl pointer-events-none"></div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-400 border border-blue-500/30 flex items-center gap-1">
                <D3Icon className="w-3 h-3" /> D3 Visual Engine v7.9
              </span>
              <span className="text-[10px] font-mono text-amber-400 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded-full flex items-center gap-1">
                Illustrative Sample Data
              </span>
            </div>
            <h2 className="text-2xl font-black text-slate-100 tracking-tight flex items-center gap-2">
              <TrendingUp className="w-6 h-6 text-blue-400" />
              Trust Score Growth & Compliance Spike Analytics
            </h2>
            <p className="text-slate-400 text-xs mt-1 max-w-2xl leading-relaxed">
              Interactive timeline mapping South African township SMME creditworthiness trajectory. Tracks monthly compliance actions, CIPC/SARS milestone achievements, and sudden score spikes.
            </p>
            <p className="text-amber-300 text-[11px] mt-2 max-w-2xl leading-relaxed">
              These three business profiles and their timelines are illustrative sample data, not your own business or any real SMME411 trust-score history.
            </p>
          </div>

          {/* Business Selector */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 flex items-center gap-3">
              <Building2 className="w-4 h-4 text-amber-400 shrink-0" />
              <div className="text-left">
                <label className="block text-[9px] font-mono text-slate-500 uppercase">Selected SMME Profile</label>
                <select
                  value={selectedBizId}
                  onChange={(e) => {
                    setSelectedBizId(e.target.value);
                    setSelectedPoint(null);
                  }}
                  className="bg-transparent text-xs font-bold text-slate-100 focus:outline-none cursor-pointer font-mono"
                >
                  {SAMPLE_BUSINESSES.map(b => (
                    <option key={b.id} value={b.id} className="bg-slate-900 text-slate-100">
                      {b.name} ({b.level})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              onClick={handleSimulateComplianceSpike}
              disabled={isSimulating}
              className="px-4 py-2.5 bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-purple-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer font-mono uppercase tracking-wider disabled:opacity-50"
            >
              {isSimulating ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-purple-200" />
                  <span>Computing...</span>
                </>
              ) : (
                <>
                  <Zap className="w-3.5 h-3.5 text-amber-300" />
                  <span>Simulate Compliance Spike</span>
                </>
              )}
            </button>
          </div>
        </div>
      </Card>

      {/* Top Analytics Metrics Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900/90 border border-slate-800/80 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">Current Trust Score</p>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-black text-slate-100 font-mono">{currentScore}</span>
              <span className="text-xs text-slate-400">/ 1000 pts</span>
            </div>
            <span className={`inline-block text-[9px] font-mono font-bold px-2 py-0.5 rounded-md mt-2 border ${baseProfile.levelBadgeColor}`}>
              {baseProfile.level} ACCREDITED
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center">
            <Award className="w-5 h-5 text-amber-400" />
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800/80 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">12-Month Net Growth</p>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-black text-emerald-400 font-mono">+{totalGrowth} pts</span>
            </div>
            <p className="text-[10px] text-slate-400 font-mono mt-2 flex items-center gap-1">
              <ArrowUpRight className="w-3 h-3 text-emerald-400" /> +{Math.round((totalGrowth / initialScore) * 100)}% overall expansion
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center">
            <TrendingUp className="w-5 h-5 text-emerald-400" />
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800/80 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">Compliance Spikes</p>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-black text-purple-400 font-mono">{totalSpikes}</span>
              <span className="text-xs text-slate-400">major events</span>
            </div>
            <p className="text-[10px] text-slate-400 font-mono mt-2">
              Avg spike: <span className="text-purple-300 font-bold">{totalSpikes > 0 ? `+${avgSpikeDelta} pts` : 'N/A'}</span>
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center">
            <Zap className="w-5 h-5 text-purple-400" />
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800/80 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">Compliance Velocity</p>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-black text-blue-400 font-mono">
                {avgDaysBetweenMilestones !== null ? `${avgDaysBetweenMilestones} Days` : 'N/A'}
              </span>
            </div>
            <p className="text-[10px] text-slate-400 font-mono mt-2">
              Between verification milestones
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center">
            <Activity className="w-5 h-5 text-blue-400" />
          </div>
        </div>
      </div>

      {/* Main D3 Chart Container */}
      <Card radius="2xl" padding="md" className="relative">
        {/* Chart Controls Toolbar */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-800 pb-4 mb-4">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-mono font-bold text-slate-400 flex items-center gap-1 mr-2">
              <Filter className="w-3.5 h-3.5 text-slate-500" /> Filter:
            </span>
            <button
              onClick={() => setFilterCategory('all')}
              className={`px-3 py-1 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                filterCategory === 'all'
                  ? 'bg-blue-500 text-white'
                  : 'bg-slate-800 text-slate-400 hover:text-slate-100'
              }`}
            >
              All Data Points ({activeTimeline.length})
            </button>
            <button
              onClick={() => setFilterCategory('spikes')}
              className={`px-3 py-1 rounded-lg text-xs font-mono font-bold transition-all flex items-center gap-1 cursor-pointer ${
                filterCategory === 'spikes'
                  ? 'bg-purple-600 text-white'
                  : 'bg-slate-800 text-slate-400 hover:text-slate-100'
              }`}
            >
              <Zap className="w-3 h-3 text-amber-300" />
              Compliance Spikes ({activeTimeline.filter(p => p.isSpike).length})
            </button>
            <button
              onClick={() => setFilterCategory('milestones')}
              className={`px-3 py-1 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                filterCategory === 'milestones'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-800 text-slate-400 hover:text-slate-100'
              }`}
            >
              Monthly Milestones ({activeTimeline.filter(p => p.isMilestone).length})
            </button>
          </div>

          <div className="flex items-center gap-3">
            <label className="flex items-center gap-1.5 text-xs font-mono text-slate-400 cursor-pointer">
              <input
                type="checkbox"
                checked={showGrid}
                onChange={(e) => setShowGrid(e.target.checked)}
                className="rounded border-slate-700 bg-slate-950 text-blue-500 focus:ring-0"
              />
              Grid
            </label>
            <label className="flex items-center gap-1.5 text-xs font-mono text-slate-400 cursor-pointer">
              <input
                type="checkbox"
                checked={showSpikeCallouts}
                onChange={(e) => setShowSpikeCallouts(e.target.checked)}
                className="rounded border-slate-700 bg-slate-950 text-purple-500 focus:ring-0"
              />
              Callouts
            </label>
          </div>
        </div>

        {/* D3 Render Target */}
        <div ref={containerRef} className="w-full relative overflow-hidden min-h-[400px]">
          <svg ref={svgRef} className="w-full h-[400px] overflow-visible"></svg>
        </div>

        {/* Legend Footer */}
        <div className="mt-4 pt-4 border-t border-slate-800/80 flex flex-wrap items-center justify-between text-xs font-mono text-slate-400 gap-4">
          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-blue-500 border border-blue-300"></span>
              <span>Growth Curve</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-purple-500 border border-purple-300 animate-pulse"></span>
              <span>Compliance Spike Event (+70 to +140 pts)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-white border border-slate-600"></span>
              <span>Routine Milestone</span>
            </div>
          </div>

          <div className="text-[11px] text-slate-500">
            Click any data point on graph to inspect detailed compliance audit trail
          </div>
        </div>
      </Card>

      {/* Selected Point Inspection Panel */}
      {selectedPoint && (
        <div className="bg-slate-900/90 border border-purple-500/40 rounded-2xl p-6 shadow-2xl animate-fade-in relative">
          <button
            onClick={() => setSelectedPoint(null)}
            className="absolute right-4 top-4 text-slate-500 hover:text-slate-100 text-xs font-mono p-1"
          >
            ✕ Close
          </button>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4 mb-4">
            <div className="flex items-center gap-3">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-bold text-lg ${
                selectedPoint.isSpike
                  ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40'
                  : 'bg-blue-500/20 text-blue-300 border border-blue-500/40'
              }`}>
                {selectedPoint.isSpike ? <Zap className="w-6 h-6 text-amber-300" /> : <FileCheck className="w-6 h-6 text-blue-400" />}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-slate-100">{selectedPoint.eventTitle}</h3>
                  {selectedPoint.isSpike && (
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/40 uppercase">
                      Compliance Spike
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400 font-mono mt-0.5">
                  Verified Date: {selectedPoint.dateStr} ({selectedPoint.monthLabel})
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 bg-slate-950 p-3 rounded-xl border border-slate-800">
              <div>
                <span className="block text-[9px] font-mono text-slate-500 uppercase">Trust Score Level</span>
                <span className="text-lg font-black text-slate-100 font-mono">{selectedPoint.score} pts</span>
              </div>
              <div className="border-l border-slate-800 pl-4">
                <span className="block text-[9px] font-mono text-slate-500 uppercase">Impact Delta</span>
                <span className="text-lg font-black text-emerald-400 font-mono">+{selectedPoint.delta} pts</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
            <div className="bg-slate-950 p-3 rounded-xl border border-slate-800/80">
              <span className="text-[10px] text-slate-500 uppercase font-bold block mb-1">Event Description</span>
              <p className="text-slate-300 leading-relaxed font-sans">{selectedPoint.description}</p>
            </div>
            <div className="bg-slate-950 p-3 rounded-xl border border-slate-800/80">
              <span className="text-[10px] text-slate-500 uppercase font-bold block mb-1">Verification Authority</span>
              <p className="text-amber-400 font-bold flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                {selectedPoint.verifiedBy}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Monthly Milestones & Timeline Log */}
      <Card radius="2xl" padding="md">
        <h3 className="text-base font-bold text-slate-100 mb-4 flex items-center gap-2 font-mono">
          <Layers className="w-4 h-4 text-amber-400" />
          Verified Monthly Milestones Audit Log ({baseProfile.name})
        </h3>

        <div className="space-y-3">
          {displayedTimeline.map((item) => (
            <div
              key={item.id}
              onClick={() => setSelectedPoint(item)}
              className={`p-4 rounded-xl border transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                selectedPoint?.id === item.id
                  ? 'bg-slate-800 border-blue-500/60 shadow-lg'
                  : item.isSpike
                  ? 'bg-slate-950/80 border-purple-500/30 hover:border-purple-500/60'
                  : 'bg-slate-950/60 border-slate-800/80 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold font-mono shrink-0 ${
                  item.isSpike ? 'bg-purple-500/20 text-purple-300' : 'bg-slate-800 text-slate-300'
                }`}>
                  {item.isSpike ? <Zap className="w-4 h-4 text-amber-300" /> : <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xs text-white">{item.eventTitle}</span>
                    {item.isSpike && (
                      <span className="text-[9px] font-mono font-bold px-1.5 py-0.2 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30">
                        Spike +{item.delta}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400 font-sans mt-0.5">{item.description}</p>
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 font-mono text-xs">
                <span className="text-slate-500 text-[11px]">{item.dateStr}</span>
                <span className="font-bold text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded border border-emerald-500/20">
                  {item.score} pts
                </span>
                <ChevronRight className="w-4 h-4 text-slate-600" />
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};

// Simple helper icon
function D3Icon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M3 3v18h18" />
      <path d="m19 9-5 5-4-4-3 3" />
    </svg>
  );
}

export default TrustGrowthD3Dashboard;
