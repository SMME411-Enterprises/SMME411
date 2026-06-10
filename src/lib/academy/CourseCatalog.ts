// src/lib/academy/CourseCatalog.ts

export interface Course {
  id: string;
  title: string;
  duration: string;
  modules: number;
  includes: string[];
  certificate: boolean;
  popularity: string;
}

export const courses = {
  // Spaza Shop Track (Primary)
  spaza: [
    {
      id: 's101',
      title: 'Spaza Shop 101: From Setup to Profit',
      duration: '2 hours',
      modules: 6,
      includes: [
        'Premises setup guide',
        'Initial stock checklist',
        'Pricing strategy template',
        'Daily operations checklist'
      ],
      certificate: true,
      popularity: '⭐ 4.9 (2,347 enrolled)'
    },
    {
      id: 's102',
      title: 'Inventory Management for Spaza Shops',
      duration: '1.5 hours',
      modules: 4,
      includes: [
        'Stock turnover calculator',
        'Reorder level template',
        'Supplier comparison sheet',
        'Expiry tracking system'
      ],
      certificate: true,
      popularity: '⭐ 4.8 (1,892 enrolled)'
    },
    {
      id: 's103',
      title: 'Customer Service That Builds Loyalty',
      duration: '1 hour',
      modules: 3,
      includes: [
        'Customer greeting script',
        'Complaint handling template',
        'Loyalty program guide'
      ],
      certificate: true,
      popularity: '⭐ 4.7 (1,456 enrolled)'
    }
  ],
  
  // Small Business Track (Secondary)
  smallBusiness: [
    {
      id: 'b101',
      title: 'Business Registration Masterclass',
      duration: '3 hours',
      modules: 8,
      includes: [
        'CIPC registration guide',
        'Tax clearance walkthrough',
        'B-BBEE certificate guide',
        'POPIA compliance checklist'
      ],
      certificate: true,
      popularity: '⭐ 4.9 (3,124 enrolled)'
    },
    {
      id: 'b102',
      title: 'Financial Management for Small Business',
      duration: '4 hours',
      modules: 10,
      includes: [
        'Bookkeeping template',
        'Cash flow forecast tool',
        'Profit margin calculator',
        'VAT filing guide'
      ],
      certificate: true,
      popularity: '⭐ 4.8 (2,876 enrolled)'
    },
    {
      id: 'b103',
      title: 'Marketing on a Budget',
      duration: '2.5 hours',
      modules: 6,
      includes: [
        'WhatsApp marketing guide',
        'Social media calendar',
        'Local advertising templates',
        'Referral program builder'
      ],
      certificate: true,
      popularity: '⭐ 4.8 (2,543 enrolled)'
    }
  ],
  
  // Both Tracks (Shared)
  shared: [
    {
      id: 'f101',
      title: 'Funding Your Business: Complete Guide',
      duration: '3 hours',
      modules: 8,
      includes: [
        'Funding readiness checklist',
        'Loan application templates',
        'NEF funding guide',
        'Bank loan requirements'
      ],
      certificate: true,
      popularity: '⭐ 4.9 (5,678 enrolled)'
    },
    {
      id: 'c101',
      title: 'POPIA Compliance for Small Businesses',
      duration: '1.5 hours',
      modules: 4,
      includes: [
        'POPIA checklist',
        'Consent form template',
        'Data breach response plan',
        'Privacy policy template'
      ],
      certificate: true,
      popularity: '⭐ 4.7 (3,234 enrolled)'
    },
    {
      id: 'g101',
      title: 'Growth Strategies That Work',
      duration: '2 hours',
      modules: 5,
      includes: [
        'Growth assessment tool',
        'Expansion checklist',
        'Hiring guide',
        'Partnership template'
      ],
      certificate: true,
      popularity: '⭐ 4.8 (4,567 enrolled)'
    }
  ]
};
