// src/lib/agents/agent-network.ts

export const AGENT_NETWORK = {
  agents: [
    { id: 'finance', label: 'Finance Agent', icon: '💰', description: 'Manages your finances and cash velocity' },
    { id: 'marketing', label: 'Marketing Agent', icon: '📣', description: 'Helps you market your business and generate leads' },
    { id: 'sales', label: 'Sales Agent', icon: '📈', description: 'Generates sales opportunities and quotes' },
    { id: 'compliance', label: 'Compliance Agent', icon: '📋', description: 'Keeps you compliant with CIPC, SARS and B-BBEE' },
    { id: 'funding', label: 'Funding Agent', icon: '💎', description: 'Finds SEFA, SEDA and bank funding opportunities' },
    { id: 'operations', label: 'Operations Agent', icon: '⚙️', description: 'Optimizes your inventory and daily workflows' },
    { id: 'inventory', label: 'Inventory Agent', icon: '📦', description: 'Manages stock levels and supplier reorders' },
    { id: 'academy', label: 'Academy Coach', icon: '🎓', description: 'Guides your business learning journey' },
    { id: 'analyst', label: 'Business Analyst', icon: '📊', description: 'Analyzes your revenue and Trust Score metrics' },
    { id: 'growth', label: 'Growth Strategist', icon: '🚀', description: 'Plans your expansion into corporate supply chains' },
  ],
  
  // All agents share Business DNA
  sharedContext: {
    'Business DNA': true,
    'Trust Score': true,
    'Verification Status': true,
    'Compliance Status': true,
    'Funding Readiness': true,
    'Revenue Data': true,
    'Customer Data': true,
    'Supplier Data': true,
  },
};
