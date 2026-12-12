// src/lib/whatsapp/full-interface.ts

export const WHATSAPP_COMMANDS: Record<string, string> = {
  // Business management
  profile: 'View your business profile',
  update: 'Update business information',
  stock: 'Check inventory levels',
  order: 'Place an order',
  sales: 'Record a sale',
  revenue: 'View revenue summary',
  // Compliance
  verify: 'Check verification status',
  compliance: 'View compliance status',
  cipc: 'Check CIPC status',
  sars: 'Check SARS status',
  documents: 'Upload documents',
  // Funding
  funding: 'Check funding eligibility',
  apply: 'Apply for funding',
  programs: 'View funding programs',
  readiness: 'Check funding readiness',
  // Trust
  trust: 'View trust score',
  improve: 'How to improve trust score',
  certificate: 'View certificates',
  badge: 'View trust badges',
  // Marketplace
  suppliers: 'Find suppliers',
  products: 'Browse products',
  marketplace: 'View marketplace',
  orders: 'View orders',
  // Assistant
  help: 'Get help',
  support: 'Contact support',
  coach: 'Talk to your business coach',
  report: 'Weekly business report',
};

export const WHATSAPP_JOURNEYS = {
  onboarding: {
    steps: [
      { command: 'start', response: 'Welcome to SMME411! What is your business name?' },
      { command: 'business_name', response: 'What type of business is it?' },
      { command: 'business_type', response: 'Where is your business located?' },
      { command: 'location', response: 'What are your monthly sales?' },
      { command: 'sales', response: 'Your trust score is 412. Complete these 3 steps...' },
    ],
  },
  funding: {
    steps: [
      { command: 'funding', response: 'Let me check your eligibility...' },
      { command: 'eligibility', response: 'You qualify for SEFA and NEF funding.' },
      { command: 'apply', response: "I'll help you apply for funding." },
    ],
  },
};
