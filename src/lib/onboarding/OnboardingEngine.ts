import { BusinessInfo, Mission, BusinessStage, SaleItem, BookkeepingEntry } from '../../types';
import { supabase } from '../db/supabase';

export interface StageDetails {
  id: BusinessStage;
  label: string;
  subLabel: string;
  description: string;
  unlockedAtTrustScore: number;
  milestonesNeeded: string[];
}

export const STAGES: StageDetails[] = [
  {
    id: 'idea',
    label: 'Idea Validator',
    subLabel: 'Concept Formulation & Local Surveying',
    description: 'The foundation of a future township pillar. Test demand locally, map basic price structures, and refine the core product pitch.',
    unlockedAtTrustScore: 200,
    milestonesNeeded: ['Submit first local concept survey', 'Log at least 1 mock transaction']
  },
  {
    id: 'informal',
    label: 'Informal Trader',
    subLabel: 'Ledger Logging & Street level Trading',
    description: 'Active trading but operating in cash without state enrollment. Focus on digitalizing the cash book ledger to gain business rhythm.',
    unlockedAtTrustScore: 350,
    milestonesNeeded: ['Log 5 transactions', 'Reach overall trust score of 40%']
  },
  {
    id: 'registered',
    label: 'Registered Entity',
    subLabel: 'Formal Incorporation & Tax Setup',
    description: 'Completing the official CIPC incorporation. This unlocks enterprise supplier pricing, state support grants, and bank credibility.',
    unlockedAtTrustScore: 500,
    milestonesNeeded: ['Complete automated CIPC Wizard registration', 'Earn Level 1 B-BBEE affidavit badge']
  },
  {
    id: 'banked',
    label: 'Banked Entity',
    subLabel: 'Commercial SMME Bank Account Integrated',
    description: 'Shifting transaction flow to a business-specific account. Generates clean bank statements that banks require for credit application.',
    unlockedAtTrustScore: 600,
    milestonesNeeded: ['Open SMME bank account using banking wizard', 'Link account with micro-deposit verification']
  },
  {
    id: 'compliant',
    label: 'Compliant Operator',
    subLabel: 'Municipal Permits & Safe SLA Operations',
    description: 'Obtaining municipal licenses (e.g., informal trading permit) and locking secure Service Level Agreements with wholesalers and landlords.',
    unlockedAtTrustScore: 700,
    milestonesNeeded: ['Obtain City Municipal informal trading permit', 'Draft active wholesaler supply chain SLA']
  },
  {
    id: 'fundable',
    label: 'Fundable Business',
    subLabel: 'Investor Seed Readiness & Digital Pitch',
    description: 'Opening the professional Investor Dataroom. Compile real-time income flows and projected margins to pitch to local SEFA/NEF channels.',
    unlockedAtTrustScore: 800,
    milestonesNeeded: ['Configure standard Investor Pitch Deck', 'Sync live bookkeeping statements']
  },
  {
    id: 'employing',
    label: 'Employing Enterprise',
    subLabel: 'Team Payroll & Labor Standards SLA',
    description: 'Transitioning from self-employment to active team leadership. Safeguard operational growth by drafting clear, fair labor templates.',
    unlockedAtTrustScore: 850,
    milestonesNeeded: ['Hire at least 2 active township employees', 'Draft official labor/payroll SLA contract']
  },
  {
    id: 'scaling',
    label: 'Scaling Champion',
    subLabel: 'Multi-shop Integrations & Franchise Model',
    description: 'Supercharging procurement. Connect multiple container shops together, coordinate bulk ordering networks, and act as a regional anchor.',
    unlockedAtTrustScore: 900,
    milestonesNeeded: ['Initiate collaborative Shop-to-Shop bulk purchase', 'Aggregate supply metrics to central cloud portal']
  }
];

