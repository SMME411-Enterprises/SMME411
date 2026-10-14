-- supabase/migrations/108_business_graph.sql

-- Business graph nodes
CREATE TABLE IF NOT EXISTS graph_nodes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    node_type TEXT NOT NULL CHECK (node_type IN (
        'business', 'supplier', 'customer', 'funder', 'municipality',
        'partner', 'training', 'invoice', 'order', 'certificate',
        'badge', 'bank', 'staff', 'location', 'industry'
    )),
    node_id TEXT NOT NULL,
    business_id UUID REFERENCES businesses(id),
    properties JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(node_type, node_id)
);

-- Graph edges (connections)
CREATE TABLE IF NOT EXISTS graph_edges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source_node_id UUID NOT NULL REFERENCES graph_nodes(id),
    target_node_id UUID NOT NULL REFERENCES graph_nodes(id),
    edge_type TEXT NOT NULL CHECK (edge_type IN (
        'supplies_to', 'buys_from', 'funded_by', 'located_in',
        'partnered_with', 'trained_by', 'invoiced_by', 'ordered_from',
        'certified_by', 'badged_by', 'verified_by', 'employs',
        'located_at', 'belongs_to'
    )),
    weight DECIMAL(5,2) DEFAULT 1.0,
    properties JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(source_node_id, target_node_id, edge_type)
);

-- Graph query function
CREATE OR REPLACE FUNCTION query_business_graph(
    p_business_id UUID,
    p_radius INTEGER DEFAULT 2
)
RETURNS JSONB AS $$
DECLARE
    result JSONB;
BEGIN
    -- Recursive graph query
    WITH RECURSIVE graph AS (
        -- Start node
        SELECT 
            gn.id,
            gn.node_type,
            gn.properties,
            0 as depth
        FROM graph_nodes gn
        WHERE gn.business_id = p_business_id
        
        UNION ALL
        
        -- Traverse edges
        SELECT 
            gn2.id,
            gn2.node_type,
            gn2.properties,
            graph.depth + 1
        FROM graph
        JOIN graph_edges ge ON ge.source_node_id = graph.id
        JOIN graph_nodes gn2 ON ge.target_node_id = gn2.id
        WHERE graph.depth < p_radius
    )
    SELECT jsonb_agg(
        jsonb_build_object(
            'node_id', id,
            'node_type', node_type,
            'properties', properties,
            'depth', depth
        )
    ) INTO result
    FROM graph;
    
    RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Indexes for graph queries
CREATE INDEX IF NOT EXISTS idx_graph_nodes_business ON graph_nodes(business_id);
CREATE INDEX IF NOT EXISTS idx_graph_nodes_type ON graph_nodes(node_type);
CREATE INDEX IF NOT EXISTS idx_graph_edges_source ON graph_edges(source_node_id);
CREATE INDEX IF NOT EXISTS idx_graph_edges_target ON graph_edges(target_node_id);
CREATE INDEX IF NOT EXISTS idx_graph_edges_type ON graph_edges(edge_type);
