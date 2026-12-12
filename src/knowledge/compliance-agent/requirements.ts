// src/knowledge/compliance-agent/requirements.ts
export const complianceRequirements = {
  cipc: {
    annual_return: {
      due: "Within 30 business days of anniversary",
      fee: "R150 - R4,000",
      penalty: "R150 - R4,000 per missed year",
      action: "File annual return"
    },
    beneficial_ownership: {
      due: "With annual return",
      fee: "Included in annual return",
      penalty: "10% of turnover or R1M fine",
      action: "File beneficial ownership declaration"
    }
  },
  sars: {
    emp201: {
      due: "7th of following month",
      fee: "10% of amount due",
      penalty: "10% + interest",
      action: "Submit EMP201"
    },
    vat201: {
      due: "25th of month after period",
      fee: "10% late payment penalty",
      penalty: "Monthly interest",
      action: "Submit VAT201"
    }
  }
};

export default complianceRequirements;
