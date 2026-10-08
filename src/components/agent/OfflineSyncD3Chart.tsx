// src/components/agent/OfflineSyncD3Chart.tsx
import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { 
  RefreshCw, 
  CheckCircle2, 
  AlertTriangle, 
  Clock, 
  TrendingUp, 
  Activity, 
  Database,
  Sliders,
  Sparkles
} from 'lucide-react';
import { offlineFirstEngine } from '../../lib/offline-first';

export interface SyncMetricPoint {
  timestamp: Date;
  timeLabel: string;
  totalQueued: number;
  synced: number;
  failed: number;
  successRate: number; // 0 - 100%
  latencyMs: number;
}

interface OfflineSyncD3ChartProps {
  onTriggerNotification?: (msg: string, type: 'info' | 'success' | 'alert') => void;
}

// Generate realistic time-series offline sync queue history
const generateSyncHistory = (timeframe: '24h' | '7d' | '30d'): SyncMetricPoint[] => {
  const points: SyncMetricPoint[] = [];
  const now = new Date();
  const count = timeframe === '24h' ? 24 : timeframe === '7d' ? 14 : 30;
  const intervalMs = timeframe === '24h' ? 3600 * 1000 : timeframe === '7d' ? 12 * 3600 * 1000 : 24 * 3600 * 1000;

  for (let i = count; i >= 0; i--) {
    const time = new Date(now.getTime() - i * intervalMs);
    const timeLabel = timeframe === '24h' 
      ? d3.timeFormat('%H:%M')(time)
      : d3.timeFormat('%b %d %H:%M')(time);

    // Simulate varying queue workload and success rate with realistic spikes
    const baseTotal = Math.floor(15 + Math.random() * 35);
    let failed = Math.random() > 0.8 ? Math.floor(Math.random() * 4) : 0;
    if (i === 3 && timeframe === '24h') failed = 5; // simulated spike
    const synced = baseTotal - failed;
    const rate = Math.round((synced / baseTotal) * 1000) / 10;
    const latency = Math.floor(120 + Math.random() * 350);

    points.push({
      timestamp: time,
      timeLabel,
      totalQueued: baseTotal,
      synced,
      failed,
      successRate: Math.min(100, Math.max(0, rate)),
      latencyMs: latency
    });
  }
  return points;
};

