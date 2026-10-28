import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { 
  Globe, 
  Building2, 
  Users, 
  TrendingUp, 
  Info, 
  CheckCircle, 
  Share2, 
  Zap, 
  Flame,
  ArrowRight,
  Sparkles,
  Lock,
  Compass,
  ArrowUpRight,
  ShieldCheck,
  Clock,
  HeartPulse,
  PlusCircle,
  HelpCircle,
  AlertTriangle
} from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';

// Graph types extending D3 requirements
interface GraphNode extends d3.SimulationNodeDatum {
  id: string;
  name: string;
  type: 'business' | 'supplier' | 'pool';
  region: 'Western Cape' | 'Gauteng' | 'KwaZulu-Natal';
  metric: string;
  metricVal?: number;
  details: string;
  volZAR?: number;
  members?: number;
}

interface GraphLink extends d3.SimulationLinkDatum<GraphNode> {
  source: string | GraphNode;
  target: string | GraphNode;
  value: number;
}

const initialNodes: GraphNode[] = [
  // Western Cape
  { 
    id: 'b-gugulethu', 
    name: 'Gugulethu Trader Co-op', 
    type: 'business', 
    region: 'Western Cape', 
    metric: 'Trust Score: 780', 
    metricVal: 780, 
    details: 'Active FMCG buyer syndicate with 12 associated spazas.',
    volZAR: 42000,
    members: 12
  },
  { 
    id: 'b-langa', 
    name: 'Langa Bakery & Spaza', 
    type: 'business', 
    region: 'Western Cape', 
    metric: 'Trust Score: 690', 
    metricVal: 690, 
    details: 'Specialist micro-bakery producing 1,500 loaves weekly.',
    volZAR: 28000,
    members: 1
  },
  { 
    id: 'b-khayelitsha', 
    name: 'Khayelitsha Corner Store', 
    type: 'business', 
    region: 'Western Cape', 
    metric: 'Trust Score: 720', 
    metricVal: 720, 
    details: 'High-volume corner retail point dealing in dry goods and dairy.',
    volZAR: 35000,
    members: 2
  },
  // Gauteng
  { 
    id: 'b-soweto', 
    name: 'Soweto General Dealer', 
    type: 'business', 
    region: 'Gauteng', 
    metric: 'Trust Score: 810', 
    metricVal: 810, 
    details: 'Established landmark township retail hub registered with CIPC.',
    volZAR: 65000,
    members: 4
  },
  { 
    id: 'b-kasi', 
    name: 'Kasi Food Mart', 
    type: 'business', 
    region: 'Gauteng', 
    metric: 'Trust Score: 640', 
    metricVal: 640, 
    details: 'Street food and fast-moving grocery trader utilizing WhatsApp OS.',
    volZAR: 19000,
    members: 1
  },
  // KwaZulu-Natal
  { 
    id: 'b-umlazi', 
    name: 'Umlazi Tuck Shop', 
    type: 'business', 
    region: 'KwaZulu-Natal', 
    metric: 'Trust Score: 740', 
    metricVal: 740, 
    details: 'Informal trader moving to compliant tier for municipal partnership.',
    volZAR: 24000,
    members: 1
  },
  { 
    id: 'b-inanda', 
    name: 'Inanda Fresh Market', 
    type: 'business', 
    region: 'KwaZulu-Natal', 
    metric: 'Trust Score: 670', 
    metricVal: 670, 
    details: 'Fresh vegetable and local produce retailer with high neighborhood demand.',
    volZAR: 18000,
    members: 3
  },

  // Regional Suppliers
  { 
    id: 's-metro',
    name: 'Kasi Bulk Traders',
    type: 'supplier', 
    region: 'Western Cape', 
    metric: '97% Reliability', 
    metricVal: 97, 
    details: 'Tier-1 regional wholesale distributor offering bulk FMCG items.' 
  },
  { 
    id: 's-soweto-whole', 
    name: 'Soweto Wholesale Foods', 
    type: 'supplier', 
    region: 'Gauteng', 
    metric: '96% Reliability', 
    metricVal: 96, 
    details: 'Central bulk dry goods and packaging warehouse for Gauteng township shops.' 
  },
  { 
    id: 's-ezemvelo', 
    name: 'Ezemvelo Farm Collective', 
    type: 'supplier', 
    region: 'KwaZulu-Natal', 
    metric: '91% Reliability', 
    metricVal: 91, 
    details: 'Cooperative local farming fresh supply route bypassing formal market markups.' 
  },
  { 
    id: 's-township-whole', 
    name: 'Township Wholesale Ltd', 
    type: 'supplier', 
    region: 'Western Cape', 
    metric: '95% Reliability', 
    metricVal: 95, 
    details: 'Informal market logistics and bulk distribution center in Cape Town.' 
  },

  // Procurement Pools (Syndicates)
  { 
    id: 'p-gugulethu-grain', 
    name: 'Gugulethu Grain Syndicate', 
    type: 'pool', 
    region: 'Western Cape', 
    metric: '15% Discount', 
    metricVal: 15, 
    details: 'Pooled grain purchase (maize & flour) capturing bulk pricing.' 
  },
  { 
    id: 'p-wc-fmcg', 
    name: 'Western Cape FMCG Pool', 
    type: 'pool', 
    region: 'Western Cape', 
    metric: '12% Discount', 
    metricVal: 12, 
    details: 'Collective cooking oil and canned goods buying pool.' 
  },
  { 
    id: 'p-soweto-coop', 
    name: 'Soweto Retail Co-op', 
    type: 'pool', 
    region: 'Gauteng', 
    metric: '18% Discount', 
    metricVal: 18, 
    details: 'Bulk starch buy-in capturing direct mill pricing.' 
  },
  { 
    id: 'p-kzn-fresh', 
    name: 'KZN Fresh Farm Syndicate', 
    type: 'pool', 
    region: 'KwaZulu-Natal', 
    metric: '14% Discount', 
    metricVal: 14, 
    details: 'Direct-to-farm procurement bypassing fresh middle agents.' 
  }
];

const initialLinks: GraphLink[] = [
  // Western Cape Grain Pool connections
  { source: 'b-gugulethu', target: 'p-gugulethu-grain', value: 2 },
  { source: 'b-langa', target: 'p-gugulethu-grain', value: 2 },
  { source: 'p-gugulethu-grain', target: 's-township-whole', value: 4 },

  // Western Cape FMCG Pool connections
  { source: 'b-langa', target: 'p-wc-fmcg', value: 1 },
  { source: 'b-khayelitsha', target: 'p-wc-fmcg', value: 2 },
  { source: 'p-wc-fmcg', target: 's-metro', value: 4 },

  // Secondary direct supplier links (shared)
  { source: 'b-gugulethu', target: 's-metro', value: 1 },
  { source: 'b-khayelitsha', target: 's-township-whole', value: 1 },

  // Gauteng Soweto Pool connections
  { source: 'b-soweto', target: 'p-soweto-coop', value: 2 },
  { source: 'b-kasi', target: 'p-soweto-coop', value: 2 },
  { source: 'p-soweto-coop', target: 's-soweto-whole', value: 4 },
  { source: 'b-soweto', target: 's-soweto-whole', value: 1 },

  // KZN Fresh Farm Pool connections
  { source: 'b-umlazi', target: 'p-kzn-fresh', value: 2 },
  { source: 'b-inanda', target: 'p-kzn-fresh', value: 2 },
  { source: 'p-kzn-fresh', target: 's-ezemvelo', value: 4 },
  { source: 'b-umlazi', target: 's-ezemvelo', value: 1 }
];

