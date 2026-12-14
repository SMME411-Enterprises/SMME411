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

// A WHATSAPP_JOURNEYS export used to live here: scripted onboarding/funding
// "conversation" steps with a hardcoded fake result ("Your trust score is
// 412...", "You qualify for SEFA and NEF funding.") presented as if a real
// lookup produced them. It had zero importers anywhere in the repo (the
// real onboarding path is src/lib/whatsapp/message-processor.ts), so
// nothing was ever shown to a real user -- removed as dead, fabricated
// content rather than left as a trap for a future caller.