export function OfflineSyncD3Chart({ onTriggerNotification }: OfflineSyncD3ChartProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [timeframe, setTimeframe] = useState<'24h' | '7d' | '30d'>('24h');
  const [targetSla, setTargetSla] = useState<number>(95);
  const [hoveredPoint, setHoveredPoint] = useState<SyncMetricPoint | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number } | null>(null);
  const [liveQueueStats, setLiveQueueStats] = useState({ total: 0, pending: 0, synced: 0, failed: 0 });

  // Update live queue stats from offline first engine
  const refreshLiveStats = () => {
    try {
      const q = offlineFirstEngine.getQueue();
      const total = q.length;
      const synced = q.filter((i: any) => i.synced).length;
      const failed = q.filter((i: any) => i.failed).length;
      const pending = total - synced - failed;
      setLiveQueueStats({ total, pending, synced, failed });
    } catch (e) {
      console.warn('OfflineSyncD3Chart queue read notice:', e);
    }
  };

  useEffect(() => {
    refreshLiveStats();
    window.addEventListener('offline_queue_updated', refreshLiveStats);
    return () => window.removeEventListener('offline_queue_updated', refreshLiveStats);
  }, []);

  // Main D3 Rendering Effect
  useEffect(() => {
    if (!svgRef.current || !containerRef.current) return;

    const dataset = generateSyncHistory(timeframe);

    // Append current live state point if available
    if (liveQueueStats.total > 0) {
      const lastSynced = liveQueueStats.synced;
      const lastTotal = Math.max(1, liveQueueStats.total);
      const liveRate = Math.round((lastSynced / lastTotal) * 100);
      dataset.push({
        timestamp: new Date(),
        timeLabel: 'LIVE NOW',
        totalQueued: liveQueueStats.total,
        synced: liveQueueStats.synced,
        failed: liveQueueStats.failed,
        successRate: liveRate,
        latencyMs: 140
      });
    }

    const container = containerRef.current;
    const width = container.clientWidth || 600;
    const height = 260;
    const margin = { top: 20, right: 30, bottom: 40, left: 45 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    // Clear previous elements
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();
    svg.attr('width', width).attr('height', height);

    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

    // Definitions for gradients
    const defs = svg.append('defs');

    // Success Rate Area Gradient
    const areaGradient = defs.append('linearGradient')
      .attr('id', 'd3-sync-success-gradient')
      .attr('x1', '0%').attr('y1', '0%')
      .attr('x2', '0%').attr('y2', '100%');

    areaGradient.append('stop')
      .attr('offset', '0%')
      .attr('stop-color', '#10b981')
      .attr('stop-opacity', 0.45);

    areaGradient.append('stop')
      .attr('offset', '100%')
      .attr('stop-color', '#10b981')
      .attr('stop-opacity', 0.0);

    // Scales
    const xScale = d3.scaleTime()
      .domain(d3.extent(dataset, d => d.timestamp) as [Date, Date])
      .range([0, innerWidth]);

    const yScale = d3.scaleLinear()
      .domain([0, 100])
      .range([innerHeight, 0]);

    // Gridlines
    const yGrid = d3.axisLeft(yScale)
      .tickSize(-innerWidth)
      .tickFormat(() => '')
      .ticks(5);

    g.append('g')
      .attr('class', 'grid')
      .call(yGrid)
      .selectAll('line')
      .attr('stroke', '#1e293b')
      .attr('stroke-dasharray', '3 3');

    // SLA Target Line
    const slaY = yScale(targetSla);
    g.append('line')
      .attr('x1', 0)
      .attr('y1', slaY)
      .attr('x2', innerWidth)
      .attr('y2', slaY)
      .attr('stroke', '#6366f1')
      .attr('stroke-width', 1.5)
      .attr('stroke-dasharray', '5 4');

    g.append('text')
      .attr('x', innerWidth - 5)
      .attr('y', slaY - 6)
      .attr('fill', '#818cf8')
      .attr('font-size', '10px')
      .attr('font-family', 'monospace')
      .attr('text-anchor', 'end')
      .text(`SLA Target (${targetSla}%)`);

    // D3 Area Generator
    const areaGenerator = d3.area<SyncMetricPoint>()
      .x(d => xScale(d.timestamp))
      .y0(innerHeight)
      .y1(d => yScale(d.successRate))
      .curve(d3.curveMonotoneX);

    g.append('path')
      .datum(dataset)
      .attr('fill', 'url(#d3-sync-success-gradient)')
      .attr('d', areaGenerator);

    // D3 Line Generator
    const lineGenerator = d3.line<SyncMetricPoint>()
      .x(d => xScale(d.timestamp))
      .y(d => yScale(d.successRate))
      .curve(d3.curveMonotoneX);

    g.append('path')
      .datum(dataset)
      .attr('fill', 'none')
      .attr('stroke', '#10b981')
      .attr('stroke-width', 2.5)
      .attr('d', lineGenerator);

    // Axes
    const xAxis = d3.axisBottom(xScale)
      .ticks(timeframe === '24h' ? 6 : 7)
      .tickFormat(d => d3.timeFormat(timeframe === '24h' ? '%H:%M' : '%b %d')(d as Date));

    const yAxis = d3.axisLeft(yScale)
      .ticks(5)
      .tickFormat(d => `${d}%`);

    g.append('g')
      .attr('transform', `translate(0,${innerHeight})`)
      .call(xAxis)
      .selectAll('text')
      .attr('fill', '#64748b')
      .attr('font-size', '10px')
      .attr('font-family', 'monospace');

    g.append('g')
      .call(yAxis)
      .selectAll('text')
      .attr('fill', '#64748b')
      .attr('font-size', '10px')
      .attr('font-family', 'monospace');

    // Remove domain lines for clean sleek dark look
    g.selectAll('.domain').attr('stroke', '#334155');

    // Interactive Data Points (Dots)
    g.selectAll('.dot')
      .data(dataset)
      .enter()
      .append('circle')
      .attr('cx', d => xScale(d.timestamp))
      .attr('cy', d => yScale(d.successRate))
      .attr('r', d => d.failed > 0 ? 5 : 3.5)
      .attr('fill', d => d.failed > 0 ? '#f43f5e' : '#10b981')
      .attr('stroke', '#0f172a')
      .attr('stroke-width', 2)
      .attr('cursor', 'pointer')
      .on('mouseover', (event, d) => {
        d3.select(event.currentTarget as SVGCircleElement)
          .attr('r', 7)
          .attr('stroke', '#ffffff');

        const [x, y] = d3.pointer(event, container);
        setHoveredPoint(d);
        setTooltipPos({ x, y });
      })
      .on('mouseout', (event, d) => {
        d3.select(event.currentTarget as SVGCircleElement)
          .attr('r', d.failed > 0 ? 5 : 3.5)
          .attr('stroke', '#0f172a');
        setHoveredPoint(null);
        setTooltipPos(null);
      });

  }, [timeframe, targetSla, liveQueueStats]);

  // Overall calculations
  const dataset = generateSyncHistory(timeframe);
  const avgRate = Math.round(dataset.reduce((a, b) => a + b.successRate, 0) / dataset.length);
  const totalProcessed = dataset.reduce((a, b) => a + b.totalQueued, 0);
  const totalFailed = dataset.reduce((a, b) => a + b.failed, 0);

  return (
    <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-4 font-mono text-slate-100 shadow-xl">
      {/* Component Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-emerald-950/80 border border-emerald-800/60 text-emerald-400 rounded-xl">
            <Activity className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
              D3 Engine: Offline Queue Sync Success Rate
              <span className="text-[9px] px-2 py-0.5 rounded-full bg-indigo-950 text-indigo-300 border border-indigo-800">
                REAL-TIME TIME-SERIES
              </span>
            </h4>
            <p className="text-[11px] text-slate-400 font-sans mt-0.5">
              Visualizing network ledger synchronization reliability, queue latency, and SLA threshold compliance over time.
            </p>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center bg-slate-900 border border-slate-800 rounded-xl p-1 text-[11px]">
            {(['24h', '7d', '30d'] as const).map(tf => (
              <button
                key={tf}
                onClick={() => setTimeframe(tf)}
                className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  timeframe === tf ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-white'
                }`}
              >
                {tf.toUpperCase()}
              </button>
            ))}
          </div>

          <button
            onClick={() => {
              refreshLiveStats();
              if (onTriggerNotification) {
                onTriggerNotification("D3 Offline Sync Time-Series dataset refreshed!", "info");
              }
            }}
            className="p-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 rounded-xl transition cursor-pointer"
            title="Refresh D3 Chart"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* KPI Stats Bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
        <div className="bg-slate-900/80 border border-slate-800 p-3 rounded-xl">
          <span className="text-[10px] text-slate-400 uppercase font-bold block mb-1">Avg Sync Success Rate</span>
          <div className="text-xl font-extrabold text-emerald-400 flex items-baseline gap-1.5">
            <span>{avgRate}%</span>
            <span className="text-[10px] font-normal text-slate-400">over {timeframe}</span>
          </div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 p-3 rounded-xl">
          <span className="text-[10px] text-slate-400 uppercase font-bold block mb-1">Total Queued Items</span>
          <div className="text-xl font-extrabold text-white">
            {totalProcessed}
          </div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 p-3 rounded-xl">
          <span className="text-[10px] text-slate-400 uppercase font-bold block mb-1">Sync Failures</span>
          <div className={`text-xl font-extrabold ${totalFailed > 0 ? 'text-rose-400' : 'text-slate-300'}`}>
            {totalFailed} <span className="text-[10px] text-slate-400 font-normal">records</span>
          </div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 p-3 rounded-xl">
          <span className="text-[10px] text-slate-400 uppercase font-bold block mb-1">Live Queue Standing</span>
          <div className="text-xs font-bold text-slate-200 flex items-center gap-1.5 mt-1">
            <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
            <span>{liveQueueStats.synced} Synced</span>
            <span className="text-slate-500">|</span>
            <span className={`w-2 h-2 rounded-full ${liveQueueStats.failed > 0 ? 'bg-rose-500' : 'bg-slate-600'}`}></span>
            <span>{liveQueueStats.failed} Failed</span>
          </div>
        </div>
      </div>

      {/* D3 Canvas Render Area */}
      <div ref={containerRef} className="relative w-full bg-slate-900/60 border border-slate-800/80 rounded-xl p-2 min-h-[260px]">
        <svg ref={svgRef} className="w-full h-full overflow-visible"></svg>

        {/* Hover Tooltip Overlay */}
        {hoveredPoint && tooltipPos && (
          <div
            style={{
              left: `${Math.min(tooltipPos.x + 10, containerRef.current?.clientWidth! - 210)}px`,
              top: `${Math.max(10, tooltipPos.y - 80)}px`
            }}
            className="absolute z-20 bg-slate-950 border border-slate-700 shadow-2xl rounded-xl p-3 text-[11px] font-mono pointer-events-none w-52 space-y-1"
          >
            <div className="flex justify-between items-center text-slate-400 border-b border-slate-800 pb-1">
              <span className="font-bold text-white">{hoveredPoint.timeLabel}</span>
              <span className="text-[10px] text-indigo-400">{hoveredPoint.latencyMs}ms avg</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-400">Success Rate:</span>
              <span className={`font-bold ${hoveredPoint.successRate >= targetSla ? 'text-emerald-400' : 'text-amber-400'}`}>
                {hoveredPoint.successRate}%
              </span>
            </div>
            <div className="flex justify-between items-center text-[10px]">
              <span className="text-slate-400">Synced / Total:</span>
              <span className="text-slate-200">{hoveredPoint.synced} / {hoveredPoint.totalQueued}</span>
            </div>
            {hoveredPoint.failed > 0 && (
              <div className="flex justify-between items-center text-[10px] text-rose-400 font-bold border-t border-rose-950/80 pt-1">
                <span>Failed Retries:</span>
                <span>{hoveredPoint.failed} items</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
