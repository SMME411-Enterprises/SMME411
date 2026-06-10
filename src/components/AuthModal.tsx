import React, { useState } from 'react';
import { 
  X, 
  Lock, 
  User, 
  Building2, 
  Mail, 
  ShieldCheck, 
  Briefcase, 
  Scale, 
  Eye, 
  Check, 
  Sparkles,
  Info
} from 'lucide-react';
import { UserRole } from '../types';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  authMode: 'login' | 'signup';
  setAuthMode: (mode: 'login' | 'signup') => void;
  onAuthenticate: (session: { 
    owner: string; 
    businessName: string; 
    email: string; 
    role: UserRole;
    industry?: string;
    businessType?: string;
  }) => void;
  triggerNotification: (title: string, desc: string, type: 'success' | 'alert' | 'info') => void;
}

const INDUSTRIES = [
  { value: "Retail & FMCG", label: "🏪 Retail & FMCG" },
  { value: "Food & Hospitality", label: "🍔 Food & Hospitality" },
  { value: "Logistics & Delivery", label: "🚚 Logistics & Delivery" },
  { value: "Agro-processing & Farming", label: "🐓 Agriculture & Farming" },
  { value: "Manufacturing & Fashion", label: "🧵 Light Manufacturing & Textiles" },
  { value: "Personal Care & Services", label: "✂️ Personal Care & Services" },
  { value: "Tech & Digital Hub", label: "💻 Tech & Digital Services" },
  { value: "Construction & Engineering", label: "⚒️ Automotive & Construction" },
  { value: "Creative & Entertainment", label: "🎭 Creative & Entertainment" },
  { value: "Education & Childcare", label: "📚 Education & Childcare" },
  { value: "Waste & Recycling Hub", label: "♻️ Waste & Green Recycling" },
  { value: "Professional Security & Cleaning", label: "🛡️ Security, Safety & Cleaning" }
];

const BUSINESS_TYPES: Record<string, string[]> = {
  "Retail & FMCG": ["Spaza Shop", "General Dealer", "Street Food Vendor", "Wholesale Node", "Cold-Chain Supplier", "Cosmetics Stall", "Mbhaco & Traditional Wear Shop"],
  "Food & Hospitality": ["Local Tavern / Shebeen", "Fast Food/Shisanyama Eatery", "Catering Service", "Beverage Depot", "Bakery & Confectionery Node", "Chaf Pozi/Social Lounge"],
  "Logistics & Delivery": ["E-Hailing Taxi", "Local Delivery Rider", "Spaza Logistics Coordinator", "Township Freight & Courier", "Tuk-Tuk Shuttle Node", "Commuter Taxi Fleet"],
  "Agro-processing & Farming": ["Poultry Farm", "Vegetables & Greens Greenhouse", "Animal Feed Supplier", "Butchery Stall", "Community Hydroponic Farm", "Egg Distribution Depot"],
  "Manufacturing & Fashion": ["Tailoring & Sewing Dressmaker", "Brick & Block Yard", "Leather Craft & Shoe Design", "Woodworker & Carpenter", "Uniform Manufacturer", "Fencing & Gate Welder"],
  "Personal Care & Services": ["Hair Salon & Barber Shop", "Laundromat Service", "Daycare / Early Creche", "Eco Car Wash Station", "Nail & Beauty Studio", "Community Funeral Parlour"],
  "Tech & Digital Hub": ["Internet Cafe & Printing Point", "Computer Support Shop", "Mobile Money Agent", "Digital Content Studio", "Solar Battery Charging Point", "Wifi Mesh Hotspot Retailer"],
  "Construction & Engineering": ["Auto Mechanic Workshop", "Welding & Steel Fabrication", "Home Electrician / Solar Installer", "Plumbing & Appliance Repair", "Panel Beating & Spray Painting", "Glazing & Window Fitting"],
  "Creative & Entertainment": ["Shisanyama DJ / Sound Hire", "Gaming & Playstation Arcade", "Local Cinema Booth", "Photography Studio", "Handmade Curio Shop", "Performing Arts Center"],
  "Education & Childcare": ["Private Homework Club", "Community Creche", "Informal Coding Academy", "Adult Literacy Center", "Music & Dance School", "Sports coaching hub"],
  "Waste & Recycling Hub": ["Scrap Metal Buyback Depot", "Plastic Reclamation Point", "Cardboard Baler Node", "E-Waste Refurbisher", "Organic Composting Site", "Glass Collector Collective"],
  "Professional Security & Cleaning": ["Commercial Office Cleaners", "Neighbourhood Watch Patrol Group", "CCTV Installer Partner", "Key Cutting & Locksmith Shop", "Residential Deep Cleaners", "Community Security Stewards"]
};