export const getMissionsForStage = (stage: BusinessStage, business: BusinessInfo, sales: SaleItem[], bookkeeping: BookkeepingEntry[]): Mission[] => {
  const list: Mission[] = [];

  // Stage 1: Idea
  if (stage === 'idea') {
    list.push({
      id: 'm-idea-1',
      title: 'Survey Local Demand',
      description: 'Discuss concept with at least 5 township residents and insert their interest profile.',
      stage: 'idea',
      rewardValue: 10,
      isCompleted: sales.length > 0,
      actionLabel: 'Log Initial Sale Test',
      type: 'growth'
    });
    list.push({
      id: 'm-idea-2',
      title: 'Start Visualizing Cashbook Flow',
      description: 'Initialize your digital Ledger to understand profit margins and unit markups.',
      stage: 'idea',
      rewardValue: 15,
      isCompleted: sales.length >= 2,
      actionLabel: 'Log Sale',
      type: 'finance'
    });
  }

  // Stage 2: Informal
  if (stage === 'informal' || stage === 'idea') {
    list.push({
      id: 'm-informal-1',
      title: 'Keep Continuous Ledger',
      description: 'Record at least 5 separate items in your Daily Operations ledger.',
      stage: 'informal',
      rewardValue: 15,
      isCompleted: sales.length >= 5,
      actionLabel: 'Log More Sales',
      type: 'finance'
    });
    list.push({
      id: 'm-informal-2',
      title: 'Explore CIPC Advantages',
      description: 'Talk to the AI Compliance Assistant to learn the legal safety of formalization.',
      stage: 'informal',
      rewardValue: 10,
      isCompleted: business.registered,
      actionLabel: 'Query Coach on CIPC',
      type: 'compliance'
    });
  }

  // Stage 3: Registered
  list.push({
    id: 'm-reg-1',
    title: 'CIPC Registration Portal',
    description: 'Acquire your official registration document & company registration number.',
    stage: 'registered',
    rewardValue: 20,
    isCompleted: business.registered,
    actionLabel: 'Launch CIPC Wizard',
    type: 'compliance'
  });
  list.push({
    id: 'm-reg-2',
    title: 'B-BBEE Sworn Affidavit',
    description: 'Affirm your Level 1 BEE contributor status digitally to unlock supplier chains.',
    stage: 'registered',
    rewardValue: 15,
    isCompleted: !!business.beeLevel && business.registered,
    actionLabel: 'Sign BEE Affidavit',
    type: 'compliance'
  });

  // Stage 4: Banked
  list.push({
    id: 'm-bank-1',
    title: 'Open Dedicated Business Account',
    description: 'Open a specialized no-monthly-fee enterprise commerce account via the Banking Wizard.',
    stage: 'banked',
    rewardValue: 20,
    isCompleted: business.bankAccountOpened,
    actionLabel: 'Apply for SMME Account',
    type: 'finance'
  });

  // Stage 5: Compliant
  list.push({
    id: 'm-comp-1',
    title: 'Secure Municipal Permit',
    description: 'Apply for the official City of Cape Town informal trader municipal operating permit.',
    stage: 'compliant',
    rewardValue: 15,
    isCompleted: business.permitStatus === 'approved',
    actionLabel: 'File Permit Application',
    type: 'compliance'
  });
  list.push({
    id: 'm-comp-2',
    title: 'Establish Supplier SLA',
    description: 'Draft a binding Service Level Agreement with supply wholesalers to guarantee logistics.',
    stage: 'compliant',
    rewardValue: 15,
    isCompleted: business.hasSLA,
    actionLabel: 'Launch SLA Manager',
    type: 'compliance'
  });

  // Stage 6: Fundable
  list.push({
    id: 'm-fund-1',
    title: 'Create Pitch Dataroom',
    description: 'Assemble dynamic revenue trend charts and cash flow indexes for direct SEFA link-ups.',
    stage: 'fundable',
    rewardValue: 25,
    isCompleted: bookkeeping.length >= 2 && business.trustScore >= 800,
    actionLabel: 'Build Dataroom Deck',
    type: 'finance'
  });

  // Stage 7: Employing
  list.push({
    id: 'm-employ-1',
    title: 'Team SLA Integration',
    description: 'Guarantee lawful, fair local wages by signing official job-standard SLAs.',
    stage: 'employing',
    rewardValue: 20,
    isCompleted: business.employees >= 3 && business.hasSLA,
    actionLabel: 'Draft Employment Contract',
    type: 'growth'
  });

  // Stage 8: Scaling
  list.push({
    id: 'm-scale-1',
    title: 'Joint Wholesaler Order',
    description: 'Collaborate with bordering local shops to request high volume cargo pricing logistics.',
    stage: 'scaling',
    rewardValue: 30,
    isCompleted: sales.length >= 8,
    actionLabel: 'Form Joint Purchase',
    type: 'growth'
  });

  return list;
};

export const OnboardingEngine = {
  initializeBusinessProfile: async (data: {
    companyName: string;
    sector: string;
    location: string;
    estimatedTier: string;
  }) => {
    try {
      const { data: userData } = await supabase.auth.getUser();
      const userId = userData?.user?.id;
      if (!userId) {
        console.warn("⚠️ No user session found. Storing profile in offline metadata state.");
        return;
      }

      const { data: existingBusiness } = await supabase
        .from('businesses')
        .select('id')
        .eq('user_id', userId)
        .limit(1)
        .maybeSingle();

      const payload = {
        user_id: userId,
        business_name: data.companyName,
        industry: data.sector,
        location: data.location,
        employee_count: data.estimatedTier === 'INFORMAL' ? 2 : 5,
        monthly_turnover: data.estimatedTier === 'INFORMAL' ? 15000 : 50000,
        business_type: 'spaza' as const,
        verification_state: 'unverified'
      };

      if (existingBusiness) {
        await supabase
          .from('businesses')
          .update(payload)
          .eq('id', existingBusiness.id);
      } else {
        await supabase
          .from('businesses')
          .insert([payload]);
      }
    } catch (e) {
      console.warn("⚠️ OnboardingEngine profile initialization failed:", e);
    }
  }
};
