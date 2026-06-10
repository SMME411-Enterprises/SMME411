import React from 'react';
import { 
  Building2, 
  Users, 
  Award, 
  Globe, 
  Mail, 
  Phone, 
  MapPin, 
  Facebook, 
  Twitter, 
  Linkedin, 
  Instagram, 
  Youtube,
  ShieldCheck
} from 'lucide-react';
import { LogoSMME411 } from './LogoSMME411';

interface FooterAboutUsProps {
  onNavigate?: (tab: any) => void;
  triggerNotification?: (title: string, msg: string, type: 'success' | 'alert' | 'info') => void;
}

export function FooterAboutUs({ onNavigate, triggerNotification }: FooterAboutUsProps) {
  const handleNavClick = (tab: any, label: string) => {
    if (onNavigate) {
      onNavigate(tab);
      try {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch (scrollError) {
        console.warn('DOM window.scrollTo is restricted or unavailable:', scrollError);
      }
    }
    if (triggerNotification) {
      triggerNotification(`${label} Section`, `Showing the ${label} hub.`, 'info');
    }
  };

  return (
    <div className="bg-slate-900 text-white border-t border-slate-850 p-8 md:p-12 mt-12 w-full font-sans">
      <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-8">
        
        {/* Column 1: Brand & Story */}
        <div className="space-y-4">
          <LogoSMME411 size={36} withText={true} />
          <p className="text-xs text-slate-400 leading-relaxed font-sans mt-2">
            South Africa's first AI-powered business operating system for 
            spaza shops and small businesses. We help you register, get funded, and grow.
          </p>
          <div className="flex items-center gap-3 pt-2 font-mono">
            <a href="https://facebook.com/smme411" target="_blank" rel="noopener noreferrer" className="text-slate-400 hover:text-smme-amber transition-colors cursor-pointer" aria-label="Facebook">
              <Facebook size={18} />
            </a>
            <a href="https://twitter.com/smme411" target="_blank" rel="noopener noreferrer" className="text-slate-400 hover:text-smme-amber transition-colors cursor-pointer" aria-label="Twitter">
              <Twitter size={18} />
            </a>
            <a href="https://linkedin.com/company/smme411" target="_blank" rel="noopener noreferrer" className="text-slate-400 hover:text-smme-amber transition-colors cursor-pointer" aria-label="LinkedIn">
              <Linkedin size={18} />
            </a>
            <a href="https://instagram.com/smme411" target="_blank" rel="noopener noreferrer" className="text-slate-400 hover:text-smme-amber transition-colors cursor-pointer" aria-label="Instagram">
              <Instagram size={18} />
            </a>
            <a href="https://youtube.com/@smme411" target="_blank" rel="noopener noreferrer" className="text-slate-400 hover:text-smme-amber transition-colors cursor-pointer" aria-label="YouTube">
              <Youtube size={18} />
            </a>
          </div>
        </div>

        {/* Column 2: Our Story */}
        <div>
          <h3 className="text-xs font-black mb-4 text-white uppercase tracking-wider font-mono">Our Story</h3>
          <ul className="space-y-3 font-sans">
            <li className="flex gap-2">
              <span className="font-bold text-smme-amber text-xs min-w-[40px]">2024</span>
              <p className="text-xs text-slate-400">Founded to solve township business formalization gap</p>
            </li>
            <li className="flex gap-2">
              <span className="font-bold text-smme-amber text-xs min-w-[40px]">2025</span>
              <p className="text-xs text-slate-400">First 1,000 businesses onboarded</p>
            </li>
            <li className="flex gap-2">
              <span className="font-bold text-smme-amber text-xs min-w-[40px]">2026</span>
              <p className="text-xs text-slate-400">R 5M+ in funding unlocked for SMMEs</p>
            </li>
          </ul>
        </div>

        {/* Column 3: Our Impact */}
        <div>
          <h3 className="text-xs font-black mb-4 text-white uppercase tracking-wider font-mono">Our Impact</h3>
          <div className="grid grid-cols-2 gap-3 font-sans">
            <div className="text-center bg-slate-950/40 p-2 rounded-xl border border-slate-800">
              <span className="block text-base font-bold text-smme-amber">2,500+</span>
              <span className="text-[9px] text-slate-400">Businesses Supported</span>
            </div>
            <div className="text-center bg-slate-950/40 p-2 rounded-xl border border-slate-800">
              <span className="block text-base font-bold text-smme-amber">R 12.4M</span>
              <span className="text-[9px] text-slate-400">Funding Unlocked</span>
            </div>
            <div className="text-center bg-slate-950/40 p-2 rounded-xl border border-slate-800">
              <span className="block text-base font-bold text-smme-amber">1,800+</span>
              <span className="text-[9px] text-slate-400">Jobs Created</span>
            </div>
            <div className="text-center bg-slate-950/40 p-2 rounded-xl border border-slate-800">
              <span className="block text-base font-bold text-smme-amber">23</span>
              <span className="text-[9px] text-slate-400">Townships Active</span>
            </div>
          </div>
        </div>

        {/* Column 4: Quick Links */}
        <div>
          <h3 className="text-xs font-black mb-4 text-white uppercase tracking-wider font-mono">Quick Links</h3>
          <ul className="space-y-2 text-slate-400 text-xs font-sans">
            <li>
              <button onClick={() => handleNavClick('about', 'About Us')} className="hover:text-smme-amber text-left transition-colors cursor-pointer block font-medium">
                About Us
              </button>
            </li>
            <li>
              <button onClick={() => handleNavClick('help', 'Contact Us')} className="hover:text-smme-amber text-left transition-colors cursor-pointer block font-medium">
                Contact Us
              </button>
            </li>
            <li>
              <button onClick={() => handleNavClick('academy', 'Academy Careers')} className="hover:text-smme-amber text-left transition-colors cursor-pointer block font-medium">
                Careers & Training
              </button>
            </li>
            <li>
              <button onClick={() => handleNavClick('home', 'Press & Media')} className="hover:text-smme-amber text-left transition-colors cursor-pointer block font-medium">
                Press & Media
              </button>
            </li>
            <li>
              <button onClick={() => handleNavClick('home', 'Help Hub')} className="hover:text-smme-amber text-left transition-colors cursor-pointer block font-medium">
                Platform Blog Guide
              </button>
            </li>
            <li>
              <button onClick={() => handleNavClick('help', 'Support FAQ')} className="hover:text-smme-amber text-left transition-colors cursor-pointer block font-medium">
                FAQ & Tickets
              </button>
            </li>
          </ul>
        </div>

        {/* Column 5: Contact Info */}
        <div className="space-y-4">
          <h3 className="text-xs font-black text-white uppercase tracking-wider font-mono">Contact Info</h3>
          <div className="space-y-2.5 text-xs text-slate-400 font-sans">
            <div className="flex items-center gap-2">
              <Mail size={14} className="text-slate-400 shrink-0" />
              <a href="mailto:info@smme411.biz" className="hover:text-smme-amber transition-colors">info@smme411.biz</a>
            </div>
            <div className="flex items-center gap-2">
              <Phone size={14} className="text-slate-400 shrink-0" />
              <a href="tel:+27101234567" className="hover:text-smme-amber transition-colors">+27 (0) 10 123 4567</a>
            </div>
            <div className="flex items-center gap-2">
              <MapPin size={14} className="text-slate-400 shrink-0" />
              <span>Johannesburg, South Africa</span>
            </div>
          </div>
          <div className="pt-2">
            <a 
              href="https://wa.me/27768883000" 
              target="_blank" 
              rel="noopener noreferrer" 
              className="inline-flex items-center gap-1.5 bg-[#25D366] hover:opacity-95 font-bold px-4 py-2 rounded-full text-xs text-white transition-all shadow shadow-[#25D366]/20 duration-200"
            >
              <span>💬</span> Chat on WhatsApp
            </a>
          </div>
        </div>
      </div>

      {/* Copyright & Legal */}
      <div className="max-w-7xl mx-auto mt-8 pt-6 border-t border-slate-800 flex flex-col sm:flex-row justify-between items-center gap-4 text-xs text-slate-500 font-mono">
        <div>
          © 2024 SMME411. All rights reserved.
        </div>
        <div className="flex items-center gap-4">
          <button onClick={() => handleNavClick('passport', 'Privacy Policy')} className="hover:text-smme-amber transition-colors cursor-pointer">Privacy Policy</button>
          <button onClick={() => handleNavClick('passport', 'Terms of Service')} className="hover:text-smme-amber transition-colors cursor-pointer">Terms of Service</button>
          <button onClick={() => handleNavClick('passport', 'POPIA Compliance')} className="hover:text-smme-amber transition-colors cursor-pointer">POPIA Compliance</button>
        </div>
      </div>
    </div>
  );
}
