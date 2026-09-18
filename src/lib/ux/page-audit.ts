// src/lib/ux/page-audit.ts

export const PAGE_AUDIT = {
  // Every page must answer these three questions
  questions: [
    {
      id: 'location',
      question: 'Where am I?',
      indicators: [
        'Breadcrumbs',
        'Page title',
        'Active navigation item',
        'Contextual heading',
      ],
    },
    {
      id: 'next',
      question: 'What should I do next?',
      indicators: [
        'Primary action button',
        'Call to action',
        'Next step suggestion',
        'Task list',
      ],
    },
    {
      id: 'why',
      question: 'Why does this matter?',
      indicators: [
        'Value proposition',
        'Benefit statement',
        'Explanation of purpose',
        'Success criteria',
      ],
    },
  ],
  
  // Pages to audit
  pages: [
    { path: '/', name: 'Home' },
    { path: '/business', name: 'My Business' },
    { path: '/trust', name: 'Trust' },
    { path: '/funding', name: 'Funding' },
    { path: '/marketplace', name: 'Marketplace' },
    { path: '/community', name: 'Community' },
    { path: '/verify', name: 'Verification' },
    { path: '/passport', name: 'Business Passport' },
    { path: '/certificates', name: 'Certificates' },
  ],
};