interface TrendingPool {
  name: string;
  region: string;
  volume: number;
  discount: number;
  growth: number;
  subscribers: number;
  category: string;
}

const trendingPools: TrendingPool[] = [
  {
    name: 'Gugulethu Grain Syndicate',
    region: 'Western Cape',
    volume: 125000,
    discount: 15,
    growth: 28,
    subscribers: 14,
    category: 'Staple Foods'
  },
  {
    name: 'Soweto Retail Co-op',
    region: 'Gauteng',
    volume: 185000,
    discount: 18,
    growth: 42,
    subscribers: 22,
    category: 'Dry Groceries'
  },
  {
    name: 'KZN Fresh Farm Syndicate',
    region: 'KwaZulu-Natal',
    volume: 95000,
    discount: 14,
    growth: 19,
    subscribers: 9,
    category: 'Fresh Produce'
  },
  {
    name: 'Western Cape FMCG Pool',
    region: 'Western Cape',
    volume: 140000,
    discount: 12,
    growth: 31,
    subscribers: 18,
    category: 'FMCG & Packaging'
  }
];

interface RegionProcurementHealth {
  reliability: number;
  leadTime: string;
  volumeSynergy: number;
  logisticsRisk: number;
  localSourcing: number;
}

const regionHealthData: Record<string, RegionProcurementHealth> = {
  'ALL': { reliability: 94.2, leadTime: '1.6 days', volumeSynergy: 565000, logisticsRisk: 1.8, localSourcing: 74 },
  'Western Cape': { reliability: 96.0, leadTime: '1.4 days', volumeSynergy: 210000, logisticsRisk: 1.2, localSourcing: 78 },
  'Gauteng': { reliability: 95.2, leadTime: '1.5 days', volumeSynergy: 250000, logisticsRisk: 1.9, localSourcing: 71 },
  'KwaZulu-Natal': { reliability: 91.5, leadTime: '1.9 days', volumeSynergy: 105000, logisticsRisk: 2.3, localSourcing: 73 }
};

interface CategoryTrend {
  category: string;
  share: number;
}

const initialCategoryTrends: Record<string, CategoryTrend[]> = {
  'ALL': [
    { category: 'Staple Foods', share: 42 },
    { category: 'Dry Groceries', share: 28 },
    { category: 'Fresh Produce', share: 18 },
    { category: 'FMCG Packaging', share: 12 }
  ],
  'Western Cape': [
    { category: 'Staple Foods', share: 45 },
    { category: 'FMCG Packaging', share: 25 },
    { category: 'Dry Groceries', share: 20 },
    { category: 'Fresh Produce', share: 10 }
  ],
  'Gauteng': [
    { category: 'Dry Groceries', share: 48 },
    { category: 'Staple Foods', share: 32 },
    { category: 'Fresh Produce', share: 12 },
    { category: 'Beverages', share: 8 }
  ],
  'KwaZulu-Natal': [
    { category: 'Fresh Produce', share: 52 },
    { category: 'Staple Foods', share: 24 },
    { category: 'Dry Groceries', share: 14 },
    { category: 'FMCG Packaging', share: 10 }
  ]
};

// Refined interface for Co-op peer bulletin posts
interface BulletinNotice {
  id: string;
  title: string;
  author: string;
  region: string;
  category: 'Request' | 'Surplus' | 'Announcement' | string;
  content: string;
  timestamp: string;
  likes: number;
}

const initialNotices: BulletinNotice[] = [
  {
    id: 'notice-1',
    title: 'Flour Pooling Order Khayelitsha',
    author: 'Khayelitsha Corner Store',
    region: 'Western Cape',
    category: 'Request',
    content: 'Need 2 more spaza owners to pool a bulk order of 50 bags of Golden Cloud flour. Bypasses wholesale markup.',
    timestamp: '2 hours ago',
    likes: 4
  },
  {
    id: 'notice-2',
    title: 'Surplus Cooking Oil Available',
    author: 'Gugulethu Trader Co-op',
    region: 'Western Cape',
    category: 'Surplus',
    content: 'We have 5 surplus boxes of 2L Sunflower Oil at R140 per unit. First come, first served. Collection in Gugulethu.',
    timestamp: '5 hours ago',
    likes: 6
  },
  {
    id: 'notice-3',
    title: 'Compliance Training Workshop next Tuesday',
    author: 'Township Business Support Volunteer',
    region: 'Gauteng',
    category: 'Announcement',
    content: 'Free virtual workshop on CIPC tax alignment & municipal trading permits. Click to RSVP.',
    timestamp: '1 day ago',
    likes: 9
  },
  {
    id: 'notice-4',
    title: 'Poultry Pool Johannesburg',
    author: 'Soweto General Dealer',
    region: 'Gauteng',
    category: 'Request',
    content: 'Looking for partner shops to aggregate wholesale chicken order from Soweto Foods. Unlocks 12% discount.',
    timestamp: '2 days ago',
    likes: 3
  }
];

