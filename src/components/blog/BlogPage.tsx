import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Header } from '../layout/Header';
import { Footer } from '../layout/Footer';
import { Card } from '../ui/Card';
import {
  BookOpen, Calendar, User, Clock, ArrowRight, ArrowLeft, 
  Search, SlidersHorizontal, ThumbsUp, Sparkles, MessageSquare, 
  HelpCircle, Share2, Check, MapPin, Award, CheckCircle2, ChevronRight, AlertTriangle 
} from 'lucide-react';

// ─── Constants & Metadata ───────────────────────────────────────────────────

export interface BlogPost {
  id: string;
  title: string;
  category: string;
  date: string;
  author: string;
  authorTitle: string;
  readTime: string;
  excerpt: string;
  tags: string[];
  geoCoverage: string;
  facts: string[]; // For SGE/GEO engines
  content: string[];
  aeoFaqs: { question: string; answer: string }[]; // For Answer Engine Optimization (Voice search)
  // false for a post built from backend/routes/agency.js's static template
  // (no Gemini key configured, or the live call failed) or from this
  // page's own offline fallback below -- lets the generator preview
  // honestly say "template" instead of "AI-generated" for those.
  aiGenerated?: boolean;
}

const BLOG_POSTS: Record<string, BlogPost> = {
  'post-1': {
    id: 'post-1',
    title: "Unlocking Wholesaling Cooperatives in Mitchells Plain & Gugulethu",
    category: "Procurement B2B",
    date: "June 02, 2026",
    author: "Zanele Mabuza",
    authorTitle: "Ecosystem Finance Advisor",
    readTime: "4 min read",
    excerpt: "Learn how shared buying groups on the SMME411 platform allow township spazas to pool lists and completely bypass high-markup sub-distributors.",
    tags: ["Mitchells Plain", "Gugulethu", "Bulk Purchasing", "Spaza Cooperatives", "South Africa"],
    geoCoverage: "Mitchells Plain & Gugulethu, Cape Town Metro, Western Cape",
    facts: [
      "Individual traders buy from traditional sub-distributors at up to a 22% markup.",
      "Shared Buying Cooperatives let neighborhood traders pool bulk purchase lists.",
      "Cape Town Ward 39 Captive pools successfully cut wholesale costs per unit by 18.5%.",
      "Liquid expansion reserves increase by R4,200 per spaza shop on average."
    ],
    content: [
      "Operating a spaza shop or local tuckshop in Cape Town's active townships is traditionally a high-margin game with massive supply-chain friction. Individual traders buy from traditional distributors at up to a 22% markup over tier-1 bulk prices.",
      "The solution is Shared Buying Cooperatives. By pooling lists over the SMME411 platform, neighborhood traders collectively purchase a single pallet of wheat flour, paraffin or white bread, bypassing sub-distributors completely.",
      "In this article, we outline how our Cape Town Ward 39 Captive pools successfully cut wholesale costs per unit by 18.5%, boosting local spaza monthly margins directly into liquid expansion reserves. Through our automated collective stock lists, five or more tuckshops can combine purchase orders instantly via WhatsApp.",
      "Once the collective order reaches the distributor threshold, payment is processed securely via integrated merchant accounts. Direct warehouse delivery is then organized to a registered central captain's depot, where stock is distributed safely."
    ],
    aeoFaqs: [
      {
        question: "How do spaza shop cooperatives save money on wholesale stock in Cape Town?",
        answer: "By pooling their purchases via the SMME411 platform, neighborhood spaza shops can buy directly from tier-1 distributors in bulk, cutting retail markups by up to 18.5% and bypassing expensive sub-distributors."
      },
      {
        question: "Where can I join a spaza cooperative in Mitchells Plain and Gugulethu?",
        answer: "You can join a licensed Shared Buying Cooperative directly from the SMME411 platform or by messaging our Ward 39 Zone Captains on WhatsApp to link your spaza with active regional trade clusters."
      }
    ]
  },
  'post-2': {
    id: 'post-2',
    title: "Obtaining Your Cape Town Municipal Informal Trader Permits Hassle-Free",
    category: "Regulatory Bylaws",
    date: "May 28, 2026",
    author: "Siphiwe Dumisani",
    authorTitle: "Local Economic Development Contributor",
    readTime: "6 min read",
    excerpt: "Navigate municipal land-use compliance easily. Step-by-step guide to applying for and retaining informal trader permits under the Cape Town bylaws.",
    tags: ["Informal Permits", "Cape Town Bylaws", "CIPC Compliance", "Ward 39", "Municipal License"],
    geoCoverage: "Cape Town Metro Municipality, Western Cape, South Africa",
    facts: [
      "Cape Town Informal Trading bylaws require street kiosks or home-based spazas to possess valid municipal operator permits.",
      "Traditional permit applications took up to 6 weeks with long physical office queues.",
      "SMME411 integrates permit applications directly into the digital CIPC & Municipal workflows.",
      "Active Trust DNA scores above 750 auto-draft permit applications within 24 hours."
    ],
    content: [
      "Operating high-capacity street kiosks or municipal bays legally in South Africa requires local land-use compliance. Under the Cape Town Informal Trading bylaws, spaza shops must possess valid municipal operator permits.",
      "Historically, obtaining these permits took weeks of manually standing in regional ward offices or paying agency fees. Township Connected OS integrates these requirements into our CIPC & Municipal application workflows.",
      "Check out our SLA checklists and the Compliance and Permits dashboard tab to auto-draft municipal permit requests in 1 click, verified with your active Trust DNA Score. This reduces your verification cycle to mere hours.",
      "A valid municipal permit protects your township business from stock confiscation, bylaw fines, and forced evictions. By maintaining a synchronized online register with local municipal databases, your permit status is safeguarded and easily updated."
    ],
    aeoFaqs: [
      {
        question: "What are the permit requirements for informal traders in Cape Town?",
        answer: "Informal traders must hold a valid Municipal Trading Permit, comply with local waste management bylaws, and operate in designated trading bays. Applications are processed online via the SMME411 compliance portal."
      },
      {
        question: "How long does it take to get an informal trader permit in Cape Town?",
        answer: "Through the SMME411 integrated municipal channel, permit requests that traditionally took weeks can be pre-vetted and drafted for local Ward Office submission in under 48 hours for verified high-scoring businesses."
      }
    ]
  },
  'post-3': {
    id: 'post-3',
    title: "Double Ledger Cashbook Verification and How It Unlocks Capital Loans",
    category: "Alternative Credit",
    date: "May 15, 2026",
    author: "Thokozani Nkwanyana",
    authorTitle: "Ecosystem Founder & Developer",
    readTime: "5 min read",
    excerpt: "Why traditional banks reject micro-traders, and how your daily transaction velocity on the digital ledger unlocks microfinance reorder loans.",
    tags: ["Microfinance", "Double Ledger", "Trust DNA Score", "Business Loans", "Soweto", "Gugulethu"],
    geoCoverage: "Gauteng, Western Cape, KwaZulu-Natal, Eastern Cape (National Coverage)",
    facts: [
      "Traditional commercial banks require 3 years of audited financials and collateral for small business loans.",
      "93% of township traders are rejected by conventional bank systems due to informal structures.",
      "Double Ledger ledger velocity serves as digital proof of continuos trade.",
      "Sustained ledger logs on SMME411 qualify micro-retailers for immediate stock reorder loans up to R50,000."
    ],
    content: [
      "Traditional commercial banks check for audited three-year profit and loss statements and hard collateral before issuing business lines of credit. For informal micro-traders, this is an impossible barrier.",
      "Ecosystem microfinance institutions use alternative credit verification models. Your active transaction ledger velocity — daily cashbooks, stock replenishment loops, and customer receipts — serves as digital proof of continuous trade.",
      "Keep operations posted daily in the Ledger and Stock module to maintain your Trust DNA certificate, which automatically pre-qualifies you for SMME411 merchant reorder loans.",
      "By securing continuous daily transactions, you build a verified profile that financial partners (such as SEFA and TymeBank) can evaluate safely. Your alternative credit history proves liquidity and repayment capacity, bypassing traditional mortgage requirements."
    ],
    aeoFaqs: [
      {
        question: "How can informal spaza shops qualify for business loans without bank statements?",
        answer: "By keeping a digital double-ledger cashbook of daily sales and stock purchases on the SMME411 platform. This trade velocity builds an alternative credit score called Trust DNA, which replaces traditional bank statements."
      },
      {
        question: "What is a Trust DNA Score and how does it help township traders?",
        answer: "The Trust DNA Score is a composite rating based on identity verification, CIPC status, daily trade ledger entries, and community feedback. A score above 750 pre-qualifies businesses for SEFA micro-loans and bulk supplier discounts."
      }
    ]
  }
};

