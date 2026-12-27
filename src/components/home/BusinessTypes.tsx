import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Card } from '../ui/Card';

export function BusinessTypes() {
  const businessTypes = [
    { icon: '🏪', name: 'Spaza Shops', description: 'Corner stores, tuck shops' },
    { icon: '💇', name: 'Salons & Barbers', description: 'Hair, beauty, grooming' },
    { icon: '🍞', name: 'Food & Baking', description: 'Bakeries, catering, restaurants' },
    { icon: '🔨', name: 'Construction', description: 'Building, plumbing, electrical' },
    { icon: '🚚', name: 'Logistics', description: 'Transport, delivery' },
    { icon: '💻', name: 'Tech & Services', description: 'IT, consulting, professional' },
    { icon: '🌾', name: 'Agriculture', description: 'Farming, produce' },
    { icon: '🏭', name: 'Manufacturing', description: 'Production, crafts' }
  ];
  
  return (
    <section className="space-y-6 text-left" id="home-business-types">
      <div className="space-y-1.5">
        <h2 
          className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-100 flex items-center gap-2"
          id="business-types-heading"
        >
          <span className="w-2.5 h-2.5 bg-indigo-500 rounded-full inline-block" />
          For Every Type of Business
        </h2>
        <p className="text-xs sm:text-sm text-slate-400 font-medium" id="business-types-subtitle">
          From spaza shops to startups. From rural villages to city centers.
        </p>
      </div>
      
      <div 
        className="grid grid-cols-2 lg:grid-cols-4 gap-4" 
        id="business-types-grid"
      >
        {businessTypes.map(type => (
          <Card 
            key={type.name} 
            radius="2xl" padding="none"
            className="group relative hover:border-slate-800 hover:bg-slate-800 p-5 shadow-lg transition-all duration-300 hover:scale-[1.02] flex flex-col justify-between gap-4 select-none cursor-pointer" 
            id={`type-card-${type.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}`}
          >
            {/* Top Row with icon and hover indicator */}
            <div className="flex items-center justify-between w-full">
              <div 
                className="w-12 h-12 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-center text-2xl group-hover:scale-110 group-hover:border-slate-700 transition-all duration-300 shadow-inner"
              >
                {type.icon}
              </div>
              <ArrowUpRight className="w-4 h-4 text-slate-600 group-hover:text-slate-100 transition-colors group-hover:translate-x-0.5 group-hover:-translate-y-0.5 duration-300" />
            </div>

            {/* Bottom text */}
            <div className="space-y-1">
              <div className="text-xs sm:text-sm font-black text-slate-100 tracking-wide">
                {type.name}
              </div>
              <div className="text-[11px] text-slate-400 group-hover:text-slate-300 transition-colors leading-normal font-sans">
                {type.description}
              </div>
            </div>

            {/* Accent light underline */}
            <div className="absolute bottom-0 left-4 right-4 h-0.5 bg-gradient-to-r from-blue-500/0 via-indigo-500/40 to-blue-500/0 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          </Card>
        ))}
      </div>
    </section>
  );
}
