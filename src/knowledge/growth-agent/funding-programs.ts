// src/knowledge/growth-agent/funding-programs.ts
export const fundingPrograms = {
  programs: {
    spaza_shop_fund: {
      name: "SEDA & SEFA Spaza Shop Support Fund (www.spazashopfund.co.za)",
      type: "Grant & Working Capital Voucher",
      min_amount: 10000,
      max_amount: 100000,
      eligibility: {
        min_trust_score: 550,
        min_business_age: 1,
        verification_required: ["Permit or CIPC", "SA Identity", "Ledger/Bank"]
      },
      application_url: "https://www.spazashopfund.co.za",
      deadlines: "Rolling / Active National Support",
      success_rate: 88
    },
    sefa: {
      name: "SEFA - Small Enterprise Finance Agency",
      type: "Loan & Grant Facilities",
      min_amount: 10000,
      max_amount: 500000,
      eligibility: {
        min_trust_score: 650,
        min_business_age: 6,
        verification_required: ["Bank", "Business"]
      },
      application_url: "https://sefa.org.za",
      deadlines: "Rolling",
      success_rate: 65
    },
    seda: {
      name: "SEDA - Small Enterprise Development Agency",
      type: "Technical Assistance & Equipment Support",
      min_amount: 15000,
      max_amount: 350000,
      eligibility: {
        min_trust_score: 600,
        min_business_age: 3,
        verification_required: ["Business Registration", "Identity"]
      },
      application_url: "http://www.seda.org.za",
      deadlines: "Quarterly",
      success_rate: 75
    },
    nef: {
      name: "NEF - National Empowerment Fund",
      type: "Equity",
      min_amount: 50000,
      max_amount: 5000000,
      eligibility: {
        min_trust_score: 700,
        min_business_age: 12,
        verification_required: ["Bank", "Business", "SARS"]
      },
      application_url: "https://nef.co.za",
      deadlines: "Quarterly",
      success_rate: 45
    }
  }
};

export default fundingPrograms;

