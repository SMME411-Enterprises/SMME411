// src/lib/ai/pregenerated-content.ts
// Pre-generated AI Content Library for SMME411 Day-1 Platform Activation

export interface WelcomeMessagePack {
  id: string;
  sector: string;
  title: string;
  message: string;
  actionLabel: string;
  actionTarget: string;
}

export interface OnboardingTip {
  id: string;
  category: 'trust' | 'compliance' | 'finance' | 'growth' | 'marketing';
  title: string;
  tip: string;
  impactPts: number;
  timeToComplete: string;
  actionTarget: string;
}

export interface PlatformFAQ {
  id: string;
  category: string;
  question: string;
  answer: string;
  nextActionLabel?: string;
  nextActionTarget?: string;
}

export interface LaunchCampaignPack {
  id: string;
  name: string;
  tagline: string;
  headline: string;
  whatsappBroadcast: string;
  socialMediaBlurb: string;
  radioScript: string;
  emailNewsletter: string;
  targetAudience: string;
}

export interface WhatsAppBroadcastTemplate {
  id: string;
  title: string;
  triggerEvent: string;
  messageBody: string;
  quickReplyOptions: string[];
  estimatedConversionRate: string;
}

export const PREGENERATED_WELCOME_PACKS: WelcomeMessagePack[] = [
  {
    id: 'welcome-spaza',
    sector: 'Spaza & Retail Grocery',
    title: 'Welcome Soweto & Township Grocery Merchants! 🏪',
    message: 'Welcome to your zero-data digital command hub. As a Spaza merchant, your daily inventory and cash ledger automatically build your Trust Score. Start logging sales on WhatsApp to unlock bulk procurement discounts up to 18% with zero delivery fees.',
    actionLabel: 'Activate Spaza Cash Ledger',
    actionTarget: 'spaza'
  },
  {
    id: 'welcome-services',
    sector: 'Hair Salon & Personal Care',
    title: 'Welcome Township Beauty & Service Entrepreneurs! 💇‍♀️',
    message: 'Your service appointment book and client trust ratings are your strongest collateral. Secure your CIPC tax clearance and official certificate today to attract corporate sponsorship and municipal trading grants.',
    actionLabel: 'Generate Service Certificate',
    actionTarget: 'certificate'
  },
  {
    id: 'welcome-manufacturing',
    sector: 'Local Manufacturing & Textiles',
    title: 'Welcome South African Makers & Artisans! 🧵',
    message: 'Get your products listed on the verified business directory. Municipal buyers and corporate supply chain leads search our directory daily for local BEE Level 1 verified manufacturers.',
    actionLabel: 'List on Business Directory',
    actionTarget: 'directory'
  },
  {
    id: 'welcome-tech',
    sector: 'Digital Services & Innovation',
    title: 'Welcome Tech Innovators & Youth Enterprises! 🚀',
    message: 'Complete your verification and link your commercial bank account. High Trust Scores (>600) qualify you for revolving credit lines and angel investor introductions within 48 hours.',
    actionLabel: 'Check Trust Score Rank',
    actionTarget: 'trust'
  }
];

export const PREGENERATED_ONBOARDING_TIPS: OnboardingTip[] = [
  {
    id: 'tip-1',
    category: 'trust',
    title: 'Instant Trust Score Boost',
    tip: 'Link your business phone number and upload your CIPC document to gain an instant +150 Trust Score points.',
    impactPts: 150,
    timeToComplete: '2 mins',
    actionTarget: 'verification'
  },
  {
    id: 'tip-2',
    category: 'compliance',
    title: 'SARS Tax Clearance Pin',
    tip: 'Having a valid SARS Tax Pin unlocks formal government tenders and enterprise supply chain procurement.',
    impactPts: 100,
    timeToComplete: '3 mins',
    actionTarget: 'compliance'
  },
  {
    id: 'tip-3',
    category: 'finance',
    title: 'Zero-Fee Bank Ledger',
    tip: 'Connect your business bank account to generate automated cash flow statements for instant grant matching.',
    impactPts: 120,
    timeToComplete: '4 mins',
    actionTarget: 'banking'
  },
  {
    id: 'tip-4',
    category: 'marketing',
    title: 'Verified Badge in Directory',
    tip: 'Businesses with verified certificates receive 4.8x more customer inquiries on our public trade directory.',
    impactPts: 80,
    timeToComplete: '1 min',
    actionTarget: 'directory'
  },
  {
    id: 'tip-5',
    category: 'growth',
    title: 'WhatsApp Broadcast Opt-in',
    tip: 'Send daily specials to your neighborhood customers via zero-data WhatsApp templates with 94% open rates.',
    impactPts: 90,
    timeToComplete: '2 mins',
    actionTarget: 'whatsapp'
  }
];