export default function AuthModal({
  isOpen,
  onClose,
  authMode,
  setAuthMode,
  onAuthenticate,
  triggerNotification
}: AuthModalProps) {
  // Inputs
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('••••••••');
  const [ownerName, setOwnerName] = useState('');
  const [spazaName, setSpazaName] = useState('');
  const [role, setRole] = useState<UserRole>('trader');
  const [isDemoAutoload, setIsDemoAutoload] = useState(false);
  const [industry, setIndustry] = useState('Retail & FMCG');
  const [businessType, setBusinessType] = useState('Spaza Shop');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Set values based on inputs or presets
    const finalOwner = ownerName || (authMode === 'login' ? "Thokozani Nkwanyana" : "Kasi Trader Guest");
    const finalBusiness = spazaName || (authMode === 'login' ? "Gugulethu Spaza Traders" : "New Kasi Enterprise");
    const finalEmail = email || "trader@kasi411.co.za";

    onAuthenticate({
      owner: finalOwner,
      businessName: finalBusiness,
      email: finalEmail,
      role: role,
      industry: authMode === 'signup' ? industry : "Retail & FMCG",
      businessType: authMode === 'signup' ? businessType : "Spaza Shop"
    });

    const roleLabels: Record<UserRole, string> = {
      trader: "Spaza Trader Dashboard Clearance",
      investor: "Premium Capital Investor Pipeline Access",
      municipal: "Municipal Bylaw Inspector Audit Clearance",
      admin: "Global Terminal Administrative Operations"
    };

    triggerNotification(
      "Session Authenticated ✓", 
      `Successfully signed in as ${finalOwner}. Role unlocked: [${roleLabels[role]}].`, 
      "success"
    );
    onClose();
  };

  const handleAutoloadDemo = (demoType: 'trader' | 'investor' | 'municipal') => {
    setIsDemoAutoload(true);
    setTimeout(() => {
      if (demoType === 'trader') {
        onAuthenticate({
          owner: "Thokozani Nkwanyana",
          businessName: "Gugulethu Spaza Traders",
          email: "thoko@spaza411.co.za",
          role: 'trader'
        });
        triggerNotification("Demo Autoloaded", "Loaded default Trader profile: Thokozani, Gugulethu Spaza", "info");
      } else if (demoType === 'investor') {
        onAuthenticate({
          owner: "Yuvika Naidoo",
          businessName: "Vuka Kasi Capital Advisory",
          email: "yuvika@vukacapital.co.za",
          role: 'investor'
        });
        triggerNotification("Demo Investor Loaded", "Loaded Investor profile: Yuvika, Capital Pipeline enabled", "success");
      } else if (demoType === 'municipal') {
        onAuthenticate({
          owner: "Cllr Siphiwe Dumisani",
          businessName: "City of Cape Town Bylaw Enforcement",
          email: "siphiwe.dumisani@capetown.gov.za",
          role: 'municipal'
        });
        triggerNotification("Demo Regulator Loaded", "Loaded Municipal inspector profile: Cllr Siphiwe, SLA audit model", "info");
      }
      setIsDemoAutoload(false);
      onClose();
    }, 450);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in" id="auth-modal-screen">
      <div 
        className="relative w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl relative flex flex-col gap-5 font-sans overflow-hidden"
        id="auth-modal-card"
      >
        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full blur-2xl -z-10"></div>
        
        {/* Header bar of modal */}
        <div className="flex items-center justify-between border-b border-slate-805 pb-3">
          <div>
            <h3 className="text-base font-black text-white flex items-center gap-1.5">
              <Lock className="w-4 h-4 text-blue-500 animate-pulse" />
              {authMode === 'login' ? 'Login to Connected OS' : 'Register New Kasi Ledger'}
            </h3>
            <p className="text-[10px] text-slate-400 font-medium">SMME411 Encrypted Ledger Network Node</p>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 text-slate-455 hover:text-white hover:bg-slate-800 rounded-xl transition-all"
            id="close-auth-modal"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Demo Fast Sandbox Login selections */}
        <div className="bg-slate-950 p-4 rounded-2xl border border-slate-850 space-y-2">
          <span className="text-[9px] font-black text-indigo-400 uppercase tracking-widest block font-mono flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-yellow-500" /> Fast-Track Demo Presets (User Roles & Simulation)
          </span>
          <p className="text-[9.5px] text-slate-400 leading-normal font-sans">
            Auto-configure user credentials, verify permissions dynamically, and see customized operational dashboards immediately.
          </p>
          <div className="grid grid-cols-3 gap-2 pt-1 font-mono text-[9px] font-extrabold uppercase">
            <button 
              onClick={() => handleAutoloadDemo('trader')}
              disabled={isDemoAutoload}
              className="bg-slate-900 border border-slate-800 hover:border-blue-400/55 p-2 rounded-xl text-blue-400 hover:text-blue-300 transition-all flex flex-col items-center gap-1.5"
            >
              <User className="w-3.5 h-3.5" />
              Trader
            </button>
            <button 
              onClick={() => handleAutoloadDemo('investor')}
              disabled={isDemoAutoload}
              className="bg-slate-900 border border-slate-800 hover:border-emerald-400/55 p-2 rounded-xl text-emerald-400 hover:text-emerald-300 transition-all flex flex-col items-center gap-1.5"
            >
              <Briefcase className="w-3.5 h-3.5" />
              Investor
            </button>
            <button 
              onClick={() => handleAutoloadDemo('municipal')}
              disabled={isDemoAutoload}
              className="bg-slate-900 border border-slate-800 hover:border-amber-400/55 p-2 rounded-xl text-amber-400 hover:text-amber-300 transition-all flex flex-col items-center gap-1.5"
            >
              <Scale className="w-3.5 h-3.5" />
              Regulator
            </button>
          </div>
        </div>

        {/* Auth form input fields */}
        <form onSubmit={handleSubmit} className="space-y-4 text-xs font-sans">
          
          {/* Email input */}
          <div className="space-y-1">
            <label className="font-extrabold text-slate-300 block">Encrypted Login Email</label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input 
                type="email"
                placeholder="eg. trader@spaza411.co.za"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-slate-950 border border-slate-850 px-9 py-2.5 rounded-xl text-white outline-none focus:border-slate-700"
                id="auth-input-email"
              />
            </div>
          </div>

          {authMode === 'signup' && (
            <>
              {/* Spaza Owner Name */}
              <div className="space-y-1">
                <label className="font-extrabold text-slate-300 block">Proprietor Name</label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <input 
                    type="text"
                    required
                    placeholder="eg. Thokozani Nkwanyana"
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-850 px-9 py-2.5 rounded-xl text-white outline-none focus:border-slate-700 font-sans"
                    id="auth-input-owner"
                  />
                </div>
              </div>

              {/* Spaza Business Name */}
              <div className="space-y-1">
                <label className="font-extrabold text-slate-300 block">Kasi Business Name</label>
                <div className="relative">
                  <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <input 
                    type="text"
                    required
                    placeholder="eg. Gugulethu Spaza Traders"
                    value={spazaName}
                    onChange={(e) => setSpazaName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-850 px-9 py-2.5 rounded-xl text-white outline-none focus:border-slate-700 font-sans"
                    id="auth-input-biz"
                  />
                </div>
              </div>

              {/* Choose Sector / Industry Selection */}
              <div className="space-y-1">
                <label className="font-extrabold text-slate-300 block">Industrial Sector</label>
                <select
                  value={industry}
                  onChange={(e) => {
                    const selectedSec = e.target.value;
                    setIndustry(selectedSec);
                    setBusinessType(BUSINESS_TYPES[selectedSec]?.[0] || '');
                  }}
                  className="w-full bg-slate-950 border border-slate-850 px-3 py-2.5 rounded-xl text-slate-200 outline-none focus:border-slate-700 font-semibold cursor-pointer"
                  id="auth-input-industry"
                >
                  {INDUSTRIES.map((ind) => (
                    <option key={ind.value} value={ind.value} className="bg-slate-950 text-white">
                      {ind.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Choose Business Type of Choice */}
              <div className="space-y-1">
                <label className="font-extrabold text-slate-300 block">Business Model / Type</label>
                <select
                  value={businessType}
                  onChange={(e) => setBusinessType(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-850 px-3 py-2.5 rounded-xl text-slate-200 outline-none focus:border-slate-700 font-semibold cursor-pointer"
                  id="auth-input-biztype"
                >
                  {(BUSINESS_TYPES[industry] || []).map((t) => (
                    <option key={t} value={t} className="bg-slate-950 text-white">
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}

          {/* User Role selection */}
          <div className="space-y-1">
            <label className="font-extrabold text-slate-300 block">Ecosystem Role Access Clearance</label>
            <div className="grid grid-cols-2 gap-2 text-xxs font-extrabold uppercase">
              <label className={`p-2.5 border rounded-xl flex items-center justify-between cursor-pointer transition-all ${role === 'trader' ? 'bg-blue-650/15 border-blue-500 text-blue-300' : 'bg-slate-950/80 border-slate-850 text-slate-400'}`}>
                <span>Spaza Owner</span>
                <input 
                  type="radio" 
                  name="user-role-select" 
                  checked={role === 'trader'} 
                  onChange={() => setRole('trader')} 
                  className="accent-blue-500"
                />
              </label>

              <label className={`p-2.5 border rounded-xl flex items-center justify-between cursor-pointer transition-all ${role === 'investor' ? 'bg-emerald-650/15 border-emerald-555 text-emerald-300' : 'bg-slate-950/80 border-slate-850 text-slate-400'}`}>
                <span>Donor / Angel</span>
                <input 
                  type="radio" 
                  name="user-role-select" 
                  checked={role === 'investor'} 
                  onChange={() => setRole('investor')} 
                  className="accent-emerald-500"
                />
              </label>

              <label className={`p-2.5 border rounded-xl flex items-center justify-between cursor-pointer transition-all ${role === 'municipal' ? 'bg-amber-650/15 border-amber-555 text-amber-300' : 'bg-slate-950/80 border-slate-850 text-slate-400'}`}>
                <span>By-Law Auditor</span>
                <input 
                  type="radio" 
                  name="user-role-select" 
                  checked={role === 'municipal'} 
                  onChange={() => setRole('municipal')} 
                  className="accent-amber-500"
                />
              </label>

              <label className={`p-2.5 border rounded-xl flex items-center justify-between cursor-pointer transition-all ${role === 'admin' ? 'bg-purple-650/15 border-purple-555 text-purple-300' : 'bg-slate-950/80 border-slate-850 text-slate-400'}`}>
                <span>Platform Admin</span>
                <input 
                  type="radio" 
                  name="user-role-select" 
                  value="admin"
                  checked={role === 'admin'} 
                  onChange={() => setRole('admin')} 
                  className="accent-purple-500"
                />
              </label>
            </div>
          </div>

          {/* Locked indicators */}
          <div className="flex gap-2 p-3 bg-slate-950 border border-slate-850 rounded-xl text-[9px] text-slate-400 leading-relaxed font-sans">
            <Info className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
            <p>
              Your security password is set to sandbox auto-completion. This is an active preview workspace. Session cookies store local settings securely.
            </p>
          </div>

          {/* Submit button */}
          <button 
            type="submit"
            className="w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-550 text-white font-black text-xs rounded-xl shadow-lg shadow-blue-500/20 transition-all uppercase tracking-widest"
            id="auth-submit-trigger"
          >
            {authMode === 'login' ? 'Validate Login Session' : 'Activate Certified Account'}
          </button>
        </form>

        {/* Swap Modes info */}
        <div className="text-[10px] text-center text-slate-400 border-t border-slate-805 pt-3">
          {authMode === 'login' ? (
            <span>Don't have a registered spaza company? <button onClick={() => setAuthMode('signup')} className="text-blue-400 font-extrabold hover:underline">Register CIPC Node</button></span>
          ) : (
            <span>Already have an active workspace profile? <button onClick={() => setAuthMode('login')} className="text-blue-400 font-extrabold hover:underline font-bold">Validate Credentials</button></span>
          )}
        </div>
      </div>
    </div>
  );
}
