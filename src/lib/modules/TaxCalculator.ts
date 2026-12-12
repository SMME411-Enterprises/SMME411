/**
 * TaxCalculator.ts
 * Reusable utility class for South African SARS tax calculations & B-BBEE scoring.
 */

export interface SbcTaxResult {
  taxableIncome: number;
  tax: number;
  bracket: string;
  standardCorporateTax: number;
  sbcTaxSavings: number;
  effectiveRate: string;
}

export interface TurnoverTaxResult {
  microTurnover: number;
  tax: number;
  bracketDesc: string;
  effectiveRate: string;
}

export interface VatResult {
  salesInclusive: number;
  expensesInclusive: number;
  outputVat: number;
  inputVat: number;
  vatPayable: number;
  isRefund: boolean;
}

export interface BeeLevelResult {
  turnover: number;
  category: 'EME' | 'QSE' | 'GENERIC';
  blackOwnershipPct: number;
  femaleOwnershipPct: number;
  youthOwnedPct: number;
  beeLevel: string;
  recognitionPct: number;
  statusText: string;
  isAutomaticAffidavit: boolean;
}

export class TaxCalculator {
  /**
   * Calculates SARS Small Business Corporation (SBC) tax based on 2025/2026 brackets
   */
  static calculateSbcTax(taxableIncome: number): SbcTaxResult {
    const income = Math.max(0, taxableIncome);
    let tax = 0;
    let bracket = '0% Exempt (Under R95,750)';

    if (income <= 95750) {
      tax = 0;
      bracket = '0% (Exempt)';
    } else if (income <= 365000) {
      tax = (income - 95750) * 0.07;
      bracket = '7% of taxable income above R95,750';
    } else if (income <= 550000) {
      tax = 18848 + (income - 365000) * 0.21;
      bracket = 'R18,848 + 21% above R365,000';
    } else {
      tax = 57698 + (income - 550000) * 0.27;
      bracket = 'R57,698 + 27% above R550,000';
    }

    const standardCorporateTax = income * 0.27; // Standard 27% PTY Ltd tax rate
    const sbcTaxSavings = Math.max(0, standardCorporateTax - tax);
    const effectiveRate = income > 0 ? ((tax / income) * 100).toFixed(1) : '0';

    return {
      taxableIncome: income,
      tax: Math.round(tax),
      bracket,
      standardCorporateTax: Math.round(standardCorporateTax),
      sbcTaxSavings: Math.round(sbcTaxSavings),
      effectiveRate
    };
  }

  /**
   * Calculates Turnover Tax Scheme for Micro Businesses (Turnover <= R1,000,000)
   */
  static calculateTurnoverTax(microTurnover: number): TurnoverTaxResult {
    const turnover = Math.max(0, microTurnover);
    let tax = 0;
    let bracketDesc = '0% Exempt (R0 - R335,000)';

    if (turnover <= 335000) {
      tax = 0;
      bracketDesc = '0% (Exempt)';
    } else if (turnover <= 500000) {
      tax = (turnover - 335000) * 0.01;
      bracketDesc = '1% of amount above R335,000';
    } else if (turnover <= 750000) {
      tax = 1650 + (turnover - 500000) * 0.02;
      bracketDesc = 'R1,650 + 2% above R500,000';
    } else if (turnover <= 1000000) {
      tax = 6650 + (turnover - 750000) * 0.03;
      bracketDesc = 'R6,650 + 3% above R750,000';
    } else {
      tax = 14150 + (turnover - 1000000) * 0.03; // Over limit fallback
      bracketDesc = 'Exceeds R1m turnover limit (Standard Tax applies)';
    }

    const effectiveRate = turnover > 0 ? ((tax / turnover) * 100).toFixed(1) : '0';

    return {
      microTurnover: turnover,
      tax: Math.round(tax),
      bracketDesc,
      effectiveRate
    };
  }

  /**
   * Calculates 15% ZAR Standard VAT output, input, and net SARS payable/refundable.
   */
  static calculateVat(salesInclusive: number, expensesInclusive: number): VatResult {
    const sales = Math.max(0, salesInclusive);
    const expenses = Math.max(0, expensesInclusive);

    const outputVat = sales * (15 / 115);
    const inputVat = expenses * (15 / 115);
    const vatPayable = outputVat - inputVat;
    const isRefund = vatPayable < 0;

    return {
      salesInclusive: sales,
      expensesInclusive: expenses,
      outputVat: Math.round(outputVat),
      inputVat: Math.round(inputVat),
      vatPayable: Math.round(Math.abs(vatPayable)),
      isRefund
    };
  }

  /**
   * Calculates South African B-BBEE Level & Procurement Recognition for EME / QSE.
   */
  static calculateBeeLevel(
    turnover: number,
    blackOwnershipPct: number,
    femaleOwnershipPct: number,
    youthOwnedPct: number = 0
  ): BeeLevelResult {
    let category: 'EME' | 'QSE' | 'GENERIC' = 'EME';
    if (turnover > 50000000) {
      category = 'GENERIC';
    } else if (turnover > 10000000) {
      category = 'QSE';
    } else {
      category = 'EME';
    }

    let beeLevel = 'Level 4';
    let recognitionPct = 100;
    let statusText = 'Level 4 Contributor (100% Procurement Recognition)';

    if (category === 'EME') {
      if (blackOwnershipPct >= 100) {
        beeLevel = 'Level 1';
        recognitionPct = 135;
        statusText = 'Level 1 Contributor (135% Procurement Recognition - 100% Black Owned)';
      } else if (blackOwnershipPct >= 51) {
        beeLevel = 'Level 2';
        recognitionPct = 125;
        statusText = 'Level 2 Contributor (125% Procurement Recognition - 51%+ Black Owned)';
      } else {
        beeLevel = 'Level 4';
        recognitionPct = 100;
        statusText = 'Level 4 Contributor (100% Procurement Recognition - Exempt Micro Enterprise)';
      }
    } else if (category === 'QSE') {
      if (blackOwnershipPct >= 100) {
        beeLevel = 'Level 1';
        recognitionPct = 135;
        statusText = 'Level 1 Contributor (135% Procurement Recognition - QSE 100% Black Owned)';
      } else if (blackOwnershipPct >= 51) {
        beeLevel = 'Level 2';
        recognitionPct = 125;
        statusText = 'Level 2 Contributor (125% Procurement Recognition - QSE 51%+ Black Owned)';
      } else {
        beeLevel = 'Level 4';
        recognitionPct = 100;
        statusText = 'Level 4 Contributor (100% Procurement Recognition)';
      }
    }

    return {
      turnover,
      category,
      blackOwnershipPct,
      femaleOwnershipPct,
      youthOwnedPct,
      beeLevel,
      recognitionPct,
      statusText,
      isAutomaticAffidavit: category === 'EME' || (category === 'QSE' && blackOwnershipPct >= 51)
    };
  }
}
