// src/components/academy/CourseCard.tsx
import React, { useState } from 'react';
import { Play, Lock, Award, BookOpen, Clock, Layers, ArrowRight, Check } from 'lucide-react';
import { Course } from '../../lib/academy/CourseCatalog';

interface CourseCardProps {
  course: Course;
  locked?: boolean;
  progress?: number;
  onEnroll?: () => void;
  onUpgradePrompt?: () => void;
  onDownloadCertificate?: (courseTitle: string) => void;
}

export function CourseCard({ 
  course, 
  locked = false, 
  progress, 
  onEnroll,
  onUpgradePrompt,
  onDownloadCertificate 
}: CourseCardProps) {
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [downloadUnavailable, setDownloadUnavailable] = useState(false);

  const handleDownload = () => {
    if (onDownloadCertificate) {
      onDownloadCertificate(course.title);
      setDownloadSuccess(true);
      setTimeout(() => setDownloadSuccess(false), 3000);
    } else {
      // No real certificate-generation handler was wired by the caller --
      // say so honestly instead of claiming a download that never happened.
      setDownloadUnavailable(true);
      setTimeout(() => setDownloadUnavailable(false), 3000);
    }
  };

  return (
    <div className={`bg-slate-950 border rounded-2xl p-5 flex flex-col justify-between space-y-4 relative overflow-hidden transition-all duration-300 ${
      locked 
        ? 'border-slate-800 opacity-80 hover:opacity-100' 
        : progress !== undefined && progress === 100
        ? 'border-emerald-500/30 bg-radial-gradient from-emerald-950/10 to-transparent'
        : 'border-slate-800 hover:border-slate-700 hover:shadow-lg hover:-translate-y-0.5'
    }`}>
      
      {/* Popularity Badge or Completion State */}
      <div className="flex items-center justify-between">
        <span className="text-[8px] font-mono font-bold bg-slate-900 border border-slate-800 px-2 py-0.5 rounded text-amber-400">
          {course.popularity}
        </span>
        
        {progress !== undefined && progress === 100 && (
          <span className="text-[8px] font-mono font-bold bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded text-emerald-400 inline-flex items-center gap-0.5 animate-pulse">
            <Award className="w-2.5 h-2.5" />
            COMPLETED
          </span>
        )}
      </div>

      {/* Course Title */}
      <div className="space-y-1">
        <h3 className="text-xs font-black text-slate-100 leading-snug tracking-tight">
          {course.title}
        </h3>
        
        {/* Course Duration & Modules */}
        <div className="flex items-center gap-3 text-[9px] text-slate-500 font-mono pt-1">
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3 h-3 text-slate-400" />
            {course.duration}
          </span>
          <span className="inline-flex items-center gap-1">
            <Layers className="w-3 h-3 text-slate-400" />
            {course.modules} MODULES
          </span>
        </div>
      </div>

      {/* Included checklist tags (slice 0 to 2) */}
      <div className="space-y-1">
        <div className="flex flex-wrap gap-1">
          {course.includes.slice(0, 2).map((item, idx) => (
            <span key={idx} className="text-[8px] font-mono select-none px-2 py-0.5 rounded bg-slate-900 text-slate-400 border border-slate-800">
              ✓ {item}
            </span>
          ))}
          {course.includes.length > 2 && (
            <span className="text-[7.5px] font-mono font-bold text-indigo-400 bg-indigo-950/20 px-1.5 py-0.5 rounded">
              +{course.includes.length - 2} more
            </span>
          )}
        </div>
      </div>

      {/* Progress Track */}
      {progress !== undefined && (
        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between text-[8px] font-mono font-black">
            <span className="text-slate-500">SAVED PROGRESSION</span>
            <span className="text-slate-300">{progress}% COMPLETE</span>
          </div>
          <div className="w-full bg-slate-900 border border-slate-800 h-2 rounded-full overflow-hidden p-0.5">
            <div 
              className={`h-full rounded-full transition-all duration-700 ${
                progress === 100 ? 'bg-emerald-500' : 'bg-gradient-to-r from-blue-500 to-indigo-500'
              }`} 
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {/* Bottom Actions based on lock / progress */}
      <div className="pt-2 border-t border-slate-900">
        
        {locked ? (
          <div className="flex items-center justify-between gap-2">
            <span className="text-[9px] font-mono text-slate-500 inline-flex items-center gap-1">
              <Lock className="w-3 h-3" />
              Locked on Tier 1
            </span>
            <button 
              onClick={onUpgradePrompt}
              className="px-3 py-1 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/20 text-indigo-400 font-bold text-[9px] uppercase tracking-wider rounded-lg transition-all"
            >
              Upgrade →
            </button>
          </div>
        ) : progress === undefined ? (
          <button 
            onClick={onEnroll}
            className="w-full py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 font-black text-[9px] uppercase tracking-widest rounded-xl transition-all inline-flex items-center justify-center gap-1 hover:text-slate-100"
          >
            <BookOpen className="w-3 h-3" />
            Enroll Now
            <span className="text-[7.5px] bg-emerald-500/25 border border-emerald-500/30 text-emerald-400 px-1 py-0.5 rounded ml-1 font-mono font-bold">FREE</span>
          </button>
        ) : progress === 100 ? (
          <div className="space-y-2">
            <div className="text-[9.5px] text-emerald-400 font-bold flex items-center gap-1 justify-center py-1">
              <Check className="w-3.5 h-3.5" /> Certificate Earned
            </div>
            <button 
              onClick={handleDownload}
              className="w-full py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-[9px] uppercase tracking-widest rounded-xl transition-all inline-flex items-center justify-center gap-1"
            >
              Download PDF Cert
            </button>
            {downloadSuccess && (
              <p className="text-[7.5px] text-emerald-400 font-mono text-center animate-fade-in pt-0.5">
                ✓ Certificate downloaded successfully!
              </p>
            )}
            {downloadUnavailable && (
              <p className="text-[7.5px] text-amber-400 font-mono text-center animate-fade-in pt-0.5">
                Certificate downloads aren't available yet.
              </p>
            )}
          </div>
        ) : (
          <button 
            onClick={onEnroll} // Resume
            className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-black text-[9px] uppercase tracking-widest rounded-xl transition-all inline-flex items-center justify-center gap-1"
          >
            <Play className="w-3 h-3 fill-current" />
            Resume Course
          </button>
        )}

      </div>

    </div>
  );
}
