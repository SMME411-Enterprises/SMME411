// src/components/stories/PublicSuccessStories.tsx
import React, { useState, useEffect, useRef } from 'react';
import { 
  Award, 
  Target, 
  TrendingUp, 
  Handshake, 
  Sparkles, 
  Star, 
  Play, 
  Pause, 
  Clock, 
  Users, 
  ArrowRight, 
  Plus, 
  CheckCircle2, 
  Building2, 
  Video, 
  ShieldCheck, 
  Briefcase, 
  CircleDollarSign, 
  ThumbsUp, 
  Heart, 
  Share2, 
  Trash2, 
  Edit3, 
  FileText, 
  X, 
  ChevronRight, 
  HelpCircle,
  Eye
} from 'lucide-react';
import { safeStorage as localStorage } from '../../lib/safeStorage';

export interface SuccessStory {
  id: string;
  type: 'funding' | 'verification' | 'milestone' | 'certification';
  title: string;
  description: string;
  beforeScore: number;
  afterScore: number;
  improvement: number;
  businessName: string;
  founderName: string;
  province: string;
  sector: string;
  date: string;
  employeeCount: number;
  fundingAmount: string;
  challenges: string;
  assistanceReceived: string;
  statusText: string;
  logoPreset: string; // 'teal', 'amber', 'emerald', 'indigo'
  productImage: string; // unspalsh image presets
  testimonialAudio: {
    duration: number; // in seconds
    captions: { time: number; text: string }[];
  };
}

interface PublicSuccessStoriesProps {
  onStartJourney?: () => void;
  triggerNotification?: (title: string, desc: string, type: 'success' | 'alert' | 'info') => void;
}

