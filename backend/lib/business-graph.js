// backend/lib/business-graph.js
//
// supabase/migrations/108_business_graph.sql defines a real graph_nodes/
// graph_edges schema (14 node types, 14 edge types) plus a recursive
// query_business_graph(business_id, radius) function -- but a repo-wide
// grep confirmed nothing anywhere in src/ or backend/ ever wrote a node or
// edge, or called that function. It was migrated infrastructure that the
// app never used. This module is the one place that writes to it, wired
// into the three highest-signal real events this app already has: a
// funding application getting approved, a partner referral getting
// verified against a real business, and a certificate being issued.
//
// Every write here is an upsert keyed on the schema's own natural-key
// UNIQUE constraints (graph_nodes: (node_type, node_id);
// graph_edges: (source_node_id, target_node_id, edge_type)), so re-running
// the same event twice (a retried request, a webhook replay) never creates
// duplicate nodes or edges.
import { supabase } from '../shared.js';
import { logWarn } from '../../src/lib/logger.js';

const NODE_TYPES = [
  'business', 'supplier', 'customer', 'funder', 'municipality',
  'partner', 'training', 'invoice', 'order', 'certificate',
  'badge', 'bank', 'staff', 'location', 'industry'
];

const EDGE_TYPES = [
  'supplies_to', 'buys_from', 'funded_by', 'located_in',
  'partnered_with', 'trained_by', 'invoiced_by', 'ordered_from',
  'certified_by', 'badged_by', 'verified_by', 'employs',
  'located_at', 'belongs_to'
];

// Upserts a graph node and returns its real graph_nodes.id (the primary
// key `graph_edges` references), or null if the write failed -- callers
// should treat a null return as "skip the edge", not throw, since graph
// population is a best-effort side effect of a real business event, never
// something that should fail the event itself.
export async function upsertNode(nodeType, nodeId, businessId, properties = {}) {
  if (!NODE_TYPES.includes(nodeType)) {
    logWarn(`[BusinessGraph] Unknown node_type '${nodeType}', skipping`);
    return null;
  }
  // Wrapped in try/catch, not just an `{ error }` check -- a thrown
  // exception (e.g. an older Supabase client, or a test double, without
  // `.upsert`) must be just as non-fatal to the real event this is
  // attached to as a returned Postgres error.
  try {
    const { data, error } = await supabase
      .from('graph_nodes')
      .upsert(
        { node_type: nodeType, node_id: String(nodeId), business_id: businessId || null, properties },
        { onConflict: 'node_type,node_id' }
      )
      .select('id')
      .single();
    if (error) {
      logWarn('[BusinessGraph] upsertNode failed:', error.message);
      return null;
    }
    return data.id;
  } catch (err) {
    logWarn('[BusinessGraph] upsertNode threw:', err.message);
    return null;
  }
}

export async function upsertEdge(edgeType, sourceNodeDbId, targetNodeDbId, properties = {}, weight = 1.0) {
  if (!EDGE_TYPES.includes(edgeType)) {
    logWarn(`[BusinessGraph] Unknown edge_type '${edgeType}', skipping`);
    return;
  }
  if (!sourceNodeDbId || !targetNodeDbId) return;
  try {
    const { error } = await supabase
      .from('graph_edges')
      .upsert(
        { source_node_id: sourceNodeDbId, target_node_id: targetNodeDbId, edge_type: edgeType, weight, properties },
        { onConflict: 'source_node_id,target_node_id,edge_type' }
      );
    if (error) {
      logWarn('[BusinessGraph] upsertEdge failed:', error.message);
    }
  } catch (err) {
    logWarn('[BusinessGraph] upsertEdge threw:', err.message);
  }
}

export async function queryBusinessGraph(businessId, radius = 2) {
  try {
    const { data, error } = await supabase.rpc('query_business_graph', {
      p_business_id: businessId,
      p_radius: radius
    });
    if (error) {
      logWarn('[BusinessGraph] query_business_graph failed:', error.message);
      return [];
    }
    return data || [];
  } catch (err) {
    logWarn('[BusinessGraph] query_business_graph threw:', err.message);
    return [];
  }
}

// Convenience wrapper for the business node specifically, since every
// write site below starts from a real business_id.
export async function upsertBusinessNode(businessId, properties = {}) {
  return upsertNode('business', businessId, businessId, properties);
}
