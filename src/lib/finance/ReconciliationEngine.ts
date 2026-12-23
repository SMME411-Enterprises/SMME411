// src/lib/finance/ReconciliationEngine.ts
//
// NOTE: src/lib/financial/financial-trust-centre.ts is a distinct,
// real DB-backed module (financial health scoring). This one is the
// demo/simulation engine -- see below.
/**
 * SMME411 Reconciliation & Escrow Engine -- DEMO / SIMULATION ONLY.
 * This class holds in-memory mock data only: it has no connection to any
 * real POS, card acquirer, Kazang VAS, bank feed, or funder escrow
 * account. "Running an audit" and "disbursing a tranche" below only
 * mutate this process's local state -- no real reconciliation runs and
 * no real money ever moves. Treat every record here as sample data for
 * demonstrating the admin UI, not as real business/funder history.
 */

export interface DailyReconciliationBatch {
  id: string;
  batchDate: string;
  totalPosVolume: number;
  totalPosCount: number;
  totalCardSettled: number;
  totalCashRecorded: number;
  totalKazangVasPurchases: number;
  totalKazangCommission: number;
  calculatedExpectedBalance: number;
  actualBankFeedBalance: number;
  discrepancyAmount: number;
  status: 'balanced' | 'minor_discrepancy' | 'action_required' | 'reconciled';
  discrepancyDetails: string[];
  auditedBy: string;
  timestamp: string;
}

export interface FunderEscrowMilestone {
  id: string;
  funderName: string;
  applicantBusinessName: string;
  totalFacilityAmount: number;
  releasedAmount: number;
  pendingAmount: number;
  tranches: Array<{
    trancheNumber: number;
    amount: number;
    milestoneRequirement: string;
    targetScoreRequired: number;
    status: 'unlocked' | 'disbursed' | 'locked' | 'in_review';
    unlockedAt?: string;
    verifiedProofDoc?: string;
  }>;
}

export class ReconciliationEngine {
  private static mockBatches: DailyReconciliationBatch[] = [
    {
      id: 'REC-2026-08-31',
      batchDate: '2026-08-31',
      totalPosVolume: 42850.00,
      totalPosCount: 148,
      totalCardSettled: 26400.00,
      totalCashRecorded: 16450.00,
      totalKazangVasPurchases: 8920.00,
      totalKazangCommission: 267.60,
      calculatedExpectedBalance: 43117.60,
      actualBankFeedBalance: 43117.60,
      discrepancyAmount: 0.00,
      status: 'balanced',
      discrepancyDetails: ['All POS transaction hashes match PayFast & Lesaka settlement batches perfectly.'],
      auditedBy: 'Simulated Dual-Entry Reconciler (Demo)',
      timestamp: '2026-08-31T20:00:00Z'
    },
    {
      id: 'REC-2026-08-30',
      batchDate: '2026-08-30',
      totalPosVolume: 38400.00,
      totalPosCount: 122,
      totalCardSettled: 21900.00,
      totalCashRecorded: 16500.00,
      totalKazangVasPurchases: 6450.00,
      totalKazangCommission: 193.50,
      calculatedExpectedBalance: 38593.50,
      actualBankFeedBalance: 38593.50,
      discrepancyAmount: 0.00,
      status: 'balanced',
      discrepancyDetails: ['Zero variance detected across card acquirer settlement and internal ledger.'],
      auditedBy: 'Simulated Dual-Entry Reconciler (Demo)',
      timestamp: '2026-08-30T20:00:00Z'
    },
    {
      id: 'REC-2026-08-29',
      batchDate: '2026-08-29',
      totalPosVolume: 51200.00,
      totalPosCount: 180,
      totalCardSettled: 34100.00,
      totalCashRecorded: 17100.00,
      totalKazangVasPurchases: 11200.00,
      totalKazangCommission: 336.00,
      calculatedExpectedBalance: 51536.00,
      actualBankFeedBalance: 51516.00,
      discrepancyAmount: 20.00,
      status: 'minor_discrepancy',
      discrepancyDetails: ['R20.00 variance on late Eskom electricity token reversal; automatically rectified in next cycle.'],
      auditedBy: 'Simulated Dual-Entry Reconciler (Demo)',
      timestamp: '2026-08-29T20:00:00Z'
    }
  ];

