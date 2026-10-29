// src/components/onboarding/BusinessTypeSelector.tsx
import React from 'react';
import { 
  Store, 
  Scissors, 
  HardHat, 
  Sprout, 
  Utensils, 
  Shirt, 
  Briefcase, 
  FileText,
  Sparkles
} from 'lucide-react';

export interface BusinessType {
  id: string;
  label: string;
  icon: string;
  lucideIcon: any;
  features: string[];
}

export const BUSINESS_TYPES: BusinessType[] = [
  { id: 'spaza', label: 'Spaza Shop', icon: '🏪', lucideIcon: Store, features: ['inventory', 'suppliers', 'sales'] },
  { id: 'salon', label: 'Salon / Beauty', icon: '💇', lucideIcon: Scissors, features: ['booking', 'clients', 'products'] },
  { id: 'construction', label: 'Construction', icon: '🏗️', lucideIcon: HardHat, features: ['projects', 'invoices', 'compliance'] },
  { id: 'agriculture', label: 'Agriculture', icon: '🌾', lucideIcon: Sprout, features: ['suppliers', 'inventory', 'funding'] },
  { id: 'restaurant', label: 'Restaurant / Cafe', icon: '🍽️', lucideIcon: Utensils, features: ['inventory', 'staff', 'sales'] },
  { id: 'clothing', label: 'Clothing & Fashion', icon: '👗', lucideIcon: Shirt, features: ['inventory', 'sales', 'marketing'] },
  { id: 'services', label: 'Business Services', icon: '💼', lucideIcon: Briefcase, features: ['clients', 'invoicing', 'portfolio'] },
  { id: 'freelancer', label: 'Freelancer', icon: '✍️', lucideIcon: FileText, features: ['clients', 'portfolio', 'invoicing'] },
];

interface BusinessTypeSelectorProps {
  onSelect: (typeId: string) => void;
}

export function BusinessTypeSelector({ onSelect }: BusinessTypeSelectorProps) {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl max-w-4xl mx-auto" id="business-type-selector-container">
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center p-3 bg-indigo-500/10 rounded-2xl text-indigo-400 border border-indigo-500/20 mb-4 animate-bounce">
          <Sparkles className="w-6 h-6" />
        </div>
        <h2 className="text-2xl font-black text-slate-100 tracking-tight sm:text-3xl">What type of business do you run?</h2>
        <p className="text-slate-400 mt-2 text-sm max-w-lg mx-auto">
          We will tailor your SMME411 dashboard, regulatory workflows, and recommended opportunities based on your category.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        {BUSINESS_TYPES.map((type) => {
          const IconComponent = type.lucideIcon;
          return (
            <button
              key={type.id}
              id={`btn-biz-type-${type.id}`}
              onClick={() => onSelect(type.id)}
              className="group relative flex flex-col items-center justify-center p-6 bg-slate-950/60 border border-slate-800 hover:border-indigo-500/50 hover:bg-indigo-950/20 rounded-2xl transition-all duration-300 text-center cursor-pointer hover:-translate-y-1 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 focus:ring-offset-slate-900"
            >
              <div className="w-12 h-12 rounded-full bg-slate-900 group-hover:bg-indigo-600/10 flex items-center justify-center text-slate-400 group-hover:text-indigo-400 transition-colors duration-300 mb-4">
                <IconComponent className="w-6 h-6" />
              </div>
              
              <div className="text-3xl mb-1 filter drop-shadow">{type.icon}</div>
              <h4 className="text-sm font-bold text-slate-200 group-hover:text-slate-100 transition-colors duration-300">
                {type.label}
              </h4>
              
              <div className="mt-2.5 flex flex-wrap gap-1 justify-center opacity-40 group-hover:opacity-80 transition-opacity duration-300">
                {type.features.map((feat) => (
                  <span key={feat} className="px-1.5 py-0.5 bg-slate-800 text-[9px] font-mono text-slate-400 rounded">
                    {feat}
                  </span>
                ))}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