export const PREGENERATED_FAQS: PlatformFAQ[] = [
  {
    id: 'faq-1',
    category: 'Trust Score',
    question: 'How is my SMME Trust Score calculated?',
    answer: 'Your Trust Score (0 - 1000) is dynamically calculated using 4 core pillars: CIPC Registration (15%), Bank Ledger Verification (25%), Compliance & POPIA (30%), and Geographic Zone Captain Validation (30%).',
    nextActionLabel: 'View Trust Score Breakdown',
    nextActionTarget: 'trust'
  },
  {
    id: 'faq-2',
    category: 'Verification & Certificates',
    question: 'How do I download my Official Verification Certificate?',
    answer: 'Once your identity and CIPC/Tax details are verified, click "Get Certified" in the navigation. Your certificate includes a tamper-proof QR code that lenders and buyers can scan instantly.',
    nextActionLabel: 'Get Official Certificate',
    nextActionTarget: 'certificate'
  },
  {
    id: 'faq-3',
    category: 'Directory & Marketplace',
    question: 'How do customers find my business on the directory?',
    answer: 'Verified businesses appear at the top of local ward and provincial searches. You can customize your public profile, showcase products, and accept WhatsApp orders directly.',
    nextActionLabel: 'Manage Directory Listing',
    nextActionTarget: 'directory'
  },
  {
    id: 'faq-4',
    category: 'Funding & Grants',
    question: 'When do I qualify for township micro-grants and loans?',
    answer: 'Businesses with a Trust Score above 500 automatically receive grant matches and low-interest revolving credit offers from our participating funder network.',
    nextActionLabel: 'Explore Funding Opportunities',
    nextActionTarget: 'funding'
  },
  {
    id: 'faq-5',
    category: 'WhatsApp Integration',
    question: 'Can I run my business entirely on WhatsApp without data?',
    answer: 'Yes! Our WhatsApp OS allows you to record daily sales, issue customer receipts, receive broadcast alerts, and manage stock using simple zero-data text commands.',
    nextActionLabel: 'Launch WhatsApp Command Centre',
    nextActionTarget: 'whatsapp'
  }
];

export const PREGENERATED_LAUNCH_CAMPAIGNS: LaunchCampaignPack[] = [
  {
    id: 'camp-1',
    name: 'Township Wholesale Joint Procurement',
    tagline: 'Pool Buying Power, Cut Stock Costs by 18%',
    headline: 'Save Big on Bulk Wholesale Stock in Soweto & Gugulethu!',
    whatsappBroadcast: '🚨 *JOINT WHOLESALE ALERT!* We are pooling orders for Maize Meal (10kg), Cooking Oil (5L), and Sugar (5kg). Current co-op discount: *18% OFF* with FREE local delivery. Reply "*1*" to join the order pool today!',
    socialMediaBlurb: 'Attention local entrepreneurs! Stop paying high transport costs alone. Join the SMME411 bulk procurement pool and save up to 18% on weekly stock. #TownshipEconomy #SMME411 #SupportLocal',
    radioScript: '[VOICE OVER: Energetic local voice] Spaza and shop owners in Soweto and Khayelitsha! Buy wholesale stock together and save 18%. Dial *120*411# on your phone for free zero-data ordering today!',
    emailNewsletter: 'Dear Business Leader,\n\nWe are excited to announce the launch of our Township Wholesale Joint Procurement Pool. By combining orders across 500+ local shops, we have negotiated tier-1 factory prices...',
    targetAudience: 'Spaza Shops, Fast Food Outlets & Tuckshops'
  },
  {
    id: 'camp-2',
    name: 'Verified Enterprise Trust Launch',
    tagline: 'Get Certified, Build Trust, Access Grants',
    headline: 'Unlock R250,000 in Enterprise Grants with Verified Trust Credentials',
    whatsappBroadcast: '🛡️ *GET VERIFIED TODAY!* Complete your 3-minute CIPC & Bank verification on SMME411 to unlock your QR-certified Trust Badge and direct eligibility for township development grants. Reply "*VERIFY*" to start.',
    socialMediaBlurb: 'Building trust is the key to scaling your business in South Africa. Get your verified SMME Certificate with QR proof and showcase your business to corporate buyers. #TrustScore #SMME411',
    radioScript: '[SOUND EFFECT: Success chime] Turn your hard work into formal credentials! Get your business verified on SMME411 and gain instant access to funding and municipal tenders.',
    emailNewsletter: 'Greetings Entrepreneur,\n\nIn today’s competitive market, trust is currency. Our verified business certificates give your company instant credibility with banks, corporates, and government agencies...',
    targetAudience: 'All South African SMMEs & Informal Traders'
  }
];

export const PREGENERATED_WHATSAPP_BROADCASTS: WhatsAppBroadcastTemplate[] = [
  {
    id: 'wa-1',
    title: 'Daily Micro-Ledger Reminder',
    triggerEvent: 'Daily at 17:00 SAST',
    messageBody: '📊 *SMME411 EVENING LEDGER CHECK:* Did you make sales today? Reply with your total cash sales (e.g. "*sales 850*") to keep your Trust Score streak active and earn +10 bonus points!',
    quickReplyOptions: ['sales 500', 'sales 1200', 'sales 2500', 'No sales today'],
    estimatedConversionRate: '78% response rate'
  },
  {
    id: 'wa-2',
    title: 'Grant Opportunity Alert',
    triggerEvent: 'On new grant funding match',
    messageBody: '🎉 *NEW GRANT MATCH!* Your business qualifies for the R50,000 Township Equipment Grant. Your Trust Score (Score) meets all criteria. Reply "*APPLY*" to submit your verified application instantly!',
    quickReplyOptions: ['APPLY NOW', 'View Details', 'Remind Me Later'],
    estimatedConversionRate: '92% conversion'
  },
  {
    id: 'wa-3',
    title: 'Directory Profile Milestone',
    triggerEvent: 'Upon profile verification',
    messageBody: '✨ *CONGRATULATIONS!* Your business is now live on the SMME411 Public Trade Directory with a VERIFIED Trust Badge. Share your profile link with customers to collect ratings.',
    quickReplyOptions: ['View Profile', 'Share on WhatsApp', 'Update Products'],
    estimatedConversionRate: '85% engagement'
  }
];