export function PublicSuccessStories({ onStartJourney, triggerNotification }: PublicSuccessStoriesProps) {
  const [stories, setStories] = useState<SuccessStory[]>([
    {
      id: 'story-1',
      type: 'funding',
      title: 'Nedbank Micro-Credit Lift',
      description: 'Logged continuous daily spaza checkouts via WhatsApp and achieved Gold Trust standing. Secured R25,000 credit line in under 2 hours without massive collateral paperwork.',
      beforeScore: 310,
      afterScore: 780,
      improvement: 470,
      businessName: 'Gugulethu Spaza Traders',
      founderName: 'Thokozani Nkwanyana',
      province: 'Western Cape',
      sector: 'Retail & Consumer Goods',
      date: '2026-05-15',
      employeeCount: 4,
      fundingAmount: 'R25,000',
      challenges: 'We had consistent daily checkouts and excellent community loyalties, but traditional banks refused to view our local ledgers. Our score was too low because we lacked formal credit history.',
      assistanceReceived: 'SMME411 indexed our WhatsApp bookkeeping registers, formalized our CIPC and SARS registry tax clearance status, and translated that trust into a verified 780 score which Nedbank accepted immediately.',
      statusText: 'Active & Expanding',
      logoPreset: 'emerald',
      productImage: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&q=80&w=600',
      testimonialAudio: {
        duration: 25,
        captions: [
          { time: 0, text: "Molo! I'm Thokozani, founder of Gugulethu Spaza Traders." },
          { time: 5, text: "Before SMME411, our cashflow was fully invisible to commercial lenders." },
          { time: 11, text: "By logging our sales and formalizing our SARS tax status on the hub..." },
          { time: 17, text: "We boosted our rating to 780 and secured a R25,000 credit line from Nedbank!" },
          { time: 22, text: "Now we have 4 staff members and reliable delivery lines." }
        ]
      }
    },
    {
      id: 'story-2',
      type: 'certification',
      title: 'Supplier Chain Access Unlocked',
      description: 'Achieved verified Level 1 B-BBEE compliance and SEDA registry enrollment. Promptly secured a wholesale logistical distribution partnership with Tiger Brands.',
      beforeScore: 450,
      afterScore: 820,
      improvement: 370,
      businessName: 'Sive\'s Organic Fresh Stall',
      founderName: 'Sive Gqeba',
      province: 'Gauteng',
      sector: 'Agri-processing & Distribution',
      date: '2026-06-02',
      employeeCount: 7,
      fundingAmount: 'N/A (Wholesale Agreement)',
      challenges: 'We had high agricultural yield and quality produce from localized smallholders, but major commercial supermarket logistics chains demanded absolute BEE compliance and tax verification audits.',
      assistanceReceived: 'The platform connected us with SEDA mentors who validated our Level 1 BEE Sworn Affidavit, managed our CIPC filing compliance, and secured local health certifications safely.',
      statusText: 'Contract Active',
      logoPreset: 'amber',
      productImage: 'https://images.unsplash.com/photo-1582213782179-e0d53f98f2ca?auto=format&fit=crop&q=80&w=600',
      testimonialAudio: {
        duration: 20,
        captions: [
          { time: 0, text: "Sanibonani! Sive here from Sive's Organic Fresh Stall." },
          { time: 4, text: "Getting corporate buyers was impossible due to structural compliance requirements." },
          { time: 9, text: "SMME411 automated our BEE affidavit filing and CIPC certifications." },
          { time: 14, text: "This compliance trail unlocked a direct R120k distribution agreement!" }
        ]
      }
    },
    {
      id: 'story-3',
      type: 'verification',
      title: 'Digital Tech Workshop Scale-Up',
      description: 'Used CIPC registration wizards to formalize legal enterprise status from a sole proprietor. Instantly secured trade permits from local Zone Captain Ward officers and built corporate confidence.',
      beforeScore: 180,
      afterScore: 610,
      improvement: 430,
      businessName: 'Zola Tech Solutions',
      founderName: 'Jabu More',
      province: 'Gauteng',
      sector: 'Technology & Repair Services',
      date: '2026-04-10',
      employeeCount: 3,
      fundingAmount: 'R15,000 (Municipal Grant)',
      challenges: 'Operating in the informal shadows meant we could not apply for corporate device maintenance contracts. People loved our hardware repairs, but corporate boards required formal Tax Clearance Pins and bank authorization letters.',
      assistanceReceived: 'SMME411 helped us register our CIPC company name, generate a certified registration document, file the proper SARS forms, and apply for local municipality trading grants.',
      statusText: 'Active',
      logoPreset: 'indigo',
      productImage: 'https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&q=80&w=600',
      testimonialAudio: {
        duration: 18,
        captions: [
          { time: 0, text: "Molo! This is Jabu from Zola Tech Solutions in Soweto." },
          { time: 4, text: "We repaired thousands of electronics, but could never bid on business tenders." },
          { time: 9, text: "With SMME411, our CIPC business registration took less than 48 hours." },
          { time: 14, text: "We immediately secured a R15,000 local enterprise grant!" }
        ]
      }
    }
  ]);

  // Load user submitted stories from localstorage if available
  useEffect(() => {
    const cached = localStorage.getItem('smme411_success_stories');
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          // Merge and avoid duplicate IDs
          setStories(prev => {
            const defaultIds = prev.map(s => s.id);
            const filteredCustom = parsed.filter((s: SuccessStory) => !defaultIds.includes(s.id));
            return [...prev, ...filteredCustom];
          });
        }
      } catch (err) {
        console.error("Failed loading cached stories:", err);
      }
    }
  }, []);

  const saveStories = (updatedList: SuccessStory[]) => {
    setStories(updatedList);
    // filter to keep only custom added ones in storage (or all)
    localStorage.setItem('smme411_success_stories', JSON.stringify(updatedList));
  };

  // Filtering states
  const [filterType, setFilterType] = useState<'all' | 'funding' | 'certification' | 'verification' | 'sponsors'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Showcase submit wizard states
  const [isSubmitFormOpen, setIsSubmitFormOpen] = useState(false);
  const [wizardStep, setWizardStep] = useState(1);
  const [editingStory, setEditingStory] = useState<SuccessStory | null>(null);

  // Form states
  const [formBusinessName, setFormBusinessName] = useState('');
  const [formFounderName, setFormFounderName] = useState('');
  const [formProvince, setFormProvince] = useState('Gauteng');
  const [formSector, setFormSector] = useState('Retail & Consumer Goods');
  const [formTitle, setFormTitle] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formBeforeScore, setFormBeforeScore] = useState(250);
  const [formAfterScore, setFormAfterScore] = useState(790);
  const [formEmployeeCount, setFormEmployeeCount] = useState(3);
  const [formFundingAmount, setFormFundingAmount] = useState('N/A');
  const [formChallenges, setFormChallenges] = useState('');
  const [formAssistance, setFormAssistance] = useState('');
  const [formStatusText, setFormStatusText] = useState('Active');
  const [formLogoPreset, setFormLogoPreset] = useState('teal');
  const [formProductImage, setFormProductImage] = useState('https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&q=80&w=600');
  const [formStoryType, setFormStoryType] = useState<'funding' | 'verification' | 'milestone' | 'certification'>('funding');
  const [formTestimonialText, setFormTestimonialText] = useState("We couldn't have expanded without SMME411's expert regulatory integration tracking guidance.");

  const handleLogoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        alert("File size exceeds 2MB. Please choose a smaller logo file.");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormLogoPreset(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleProductFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 3 * 1024 * 1024) {
        alert("File size exceeds 3MB. Please choose a smaller product/showcase image file.");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormProductImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Testimonial Media Player simulation states
  const [activePlaybackId, setActivePlaybackId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackTime, setPlaybackTime] = useState(0);
  const [likes, setLikes] = useState<Record<string, number>>({
    'story-1': 42,
    'story-2': 28,
    'story-3': 19
  });
  const [hasLiked, setHasLiked] = useState<Record<string, boolean>>({});

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (isPlaying && activePlaybackId) {
      const activeStory = stories.find(s => s.id === activePlaybackId);
      const duration = activeStory?.testimonialAudio.duration || 20;

      timerRef.current = setInterval(() => {
        setPlaybackTime(prev => {
          if (prev >= duration) {
            setIsPlaying(false);
            if (timerRef.current) clearInterval(timerRef.current);
            return 0;
          }
          return prev + 1;
        });
      }, 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPlaying, activePlaybackId, stories]);

  const handleStartTestimonial = (storyId: string) => {
    if (activePlaybackId === storyId) {
      setIsPlaying(!isPlaying);
    } else {
      setActivePlaybackId(storyId);
      setIsPlaying(true);
      setPlaybackTime(0);
    }
  };

  const handleLike = (id: string) => {
    if (hasLiked[id]) {
      setLikes(prev => ({ ...prev, [id]: prev[id] - 1 }));
      setHasLiked(prev => ({ ...prev, [id]: false }));
    } else {
      setLikes(prev => ({ ...prev, [id]: (prev[id] || 0) + 1 }));
      setHasLiked(prev => ({ ...prev, [id]: true }));
      if (triggerNotification) {
        triggerNotification("Liked Showcase", "Thank you for supporting our featured local entrepreneur!", "success");
      }
    }
  };

  const currentCaption = () => {
    if (!activePlaybackId) return '';
    const activeStory = stories.find(s => s.id === activePlaybackId);
    if (!activeStory) return '';
    const captions = activeStory.testimonialAudio.captions;
    const matched = captions.filter(c => playbackTime >= c.time).pop();
    return matched ? matched.text : captions[0]?.text || '';
  };

  const openSubmitForm = (storyToEdit?: SuccessStory) => {
    if (storyToEdit) {
      setEditingStory(storyToEdit);
      setFormBusinessName(storyToEdit.businessName);
      setFormFounderName(storyToEdit.founderName);
      setFormProvince(storyToEdit.province);
      setFormSector(storyToEdit.sector);
      setFormTitle(storyToEdit.title);
      setFormDescription(storyToEdit.description);
      setFormBeforeScore(storyToEdit.beforeScore);
      setFormAfterScore(storyToEdit.afterScore);
      setFormEmployeeCount(storyToEdit.employeeCount);
      setFormFundingAmount(storyToEdit.fundingAmount);
      setFormChallenges(storyToEdit.challenges);
      setFormAssistance(storyToEdit.assistanceReceived);
      setFormStatusText(storyToEdit.statusText);
      setFormLogoPreset(storyToEdit.logoPreset);
      setFormProductImage(storyToEdit.productImage);
      setFormStoryType(storyToEdit.type);
      setFormTestimonialText(storyToEdit.testimonialAudio.captions[0]?.text || '');
    } else {
      setEditingStory(null);
      setFormBusinessName('');
      setFormFounderName('');
      setFormProvince('Gauteng');
      setFormSector('Retail & Consumer Goods');
      setFormTitle('');
      setFormDescription('');
      setFormBeforeScore(250);
      setFormAfterScore(790);
      setFormEmployeeCount(3);
      setFormFundingAmount('N/A');
      setFormChallenges('');
      setFormAssistance('');
      setFormStatusText('Active & Glowing');
      setFormLogoPreset('indigo');
      setFormProductImage('https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&q=80&w=600');
      setFormStoryType('funding');
      setFormTestimonialText("SMME411 was our absolute game changer. It helped us build formal trust with our stakeholders.");
    }
    setWizardStep(1);
    setIsSubmitFormOpen(true);
  };

  const handleDeleteStory = (storyId: string) => {
    if (window.confirm("Are you sure you want to remove this success story showcase from your local platform?")) {
      const filtered = stories.filter(s => s.id !== storyId);
      saveStories(filtered);
      if (triggerNotification) {
        triggerNotification("Profile Removed", "Success story has been deleted.", "alert");
      }
    }
  };

  const handlePublishStory = () => {
    if (!formBusinessName || !formFounderName || !formTitle || !formDescription) {
      alert("Please fill in all core fields: Founder Name, Business Name, Story Title, and Narrative.");
      return;
    }

    const compiledStory: SuccessStory = {
      id: editingStory ? editingStory.id : `story-custom-${Date.now()}`,
      type: formStoryType,
      title: formTitle,
      description: formDescription,
      beforeScore: Number(formBeforeScore),
      afterScore: Number(formAfterScore),
      improvement: Math.max(0, Number(formAfterScore) - Number(formBeforeScore)),
      businessName: formBusinessName,
      founderName: formFounderName,
      province: formProvince,
      sector: formSector,
      date: new Date().toISOString().split('T')[0],
      employeeCount: Number(formEmployeeCount),
      fundingAmount: formFundingAmount,
      challenges: formChallenges || "Accessing commercial infrastructure compliance registers.",
      assistanceReceived: formAssistance || "Real-time compliance validation trackers and document consolidation engines.",
      statusText: formStatusText || 'Active Growth',
      logoPreset: formLogoPreset,
      productImage: formProductImage,
      testimonialAudio: {
        duration: 20,
        captions: [
          { time: 0, text: `Molo! I am ${formFounderName} from ${formBusinessName}.` },
          { time: 5, text: `${formTestimonialText}` },
          { time: 13, text: `Through SMME411, we expanded our workforce to ${formEmployeeCount} and secured sustainable trust.` }
        ]
      }
    };

    let updatedStories: SuccessStory[];
    if (editingStory) {
      updatedStories = stories.map(s => s.id === editingStory.id ? compiledStory : s);
      if (triggerNotification) {
        triggerNotification("Showcase Updated", "The entrepreneur's success story has been revised successfully!", "success");
      }
    } else {
      updatedStories = [compiledStory, ...stories];
      if (triggerNotification) {
        triggerNotification("Showcase Enlisted", "Mhlobo wam! Your success journey is now live on the SMME411 platform!", "success");
      }
    }

    saveStories(updatedStories);
    setIsSubmitFormOpen(false);
  };

  // Curated list of high-impact visual themes / presets
  const logoPresets = [
    { value: 'teal', label: 'Sea Glow Teal', bgClass: 'bg-teal-500 text-white', color: '#0F766E' },
    { value: 'amber', label: 'Gold Ochre', bgClass: 'bg-amber-500 text-slate-900', color: '#B45309' },
    { value: 'emerald', label: 'Ecosystem Emerald', bgClass: 'bg-emerald-600 text-white', color: '#047857' },
    { value: 'indigo', label: 'Tech Space Sapphire', bgClass: 'bg-indigo-650 text-white', color: '#4338CA' }
  ];

  // Curated Unsplash images that represent gorgeous township businesses
  const productImagePresets = [
    { value: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&q=80&w=600', label: 'Fruit & Retail Stall' },
    { value: 'https://images.unsplash.com/photo-1582213782179-e0d53f98f2ca?auto=format&fit=crop&q=80&w=600', label: 'Organic Farming & Greenhouse' },
    { value: 'https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&q=80&w=600', label: 'Modern Digital Repair Hub' },
    { value: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&q=80&w=600', label: 'Office & Logistics Space' },
    { value: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&q=80&w=600', label: 'Cozy Roastery/Shop Front' }
  ];

  // Filtering criteria matching corporate sponsors and funders
  const filteredStories = stories.filter(story => {
    // Search filter
    const matchesSearch = 
      story.businessName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      story.founderName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      story.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      story.description.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;

    // Category filter
    if (filterType === 'all') return true;
    if (filterType === 'funding') return story.type === 'funding';
    if (filterType === 'certification') return story.type === 'certification';
    if (filterType === 'verification') return story.type === 'verification';
    if (filterType === 'sponsors') {
      // Stories with commercial enterprise partnerships or milestones
      return story.type === 'milestone' || story.employeeCount >= 5;
    }
    return true;
  });

  return (
    <div className="space-y-8" id="full-directory">
      
      {/* Visual Hub Header */}
      <div className="bg-white rounded-3xl p-6 md:p-8 border border-slate-205 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative overflow-hidden shadow-2xs">
        <div className="space-y-2 max-w-2xl">
          <span className="text-[10px] uppercase font-mono tracking-widest text-[#C18118] bg-[#E5A93B]/10 border border-[#E5A93B]/25 font-bold px-3 py-1 rounded-full inline-flex items-center gap-1">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500 animate-spin-slow" /> Tangible Impact Showcases
          </span>
          <h2 className="text-xl md:text-3xl font-black text-slate-850 tracking-tight uppercase">Success Story Showcase</h2>
          <p className="text-xs md:text-sm text-slate-550 leading-relaxed font-medium">
            Real histories of South African informal micro trades, spazas, and tech kiosks climbing from township streets into certified, fundable partnerships with Tiger Brands, Nedbank, and local councils. 
          </p>
        </div>

        <button
          type="button"
          onClick={() => openSubmitForm()}
          className="bg-[#006A4E] hover:bg-[#00523C] text-white text-xs font-bold px-4 py-2.5 rounded-xl transition-all shadow-xs flex items-center gap-1.5 active:scale-95 cursor-pointer select-none shrink-0"
        >
          <Plus className="w-4 h-4" /> Share Your Success Journey
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left column: Controls, Filters & Sponsorship metrics */}
        <div className="space-y-6 lg:col-span-1">
          
          {/* Real-time Traction Counter for Stakeholders */}
          <div className="bg-gradient-to-br from-slate-900 to-indigo-950 text-white rounded-2xl p-5 border border-slate-800 shadow-lg space-y-4">
            <h3 className="text-xs font-black uppercase font-mono tracking-wider text-amber-400 flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-amber-400" /> Platform Impact Metrics
            </h3>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white/5 p-3 rounded-xl border border-white/10">
                <span className="text-[9px] uppercase tracking-widest text-slate-400 block font-mono">Micro Capital Hub</span>
                <span className="text-lg font-black text-emerald-400">R75,200</span>
                <span className="text-[9px] text-slate-300 block mt-0.5">Enlisted grants</span>
              </div>
              <div className="bg-white/5 p-3 rounded-xl border border-white/10">
                <span className="text-[9px] uppercase tracking-widest text-slate-400 block font-mono">Active Workforce</span>
                <span className="text-lg font-black text-[#E5A93B]">14+ Staff</span>
                <span className="text-[9px] text-slate-300 block mt-0.5">Created locally</span>
              </div>
              <div className="bg-white/5 p-3 rounded-xl border border-white/10">
                <span className="text-[9px] uppercase tracking-widest text-slate-400 block font-mono">Avg Score Boost</span>
                <span className="text-lg font-black text-sky-400">+423 pts</span>
                <span className="text-[9px] text-slate-300 block mt-0.5">Compliance gain</span>
              </div>
              <div className="bg-white/5 p-3 rounded-xl border border-white/10">
                <span className="text-[9px] uppercase tracking-widest text-slate-400 block font-mono">Corporate Links</span>
                <span className="text-lg font-black text-purple-400">3 Major</span>
                <span className="text-[9px] text-slate-300 block mt-0.5">Commercial lines</span>
              </div>
            </div>

            <div className="text-[10px] text-slate-350 leading-relaxed pt-2 border-t border-white/10 font-medium">
              We leverage verified live registration events and CIPC audit logs to present risk-free business prospects directly to corporate procurers.
            </div>
          </div>

          {/* Interactive Filters Panel */}
          <div className="bg-white p-5 rounded-2xl border border-slate-205 shadow-2xs space-y-4">
            <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wider flex items-center gap-1.5 pb-2.5 border-b border-rose-100">
              <Eye className="w-4 h-4 text-[#006A4E]" /> Filter Showcase Focus
            </h3>

            {/* Quick Search */}
            <div className="relative">
              <input
                type="text"
                placeholder="Search business, founder, or town..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-2 text-xs border border-slate-200 focus:border-[#006A4E] focus:ring-1 focus:ring-[#006A4E] rounded-xl outline-none"
              />
              <span className="absolute left-2.5 top-3 text-slate-400 font-bold">&#x1F50D;</span>
            </div>

            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => setFilterType('all')}
                className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-between border ${
                  filterType === 'all' 
                    ? 'bg-[#006A4E]/5 text-[#006A4E] border-[#006A4E]/30' 
                    : 'text-slate-650 hover:bg-slate-50 border-transparent hover:border-slate-100'
                }`}
              >
                <span className="flex items-center gap-2">🌍 All Achievements</span>
                <span className="text-[10px] bg-slate-100 px-2 py-0.5 rounded-md font-mono text-slate-500">{stories.length}</span>
              </button>

              <button
                type="button"
                onClick={() => setFilterType('funding')}
                className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-between border ${
                  filterType === 'funding' 
                    ? 'bg-emerald-50 text-emerald-850 border-emerald-250/50' 
                    : 'text-slate-650 hover:bg-slate-50 border-transparent hover:border-slate-100'
                }`}
              >
                <span className="flex items-center gap-2">💰 Funder Portfolio (Micro Capital)</span>
                <span className="text-[10px] bg-slate-100 px-2 py-0.5 rounded-md font-mono text-slate-500">
                  {stories.filter(s => s.type === 'funding').length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setFilterType('sponsors')}
                className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-between border ${
                  filterType === 'sponsors' 
                    ? 'bg-indigo-50 text-indigo-850 border-indigo-250/50' 
                    : 'text-slate-650 hover:bg-slate-50 border-transparent hover:border-slate-100'
                }`}
              >
                <span className="flex items-center gap-2 text-indigo-750">🏢 Corporate Sponsor Impact</span>
                <span className="text-[10px] bg-slate-100 px-2 py-0.5 rounded-md font-mono text-slate-500">
                  {stories.filter(s => s.type === 'milestone' || s.employeeCount >= 5).length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setFilterType('certification')}
                className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-between border ${
                  filterType === 'certification' 
                    ? 'bg-amber-50 text-amber-850 border-amber-250/50' 
                    : 'text-slate-650 hover:bg-slate-50 border-transparent hover:border-slate-100'
                }`}
              >
                <span className="flex items-center gap-2 text-amber-750">🏅 Certified Trust Profiles</span>
                <span className="text-[10px] bg-slate-100 px-2 py-0.5 rounded-md font-mono text-slate-500">
                  {stories.filter(s => s.type === 'certification').length}
                </span>
              </button>
            </div>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-150 text-[11px] text-slate-500 leading-relaxed space-y-1">
              <div className="font-bold text-slate-700 flex items-center gap-1">
                <HelpCircle className="w-3.5 h-3.5 text-[#006A4E] shrink-0" /> Target Stakeholders
              </div>
              <p>Corporate investors gain immediate insights on active micro-distributors with audited BEE, SARS active ledgers, and reliable staff count tracking.</p>
            </div>
          </div>

        </div>

        {/* Right columns: Main Story Feed of visual cards */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Active Audio/Transcript Testimonial Player Panel (Visually Prominent) */}
          {activePlaybackId && (
            <div className="bg-slate-900 border-2 border-indigo-500/35 rounded-2xl p-5 shadow-lg relative overflow-hidden transition-all duration-300">
              <div className="absolute top-0 right-0 p-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setActivePlaybackId(null);
                  }}
                  className="p-1 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-col md:flex-row md:items-center gap-5">
                <div className="relative shrink-0 w-16 h-16 md:w-20 md:h-20 rounded-2xl bg-indigo-600/30 flex items-center justify-center border border-indigo-400/35">
                  <Play className="w-8 h-8 text-indigo-400 fill-indigo-400 animate-pulse" />
                  <div className="absolute inset-0 rounded-2xl border border-indigo-400/20 animate-ping opacity-75"></div>
                </div>

                <div className="space-y-1 flex-1">
                  <span className="text-[9px] uppercase font-mono font-bold tracking-widest text-indigo-300 bg-indigo-950 border border-indigo-805 px-2 py-0.5 rounded-full">
                    Active Audio Testimonial Playback
                  </span>
                  <p className="text-xs text-slate-400 font-mono mt-1">
                    Playing transcript for: <span className="text-white font-extrabold">{stories.find(s => s.id === activePlaybackId)?.businessName}</span>
                  </p>
                  
                  {/* Web Audio wave visualizer bar */}
                  <div className="flex items-center gap-0.5 h-6 mt-2">
                    {Array.from({ length: 28 }).map((_, i) => {
                      // Generate stylized mock equalizer height
                      const height = isPlaying ? Math.abs(Math.sin((playbackTime * 2) + i)) * 100 : 20;
                      return (
                        <div 
                          key={i} 
                          className="w-1 bg-indigo-400 rounded-full transition-all duration-350"
                          style={{ height: `${Math.max(15, height)}%` }}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Live transcript bubble */}
              <div className="mt-4 bg-slate-950 border border-slate-850 p-4 rounded-xl text-center min-h-[64px] flex items-center justify-center">
                <p className="text-sm italic font-medium text-amber-300 font-sans tracking-wide leading-relaxed">
                  "{currentCaption()}"
                </p>
              </div>
            </div>
          )}

          {/* Cards feed */}
          {filteredStories.length === 0 ? (
            <div className="bg-white rounded-3xl p-16 text-center border border-slate-205 shadow-2xs space-y-4">
              <div className="w-12 h-12 bg-slate-50 border border-slate-150 text-slate-400 rounded-full flex items-center justify-center mx-auto text-lg">&#x1F52D;</div>
              <p className="text-xs text-slate-500 font-mono">No success stories match the query parameters.</p>
              <button 
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setFilterType('all');
                }}
                className="text-xs font-bold text-[#006A4E] hover:underline"
              >
                Reset Filter Parameters
              </button>
            </div>
          ) : (
            <div className="space-y-8">
              {filteredStories.map((story) => {
                const isPlayingThis = isPlaying && activePlaybackId === story.id;
                const likesCount = likes[story.id] || 0;
                const likedThis = hasLiked[story.id];

                return (
                  <div 
                    key={story.id} 
                    className="bg-white rounded-2xl border border-slate-205 shadow-xs relative overflow-hidden transition-all duration-300 hover:shadow-md flex flex-col md:flex-row"
                  >
                    {/* Left: Aspect ratio representative image preset */}
                    <div className="w-full md:w-56 shrink-0 h-48 md:h-auto relative bg-slate-150">
                      <img 
                        src={story.productImage} 
                        alt={story.businessName} 
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent md:bg-gradient-to-r md:from-transparent md:to-white/10"></div>
                      
                      {/* Interactive Float Badges */}
                      <span className="absolute top-3 left-3 bg-slate-900/90 text-[9px] font-mono font-bold text-slate-100 uppercase py-1 px-2.5 rounded-lg tracking-wider backdrop-blur-xs flex items-center gap-1 border border-slate-700/50">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> {story.statusText}
                      </span>
                    </div>

                    {/* Right: Detailed Journey Content */}
                    <div className="p-6 flex-1 flex flex-col justify-between space-y-5">
                      <div className="space-y-3.5">
                        <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-2.5">
                          <div className="flex items-center gap-3">
                            {/* Company Logo Badge */}
                            <div className="shrink-0">
                              {story.logoPreset && (story.logoPreset.startsWith('data:') || story.logoPreset.startsWith('http://') || story.logoPreset.startsWith('https://')) ? (
                                <img 
                                  src={story.logoPreset} 
                                  alt="Business Logo" 
                                  className="w-10 h-10 rounded-xl object-cover border border-slate-200 shadow-2xs" 
                                  referrerPolicy="no-referrer"
                                />
                              ) : (
                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm tracking-wider shadow-2xs ${
                                  story.logoPreset === 'teal' ? 'bg-teal-500 text-white' :
                                  story.logoPreset === 'amber' ? 'bg-amber-500 text-slate-900' :
                                  story.logoPreset === 'emerald' ? 'bg-emerald-600 text-white' :
                                  'bg-indigo-650 text-white'
                                }`}>
                                  {story.businessName ? story.businessName[0]?.toUpperCase() : 'B'}
                                </div>
                              )}
                            </div>
                            <div className="text-left">
                              <div className="flex items-center gap-2 flex-wrap">
                                <h3 className="font-extrabold text-slate-800 text-sm tracking-tight">{story.businessName}</h3>
                                <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-bold uppercase tracking-wide">
                                  {story.sector}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-400 font-semibold font-mono">
                                Founder: <span className="text-slate-650 font-bold">{story.founderName}</span> ({story.province})
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => openSubmitForm(story)}
                              className="p-1 px-1.5 hover:bg-slate-100 rounded text-slate-400 hover:text-[#006A4E] transition-all cursor-pointer"
                              title="Modify milestones/story in-place"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteStory(story.id)}
                              className="p-1 px-1.5 hover:bg-red-50 rounded text-slate-400 hover:text-red-600 transition-all cursor-pointer"
                              title="Remove story node"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Title and Short journey overview */}
                        <div className="space-y-1.5 bg-slate-50/50 p-2.5 rounded-xl border border-slate-100 text-left">
                          <h4 className="text-xs font-black text-[#006A4E] uppercase tracking-tight flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> {story.title}
                          </h4>
                          <p className="text-xs text-slate-600 leading-relaxed font-medium">
                            {story.description}
                          </p>
                        </div>

                        {/* Accordion style challenges vs Assistance */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-[11px] leading-relaxed">
                          <div className="bg-red-50/20 border border-rose-100 p-3 rounded-xl text-left">
                            <span className="font-extrabold text-rose-800 block uppercase tracking-wider text-[9px] mb-1">⚠️ The Obstacle Faced</span>
                            <p className="text-slate-600 font-medium">"{story.challenges}"</p>
                          </div>
                          <div className="bg-[#006A4E]/5 border border-[#006A4E]/15 p-3 rounded-xl text-left">
                            <span className="font-extrabold text-[#006A4E] block uppercase tracking-wider text-[9px] mb-1">🎁 How SMME411 Assisted</span>
                            <p className="text-slate-600 font-medium">"{story.assistanceReceived}"</p>
                          </div>
                        </div>

                        {/* Audit ratings climb progress */}
                        <div className="grid grid-cols-3 gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-150 font-mono font-bold text-center">
                          <div>
                            <span className="text-[8px] text-slate-450 block uppercase tracking-wider">Before Audit</span>
                            <span className="text-xs font-black text-rose-500">{story.beforeScore}</span>
                          </div>
                          <div className="border-x border-slate-150">
                            <span className="text-[8px] text-slate-450 block uppercase tracking-wider">With SMME411</span>
                            <span className="text-xs font-black text-emerald-600">{story.afterScore} compliant</span>
                          </div>
                          <div>
                            <span className="text-[8px] text-slate-450 block uppercase tracking-wider">Improvement</span>
                            <span className="text-xs font-black text-indigo-700">+{story.improvement} pts</span>
                          </div>
                        </div>

                      </div>

                      {/* Bottom row actions: audio player and support buttons */}
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-3.5 border-t border-slate-100">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <button
                            type="button"
                            onClick={() => handleStartTestimonial(story.id)}
                            className={`px-3 py-1.5 rounded-xl text-[10px] font-extrabold uppercase tracking-wider transition-all flex items-center gap-1 cursor-pointer ${
                              isPlayingThis 
                                ? 'bg-indigo-650 text-white animate-pulse' 
                                : 'bg-indigo-50 hover:bg-indigo-150 text-indigo-750'
                            }`}
                          >
                            {isPlayingThis ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                            {isPlayingThis ? 'Pause Audio' : 'Hear Audio Testimonial'}
                          </button>

                          {story.fundingAmount !== 'N/A' && (
                            <span className="bg-emerald-50 text-emerald-800 border border-emerald-150 rounded-xl px-2.5 py-1 text-[9px] font-bold tracking-wide uppercase">
                              🛡️ Capital Earned: {story.fundingAmount}
                            </span>
                          )}
                          <span className="bg-slate-100 text-slate-550 rounded-xl px-2.5 py-1 text-[9px] font-bold tracking-wide uppercase">
                            👥 Staff: {story.employeeCount} active
                          </span>
                        </div>

                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => handleLike(story.id)}
                            className={`flex items-center gap-1 text-[11px] font-bold transition-all cursor-pointer ${
                              likedThis ? 'text-rose-600 scale-105' : 'text-slate-450 hover:text-rose-500'
                            }`}
                          >
                            <Heart className={`w-4 h-4 ${likedThis ? 'fill-rose-500' : ''}`} />
                            <span className="font-mono">{likesCount}</span>
                          </button>
                          
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(`https://smme411.biz/stories/${story.id}`);
                              if (triggerNotification) triggerNotification("Link Copied", "Shareable success URL copied to clipboard!", "info");
                            }}
                            className="text-slate-400 hover:text-[#006A4E] transition-all"
                            title="Copy share link for corporate investors"
                          >
                            <Share2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>

                  </div>
                );
              })}
            </div>
          )}

        </div>

      </div>

      {/* Share Journey Form Modal Overlay */}
      {isSubmitFormOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-3xl w-full border border-slate-200 overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
            
            {/* Modal Header */}
            <div className="bg-slate-900 text-white p-5 flex justify-between items-center shrink-0">
              <div className="space-y-1">
                <h3 className="font-black text-sm uppercase tracking-wider flex items-center gap-1.5 text-amber-400">
                  <Star className="w-4 h-4 fill-amber-400" /> Share Your Business Success Story
                </h3>
                <p className="text-[10px] text-slate-350 leading-relaxed font-mono">
                  {editingStory ? 'Modifying existing showcase profile' : 'Formulate a verified track trail to validate trust.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsSubmitFormOpen(false)}
                className="p-1 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Steps tracker indicators */}
            <div className="bg-slate-50 border-b border-slate-201 p-3 px-6 flex items-center gap-2 text-xs font-bold font-mono">
              <span className={`px-2 py-0.5 rounded ${wizardStep === 1 ? 'bg-[#006A4E] text-white' : 'bg-slate-200 text-slate-600'}`}>1. Enterprise Profile</span>
              <ChevronRight className="w-3 h-3 text-slate-400" />
              <span className={`px-2 py-0.5 rounded ${wizardStep === 2 ? 'bg-[#006A4E] text-white' : 'bg-slate-200 text-slate-600'}`}>2. Narrative & Obstacles</span>
              <ChevronRight className="w-3 h-3 text-slate-400" />
              <span className={`px-2 py-0.5 rounded ${wizardStep === 3 ? 'bg-[#006A4E] text-white' : 'bg-slate-200 text-slate-600'}`}>3. Achievements & Review</span>
            </div>

            {/* Modal Content Scrollable Area */}
            <div className="p-6 md:p-8 overflow-y-auto flex-1 space-y-6">
              
              {/* Step 1 Content */}
              {wizardStep === 1 && (
                <div className="space-y-5 animate-fade-in text-left">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[11px] uppercase tracking-wider font-extrabold text-slate-500 block">Business Name *</label>
                      <input
                        type="text"
                        placeholder="e.g. Gugulethu Logistics Co."
                        value={formBusinessName}
                        onChange={(e) => setFormBusinessName(e.target.value)}
                        className="w-full text-xs px-3.5 py-2.5 border border-slate-200 rounded-xl focus:border-[#006A4E] focus:ring-1 focus:ring-[#006A4E]"
                      />
                    </div>
                    
                    <div className="space-y-1.5">
                      <label className="text-[11px] uppercase tracking-wider font-extrabold text-slate-500 block">Founder Name *</label>
                      <input
                        type="text"
                        placeholder="e.g. Thokozani"
                        value={formFounderName}
                        onChange={(e) => setFormFounderName(e.target.value)}
                        className="w-full text-xs px-3.5 py-2.5 border border-slate-200 rounded-xl focus:border-[#006A4E] focus:ring-1 focus:ring-[#006A4E]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[11px] uppercase tracking-wider font-extrabold text-slate-500 block">Enterprise Province</label>
                      <select
                        value={formProvince}
                        onChange={(e) => setFormProvince(e.target.value)}
                        className="w-full text-xs px-3.5 py-2.5 border border-slate-200 rounded-xl focus:border-[#006A4E] focus:ring-1 focus:ring-[#006A4E] bg-white cursor-pointer"
                      >
                        <option value="Gauteng">Gauteng</option>
                        <option value="Western Cape">Western Cape</option>
                        <option value="KwaZulu-Natal">KwaZulu-Natal</option>
                        <option value="Eastern Cape">Eastern Cape</option>
                        <option value="Limpopo">Limpopo</option>
                        <option value="Mpumalanga">Mpumalanga</option>
                        <option value="North West">North West</option>
                        <option value="Free State">Free State</option>
                        <option value="Northern Cape">Northern Cape</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11px] uppercase tracking-wider font-extrabold text-slate-500 block">Enterprise Sector</label>
                      <select
                        value={formSector}
                        onChange={(e) => setFormSector(e.target.value)}
                        className="w-full text-xs px-3.5 py-2.5 border border-slate-200 rounded-xl focus:border-[#006A4E] focus:ring-1 focus:ring-[#006A4E] bg-white cursor-pointer"
                      >
                        <option value="Retail & Consumer Goods">Retail & Consumer Goods</option>
                        <option value="Agri-processing & Distribution">Agri-processing & Distribution</option>
                        <option value="Technology & Repair Services">Technology & Repair Services</option>
                        <option value="Construction & Logistics">Construction & Logistics</option>
                        <option value="Textiles & Creative Trades">Textiles & Creative Trades</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[11px] uppercase tracking-wider font-extrabold text-slate-500 block">Select Logo Preset Theme</label>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
                      {logoPresets.map((preset) => (
                        <button
                          key={preset.value}
                          type="button"
                          onClick={() => setFormLogoPreset(preset.value)}
                          className={`p-3 rounded-lg border-2 text-[10px] font-bold text-center transition-all cursor-pointer flex flex-col items-center gap-1.5 ${
                            formLogoPreset === preset.value 
                              ? 'border-[#006A4E] bg-[#006A4E]/5' 
                              : 'border-slate-150 bg-white hover:border-slate-300'
                          }`}
                        >
                          <span className={`w-6 h-6 rounded-md flex items-center justify-center font-black ${preset.bgClass}`}>
                            {formBusinessName ? formBusinessName[0]?.toUpperCase() : 'B'}
                          </span>
                          <span>{preset.label}</span>
                        </button>
                      ))}
                    </div>

                    <div className="space-y-4 border-t border-slate-100 pt-4 mt-2">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Logo URL Input */}
                        <div className="space-y-1.5">
                          <label className="text-[11px] uppercase tracking-wider font-extrabold text-slate-500 block">Or Paste Custom Logo URL</label>
                          <input
                            type="text"
                            placeholder="e.g. https://domain.com/logo.png"
                            value={formLogoPreset.startsWith('data:') ? '' : formLogoPreset}
                            onChange={(e) => setFormLogoPreset(e.target.value)}
                            className="w-full text-xs px-3.5 py-2.5 border border-slate-200 rounded-xl focus:border-[#006A4E] focus:ring-1 focus:ring-[#006A4E]"
                          />
                        </div>
                        
                        {/* Custom Logo File Selector */}
                        <div className="space-y-1.5">
                          <label className="text-[11px] uppercase tracking-wider font-extrabold text-slate-500 block">Or Upload Logo Image File</label>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleLogoFileChange}
                            className="text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-[10px] file:font-semibold file:bg-[#006A4E]/10 file:text-[#006A4E] hover:file:bg-[#006A4E]/15 cursor-pointer w-full text-left"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Step 2 Content */}
              {wizardStep === 2 && (
                <div className="space-y-5 animate-fade-in text-left">
                  <div className="space-y-1.5">
                    <label className="text-[11px] uppercase tracking-wider font-extrabold text-slate-500 block">Showcase Story Highlight Title *</label>
                    <input
                      type="text"
                      placeholder="e.g. Secured Wholesale Retail Supply Contract"
                      value={formTitle}
                      onChange={(e) => setFormTitle(e.target.value)}
                      className="w-full text-xs px-3.5 py-2.5 border border-slate-200 rounded-xl focus:border-[#006A4E] focus:ring-1 focus:ring-[#006A4E]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[11px] uppercase tracking-wider font-extrabold text-slate-500 block">The Success Narrative Journey *</label>
                    <textarea
                      placeholder="Give a brief description of how your business achieved this. (e.g. We integrated our weekly sales checkout logs and climbed to an active Level 1 stand...)"
                      value={formDescription}
                      onChange={(e) => setFormDescription(e.target.value)}
                      rows={3}
                      className="w-full text-xs p-3.5 border border-slate-200 rounded-xl focus:border-[#006A4E] focus:ring-1 focus:ring-[#006A4E]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[11px] uppercase tracking-wider font-extrabold text-slate-500 block">Critical Challenges Overcome (The Obstacle)</label>
                    <textarea
                      placeholder="What regulatory or funding barriers existed before? (e.g. Handing tax pins manually or lack of credit standing...)"
                      value={formChallenges}
                      onChange={(e) => setFormChallenges(e.target.value)}
                      rows={2.5}
                      className="w-full text-xs p-3.5 border border-slate-200 rounded-xl focus:border-[#006A4E] focus:ring-1 focus:ring-[#006A4E]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[11px] uppercase tracking-wider font-extrabold text-slate-500 block">How did SMME411 Assist? (The Catalyst)</label>
                    <textarea
                      placeholder="e.g. Automated our BEE Affidavit certificate filing and verified active CIPC registry parameters..."
                      value={formAssistance}
                      onChange={(e) => setFormAssistance(e.target.value)}
                      rows={2.5}
                      className="w-full text-xs p-3.5 border border-slate-200 rounded-xl focus:border-[#006A4E] focus:ring-1 focus:ring-[#006A4E]"
                    />
                  </div>
                </div>
              )}

              {/* Step 3 Content */}
              {wizardStep === 3 && (
                <div className="space-y-5 animate-fade-in text-left">
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 bg-slate-50 rounded-xl border border-slate-150 space-y-3.5">
                      <h4 className="font-bold text-slate-800 text-[11px] uppercase tracking-wider border-b pb-1.5">📈 Quantified Growth Audit</h4>
                      
                      <div className="grid grid-cols-2 gap-3.5 text-xs">
                        <div className="space-y-1">
                          <label className="text-[10px] text-slate-400 font-mono">Previous Rating</label>
                          <input
                            type="number"
                            value={formBeforeScore}
                            onChange={(e) => setFormBeforeScore(Number(e.target.value))}
                            className="w-full text-xs p-1.5 border border-slate-200 rounded-md bg-white font-mono"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] text-slate-400 font-mono">Platform Compliant Rating</label>
                          <input
                            type="number"
                            value={formAfterScore}
                            onChange={(e) => setFormAfterScore(Number(e.target.value))}
                            className="w-full text-xs p-1.5 border border-slate-200 rounded-md bg-white font-mono animate-pulse"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3.5 text-xs">
                        <div className="space-y-1">
                          <label className="text-[10px] text-slate-400 font-mono">Active Local Staff</label>
                          <input
                            type="number"
                            value={formEmployeeCount}
                            onChange={(e) => setFormEmployeeCount(Number(e.target.value))}
                            className="w-full text-xs p-1.5 border border-slate-200 rounded-md bg-white font-mono"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] text-slate-400 font-mono">Micro Capital Support</label>
                          <input
                            type="text"
                            placeholder="e.g. R25,000"
                            value={formFundingAmount}
                            onChange={(e) => setFormFundingAmount(e.target.value)}
                            className="w-full text-xs p-1.5 border border-slate-200 rounded-md bg-white font-mono"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="p-4 bg-[#006A4E]/5 rounded-xl border border-[#006A4E]/15 space-y-3">
                      <h4 className="font-bold text-[#006A4E] text-[11px] uppercase tracking-wider border-b pb-1.5 flex items-center gap-1">
                        <Video className="w-4 h-4" /> Audio Testimonial Caption
                      </h4>

                      <div className="space-y-1">
                        <label className="text-[10px] text-slate-500 block">Statement narrative to display on active audio visualizer (kept verified!):</label>
                        <textarea
                          placeholder="e.g. This is a gamechanger, we instantly got WHOLESALE supplier access discounts!"
                          value={formTestimonialText}
                          onChange={(e) => setFormTestimonialText(e.target.value)}
                          rows={3}
                          className="w-full text-xs p-2.5 border border-[#006A4E]/20 rounded-lg focus:border-[#006A4E] focus:ring-1 focus:ring-[#006A4E] bg-white"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[11px] uppercase tracking-wider font-extrabold text-slate-500 block">Select Representation Photo preset</label>
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-2.5">
                      {productImagePresets.map((preset) => (
                        <button
                          key={preset.value}
                          type="button"
                          onClick={() => setFormProductImage(preset.value)}
                          className={`p-1.5 rounded-lg border-2 transition-all cursor-pointer overflow-hidden ${
                            formProductImage === preset.value 
                              ? 'border-[#006A4E]' 
                              : 'border-slate-100 bg-white hover:border-slate-350'
                          }`}
                        >
                          <img src={preset.value} alt={preset.label} className="w-full h-12 object-cover rounded-md" referrerPolicy="no-referrer" />
                          <span className="text-[8px] font-mono mt-1 text-slate-500 truncate block text-center">{preset.label}</span>
                        </button>
                      ))}
                    </div>

                    <div className="space-y-4 border-t border-slate-100 pt-4 mt-2">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* URL paste for product photo */}
                        <div className="space-y-1.5">
                          <label className="text-[11px] uppercase tracking-wider font-extrabold text-slate-500 block">Or Paste Custom Business Photo URL</label>
                          <input
                            type="text"
                            placeholder="e.g. https://domain.com/photo.jpg"
                            value={formProductImage.startsWith('data:') ? '' : formProductImage}
                            onChange={(e) => setFormProductImage(e.target.value)}
                            className="w-full text-xs px-3.5 py-2.5 border border-slate-200 rounded-xl focus:border-[#006A4E] focus:ring-1 focus:ring-[#006A4E]"
                          />
                        </div>

                        {/* File upload for product photo */}
                        <div className="space-y-1.5">
                          <label className="text-[11px] uppercase tracking-wider font-extrabold text-slate-500 block">Or Upload Business Photo File</label>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleProductFileChange}
                            className="text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-[10px] file:font-semibold file:bg-[#006A4E]/10 file:text-[#006A4E] hover:file:bg-[#006A4E]/15 cursor-pointer w-full text-left"
                          />
                        </div>
                      </div>

                      {/* Current Business Status select */}
                      <div className="space-y-1.5 text-left pt-2">
                        <label className="text-[11px] uppercase tracking-wider font-extrabold text-slate-500 block font-bold text-slate-700">Current Business Status *</label>
                        <select
                          value={formStatusText}
                          onChange={(e) => setFormStatusText(e.target.value)}
                          className="w-full text-xs px-3.5 py-2.5 border border-slate-200 rounded-xl focus:border-[#006A4E] focus:ring-1 focus:ring-[#006A4E] bg-white cursor-pointer"
                        >
                          <option value="Active">Active</option>
                          <option value="Active & Expanding">Active & Expanding</option>
                          <option value="Active Growth">Active Growth</option>
                          <option value="Contract Active">Contract Active</option>
                          <option value="Seeking Funding">Seeking Funding</option>
                          <option value="Outreach Pending">Outreach Pending</option>
                          <option value="Milestone Achieved">Milestone Achieved</option>
                        </select>
                      </div>
                    </div>
                  </div>
                </div>
              )}

            </div>

            {/* Modal Footer */}
            <div className="bg-slate-50 p-4 px-6 border-t border-slate-201 flex justify-between items-center shrink-0">
              <button
                type="button"
                onClick={() => {
                  if (wizardStep > 1) {
                    setWizardStep(wizardStep - 1);
                  } else {
                    setIsSubmitFormOpen(false);
                  }
                }}
                className="text-xs font-bold text-slate-600 hover:text-slate-900 px-4 py-2 hover:bg-slate-150 rounded-xl transition-colors cursor-pointer"
              >
                {wizardStep === 1 ? 'Cancel' : 'Back'}
              </button>

              <button
                type="button"
                onClick={() => {
                  if (wizardStep < 3) {
                    setWizardStep(wizardStep + 1);
                  } else {
                    handlePublishStory();
                  }
                }}
                className={`bg-[#006A4E] hover:bg-[#00523C] text-white text-xs font-bold px-5 py-2.5 rounded-xl transition-all shadow-xs flex items-center gap-1.5 cursor-pointer`}
              >
                {wizardStep === 3 ? (editingStory ? 'Save Changes' : 'Publish Showcase 🎉') : 'Next Step'}
                {wizardStep < 3 && <ChevronRight className="w-3.5 h-3.5" />}
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
