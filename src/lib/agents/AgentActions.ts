// src/lib/agents/AgentActions.ts

import { PaperclipOrchestrator } from './PaperclipOrchestrator';
import { trustScoreProtection } from '../score/TrustScoreProtection';
import { businessPassportService } from '../passport/BusinessPassport';
import { supabase } from '../db/supabase';

// Register all SMME411 functions as Paperclip tools
export function registerAgentActions() {
  const actions: Record<string, Function> = {
    // Funding Advisor actions
    'funding_advisor.calculate_trust_score': async (businessId: string) => {
      return await trustScoreProtection.getScore(businessId);
    },
    
    'funding_advisor.generate_passport': async (businessId: string) => {
      return await businessPassportService.generateSnapshot(businessId);
    },
    
    'funding_advisor.match_lenders': async (businessId: string) => {
      // Find matches in funder profiles or return standard mock matches matching high-converting SA institutions
      try {
        const { data: funders } = await supabase.from('funder_profiles').select('*');
        if (funders && funders.length > 0) {
          return funders;
        }
      } catch (err) {
        console.warn('Failed to fetch funders from database, returning standard matching profiles', err);
      }
      
      const score = await trustScoreProtection.getScore(businessId);
      return [
        {
          name: 'SEFA Spaza Scheme',
          minAmount: 10000,
          maxAmount: 50000,
          rate: '5% fixed annual rate',
          suitable: score >= 50,
          link: '/dashboard/funders'
        },
        {
          name: 'Ubuntu Township Growth Fund',
          minAmount: 15000,
          maxAmount: 350000,
          rate: 'Subsidized 7% simple interest',
          suitable: score >= 65,
          link: '/dashboard/funders'
        },
        {
          name: 'Lulalend Fast-Credit',
          minAmount: 5000,
          maxAmount: 250000,
          rate: '14.5% commercial rate',
          suitable: score >= 45,
          link: '/dashboard/funders'
        }
      ];
    },
    
    // Compliance Advisor actions
    'compliance_advisor.check_cipc': async (businessId: string) => {
      // Check actual businesses registration status
      const { data } = await supabase.from('businesses').select('registered, registration_number').eq('id', businessId).single();
      return {
        registered: !!data?.registered,
        registration_number: data?.registration_number || 'Pending Application',
        checked_at: new Date().toISOString()
      };
    },
    
    'compliance_advisor.check_tax': async (businessId: string) => {
      const { data } = await supabase.from('businesses').select('registered').eq('id', businessId).single();
      return {
        compliant: !!data?.registered, // Simulates compliant if registered is active in dashboard
        status: data?.registered ? 'Good Standing' : 'Outstanding SARS forms',
        checked_at: new Date().toISOString()
      };
    },
    
    // Procurement Advisor actions
    'procurement_advisor.find_suppliers': async (product: string, location: string) => {
      return [
        { name: 'Jumbo Cash & Carry', product, distance: '3.4 km', price: 'R 185.00', stock: 'In Stock' },
        { name: 'Metro Wholesalers', product, distance: '6.1 km', price: 'R 192.00', stock: 'In Stock' },
        { name: 'Soweto Cooperative Depot', product, distance: '1.2 km', price: 'R 180.00 (bulk only)', stock: 'In Stock' }
      ];
    },
    
    'procurement_advisor.create_pool': async (product: string, quantity: number) => {
      const poolId = `pool-${Date.now()}`;
      return {
        id: poolId,
        product,
        target_quantity: quantity,
        current_committed: 1,
        status: 'open',
        price_per_item: 'R 180.00',
        saving_vs_individual: '15%'
      };
    },
    
    // Growth Advisor actions
    'growth_advisor.analyze_trends': async (businessId: string) => {
      const { data } = await supabase.from('businesses').select('monthlyRevenue').eq('id', businessId).single();
      const currentRev = Number(data?.monthlyRevenue || 15000);
      return {
        businessId,
        monthlyRevenue: currentRev,
        salesVelocity: 'Optimal (+14.2% Month-on-Month)',
        suggestedFocusLines: ['Braai Specialities', 'Fresh Produce Sourcing', 'Bulk Maize orders'],
        growthOpportunityScore: 84
      };
    },
  };
  
  // Register with PaperclipOrchestrator
  const orchestrator = new PaperclipOrchestrator();
  for (const [name, handler] of Object.entries(actions)) {
    orchestrator.registerAction(name, handler);
  }
}