  private static mockEscrows: FunderEscrowMilestone[] = [
    {
      id: 'ESC-SEFA-2026-001',
      funderName: 'SEFA Township Enterprise Fund',
      applicantBusinessName: 'Sample Bakery & Cafe Business',
      totalFacilityAmount: 250000.00,
      releasedAmount: 100000.00,
      pendingAmount: 150000.00,
      tranches: [
        {
          trancheNumber: 1,
          amount: 100000.00,
          milestoneRequirement: 'CIPC Annual Return + Level 3 Bank Statement Attestation',
          targetScoreRequired: 700,
          status: 'disbursed',
          unlockedAt: '2026-06-15T10:00:00Z',
          verifiedProofDoc: 'DOC-CIPC-BANK-2026.pdf'
        },
        {
          trancheNumber: 2,
          amount: 75000.00,
          milestoneRequirement: 'Continuous POS revenue > R30,000/mo for 60 days + 2 local hires verified',
          targetScoreRequired: 780,
          status: 'unlocked',
          unlockedAt: '2026-08-30T14:22:00Z',
          verifiedProofDoc: 'DOC-POS-PAYROLL-Q3.pdf'
        },
        {
          trancheNumber: 3,
          amount: 75000.00,
          milestoneRequirement: 'Zero SARS compliance flags + Trust Score 800+ achieved',
          targetScoreRequired: 800,
          status: 'in_review'
        }
      ]
    },
    {
      id: 'ESC-IDC-2026-004',
      funderName: 'IDC Township Industrialisation Grant',
      applicantBusinessName: 'Sample Metal & Fabrication Business',
      totalFacilityAmount: 500000.00,
      releasedAmount: 200000.00,
      pendingAmount: 300000.00,
      tranches: [
        {
          trancheNumber: 1,
          amount: 200000.00,
          milestoneRequirement: 'Equipment Procurement Invoices + Supplier Validation Check',
          targetScoreRequired: 720,
          status: 'disbursed',
          unlockedAt: '2026-07-01T09:00:00Z',
          verifiedProofDoc: 'DOC-EQUIP-INV-891.pdf'
        },
        {
          trancheNumber: 2,
          amount: 150000.00,
          milestoneRequirement: 'Installation Site Audit by SMME411 Field Verification Agent',
          targetScoreRequired: 750,
          status: 'unlocked',
          unlockedAt: '2026-08-28T11:15:00Z',
          verifiedProofDoc: 'DOC-FIELD-AUDIT-441.pdf'
        },
        {
          trancheNumber: 3,
          amount: 150000.00,
          milestoneRequirement: 'Productivity metrics audit + Offtaker contracts signed',
          targetScoreRequired: 780,
          status: 'locked'
        }
      ]
    }
  ];

  public static getBatches(): DailyReconciliationBatch[] {
    return [...this.mockBatches];
  }

  public static getEscrows(): FunderEscrowMilestone[] {
    return [...this.mockEscrows];
  }

  public static runInstantEODAudit(merchantId: string = 'biz-soweto-001'): DailyReconciliationBatch {
    const today = new Date().toISOString().split('T')[0];
    const newBatch: DailyReconciliationBatch = {
      id: `REC-${today}-${Math.floor(Math.random() * 900 + 100)}`,
      batchDate: today,
      totalPosVolume: 47650.00,
      totalPosCount: 164,
      totalCardSettled: 31200.00,
      totalCashRecorded: 16450.00,
      totalKazangVasPurchases: 9840.00,
      totalKazangCommission: 295.20,
      calculatedExpectedBalance: 47945.20,
      actualBankFeedBalance: 47945.20,
      discrepancyAmount: 0.00,
      status: 'balanced',
      discrepancyDetails: ['Simulated EOD cycle ran -- no real POS, Lesaka, or bank feed data was fetched.'],
      auditedBy: 'Simulated Dual-Entry Reconciler (Demo)',
      timestamp: new Date().toISOString()
    };

    this.mockBatches.unshift(newBatch);
    return newBatch;
  }

  public static disburseTranche(escrowId: string, trancheNumber: number): { success: boolean; message: string } {
    const escrow = this.mockEscrows.find(e => e.id === escrowId);
    if (!escrow) return { success: false, message: 'Escrow facility not found.' };

    const tranche = escrow.tranches.find(t => t.trancheNumber === trancheNumber);
    if (!tranche) return { success: false, message: 'Tranche not found.' };

    if (tranche.status !== 'unlocked') {
      return { success: false, message: `Tranche is currently ${tranche.status}. Must be unlocked to disburse.` };
    }

    tranche.status = 'disbursed';
    tranche.unlockedAt = new Date().toISOString();
    escrow.releasedAmount += tranche.amount;
    escrow.pendingAmount -= tranche.amount;

    return {
      success: true,
      message: `Simulated release of R${tranche.amount.toLocaleString()} for Tranche #${trancheNumber} to ${escrow.applicantBusinessName} -- no real funds moved.`
    };
  }
}