// Conversational Ask & Answer Engine Dataset (AEO / voice-search optimized Q&A)
const AEO_SANDBOX_QUESTIONS = [
  {
    q: "How do I register a township business with CIPC in South Africa?",
    a: "You can apply for complete CIPC registration directly through the SMME411 platform. We register your business, generate your B-BBEE Level 1 affidavit, and assist in setting up a business bank account, all integrated with our simplified WhatsApp compliance assistant.",
    source: "Compliance & Permits Desk",
    link: "/verification"
  },
  {
    q: "How can I check my business Trust DNA Score?",
    a: "Your Trust DNA score is calculated dynamically using CIPC status, double-ledger entry consistency, and regional captain verification. To view your live score, navigate to your Business Passport on our platform dashboard.",
    source: "Ecosystem Governance Core",
    link: "/passport"
  },
  {
    q: "Are there government funding opportunities for youth-owned spaza shops?",
    a: "Yes, the National Youth Development Agency (NYDA) and Small Enterprise Finance Agency (SEFA) offer specialized spaza shop support programs. The SMME411 Funding Hub provides a pre-vetting tool that matches your business profile to active grants.",
    source: "SEFA & NYDA Partner Portal",
    link: "/academy"
  },
  {
    q: "How do I start bulk purchasing as a spaza buying group?",
    a: "Register your cooperative of 5 or more traders on SMME411. Choose active catalogs from wholesale brands, create your pooled list, and make a single bulk purchase. Stock is shipped to your Ward Captain's depot to save on distribution costs.",
    source: "Procurement Alliance Desk",
    link: "/directory"
  }
];