export function NetworkInsights() {
  const [selectedRegion, setSelectedRegion] = useState<'ALL' | 'Western Cape' | 'Gauteng' | 'KwaZulu-Natal'>('ALL');
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const [hoveredNode, setHoveredNode] = useState<GraphNode | null>(null);
  const [graphDimensions, setGraphDimensions] = useState({ width: 600, height: 420 });

  const svgRef = useRef<SVGSVGElement | null>(null);
  const trendingChartRef = useRef<SVGSVGElement | null>(null);

  // Suggested Categories mechanism state
  const [categoryTrends, setCategoryTrends] = useState<Record<string, CategoryTrend[]>>(initialCategoryTrends);
  const [suggestionName, setSuggestionName] = useState('');
  const [suggestionRegion, setSuggestionRegion] = useState<'Western Cape' | 'Gauteng' | 'KwaZulu-Natal'>('Western Cape');
  const [suggestionSuccess, setSuggestionSuccess] = useState(false);

  // Dynamic simulation nodes and links to support live updates
  const [nodesState, setNodesState] = useState<GraphNode[]>(initialNodes);
  const [linksState, setLinksState] = useState<GraphLink[]>(initialLinks);

  // Community-focused refined states
  const [searchQuery, setSearchQuery] = useState('');
  const [bulletinNotices, setBulletinNotices] = useState<BulletinNotice[]>(initialNotices);
  const [noticeFormExpanded, setNoticeFormExpanded] = useState(false);
  const [newNoticeTitle, setNewNoticeTitle] = useState('');
  const [newNoticeCategory, setNewNoticeCategory] = useState<'Request' | 'Surplus' | 'Announcement'>('Request');
  const [newNoticeContent, setNewNoticeContent] = useState('');
  const [noticeSuccess, setNoticeSuccess] = useState(false);
  const [contactStatus, setContactStatus] = useState<string | null>(null);

  // Keep track of node coordinates for smooth transitions across regional switches
  const nodePositionsRef = useRef<Record<string, { x: number; y: number; vx?: number; vy?: number }>>({});

  // Handle container resizing securely
  useEffect(() => {
    if (!svgRef.current) return;
    const resizeObserver = new ResizeObserver((entries) => {
      for (let entry of entries) {
        const { width } = entry.contentRect;
        setGraphDimensions({
          width: Math.max(300, width),
          height: 420
        });
      }
    });
    
    if (svgRef.current.parentElement) {
      resizeObserver.observe(svgRef.current.parentElement);
    }
    return () => resizeObserver.disconnect();
  }, []);

  // Filter nodes & links based on regional selection
  const filteredNodes = React.useMemo(() => {
    if (selectedRegion === 'ALL') return nodesState;
    // Keep regional businesses + procurement pools, and keep key suppliers visible for layout linkages
    return nodesState.filter(n => n.region === selectedRegion || n.type === 'supplier');
  }, [selectedRegion, nodesState]);

  const filteredLinks = React.useMemo(() => {
    const nodeIds = new Set(filteredNodes.map(n => n.id));
    return linksState.filter(l => {
      const sourceId = typeof l.source === 'object' ? (l.source as GraphNode).id : l.source;
      const targetId = typeof l.target === 'object' ? (l.target as GraphNode).id : l.target;
      return nodeIds.has(sourceId) && nodeIds.has(targetId);
    });
  }, [filteredNodes, linksState]);

  // Main D3 Network Graph Effect (Refactored to utilize General Update Pattern with transition animations)
  useEffect(() => {
    if (!svgRef.current) return;

    const width = graphDimensions.width;
    const height = graphDimensions.height;

    const svgElement = d3.select(svgRef.current);

    // Initialize/select persistent zoom-container to maintain zoom level across regional filter updates
    let g = svgElement.select<SVGGElement>('g.zoom-container');
    if (g.empty()) {
      g = svgElement.append('g').attr('class', 'zoom-container');
      
      const zoom = d3.zoom<SVGSVGElement, unknown>()
        .scaleExtent([0.5, 3])
        .on('zoom', (event) => {
          g.attr('transform', event.transform);
        });
      
      svgElement.call(zoom);
    }

    // Initialize/select sub-groups for depth ordering
    let linkGroup = g.select<SVGGElement>('g.link-group');
    if (linkGroup.empty()) {
      linkGroup = g.append('g').attr('class', 'link-group');
    }

    let nodeGroup = g.select<SVGGElement>('g.node-group-container');
    if (nodeGroup.empty()) {
      nodeGroup = g.append('g').attr('class', 'node-group-container');
    }

    // Deep copy nodes and populate with cached coordinates to allow organic drift/shift transition
    const nodes: GraphNode[] = filteredNodes.map((n) => {
      const prev = nodePositionsRef.current[n.id];
      return {
        ...n,
        x: prev ? prev.x : undefined,
        y: prev ? prev.y : undefined,
        vx: prev ? prev.vx : undefined,
        vy: prev ? prev.vy : undefined
      };
    });

    // Deep copy links
    const links: GraphLink[] = filteredLinks.map((l) => {
      const sourceId = typeof l.source === 'object' ? (l.source as GraphNode).id : l.source;
      const targetId = typeof l.target === 'object' ? (l.target as GraphNode).id : l.target;
      return {
        source: sourceId,
        target: targetId,
        value: l.value
      };
    });

    // Setup force simulation
    const simulation = d3.forceSimulation<GraphNode>(nodes)
      .force('link', d3.forceLink<GraphNode, GraphLink>(links)
        .id((d) => d.id)
        .distance((d) => (d.value === 4 ? 120 : 80))
      )
      .force('charge', d3.forceManyBody().strength(-240))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collide', d3.forceCollide().radius(48));

    // 1. Data bind links
    const link = linkGroup.selectAll<SVGLineElement, GraphLink>('line')
      .data(links, (d: any) => {
        const sId = typeof d.source === 'object' ? d.source.id : d.source;
        const tId = typeof d.target === 'object' ? d.target.id : d.target;
        return `${sId}-${tId}`;
      });

    // Exit old links with smooth transition
    link.exit()
      .transition()
      .duration(400)
      .attr('stroke-opacity', 0)
      .remove();

    // Enter new links
    const linkEnter = link.enter().append('line')
      .attr('stroke', (d) => (d.value === 4 ? '#6366f1' : '#475569'))
      .attr('stroke-width', (d) => d.value)
      .attr('stroke-dasharray', (d) => d.value === 1 ? '4 2' : 'none')
      .attr('stroke-opacity', 0);

    // Merge and apply default opacity transition
    const mergedLinks = linkEnter.merge(link);
    mergedLinks.transition().duration(400).attr('stroke-opacity', 0.6);

    // 2. Data bind nodes
    const node = nodeGroup.selectAll<SVGGElement, GraphNode>('g.node-group')
      .data(nodes, (d: GraphNode) => d.id);

    // Exit old nodes smoothly
    node.exit()
      .transition()
      .duration(400)
      .style('opacity', 0)
      .remove();

    // Enter new nodes
    const nodeEnter = node.enter().append('g')
      .attr('class', 'node-group')
      .style('cursor', 'pointer')
      .style('opacity', 0)
      .call(
        d3.drag<any, any>()
          .on('start', (event, d) => {
            if (!event.active) simulation.alphaTarget(0.3).restart();
            d.fx = d.x;
            d.fy = d.y;
          })
          .on('drag', (event, d) => {
            d.fx = event.x;
            d.fy = event.y;
          })
          .on('end', (event, d) => {
            if (!event.active) simulation.alphaTarget(0);
            d.fx = null;
            d.fy = null;
          }) as any
      );

    // Node circular base
    nodeEnter.append('circle')
      .attr('r', (d) => {
        if (d.type === 'supplier') return 24;
        if (d.type === 'pool') return 20;
        return 16;
      })
      .attr('fill', (d) => {
        if (d.type === 'supplier') return '#1e1b4b'; // deep indigo
        if (d.type === 'pool') return '#064e3b'; // deep emerald
        return '#0f172a'; // slate-900
      })
      .attr('stroke', (d) => {
        if (d.type === 'supplier') return '#6366f1'; // indigo
        if (d.type === 'pool') return '#10b981'; // emerald
        return '#f97316'; // orange (business)
      })
      .attr('stroke-width', 2.5);

    // Initial identifier tag
    nodeEnter.append('text')
      .attr('text-anchor', 'middle')
      .attr('dy', '0.3em')
      .attr('fill', '#f8fafc')
      .attr('font-size', (d) => (d.type === 'supplier' ? '11px' : '9px'))
      .attr('font-weight', '900')
      .attr('font-family', 'monospace')
      .text((d) => {
        if (d.type === 'supplier') return 'SUP';
        if (d.type === 'pool') return 'POOL';
        return 'SMME';
      });

    // Node name label below the circle
    nodeEnter.append('text')
      .attr('text-anchor', 'middle')
      .attr('y', (d) => (d.type === 'supplier' ? 36 : 28))
      .attr('fill', '#cbd5e1')
      .attr('font-size', '10px')
      .attr('font-weight', '600')
      .attr('font-family', 'sans-serif')
      .text((d) => d.name.length > 18 ? d.name.substring(0, 15) + '...' : d.name);

    // Merge and fade in, styling reactively based on searchQuery
    const mergedNodes = nodeEnter.merge(node);
    mergedNodes.transition().duration(400)
      .style('opacity', (d) => {
        if (!searchQuery) return 1.0;
        const matches = d.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                        d.details.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        d.type.toLowerCase().includes(searchQuery.toLowerCase());
        return matches ? 1.0 : 0.15;
      });

    // Dynamically update the circle stroke & stroke-width to highlight matches
    mergedNodes.selectAll('circle')
      .transition().duration(300)
      .attr('stroke', (d: any) => {
        if (searchQuery && (d.name.toLowerCase().includes(searchQuery.toLowerCase()) || d.details.toLowerCase().includes(searchQuery.toLowerCase()))) {
          return '#f59e0b'; // Amber-500 highlight
        }
        if (d.type === 'supplier') return '#6366f1';
        if (d.type === 'pool') return '#10b981';
        return '#f97316';
      })
      .attr('stroke-width', (d: any) => {
        if (searchQuery && (d.name.toLowerCase().includes(searchQuery.toLowerCase()) || d.details.toLowerCase().includes(searchQuery.toLowerCase()))) {
          return 4.5;
        }
        return 2.5;
      });

    // Interaction bindings
    mergedNodes
      .on('click', (event, d) => {
        setSelectedNode(d);
      })
      .on('mouseover', (event, d) => {
        setHoveredNode(d);
        // Highlight links connected to the hovered node and dim others
        mergedLinks.attr('stroke-opacity', (l) => {
          const sId = typeof l.source === 'object' ? (l.source as GraphNode).id : l.source;
          const tId = typeof l.target === 'object' ? (l.target as GraphNode).id : l.target;
          return sId === d.id || tId === d.id ? 1.0 : 0.1;
        }).attr('stroke-width', (l) => {
          const sId = typeof l.source === 'object' ? (l.source as GraphNode).id : l.source;
          const tId = typeof l.target === 'object' ? (l.target as GraphNode).id : l.target;
          return sId === d.id || tId === d.id ? l.value + 1.5 : l.value;
        });
      })
      .on('mouseout', () => {
        setHoveredNode(null);
        mergedLinks.attr('stroke-opacity', 0.6).attr('stroke-width', (l) => l.value);
      });

    // Update positions inside tick callback & cache current coordinate set
    simulation.on('tick', () => {
      mergedLinks
        .attr('x1', (d) => (d.source as GraphNode).x || 0)
        .attr('y1', (d) => (d.source as GraphNode).y || 0)
        .attr('x2', (d) => (d.target as GraphNode).x || 0)
        .attr('y2', (d) => (d.target as GraphNode).y || 0);

      mergedNodes.attr('transform', (d) => `translate(${d.x || 0}, ${d.y || 0})`);

      // Cache positions to make subsequent regional switches organic sliding transitions
      nodes.forEach((n) => {
        if (n.x !== undefined && n.y !== undefined) {
          nodePositionsRef.current[n.id] = { x: n.x, y: n.y, vx: n.vx, vy: n.vy };
        }
      });
    });

    // Heat up simulation gently to cluster organically
    simulation.alpha(0.6).restart();

    return () => {
      simulation.stop();
    };
  }, [filteredNodes, filteredLinks, graphDimensions, searchQuery]);

  // D3 Trending Supplier Categories Horizontal Bar Chart Effect
  useEffect(() => {
    if (!trendingChartRef.current) return;
    const svg = d3.select(trendingChartRef.current);
    svg.selectAll('*').remove();

    const data = categoryTrends[selectedRegion] || categoryTrends['ALL'];
    
    const width = 280;
    const height = 150;
    const margin = { top: 12, right: 35, bottom: 10, left: 95 };

    const chartWidth = width - margin.left - margin.right;
    const chartHeight = height - margin.top - margin.bottom;

    const g = svg.append('g')
      .attr('transform', `translate(${margin.left}, ${margin.top})`);

    // X Scale (percentage of total procurement activity)
    const x = d3.scaleLinear()
      .domain([0, d3.max(data, d => d.share) || 100])
      .range([0, chartWidth]);

    // Y Scale (categorical bands)
    const y = d3.scaleBand()
      .domain(data.map(d => d.category))
      .range([0, chartHeight])
      .padding(0.25);

    // Axis Rendering with minimalist typography
    g.append('g')
      .attr('class', 'y-axis')
      .call(d3.axisLeft(y).tickSize(0))
      .call(g => g.select('.domain').remove())
      .selectAll('text')
      .attr('fill', '#94a3b8')
      .attr('font-size', '9px')
      .attr('font-family', 'monospace')
      .attr('font-weight', 'bold');

    // Horizontal bars
    const bars = g.selectAll('rect.bar')
      .data(data, (d: any) => d.category)
      .join('rect')
      .attr('class', 'bar')
      .attr('y', d => y(d.category) || 0)
      .attr('height', y.bandwidth())
      .attr('x', 0)
      .attr('fill', (d, i) => {
        // High contrast neon/indigo shades for maximum visibility
        const palette = ['#818cf8', '#6366f1', '#4f46e5', '#4338ca', '#312e81'];
        return palette[i % palette.length];
      })
      .attr('rx', 4);

    // Smooth width expansion transition
    bars.transition()
      .duration(700)
      .attr('width', d => x(d.share));

    // Numerical labels
    const labels = g.selectAll('text.value-lbl')
      .data(data, (d: any) => d.category)
      .join('text')
      .attr('class', 'value-lbl')
      .attr('y', d => (y(d.category) || 0) + y.bandwidth() / 2 + 3)
      .attr('fill', '#f1f5f9')
      .attr('font-size', '9px')
      .attr('font-family', 'monospace')
      .attr('font-weight', 'black');

    labels.transition()
      .duration(700)
      .attr('x', d => x(d.share) + 5)
      .text(d => `${d.share}%`);

  }, [selectedRegion, categoryTrends]);

  // Handle pool subscription simulation
  const [pools, setPools] = useState<TrendingPool[]>(trendingPools);
  const [joinedPools, setJoinedPools] = useState<string[]>([]);
  
  const handleJoinPool = (poolName: string) => {
    if (joinedPools.includes(poolName)) {
      setJoinedPools(prev => prev.filter(p => p !== poolName));
      setPools(prev => prev.map(p => {
        if (p.name === poolName) {
          return { ...p, subscribers: p.subscribers - 1, volume: p.volume - 12000 };
        }
        return p;
      }));
    } else {
      setJoinedPools(prev => [...prev, poolName]);
      setPools(prev => prev.map(p => {
        if (p.name === poolName) {
          return { ...p, subscribers: p.subscribers + 1, volume: p.volume + 12000 };
        }
        return p;
      }));
    }
  };

  // Suggest a Category Callback
  const handleSuggestCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!suggestionName.trim()) return;

    const trimmed = suggestionName.trim();
    
    // Add/Inject category dynamically to state
    setCategoryTrends((prev) => {
      const regionsToUpdate: ('Western Cape' | 'Gauteng' | 'KwaZulu-Natal' | 'ALL')[] = [suggestionRegion, 'ALL'];
      const updated = { ...prev };

      regionsToUpdate.forEach(reg => {
        const list = [...(updated[reg] || [])];
        const existing = list.find(c => c.category.toLowerCase() === trimmed.toLowerCase());
        if (existing) {
          existing.share = Math.min(100, existing.share + 6);
        } else {
          list.push({ category: trimmed, share: 14 });
        }
        // Keep sorted and limit to top 5
        list.sort((a, b) => b.share - a.share);
        updated[reg] = list.slice(0, 5);
      });

      return updated;
    });

    // Also inject a simulation node and link representing this newly suggested supplier pool category!
    const poolId = `p-suggested-${Date.now()}`;
    const newPoolNode: GraphNode = {
      id: poolId,
      name: `${trimmed} Procurement Syndicate`,
      type: 'pool',
      region: suggestionRegion,
      metric: '10% Target Discount',
      metricVal: 10,
      details: `Co-op procurement syndicate manually requested by district businesses for local ${trimmed.toLowerCase()} supply lines.`,
      volZAR: 15000,
      members: 1
    };

    setNodesState(prev => [...prev, newPoolNode]);

    // Connect to a business in that same region to make it draw on the map immediately
    const nearbyBusiness = nodesState.find(n => n.type === 'business' && n.region === suggestionRegion);
    if (nearbyBusiness) {
      const newLink: GraphLink = {
        source: nearbyBusiness.id,
        target: poolId,
        value: 2
      };
      setLinksState(prev => [...prev, newLink]);
    }

    setSuggestionSuccess(true);
    setSuggestionName('');
    setTimeout(() => setSuggestionSuccess(false), 4000);
  };

  // This network and its businesses/suppliers are illustrative sample data
  // (see initialNodes above) -- there is no real WhatsApp dispatch or
  // supplier catalog integration behind this button, so the status shown
  // says plainly that nothing was actually sent to ${name}.
  const handleInitiateContact = (name: string) => {
    setContactStatus(`This is a demo preview -- no message was actually sent to ${name}.`);
    setTimeout(() => setContactStatus(null), 3500);
  };

  // Like a bulletin notice
  const handleLikeNotice = (noticeId: string) => {
    setBulletinNotices(prev => prev.map(n => {
      if (n.id === noticeId) return { ...n, likes: n.likes + 1 };
      return n;
    }));
  };

  // Post a new bulletin notice
  const handlePostNotice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNoticeTitle.trim() || !newNoticeContent.trim()) return;

    const newNotice: BulletinNotice = {
      id: `notice-user-${Date.now()}`,
      title: newNoticeTitle.trim(),
      author: 'My Registered SMME',
      region: selectedRegion === 'ALL' ? 'Western Cape' : selectedRegion,
      category: newNoticeCategory,
      content: newNoticeContent.trim(),
      timestamp: 'Just now',
      likes: 0
    };

    setBulletinNotices(prev => [newNotice, ...prev]);
    setNewNoticeTitle('');
    setNewNoticeContent('');
    setNoticeSuccess(true);
    setTimeout(() => setNoticeSuccess(false), 3000);
  };

  // Dynamic active region metrics
  const activeHealth = regionHealthData[selectedRegion] || regionHealthData['ALL'];

  return (
    <div className="space-y-8" id="network-insights-dashboard">
      {/* Dynamic Header Information */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-100 tracking-tight flex items-center">
            <Globe className="w-5.5 h-5.5 text-indigo-400 mr-2.5" />
            Township Co-op Business & Procurement Network (Illustrative Demo)
          </h2>
          <p className="text-xs text-slate-400 mt-1 max-w-3xl">
            An illustrative example of how shared suppliers, cooperative purchase pools (syndicates), and regional procurement links could look. The businesses, suppliers, pools, and notices shown here are sample data, not real registered SMME411 businesses or live supply chain activity.
          </p>
        </div>
        
        {/* Search & Region Switcher Controls */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 self-start md:self-auto w-full md:w-auto">
          {/* Search box */}
          <div className="relative flex-1 sm:flex-initial">
            <input
              type="text"
              placeholder="Search members or pools..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full sm:w-48 px-3 py-2 pl-8 bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-indigo-500 rounded-xl text-xxs font-mono text-slate-100 outline-none placeholder:text-slate-600 transition-colors shadow-md"
            />
            <svg className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
          </div>

          {/* Region Switcher */}
          <div className="flex bg-slate-900 border border-slate-800 p-1.5 rounded-xl text-xxs font-mono font-bold tracking-wider shadow-md overflow-x-auto shrink-0">
            {[
              { id: 'ALL', label: 'All Regions' },
              { id: 'Western Cape', label: 'Western Cape' },
              { id: 'Gauteng', label: 'Gauteng' },
              { id: 'KwaZulu-Natal', label: 'KwaZulu-Natal' }
            ].map((region) => (
              <button
                key={region.id}
                onClick={() => {
                  setSelectedRegion(region.id as any);
                  setSelectedNode(null);
                }}
                className={`px-3 py-2 rounded-lg transition-all duration-200 cursor-pointer shrink-0 ${
                  selectedRegion === region.id
                    ? 'bg-indigo-600 text-white shadow'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {region.label.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Grid View */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Columns (Span 2): Dynamic D3 Canvas wrapper */}
        <div className="lg:col-span-2 space-y-4">
          <Card className="p-4 bg-slate-900 border border-slate-800/80 rounded-2xl relative overflow-hidden flex flex-col justify-between shadow-2xl h-[470px]">
            {/* Visual Accents & Overlays */}
            <div className="absolute top-3 left-3 bg-slate-950/85 backdrop-blur border border-slate-800/80 rounded-xl px-3 py-1.5 flex items-center gap-2 pointer-events-none z-10 text-[10px] font-mono tracking-wider font-extrabold text-indigo-400 shadow-md">
              <span className="w-2 h-2 bg-indigo-500 rounded-full animate-ping" />
              SAMPLE CO-OP TOPOLOGY (DEMO)
            </div>
            
            <div className="absolute bottom-3 left-3 bg-slate-950/85 backdrop-blur border border-slate-800/80 rounded-xl px-3 py-1.5 pointer-events-none z-10 text-[9px] font-mono text-slate-500 flex items-center gap-3 shadow-md">
              <div className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-orange-500" /> SMME Business
              </div>
              <div className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500" /> Syndicate Pool
              </div>
              <div className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-indigo-500" /> Regional Supplier
              </div>
            </div>

            <div className="absolute top-3 right-3 bg-slate-950/85 backdrop-blur border border-slate-800/80 rounded-xl px-3 py-1.5 pointer-events-none z-10 text-[9px] font-mono text-indigo-300 flex items-center gap-1.5 shadow-md">
              <Compass className="w-3.5 h-3.5" /> Scroll to Zoom • Drag nodes to reposition
            </div>

            {/* SVG Graph Container */}
            <div className="w-full flex-1 rounded-xl bg-slate-950 border border-slate-800 overflow-hidden relative">
              <svg 
                ref={svgRef} 
                width="100%" 
                height="100%" 
                className="select-none"
              />
              
              {/* Dynamic tooltip on hover */}
              {hoveredNode && (
                <div className="absolute top-16 left-4 bg-slate-900/95 border border-indigo-500/20 px-3.5 py-2 rounded-xl text-xxs font-mono space-y-1 shadow-xl pointer-events-none animate-slide-up">
                  <div className="font-extrabold text-slate-100 flex items-center gap-1">
                    <span className={`w-1.5 h-1.5 rounded-full ${
                      hoveredNode.type === 'supplier' ? 'bg-indigo-400' : hoveredNode.type === 'pool' ? 'bg-emerald-400' : 'bg-orange-400'
                    }`} />
                    {hoveredNode.name}
                  </div>
                  <div className="text-slate-400">Type: <span className="text-slate-100 capitalize">{hoveredNode.type}</span></div>
                  <div className="text-slate-400">Region: <span className="text-slate-100">{hoveredNode.region}</span></div>
                  <div className="text-indigo-400 font-extrabold">{hoveredNode.metric}</div>
                </div>
              )}
            </div>
          </Card>
        </div>

        {/* Right Side Column (Span 1): Dynamic Procurement Health Sidebar */}
        <div className="space-y-6">
          
          {/* Section 1: Procurement Health Metrics Panel */}
          <Card className="p-5 bg-slate-900 border border-slate-800 rounded-2xl shadow-xl space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
              <HeartPulse className="w-5 h-5 text-emerald-400 shrink-0" />
              <div>
                <h3 className="text-xs font-extrabold text-slate-100 uppercase tracking-wider">Procurement Health Desk</h3>
                <p className="text-[9px] font-mono text-slate-400 uppercase tracking-widest">Active Region: {selectedRegion}</p>
              </div>
            </div>

            <div className="space-y-3.5">
              {/* Reliability Progress */}
              <div className="space-y-1">
                <div className="flex justify-between items-center text-xxs font-mono">
                  <span className="text-slate-400 flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" /> Wholesaler Reliability
                  </span>
                  <span className="font-extrabold text-emerald-400">{activeHealth.reliability}%</span>
                </div>
                <div className="h-1.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                  <div 
                    className="h-full bg-emerald-500 rounded-full transition-all duration-500" 
                    style={{ width: `${activeHealth.reliability}%` }}
                  />
                </div>
              </div>

              {/* Local Sourcing Progress */}
              <div className="space-y-1">
                <div className="flex justify-between items-center text-xxs font-mono">
                  <span className="text-slate-400 flex items-center gap-1">
                    <Building2 className="w-3.5 h-3.5 text-indigo-400" /> Local Community Sourcing
                  </span>
                  <span className="font-extrabold text-indigo-300">{activeHealth.localSourcing}%</span>
                </div>
                <div className="h-1.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                  <div 
                    className="h-full bg-indigo-500 rounded-full transition-all duration-500" 
                    style={{ width: `${activeHealth.localSourcing}%` }}
                  />
                </div>
              </div>

              {/* Lead Time & Logistics Metrics */}
              <div className="grid grid-cols-2 gap-3.5 pt-1">
                <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800 flex flex-col justify-between">
                  <span className="text-[9px] font-mono text-slate-500 flex items-center gap-1">
                    <Clock className="w-3 h-3 text-orange-400" /> Avg Lead Time
                  </span>
                  <span className="text-xs font-black text-slate-100 mt-1 font-mono">{activeHealth.leadTime}</span>
                </div>

                <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800 flex flex-col justify-between">
                  <span className="text-[9px] font-mono text-slate-500 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3 text-indigo-400" /> Logistics Risk
                  </span>
                  <span className="text-xs font-black text-slate-100 mt-1 font-mono">{activeHealth.logisticsRisk}%</span>
                </div>
              </div>

              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 text-xxs font-mono flex justify-between items-center">
                <span className="text-slate-400">Pooled Volume Synergy</span>
                <span className="font-extrabold text-emerald-400">R {activeHealth.volumeSynergy.toLocaleString()}</span>
              </div>
            </div>
          </Card>

          {/* Section 2: Trending Supplier Categories D3 Chart */}
          <Card className="p-5 bg-slate-900 border border-slate-800 rounded-2xl shadow-xl space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4.5 h-4.5 text-indigo-400" />
                <h4 className="text-xs font-extrabold text-slate-100 uppercase tracking-wider">Trending Categories</h4>
              </div>
              <span className="text-[9px] font-mono bg-slate-950 border border-slate-800 px-2 py-0.5 rounded text-indigo-300">
                District Activity
              </span>
            </div>

            {/* D3 Bar Chart Wrapper */}
            <div className="w-full flex justify-center bg-slate-950/60 rounded-xl p-2 border border-slate-800/80">
              <svg 
                ref={trendingChartRef} 
                width="280" 
                height="150" 
                className="select-none"
              />
            </div>
          </Card>

          {/* Section 3: Manual Suggestion Form for Local Supplier Categories */}
          <Card className="p-5 bg-slate-900 border border-slate-800 rounded-2xl shadow-xl space-y-3">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
              <PlusCircle className="w-4.5 h-4.5 text-emerald-400 shrink-0" />
              <h4 className="text-xs font-extrabold text-slate-100 uppercase tracking-wider">Suggest Local Category</h4>
            </div>

            <p className="text-[10px] text-slate-400 leading-relaxed font-mono">
              Missing a regional supplier category? Submit suggestions directly to inject custom co-op procurement pools.
            </p>

            <form onSubmit={handleSuggestCategory} className="space-y-3">
              <div>
                <input
                  type="text"
                  placeholder="e.g. Poultry, Bakery Supplies"
                  value={suggestionName}
                  onChange={(e) => setSuggestionName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-indigo-500 rounded-xl text-xs font-mono text-slate-100 outline-none placeholder:text-slate-600 transition-colors"
                  maxLength={25}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2 text-xxs font-mono">
                <div className="space-y-1">
                  <span className="text-slate-500">Region Target</span>
                  <select
                    value={suggestionRegion}
                    onChange={(e) => setSuggestionRegion(e.target.value as any)}
                    className="w-full p-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-300 outline-none cursor-pointer hover:border-slate-700 text-xxs"
                  >
                    <option value="Western Cape">Western Cape</option>
                    <option value="Gauteng">Gauteng</option>
                    <option value="KwaZulu-Natal">KwaZulu-Natal</option>
                  </select>
                </div>

                <div className="flex items-end">
                  <Button
                    type="submit"
                    className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-mono text-[10px] font-bold tracking-wider uppercase rounded-xl cursor-pointer"
                  >
                    Suggest
                  </Button>
                </div>
              </div>

              {suggestionSuccess && (
                <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/25 rounded-xl flex items-center gap-2 text-[10px] font-mono text-emerald-400 animate-slide-up">
                  <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Added to this browser's view for demo purposes -- not shared with other businesses.</span>
                </div>
              )}
            </form>
          </Card>

          {/* Node Inspector Card (shows selected item parameters dynamically) */}
          <Card className="p-5 bg-slate-900 border border-slate-800 rounded-2xl shadow-xl min-h-[160px] flex flex-col justify-between">
            {selectedNode ? (
              <div className="space-y-3.5">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <span className={`text-[8px] font-mono font-extrabold uppercase tracking-widest px-2 py-0.5 rounded-full border ${
                      selectedNode.type === 'supplier' 
                        ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/25' 
                        : selectedNode.type === 'pool' 
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25' 
                          : 'bg-orange-500/10 text-orange-400 border-orange-500/25'
                    }`}>
                      {selectedNode.type === 'supplier' ? 'Wholesale Supplier' : selectedNode.type === 'pool' ? 'Buying Pool' : 'Local Business (SMME)'}
                    </span>
                    <h3 className="text-xs font-black text-white tracking-tight mt-1">{selectedNode.name}</h3>
                  </div>
                  <span className="text-[9px] font-mono text-slate-500">{selectedNode.region}</span>
                </div>

                <p className="text-[11px] text-slate-300 leading-relaxed bg-slate-950 p-2.5 rounded-xl border border-slate-800">
                  {selectedNode.details}
                </p>

                <div className="grid grid-cols-2 gap-2 text-[9px] font-mono">
                  <div className="bg-slate-950 p-2 rounded-lg border border-slate-800">
                    <span className="text-slate-500 block uppercase">METRIC</span>
                    <span className="text-indigo-300 font-bold mt-0.5 block">{selectedNode.metric}</span>
                  </div>
                  <div className="bg-slate-950 p-2 rounded-lg border border-slate-800">
                    <span className="text-slate-500 block uppercase">VOLUME</span>
                    <span className="text-emerald-400 font-bold mt-0.5 block">
                      {selectedNode.volZAR ? `R ${selectedNode.volZAR.toLocaleString()}` : 'Collaborative'}
                    </span>
                  </div>
                </div>

                {selectedNode.type === 'pool' && (
                  <Button
                    onClick={() => handleJoinPool(selectedNode.name)}
                    className={`w-full py-1.5 rounded-xl text-xxs font-mono font-bold tracking-wider uppercase cursor-pointer ${
                      joinedPools.includes(selectedNode.name)
                        ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                        : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                    }`}
                  >
                    {joinedPools.includes(selectedNode.name) ? '✓ Subscribed to Syndicate' : 'Join Co-op Purchase Pool'}
                  </Button>
                )}

                {selectedNode.type === 'business' && (
                  <Button
                    onClick={() => handleInitiateContact(selectedNode.name)}
                    className="w-full py-1.5 bg-slate-950 hover:bg-slate-900 text-slate-300 hover:text-white border border-slate-800 rounded-xl text-xxs font-mono font-bold tracking-wider uppercase cursor-pointer"
                  >
                    💬 Preview Contact (Demo)
                  </Button>
                )}

                {selectedNode.type === 'supplier' && (
                  <Button
                    onClick={() => handleInitiateContact(selectedNode.name)}
                    className="w-full py-1.5 bg-slate-950 hover:bg-slate-900 text-indigo-400 hover:text-indigo-300 border border-slate-800 rounded-xl text-xxs font-mono font-bold tracking-wider uppercase cursor-pointer"
                  >
                    📦 Preview Catalog Request (Demo)
                  </Button>
                )}

                {contactStatus && (
                  <div className="p-2 bg-indigo-500/10 border border-indigo-500/20 text-[9px] text-indigo-300 font-mono rounded-lg text-center animate-slide-up">
                    {contactStatus}
                  </div>
                )}
              </div>
            ) : (
              <div className="h-full flex flex-col justify-center items-center text-center p-3 space-y-2">
                <div className="w-10 h-10 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-2xl flex items-center justify-center">
                  <Share2 className="w-4.5 h-4.5" />
                </div>
                <div className="space-y-0.5">
                  <h4 className="text-[11px] font-extrabold text-white">Topology Inspector</h4>
                  <p className="text-[10px] text-slate-400 max-w-xs leading-relaxed">
                    Select any trader, wholesaler, or syndicate in the map above to inspect detailed procurement links.
                  </p>
                </div>
              </div>
            )}
          </Card>

        </div>
      </div>

      {/* Bottom Segment: Combined Co-op Syndicates & Community Bulletin Board */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Side: Trending Pools (7 cols) */}
        <Card className="p-6 bg-slate-900 border border-slate-800 rounded-2xl lg:col-span-7 flex flex-col justify-between space-y-6">
          <div className="space-y-1">
            <h3 className="text-base font-bold text-white tracking-tight flex items-center">
              <Flame className="w-5 h-5 text-indigo-400 mr-2" />
              Trending Procurement Syndicates
            </h3>
            <p className="text-xs text-slate-400">
              Bulk co-op purchasing aggregates local volume to bypass wholesale minimum thresholds.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {pools
              .filter((p) => selectedRegion === 'ALL' || p.region === selectedRegion)
              .map((pool) => {
                const isJoined = joinedPools.includes(pool.name);
                return (
                  <div 
                    key={pool.name} 
                    className={`p-4 bg-slate-950 rounded-xl border transition-all duration-150 flex flex-col justify-between ${
                      isJoined ? 'border-emerald-500/40 shadow-lg shadow-emerald-950/10' : 'border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex justify-between items-start gap-1">
                        <span className="text-[9px] font-extrabold uppercase font-mono px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 truncate">
                          {pool.category}
                        </span>
                        <span className="text-[9px] font-mono text-slate-500 uppercase">{pool.region.split(' ')[0]}</span>
                      </div>
                      
                      <h4 className="text-xs font-black text-white leading-snug">
                        {pool.name}
                      </h4>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-800 space-y-2 text-xxs font-mono">
                      <div className="flex justify-between items-center">
                        <span className="text-slate-500">Active Traders</span>
                        <span className="font-extrabold text-slate-300">{pool.subscribers} SMMEs</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-slate-500">Pooled Volume</span>
                        <span className="font-extrabold text-indigo-300">R {pool.volume.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-slate-500">Discount</span>
                        <span className="font-extrabold text-emerald-400">-{pool.discount}%</span>
                      </div>
                    </div>

                    <button
                      onClick={() => handleJoinPool(pool.name)}
                      className={`mt-4 w-full p-2 rounded-lg text-xxs font-mono font-bold uppercase tracking-wider transition-all cursor-pointer border ${
                        isJoined 
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/35 hover:bg-emerald-500/15' 
                          : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700 hover:text-white'
                      }`}
                    >
                      {isJoined ? '✓ Subscribed' : 'Join Co-op Pool'}
                    </button>
                  </div>
                );
              })}
          </div>
        </Card>

        {/* Right Side: Community Bulletin Board (5 cols) */}
        <Card className="p-6 bg-slate-900 border border-slate-800 rounded-2xl lg:col-span-5 flex flex-col justify-between space-y-4">
          <div className="flex justify-between items-center">
            <div className="space-y-0.5">
              <h3 className="text-base font-bold text-white tracking-tight flex items-center">
                <Users className="w-5 h-5 text-indigo-400 mr-2" />
                Co-op Bulletin Board
              </h3>
              <p className="text-xxs text-slate-400">
                Peer-to-peer district notices, pooling requests & announcements.
              </p>
            </div>
            <button
              onClick={() => setNoticeFormExpanded(!noticeFormExpanded)}
              className="px-2 py-1 bg-indigo-600 hover:bg-indigo-500 text-white font-mono text-[9px] font-bold tracking-wider uppercase rounded-lg transition-colors cursor-pointer"
            >
              {noticeFormExpanded ? 'Cancel' : '+ Post Notice'}
            </button>
          </div>

          {/* Form to Post New Notice */}
          {noticeFormExpanded && (
            <form onSubmit={handlePostNotice} className="bg-slate-950 p-4 border border-slate-800 rounded-xl space-y-3 animate-slide-up">
              <div className="space-y-1">
                <label className="text-[9px] font-mono font-bold text-slate-500 uppercase">Notice Title</label>
                <input
                  type="text"
                  placeholder="e.g., Flour pooling Khayelitsha..."
                  value={newNoticeTitle}
                  onChange={(e) => setNewNoticeTitle(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-800 hover:border-slate-700 focus:border-indigo-500 rounded-lg text-xxs font-mono text-white outline-none placeholder:text-slate-600 transition-colors"
                  maxLength={40}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[9px] font-mono font-bold text-slate-500 uppercase font-bold">Category</label>
                  <select
                    value={newNoticeCategory}
                    onChange={(e) => setNewNoticeCategory(e.target.value as any)}
                    className="w-full p-1.5 bg-slate-900 border border-slate-800 rounded-lg text-slate-300 outline-none cursor-pointer hover:border-slate-700 text-xxs font-mono"
                  >
                    <option value="Request">Pooling Request</option>
                    <option value="Surplus">Surplus Stock</option>
                    <option value="Announcement">Announcement</option>
                  </select>
                </div>

                <div className="flex items-end">
                  <button
                    type="submit"
                    className="w-full py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-mono text-[10px] font-bold tracking-wider uppercase rounded-lg cursor-pointer"
                  >
                    Post Notice
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[9px] font-mono font-bold text-slate-500 uppercase">Brief Description</label>
                <textarea
                  placeholder="Describe your pooling proposal or stock surplus..."
                  value={newNoticeContent}
                  onChange={(e) => setNewNoticeContent(e.target.value)}
                  className="w-full h-16 px-2.5 py-1.5 bg-slate-900 border border-slate-800 hover:border-slate-700 focus:border-indigo-500 rounded-lg text-xxs font-mono text-white outline-none placeholder:text-slate-600 transition-colors resize-none"
                  maxLength={160}
                  required
                />
              </div>

              {noticeSuccess && (
                <div className="text-[9px] font-mono text-emerald-400 text-center bg-emerald-500/5 p-1 rounded border border-emerald-500/10">
                  ✓ Added to this browser's demo view only -- not visible to other businesses.
                </div>
              )}
            </form>
          )}

          {/* List of Notices with Scrolling container */}
          <div className="flex-1 overflow-y-auto max-h-[300px] space-y-3.5 pr-1">
            {bulletinNotices
              .filter(n => selectedRegion === 'ALL' || n.region === selectedRegion)
              .map((notice) => {
                const isAnnouncement = notice.category === 'Announcement';
                const isSurplus = notice.category === 'Surplus';
                return (
                  <div key={notice.id} className="p-3 bg-slate-950 border border-slate-800/80 rounded-xl space-y-2 relative hover:border-slate-800 transition-all">
                    <div className="flex justify-between items-start">
                      <div className="space-y-0.5">
                        <span className={`text-[8px] font-mono font-bold uppercase px-1.5 py-0.5 rounded ${
                          isAnnouncement 
                            ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/15' 
                            : isSurplus 
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/15'
                              : 'bg-amber-500/10 text-amber-400 border border-amber-500/15'
                        }`}>
                          {notice.category}
                        </span>
                        <h4 className="text-xxs font-black text-slate-100 mt-1 leading-snug">{notice.title}</h4>
                      </div>
                      <span className="text-[9px] font-mono text-slate-600">{notice.timestamp}</span>
                    </div>

                    <p className="text-[10px] text-slate-400 leading-normal font-sans">
                      {notice.content}
                    </p>

                    <div className="flex justify-between items-center pt-2 border-t border-slate-900 text-[9px] font-mono text-slate-500">
                      <span>By: <strong className="text-slate-400">{notice.author}</strong></span>
                      <button 
                        type="button"
                        onClick={() => handleLikeNotice(notice.id)}
                        className="flex items-center gap-1 hover:text-rose-400 transition-colors cursor-pointer"
                      >
                        ❤️ <span>{notice.likes}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        </Card>
      </div>
    </div>
  );
}