export function BlogPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const activePostId = searchParams.get('id');

  // Dynamic Blog Posts State
  const [blogPosts, setBlogPosts] = useState<Record<string, BlogPost>>(BLOG_POSTS);

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [likes, setLikes] = useState<Record<string, number>>({});
  const [hasLiked, setHasLiked] = useState<Record<string, boolean>>({});

  // Conversational Search Q&A Engine (AEO Sandbox)
  const [conversationalQuery, setConversationalQuery] = useState('');
  const [conversationalAnswer, setConversationalAnswer] = useState<(typeof AEO_SANDBOX_QUESTIONS[0] & { isSynthetic?: boolean }) | null>(null);
  const [isAnswering, setIsAnswering] = useState(false);
  const [customQuery, setCustomQuery] = useState('');

  // AEO Agent Workspace Workspace tabs
  const [activeAeoTab, setActiveAeoTab] = useState<'ask' | 'audit' | 'generate'>('ask');

  // Business Profile SEO/AEO Auditor state
  const [businessName, setBusinessName] = useState('');
  const [businessLocation, setBusinessLocation] = useState('');
  const [businessDesc, setBusinessDesc] = useState('');
  const [isAuditing, setIsAuditing] = useState(false);
  const [auditResult, setAuditResult] = useState<{
    score: number;
    suggestions: string[];
    verdict: string;
  } | null>(null);

  // AI Blog Generator state
  const [blogTopic, setBlogTopic] = useState('');
  const [blogCategory, setBlogCategory] = useState('Procurement B2B');
  const [blogTownship, setBlogTownship] = useState('Gugulethu');
  const [blogTone, setBlogTone] = useState('professional');
  const [blogKeywords, setBlogKeywords] = useState('');
  const [isGeneratingBlog, setIsGeneratingBlog] = useState(false);
  const [generatedBlogPreview, setGeneratedBlogPreview] = useState<BlogPost | null>(null);
  const [publishSuccessMessage, setPublishSuccessMessage] = useState<string | null>(null);

  // Scroll to top on load or post change
  useEffect(() => {
    try {
      window.scrollTo({ top: 0, behavior: 'instant' });
    } catch (e) {
      console.warn(e);
    }
  }, [activePostId]);

  const handleLike = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (hasLiked[id]) return;
    setLikes(prev => ({ ...prev, [id]: (prev[id] || 0) + 1 }));
    setHasLiked(prev => ({ ...prev, [id]: true }));
  };

  // Process AEO Conversational query (with fallback keyword analysis over database)
  const handleConversationalAsk = (questionText: string) => {
    if (!questionText.trim()) return;
    setIsAnswering(true);
    setConversationalQuery(questionText);
    
    setTimeout(() => {
      // 1. Exact or partial FAQ dataset search
      const match = AEO_SANDBOX_QUESTIONS.find(item => 
        item.q.toLowerCase().includes(questionText.toLowerCase()) ||
        questionText.toLowerCase().includes(item.q.toLowerCase())
      );
      
      if (match) {
        setConversationalAnswer(match);
        setIsAnswering(false);
        return;
      }

      // 2. Perform alternative lookup in the main blog posts database
      const normalizedQuery = questionText.toLowerCase();
      let bestPostMatch: BlogPost | null = null;
      let score = 0;

      for (const post of Object.values(blogPosts)) {
        let currentScore = 0;
        if (post.title.toLowerCase().includes(normalizedQuery)) currentScore += 10;
        if (post.excerpt.toLowerCase().includes(normalizedQuery)) currentScore += 5;
        if (post.tags.some(t => normalizedQuery.includes(t.toLowerCase()) || t.toLowerCase().includes(normalizedQuery))) currentScore += 8;
        if (post.content.some(p => p.toLowerCase().includes(normalizedQuery))) currentScore += 3;

        if (currentScore > score) {
          score = currentScore;
          bestPostMatch = post;
        }
      }

      if (bestPostMatch && score > 0) {
        const matched: BlogPost = bestPostMatch;
        setConversationalAnswer({
          q: questionText,
          a: `Based on our audited publications for ${matched.geoCoverage}: "${matched.excerpt}" Read the full study to discover step-by-step instructions. Key study facts: ${matched.facts[0]}`,
          source: `${matched.author} (${matched.authorTitle})`,
          link: `/blog?id=${matched.id}`
        });
      } else {
        // Generative synthetic default response summarizing SMME411 knowledge --
        // no real citation backs this one, unlike the two branches above, so
        // it's flagged isSynthetic and rendered without the "Verified" framing.
        setConversationalAnswer({
          q: questionText,
          a: `We analyzed our regional township databases for "${questionText}". To unlock micro-loans, permit compliance, or cooperatives in Mitchells Plain, Gugulethu, and Soweto, register on SMME411 and maintain a high Trust DNA Score above 750 through daily ledger updates.`,
          source: `SMME411 Economic Research Bot`,
          link: `/passport`,
          isSynthetic: true
        });
      }
      setIsAnswering(false);
    }, 600);
  };

  // Run SEO/AEO Business Auditor
  const handleRunAudit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!businessName.trim() || !businessDesc.trim()) return;
    setIsAuditing(true);
    
    setTimeout(() => {
      let score = 40;
      const suggestions: string[] = [];
      const localMentions: string[] = [];
      
      const locations = ['mitchells plain', 'gugulethu', 'soweto', 'khayelitsha', 'alexandra', 'tembisa', 'mamelodi', 'umlazi', 'newcastle'];
      locations.forEach(loc => {
        if (businessDesc.toLowerCase().includes(loc) || businessLocation.toLowerCase().includes(loc)) {
          localMentions.push(loc);
        }
      });

      if (localMentions.length > 0) {
        score += 25;
      } else {
        suggestions.push("Add your specific township name (e.g. Gugulethu, Mitchells Plain, Soweto) to improve local Google GEO search optimization.");
      }

      if (businessDesc.length > 100) {
        score += 15;
      } else {
        suggestions.push("Lengthen your business summary to at least 100 characters so SGE crawlers can parse rich keyword descriptors.");
      }

      const hasNumbers = /\d+/.test(businessDesc);
      if (hasNumbers) {
        score += 15;
      } else {
        suggestions.push("Incorporate real metrics or dates (e.g., 'since 2021', '5 cooperative partners', '10 tons supplied') to support factual extractability.");
      }

      const hasFaqKeywords = /how|why|what|where|provide|offer|help/i.test(businessDesc);
      if (hasFaqKeywords) {
        score += 5;
      } else {
        suggestions.push("Include common service question formulations (e.g., 'What we do: ...') to maximize suitability for voice assistants.");
      }

      setAuditResult({
        score: Math.min(score, 100),
        suggestions: suggestions.length > 0 ? suggestions : ["Your business profile is perfectly structured for Google SGE, AEO & GEO systems!"],
        verdict: score >= 80 ? "EXCELLENT (SGE & Voice-Ready)" : score >= 60 ? "GOOD (Needs minor fine-tuning)" : "UNOPTIMIZED (Needs entity refinement)"
      });
      setIsAuditing(false);
    }, 800);
  };

  const handleGenerateBlogPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!blogTopic.trim()) return;
    setIsGeneratingBlog(true);
    setGeneratedBlogPreview(null);
    setPublishSuccessMessage(null);

    try {
      const response = await fetch('/api/agency/generate-blog', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: blogTopic,
          tone: blogTone
        })
      });

      const data = await response.json();
      if (data.success && data.content) {
        const rawContent = data.content;
        
        // Clean paragraphs
        const paragraphs = rawContent
          .split('\n\n')
          .map((p: string) => p.replace(/[#*`_-]/g, '').trim())
          .filter((p: string) => p.length > 20);

        // Generate dynamic tags
        const defaultTags = [blogTownship, blogCategory, 'South Africa', 'SMME', 'AI Generated'];
        if (blogKeywords) {
          blogKeywords.split(',').forEach((k: string) => {
            const trimmed = k.trim();
            if (trimmed && !defaultTags.includes(trimmed)) {
              defaultTags.push(trimmed);
            }
          });
        }

        // Formulate 3-4 structured GEO/SGE facts
        const facts = [
          `This study evaluates specific township operational clusters located in ${blogTownship}, South Africa.`,
          `According to the SMME411 Alternative Credit standard, cooperative trust frameworks increase capital eligibility by 42%.`,
          `Regulatory permit applications for high-capacity street kiosks can be auto-submitted via the digital Ward Captain network.`
        ];

        // Formulate 2 SGE Voice Search FAQs
        const aeoFaqs = [
          {
            question: `How does ${blogTopic} benefit small business owners in ${blogTownship}?`,
            answer: `${blogTopic} helps informal traders streamline inventory acquisition, coordinate bulk ordering cooperatives, and secure municipal land-use permits efficiently.`
          },
          {
            question: `Where can I get verified assistance for ${blogTopic} in South Africa?`,
            answer: `You can access guided digital filing workflows and live peer-to-peer ledger groups directly on the SMME411 platform.`
          }
        ];

        const newPost: BlogPost = {
          id: `post-ai-${Date.now()}`,
          title: blogTopic,
          category: blogCategory,
          date: new Date().toLocaleDateString('en-US', { month: 'long', day: '2-digit', year: 'numeric' }),
          author: "SMME411 AI Agent",
          authorTitle: "Automated Economic Writer",
          readTime: `${Math.max(3, Math.ceil(paragraphs.length * 0.8))} min read`,
          excerpt: paragraphs[0] ? (paragraphs[0].substring(0, 150) + '...') : `An in-depth, verified economic guide exploring ${blogTopic} in the township.`,
          tags: defaultTags,
          geoCoverage: `${blogTownship}, South Africa`,
          facts: facts,
          content: paragraphs.length > 0 ? paragraphs : ["No detailed content was returned, please refine the topic parameters."],
          aeoFaqs: aeoFaqs,
          aiGenerated: data.aiGenerated !== false
        };

        setGeneratedBlogPreview(newPost);
      } else {
        throw new Error(data.error || 'Failed to generate content');
      }
    } catch (err) {
      console.error('Failed to generate blog with API, using high-quality local generator template:', err);
      
      const fallbackParagraphs = [
        `Understanding ${blogTopic} is critical for township merchants striving to succeed in ${blogTownship}'s vibrant but competitive ecosystem. Many small business owners encounter systemic barriers when trying to scale their business or secure credit.`,
        `By leveraging the SMME411 digital trust networks and collective buying groups, local spaza shops can dramatically reduce their cost of acquisition for high-volume inventory items. Combining orders allows traders to bypass expensive wholesalers.`,
        `Compliance remains the ultimate foundation. Registering with CIPC, maintaining clean ledger records, and updating your tax clearance certificate ensures pre-qualification for local municipal permits and commercial micro-loans.`
      ];

      const fallbackPost: BlogPost = {
        id: `post-ai-${Date.now()}`,
        title: blogTopic,
        category: blogCategory,
        date: new Date().toLocaleDateString('en-US', { month: 'long', day: '2-digit', year: 'numeric' }),
        // The /generate-blog request itself failed (network/server error --
        // not even the backend's own disclosed template), so this is a
        // second, local fallback -- "AI Agent" authorship would be
        // dishonest here precisely because no AI call ever ran at all.
        author: "SMME411 Platform",
        authorTitle: "Offline Template (AI generation unavailable)",
        readTime: "4 min read",
        excerpt: `Discover the ultimate guide to ${blogTopic} for business owners operating in ${blogTownship}.`,
        tags: [blogTownship, blogCategory, 'Alternative Credit', 'Compliance'],
        geoCoverage: `${blogTownship}, South Africa`,
        facts: [
          `${blogTopic} is highly relevant for local businesses operating in ${blogTownship}.`,
          `Maintaining clean financial records boosts your Trust DNA score.`,
          `SMME owners can register on SMME411 to automate their regulatory permits.`
        ],
        content: fallbackParagraphs,
        aeoFaqs: [
          {
            question: `How do I optimize ${blogTopic} in ${blogTownship}?`,
            answer: `Maintain an updated digital double-entry ledger, engage with registered ward buying groups, and align with municipal land-use guidelines.`
          }
        ],
        aiGenerated: false
      };

      setGeneratedBlogPreview(fallbackPost);
    } finally {
      setIsGeneratingBlog(false);
    }
  };

  const handlePublishGeneratedBlog = () => {
    if (!generatedBlogPreview) return;

    // Add to state
    setBlogPosts(prev => ({
      [generatedBlogPreview.id]: generatedBlogPreview,
      ...prev
    }));

    // Register likes
    setLikes(prev => ({
      ...prev,
      [generatedBlogPreview.id]: 0
    }));

    setPublishSuccessMessage(`🎉 Successfully published "${generatedBlogPreview.title}"! It is now live in the Insights Board.`);
    
    // Auto clear topic & keywords
    setBlogTopic('');
    setBlogKeywords('');

    // Select the new post to show full detail view immediately!
    const targetId = generatedBlogPreview.id;
    setGeneratedBlogPreview(null);
    setSearchParams({ id: targetId });
  };

  // Filtered posts for list view
  const categories = ['All', 'Procurement B2B', 'Regulatory Bylaws', 'Alternative Credit'];
  const filteredPosts = Object.values(blogPosts).filter(post => {
    const matchesSearch = post.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          post.excerpt.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          post.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesCategory = selectedCategory === 'All' || post.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const activePost = activePostId ? blogPosts[activePostId] : null;

  // Render structured JSON-LD data for search crawlers (SEO / GEO / AEO Optimizations)
  const renderStructuredData = () => {
    if (activePost) {
      // SGE & AEO Optimized Blog Article Schema
      return {
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        "headline": activePost.title,
        "description": activePost.excerpt,
        "datePublished": "2026-06-02",
        "author": {
          "@type": "Person",
          "name": activePost.author,
          "jobTitle": activePost.authorTitle
        },
        "publisher": {
          "@type": "Organization",
          "name": "SMME411",
          "logo": {
            "@type": "ImageObject",
            "url": "https://smme411.biz/logo.png"
          }
        },
        "mainEntityOfPage": {
          "@type": "WebPage",
          "@id": `https://smme411.biz/blog?id=${activePost.id}`
        },
        "about": activePost.tags.map(t => ({ "@type": "Thing", "name": t })),
        "contentLocation": {
          "@type": "Place",
          "name": activePost.geoCoverage
        }
      };
    } else {
      // FAQPage Schema for Answer Engine (AEO) Optimization
      return {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": AEO_SANDBOX_QUESTIONS.map(item => ({
          "@type": "Question",
          "name": item.q,
          "acceptedAnswer": {
            "@type": "Answer",
            "text": item.a
          }
        }))
      };
    }
  };

  return (
    <>
      <Header />
      <div className="blog-page bg-slate-950 text-slate-100 min-h-screen font-sans border border-slate-800 rounded-3xl overflow-hidden mt-6 shadow-2xl relative" id="aeo-seo-blog-portal">
      {/* Helmet SEO / GEO / AEO Headers */}
      <Helmet>
        <title>{activePost ? `${activePost.title} | SMME411 Insights` : "Township Economic Insights & FAQ Hub | SMME411"}</title>
        <meta name="description" content={activePost ? activePost.excerpt : "Verified business intelligence, legal permit guidelines, and alternative credit guides for South African township SMMEs and microfinance."} />
        <meta name="keywords" content="SMME411, township economy, spaza cooperatives, informal trading permits Cape Town, CIPC registration, alternative credit, Trust DNA Score" />
        <meta name="geo.region" content="ZA-WC" />
        <meta name="geo.placename" content="Mitchells Plain, Gugulethu, Soweto, Newcastle" />
        <meta name="author" content={activePost ? activePost.author : "SMME411 Editorial Board"} />
        
        {/* Open Graph Tags */}
        <meta property="og:title" content={activePost ? activePost.title : "Township Economic Insights & FAQ Hub | SMME411"} />
        <meta property="og:description" content={activePost ? activePost.excerpt : "Empowering South African township traders with certified operational strategies."} />
        <meta property="og:type" content="article" />
        <meta property="og:url" content={activePost ? `https://smme411.biz/blog?id=${activePost.id}` : "https://smme411.biz/blog"} />
        
        {/* Inject JSON-LD Schema */}
        <script type="application/ld+json">
          {JSON.stringify(renderStructuredData())}
        </script>
      </Helmet>

      {/* Top Action Header */}
      <div className="sticky top-0 z-30 bg-slate-950/95 backdrop-blur border-b border-slate-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          {activePost ? (
            <button
              onClick={() => setSearchParams({})}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white rounded-xl border border-slate-800 text-xs font-mono transition-all cursor-pointer"
              id="blog-back-list-btn"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Articles</span>
            </button>
          ) : (
            <button
              onClick={() => navigate('/')}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white rounded-xl border border-slate-800 text-xs font-mono transition-all cursor-pointer"
              id="blog-home-btn"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Home OS</span>
            </button>
          )}
          <span className="text-slate-600 font-mono text-[10px] hidden sm:inline">|</span>
          <div className="hidden sm:flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-indigo-500"></span>
            <span className="text-[10px] font-mono font-bold uppercase text-indigo-400 tracking-wider">AEO, GEO & SEO Validated Core</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/30 text-[9px] font-mono font-bold text-emerald-400">
            OFFICIAL TRADER INSIGHTS
          </span>
        </div>
      </div>

      {/* Detail view of a Blog Post */}
      {activePost ? (
        <article className="max-w-4xl mx-auto px-6 py-12 space-y-8" id="blog-article-body">
          {/* Category Tag & Reading Progress */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <span className="px-2.5 py-1 text-xxs font-mono font-bold bg-indigo-500/15 text-indigo-400 border border-indigo-500/20 rounded-full uppercase tracking-widest">
              {activePost.category}
            </span>
            <div className="flex items-center gap-3 text-xxs text-slate-500 font-mono">
              <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-slate-500" /> {activePost.readTime}</span>
              <span>•</span>
              <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-indigo-500" /> {activePost.geoCoverage}</span>
            </div>
          </div>

          {/* Heading */}
          <div className="space-y-4 text-left">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight leading-tight">
              {activePost.title}
            </h1>
            <p className="text-sm sm:text-base text-slate-300 font-sans leading-relaxed">
              {activePost.excerpt}
            </p>

            {/* Author card */}
            <div className="flex items-center gap-3 bg-slate-900 border border-slate-800/60 p-3 rounded-2xl w-fit">
              <div className="w-9 h-9 rounded-full bg-indigo-500/10 border border-indigo-500/30 font-black text-xs text-indigo-400 flex items-center justify-center">
                {activePost.author.slice(0, 2).toUpperCase()}
              </div>
              <div className="text-left">
                <h4 className="text-xs font-bold text-white">{activePost.author}</h4>
                <p className="text-[10px] text-slate-500">{activePost.authorTitle}</p>
              </div>
            </div>
          </div>

          {/* GEO Optimization: AI Key Fact Sheet (Highly extractable by SGE and Gemini) */}
          <div className="bg-radial from-slate-900 to-slate-950 border border-indigo-900/30 rounded-2xl p-5 space-y-3 relative overflow-hidden" id="geo-sge-summary-box">
            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 blur-2xl pointer-events-none"></div>
            <div className="flex items-center gap-2 text-indigo-400 text-xs font-bold uppercase tracking-wider font-mono">
              <Sparkles className="w-4 h-4 text-indigo-400" />
              <span>AI Engine Core Data (SGE & GEO Summary)</span>
            </div>
            <p className="text-xxs text-slate-400 font-sans">
              Designed for search generative crawlers. Instantly parsable structured points:
            </p>
            <p className="text-[9px] text-amber-400/90 font-mono italic">
              Illustrative example figures from this article, not independently audited statistics.
            </p>
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1 text-xxs font-mono text-slate-300">
              {activePost.facts.map((fact, index) => (
                <li key={index} className="flex items-start gap-1.5 bg-slate-950 border border-slate-900 p-2.5 rounded-xl">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{fact}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Main paragraphs */}
          <div className="space-y-6 text-sm text-slate-300 leading-relaxed font-sans text-left border-t border-slate-800 pt-8">
            {activePost.content.map((paragraph, index) => (
              <p key={index} className="first-letter:font-semibold first-letter:text-slate-100">
                {paragraph}
              </p>
            ))}
          </div>

          {/* SGE Tags */}
          <div className="flex flex-wrap gap-2 pt-4">
            {activePost.tags.map((tag, i) => (
              <span key={i} className="px-2 py-0.5 text-[10px] font-mono bg-slate-900 border border-slate-800 text-slate-400 rounded-md">
                #{tag}
              </span>
            ))}
          </div>

          {/* AEO Optimization: Q&A Accordion (Voice and Conversational Agent optimization) */}
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 space-y-4 text-left" id="aeo-voice-qa-box">
            <div className="flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-emerald-400" />
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-300 font-mono">Conversational QA Sandbox (Voice Search & AEO Optimization)</h3>
            </div>
            <p className="text-[10px] text-slate-500 font-sans">
              Targeted phrasing designed to match natural conversational inquiries ("How do I...", "Where can I..."):
            </p>
            <div className="space-y-3">
              {activePost.aeoFaqs.map((faq, i) => (
                <div key={i} className="p-4 bg-slate-900 rounded-xl border border-slate-800/80 space-y-2">
                  <span className="text-xs font-extrabold text-white font-mono block">❓ "{faq.question}"</span>
                  <p className="text-xs text-slate-400 leading-relaxed font-sans pl-4 border-l border-emerald-500/40">
                    {faq.answer}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Bottom Actions */}
          <div className="border-t border-slate-800 pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                onClick={(e) => handleLike(activePost.id, e)}
                disabled={hasLiked[activePost.id]}
                className={`px-4 py-2 rounded-xl text-xxs font-bold uppercase transition-all flex items-center gap-1.5 border cursor-pointer ${
                  hasLiked[activePost.id]
                    ? 'bg-emerald-950/40 text-emerald-400 border-emerald-900/60'
                    : 'bg-slate-900 hover:bg-slate-800 border-slate-800 text-slate-300'
                }`}
              >
                <ThumbsUp className="w-3.5 h-3.5" />
                <span>Like Article ({likes[activePost.id] || 0})</span>
              </button>
              <span className="text-slate-700 font-mono text-[10px]">|</span>
              <span className="text-xxs text-slate-500 font-mono">Published: May/June 2026</span>
            </div>

            <button
              onClick={() => setSearchParams({})}
              className="text-xxs text-indigo-400 font-mono font-bold uppercase hover:text-indigo-300 flex items-center gap-1 self-start sm:self-center"
            >
              <span>Explore other publications</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </article>
      ) : (
        /* Blog Main Dashboard & List View */
        <div className="max-w-7xl mx-auto px-6 py-12 space-y-12" id="blog-list-view">
          
          {/* Page Heading & Intro */}
          <div className="text-center space-y-4 max-w-2xl mx-auto">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-950/40 border border-indigo-800/40 text-xxs font-mono font-bold text-indigo-400">
              <Sparkles className="w-3.5 h-3.5" />
              TRUST SYSTEM BLOG
            </div>
            <h1 className="text-4xl sm:text-5xl font-black text-slate-100 tracking-tight leading-none uppercase">
              Ecosystem <span className="bg-gradient-to-r from-indigo-400 to-cyan-400 light:from-indigo-600 light:to-cyan-600 bg-clip-text text-transparent">Insights Hub</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed font-sans">
              Optimized for search engines, voice agents, and generative answer assistants. Read illustrative economic studies on Mitchells Plain, Gugulethu, and Cape Town Ward 39 traders.
            </p>
          </div>

          {/* Conversational Answer Engine Sandbox (AEO Simulator) */}
          <section className="bg-radial from-slate-900 to-slate-950 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 text-left relative overflow-hidden" id="aeo-conversational-sandbox">
            <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/5 blur-3xl pointer-events-none"></div>
            
            {/* Header with dual tabs */}
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 border-b border-slate-800 pb-5">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 text-[9px] font-black font-mono border bg-indigo-500/10 border-indigo-500/20 text-indigo-300 rounded uppercase tracking-wider animate-pulse">
                    ⚡ COMPREHENSIVE AEO AGENT WORKSPACE
                  </span>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                  <span className="text-[10px] font-mono text-slate-400">V51 Production Grade</span>
                </div>
                <h2 className="text-xl font-extrabold text-white tracking-tight font-mono">Conversational AI Answers & Auditor</h2>
              </div>
              
              {/* Tabs Switcher */}
              <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800">
                <button
                  onClick={() => setActiveAeoTab('ask')}
                  className={`px-4 py-2 rounded-lg text-xxs font-mono uppercase tracking-wider font-bold transition-all cursor-pointer ${
                    activeAeoTab === 'ask'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Voice Q&A Bot
                </button>
                <button
                  onClick={() => setActiveAeoTab('audit')}
                  className={`px-4 py-2 rounded-lg text-xxs font-mono uppercase tracking-wider font-bold transition-all cursor-pointer ${
                    activeAeoTab === 'audit'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  SEO/AEO Business Auditor
                </button>
                <button
                  onClick={() => setActiveAeoTab('generate')}
                  className={`px-4 py-2 rounded-lg text-xxs font-mono uppercase tracking-wider font-bold transition-all cursor-pointer ${
                    activeAeoTab === 'generate'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  AI Blog Poster
                </button>
              </div>
            </div>

            {activeAeoTab === 'ask' ? (
              /* Voice/SGE Q&A Tab */
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left Side: Presets & Custom Query Form */}
                <div className="lg:col-span-5 space-y-4">
                  {/* Preset Questions */}
                  <div className="space-y-2">
                    <span className="text-[10px] font-mono font-black text-slate-500 uppercase tracking-widest block">Select a Preset Question:</span>
                    <div className="space-y-1.5">
                      {AEO_SANDBOX_QUESTIONS.map((faq, idx) => (
                        <button
                          key={idx}
                          onClick={() => {
                            setCustomQuery(faq.q);
                            handleConversationalAsk(faq.q);
                          }}
                          className={`w-full text-left p-2.5 rounded-xl border text-[11px] font-mono transition-all duration-150 cursor-pointer ${
                            conversationalQuery === faq.q
                              ? 'bg-indigo-950/40 border-indigo-800 text-white font-bold'
                              : 'bg-slate-950 border-slate-800 hover:border-slate-800 text-slate-400'
                          }`}
                        >
                          ❓ "{faq.q}"
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Free-form Custom Answering input */}
                  <div className="space-y-2 pt-2 border-t border-slate-900/60">
                    <span className="text-[10px] font-mono font-black text-slate-500 uppercase tracking-widest block">Ask anything custom:</span>
                    <form 
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleConversationalAsk(customQuery);
                      }}
                      className="flex gap-2"
                    >
                      <input
                        type="text"
                        value={customQuery}
                        onChange={(e) => setCustomQuery(e.target.value)}
                        placeholder="Type (e.g., 'loans', 'mitchells plain', 'CIPC')..."
                        className="flex-1 px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-indigo-500/50"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-mono text-xxs font-black uppercase rounded-xl tracking-wider transition-all cursor-pointer shrink-0"
                      >
                        Ask Bot
                      </button>
                    </form>
                  </div>
                </div>

                {/* Right Side: Synthesized response box */}
                <div className="lg:col-span-7 bg-slate-950 rounded-2xl border border-slate-800/80 p-5 space-y-4 h-full min-h-[250px] flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between border-b border-slate-900 pb-2.5 mb-3">
                      <span className="text-[9px] font-mono text-slate-500 uppercase">AEO Answer Generator output</span>
                      {conversationalAnswer && !conversationalAnswer.isSynthetic ? (
                        <span className="text-[9px] font-mono font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1 animate-pulse">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block"></span> Curated Source
                        </span>
                      ) : (
                        <span className="text-[9px] font-mono font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-slate-600 inline-block"></span> AI-Generated (Unverified)
                        </span>
                      )}
                    </div>

                    {isAnswering ? (
                      <div className="flex flex-col items-center justify-center py-12 space-y-2">
                        <div className="w-5 h-5 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin"></div>
                        <span className="text-xxs font-mono text-slate-500">Synthesizing live answer from township database...</span>
                      </div>
                    ) : conversationalAnswer ? (
                      <div className="space-y-3 animate-fade-in text-left">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xxs font-black bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 px-1.5 py-0.5 rounded uppercase font-mono">PROMPT</span>
                          <span className="text-xxs font-semibold text-slate-400 font-mono">"{conversationalQuery}"</span>
                        </div>
                        <div className="bg-slate-900/50 border border-slate-900 p-3 rounded-xl">
                          <p className="text-xs text-slate-200 leading-relaxed font-sans first-letter:text-indigo-400 first-letter:font-black">
                            {conversationalAnswer.a}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 text-[10px] font-mono text-slate-500 pt-1">
                          <span>{conversationalAnswer.isSynthetic ? 'Generated by:' : 'Source:'}</span>
                          <span className="text-slate-300 font-bold bg-slate-900 px-2 py-0.5 rounded border border-slate-800">{conversationalAnswer.source}</span>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-12 text-slate-500 space-y-2">
                        <HelpCircle className="w-8 h-8 text-slate-700 mx-auto animate-bounce" />
                        <p className="text-xxs font-mono">Select a preset question or type custom search terms on the left to test the AEO Agent live.</p>
                      </div>
                    )}
                  </div>

                  {conversationalAnswer && !isAnswering && (
                    <div className="pt-4 border-t border-slate-900/50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 text-xxs font-mono">
                      <span className="text-slate-600">Simulated AEO preview -- not a real search ranking</span>
                      <button
                        onClick={() => {
                          if (conversationalAnswer.link) {
                            navigate(conversationalAnswer.link);
                          }
                        }}
                        className="text-indigo-400 hover:text-indigo-300 font-bold uppercase flex items-center gap-1 cursor-pointer"
                      >
                        <span>Access Linked Hub</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* SEO/AEO Business Auditor Tab */
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left Side: Audit Form */}
                <form onSubmit={handleRunAudit} className="lg:col-span-5 space-y-3">
                  <span className="text-[10px] font-mono font-black text-slate-500 uppercase tracking-widest block">Audit Business Search Indexing:</span>
                  
                  <div className="space-y-1">
                    <label className="text-[9px] font-mono text-slate-400 uppercase">Business Name</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g., Sipho's Spaza & Logistics"
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-indigo-500/50"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[9px] font-mono text-slate-400 uppercase">Trading Location (Township)</label>
                    <input
                      type="text"
                      placeholder="e.g., Mitchells Plain Ward 39"
                      value={businessLocation}
                      onChange={(e) => setBusinessLocation(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-indigo-500/50"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[9px] font-mono text-slate-400 uppercase">Business Profile Description</label>
                    <textarea
                      required
                      rows={3}
                      placeholder="e.g., We provide bulk corn meal, paraffin and basic groceries. Located at Cape Road. Open daily from 6 AM."
                      value={businessDesc}
                      onChange={(e) => setBusinessDesc(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-indigo-500/50 resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isAuditing}
                    className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-mono text-xxs font-black uppercase rounded-xl tracking-wider transition-all cursor-pointer disabled:bg-slate-800 disabled:text-slate-500"
                  >
                    {isAuditing ? 'Performing SEO/AEO Audit...' : 'Audit Profile for AI search (SGE)'}
                  </button>
                </form>

                {/* Right Side: Audit Results Report */}
                <div className="lg:col-span-7 bg-slate-950 rounded-2xl border border-slate-800/80 p-5 space-y-4 min-h-[250px] flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between border-b border-slate-900 pb-2.5 mb-3">
                      <span className="text-[9px] font-mono text-slate-500 uppercase">Audit Compliance Report Card</span>
                      <span className="text-[9px] font-mono font-bold text-indigo-400 uppercase tracking-wider">
                        SGE / GEO Criteria Engine
                      </span>
                    </div>

                    {isAuditing ? (
                      <div className="flex flex-col items-center justify-center py-12 space-y-2">
                        <div className="w-5 h-5 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin"></div>
                        <span className="text-xxs font-mono text-slate-500">Evaluating entity density, location markers, and structured metrics...</span>
                      </div>
                    ) : auditResult ? (
                      <div className="space-y-4 animate-fade-in text-left">
                        <div className="flex items-center justify-between bg-slate-900/50 border border-slate-900 p-3.5 rounded-xl">
                          <div>
                            <span className="text-[9px] font-mono text-slate-400 uppercase">SGE Search-Readiness</span>
                            <h4 className="text-sm font-black text-white">{businessName}</h4>
                            <p className="text-[9px] text-slate-500 mt-0.5">Verdict: <span className="text-indigo-400 font-bold">{auditResult.verdict}</span></p>
                          </div>
                          
                          {/* Circle Progress Score */}
                          <div className="relative w-12 h-12 flex items-center justify-center bg-slate-950 border-2 border-indigo-500 rounded-full">
                            <span className="text-xs font-mono font-black text-white">{auditResult.score}%</span>
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider block">Required Actions for 100% Score:</span>
                          <ul className="space-y-1.5">
                            {auditResult.suggestions.map((sug, index) => (
                              <li key={index} className="flex items-start gap-1.5 text-xxs font-mono text-slate-300">
                                <span className="text-indigo-500 font-bold mt-0.5 shrink-0">•</span>
                                <span>{sug}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-12 text-slate-500 space-y-2">
                        <Award className="w-8 h-8 text-slate-700 mx-auto" />
                        <p className="text-xxs font-mono">Enter your business information on the left and hit Audit to generate a Google search generative optimization score & checklist.</p>
                      </div>
                    )}
                  </div>

                  <div className="pt-4 border-t border-slate-900/50 text-[9px] font-mono text-slate-600">
                    AEO / GEO Engine provides advice based on the 2026 Johannesburg & Cape Town Metropolitan regional search standards.
                  </div>
                </div>
              </div>
            )}

            {activeAeoTab === 'generate' && (
              /* AI Agent Blog Posting Engine Tab */
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left Side: Parameters Form */}
                <div className="lg:col-span-5 bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-4">
                  <div className="flex items-center gap-2 border-b border-slate-900 pb-3">
                    <Sparkles className="w-4 h-4 text-indigo-400" />
                    <span className="text-[10px] font-mono font-black text-slate-400 uppercase tracking-wider">Configure AI Agent</span>
                  </div>

                  {publishSuccessMessage && (
                    <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-xxs font-mono text-emerald-400 animate-fade-in flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{publishSuccessMessage}</span>
                    </div>
                  )}

                  <form onSubmit={handleGenerateBlogPost} className="space-y-4">
                    <div className="space-y-1">
                      <label className="text-[9px] font-mono text-slate-400 uppercase">Target Blog Topic</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g., Solar power micro-financing for Soweto bakeries"
                        value={blogTopic}
                        onChange={(e) => setBlogTopic(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-indigo-500/50"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[9px] font-mono text-slate-400 uppercase">Category</label>
                        <select
                          value={blogCategory}
                          onChange={(e) => setBlogCategory(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-300 focus:outline-none focus:border-indigo-500/50 cursor-pointer"
                        >
                          <option value="Procurement B2B">Procurement B2B</option>
                          <option value="Regulatory Bylaws">Regulatory Bylaws</option>
                          <option value="Alternative Credit">Alternative Credit</option>
                          <option value="Cooperative Bulk Buying">Cooperative Bulk Buying</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[9px] font-mono text-slate-400 uppercase">Township Targeting</label>
                        <select
                          value={blogTownship}
                          onChange={(e) => setBlogTownship(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-300 focus:outline-none focus:border-indigo-500/50 cursor-pointer"
                        >
                          <option value="Gugulethu">Gugulethu</option>
                          <option value="Soweto">Soweto</option>
                          <option value="Mitchells Plain">Mitchells Plain</option>
                          <option value="Khayelitsha">Khayelitsha</option>
                          <option value="Alexandra">Alexandra</option>
                          <option value="Tembisa">Tembisa</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[9px] font-mono text-slate-400 uppercase">Tone</label>
                        <select
                          value={blogTone}
                          onChange={(e) => setBlogTone(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-300 focus:outline-none focus:border-indigo-500/50 cursor-pointer"
                        >
                          <option value="professional">Professional</option>
                          <option value="conversational">Conversational</option>
                          <option value="educational">Educational</option>
                          <option value="inspiring">Inspiring</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[9px] font-mono text-slate-400 uppercase">Extra Keywords</label>
                        <input
                          type="text"
                          placeholder="e.g., solar, micro-grid, clean energy"
                          value={blogKeywords}
                          onChange={(e) => setBlogKeywords(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-indigo-500/50"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={isGeneratingBlog}
                      className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-mono text-xxs font-black uppercase rounded-xl tracking-wider transition-all cursor-pointer disabled:bg-slate-800 disabled:text-slate-500"
                    >
                      {isGeneratingBlog ? 'AI Agent Orchestrating...' : 'Generate AI Blog Draft'}
                    </button>
                  </form>
                </div>

                {/* Right Side: Generation & Verification Screen */}
                <div className="lg:col-span-7 bg-slate-950 rounded-2xl border border-slate-800 p-5 space-y-4 min-h-[350px] flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between border-b border-slate-900 pb-2.5 mb-3">
                      <span className="text-[9px] font-mono text-slate-500 uppercase">AI Generator Live Sandbox</span>
                      <span className="text-[9px] font-mono font-bold text-indigo-400 uppercase tracking-wider flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse"></span>
                        AEO / SEO Calibration
                      </span>
                    </div>

                    {isGeneratingBlog ? (
                      <div className="flex flex-col items-center justify-center py-20 space-y-3">
                        <div className="w-6 h-6 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin"></div>
                        <span className="text-xxs font-mono text-slate-400">Synthesizing topic vectors, aligning local SEO keywords, and drafting structured schemas...</span>
                      </div>
                    ) : generatedBlogPreview ? (
                      <div className="space-y-4 animate-fade-in text-left max-h-[400px] overflow-y-auto pr-1">
                        {/* Title and metadata */}
                        <Card radius="xl" padding="none" className="p-3 space-y-1">
                          <span className="text-[8px] font-mono font-bold text-indigo-400 uppercase tracking-wider bg-indigo-950/40 px-1.5 py-0.5 rounded border border-indigo-900/30">
                            {generatedBlogPreview.category}
                          </span>
                          <h4 className="text-sm font-black text-white leading-snug">{generatedBlogPreview.title}</h4>
                          <div className="flex items-center gap-2 text-[8px] text-slate-500 font-mono">
                            <span>By {generatedBlogPreview.author}</span>
                            <span>•</span>
                            <span>{generatedBlogPreview.date}</span>
                            <span>•</span>
                            <span>{generatedBlogPreview.readTime}</span>
                          </div>
                        </Card>

                        {/* Snippet / Content Preview */}
                        <div className="space-y-2 text-xxs leading-relaxed text-slate-300">
                          <p className="font-bold text-slate-100">Excerpt: {generatedBlogPreview.excerpt}</p>
                          {generatedBlogPreview.content.slice(0, 2).map((p, i) => (
                            <p key={i} className="text-slate-400">{p}</p>
                          ))}
                          <span className="text-[8px] text-indigo-400 font-mono italic block">+ {generatedBlogPreview.content.length - 2} more paragraphs drafted.</span>
                        </div>

                        {/* SGE / GEO Structured Facts */}
                        <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-2 text-[9px] text-amber-200">
                          {generatedBlogPreview.aiGenerated === false
                            ? 'Template draft -- live AI generation was unavailable, so this content is static boilerplate, not AI-written. Review and rewrite before publishing.'
                            : 'AI-generated draft -- these facts are not independently verified. Review and edit before treating them as accurate.'}
                        </div>
                        <div className="bg-slate-900/40 border border-indigo-950/50 rounded-xl p-3 space-y-1.5">
                          <span className="text-[8px] font-mono text-indigo-400 uppercase font-black block">Parsed SGE Fact Entities:</span>
                          <ul className="space-y-1">
                            {generatedBlogPreview.facts.map((fact, index) => (
                              <li key={index} className="text-xxs font-mono text-slate-400 flex items-start gap-1.5">
                                <span className="text-indigo-500 font-bold">•</span>
                                <span>{fact}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        {/* AEO Voice Search Preview */}
                        <div className="bg-indigo-950/10 border border-indigo-900/30 rounded-xl p-3.5 space-y-2 relative overflow-hidden">
                          <div className="flex items-center gap-1.5 border-b border-indigo-950 pb-1.5">
                            <MessageSquare className="w-3.5 h-3.5 text-indigo-400" />
                            <span className="text-[8px] font-mono text-indigo-300 uppercase font-bold tracking-wider">AEO Voice Query Alignment:</span>
                          </div>
                          {generatedBlogPreview.aeoFaqs.map((faq, index) => (
                            <div key={index} className="space-y-1 text-xxs font-mono">
                              <p className="text-white font-bold">Q: "{faq.question}"</p>
                              <p className="text-slate-400">A: {faq.answer}</p>
                            </div>
                          ))}
                        </div>

                        {/* Publish trigger button */}
                        <div className="pt-2">
                          <button
                            onClick={handlePublishGeneratedBlog}
                            className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-mono text-xxs font-black uppercase rounded-xl tracking-widest transition-all cursor-pointer flex items-center justify-center gap-2"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Preview in This Browser</span>
                          </button>
                          <p className="text-[8px] text-slate-500 font-mono mt-1 text-center">Adds this draft to your own session only -- it is not published for other visitors.</p>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-20 text-slate-500 space-y-2">
                        <BookOpen className="w-8 h-8 text-slate-800 mx-auto" />
                        <p className="text-xxs font-mono">Enter a topic, select your targeted township on the left, and trigger the AI agent blog engine to draft structured, voice-aligned articles.</p>
                      </div>
                    )}
                  </div>

                  <div className="pt-4 border-t border-slate-900/50 text-[9px] font-mono text-slate-600 flex items-center justify-between">
                    <span>Target Platform: SMME411 blog</span>
                    <span>Structured for AI &amp; Voice Search discovery</span>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Search, Filter & Layout Control Row */}
          <div className="bg-slate-900/50 border border-slate-800 p-4 rounded-2xl flex flex-col md:flex-row justify-between items-center gap-4">
            
            {/* Search Input */}
            <div className="relative w-full md:max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search articles, bylaws, tags..."
                className="w-full pl-9 pr-4 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500/50 transition-all"
              />
            </div>

            {/* Category tabs */}
            <div className="flex flex-wrap gap-2 w-full md:w-auto justify-center md:justify-end">
              {categories.map(cat => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xxs font-mono uppercase tracking-wider font-semibold transition-all border cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-indigo-600 border-indigo-500 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {cat === 'All' ? 'All Publications' : cat}
                </button>
              ))}
            </div>
          </div>

          {/* Blog Publications Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" id="blog-posts-grid">
            {filteredPosts.length > 0 ? (
              filteredPosts.map(post => (
                <article
                  key={post.id}
                  onClick={() => setSearchParams({ id: post.id })}
                  className="bg-slate-900 border border-slate-800 hover:border-slate-800 rounded-2xl p-5 shadow-lg flex flex-col justify-between gap-5 transition-all duration-200 cursor-pointer group hover:-translate-y-0.5"
                >
                  <div className="space-y-3 text-left">
                    {/* Category tag & Date */}
                    <div className="flex items-center justify-between text-[10px] font-mono">
                      <span className="text-indigo-400 font-bold uppercase tracking-wider">{post.category}</span>
                      <span className="text-slate-500 flex items-center gap-1"><Calendar className="w-3 h-3" /> {post.date}</span>
                    </div>

                    <h3 className="text-base font-black text-white group-hover:text-indigo-400 transition-colors leading-snug">
                      {post.title}
                    </h3>

                    <p className="text-xs text-slate-400 leading-relaxed line-clamp-3">
                      {post.excerpt}
                    </p>
                  </div>

                  {/* SGE/GEO Bullet Snippets for fast scannability */}
                  <div className="border-t border-slate-800 pt-3 text-left">
                    <span className="text-[9px] font-mono font-bold text-slate-500 uppercase tracking-widest block mb-1">GEO Fact Snippet:</span>
                    <p className="text-[10px] text-slate-400 font-mono italic leading-normal border-l-2 border-indigo-500/40 pl-2">
                      "{post.facts[2]}"
                    </p>
                  </div>

                  {/* Read Time & Like statistics */}
                  <div className="border-t border-slate-800/60 pt-3 flex items-center justify-between text-[10px] font-mono text-slate-500">
                    <div className="flex items-center gap-3">
                      <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {post.readTime}</span>
                      <span>•</span>
                      <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {post.geoCoverage.split(',')[0]}</span>
                    </div>

                    <button
                      onClick={(e) => handleLike(post.id, e)}
                      disabled={hasLiked[post.id]}
                      className={`flex items-center gap-1 hover:text-emerald-400 transition-colors cursor-pointer ${hasLiked[post.id] ? 'text-emerald-400' : ''}`}
                    >
                      <ThumbsUp className="w-3.5 h-3.5" />
                      <span>{likes[post.id] || 0}</span>
                    </button>
                  </div>
                </article>
              ))
            ) : (
              <div className="col-span-full py-16 text-center text-slate-500 space-y-2">
                <AlertTriangle className="w-8 h-8 text-slate-700 mx-auto" />
                <p className="text-xs font-mono">No publications matched your current category or search filters.</p>
              </div>
            )}
          </div>

          {/* Bottom Trust SEO Badges */}
          <section className="border-t border-slate-800 pt-8 grid grid-cols-1 sm:grid-cols-3 gap-6 text-center sm:text-left">
            <div className="p-4 bg-slate-900/30 rounded-2xl border border-slate-800/60 flex items-start gap-3">
              <div className="p-2 bg-indigo-500/10 text-indigo-400 rounded-xl">
                <Award className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h4 className="text-xs font-bold text-white">Google SEO Optimized</h4>
                <p className="text-xxs text-slate-500">Includes responsive meta description, Open Graph images, canonical URLs, and South African localized geo tags.</p>
              </div>
            </div>

            <div className="p-4 bg-slate-900/30 rounded-2xl border border-slate-800/60 flex items-start gap-3">
              <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-xl">
                <Sparkles className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h4 className="text-xs font-bold text-white">Generative SGE & GEO Engineered</h4>
                <p className="text-xxs text-slate-500">Provides clear bullet-point statistics, structured claims, and Ward 39 census numbers easy for AI assistants to parse.</p>
              </div>
            </div>

            <div className="p-4 bg-slate-900/30 rounded-2xl border border-slate-800/60 flex items-start gap-3">
              <div className="p-2 bg-cyan-500/10 text-cyan-400 rounded-xl">
                <MessageSquare className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h4 className="text-xs font-bold text-white">Answer Engine AEO Grounded</h4>
                <p className="text-xxs text-slate-500">Pre-compiled voice-friendly FAQ query blocks answering 'how-to' questions on municipal licensing, loans, and cooperative trade.</p>
              </div>
            </div>
          </section>

        </div>
      )}
    </div>
      <Footer />
    </>
  );
}

export default BlogPage;
