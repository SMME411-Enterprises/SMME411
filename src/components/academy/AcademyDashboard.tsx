// src/components/academy/AcademyDashboard.tsx
import React, { useState, useEffect } from 'react';
import { 
  Award, 
  BookOpen, 
  GraduationCap, 
  Sparkles, 
  CheckCircle2, 
  ChevronRight, 
  Trophy, 
  ArrowUpRight,
  Shield, 
  Compass, 
  Layers,
  Coins,
  RefreshCw,
  History,
  Check,
  XCircle,
  HelpCircle,
  Search,
  CheckSquare,
  Sparkle,
  Plus,
  Minus,
  Smartphone,
  CheckSquare as CheckedSquare,
  TrendingUp,
  AlertTriangle,
  Info
} from 'lucide-react';
import { courses, Course } from '../../lib/academy/CourseCatalog';
import { CourseCard } from './CourseCard';
import { safeStorage as localStorage } from '../../lib/safeStorage';

interface AcademyDashboardProps {
  businessType: 'spaza' | 'small_business';
  tier: 'tier1' | 'tier2' | 'tier3';
  onUpgradePrompt?: () => void;
  triggerNotification?: (title: string, desc: string, type: 'success' | 'alert' | 'info') => void;
}

interface Enrollment {
  id: string;
  progress: number;
}

export interface SpazaBounty {
  id: string;
  name: string;
  owner: string;
  township: string;
  registered: boolean;
  whatsappSales: number;
  coursesFinished: number;
  whatsappBountyStatus: 'unqualified' | 'pending_sync' | 'synced';
  academyBountyStatus: 'unqualified' | 'pending_sync' | 'synced';
}

export interface SyncLog {
  id: string;
  timestamp: string;
  spazaName: string;
  owner: string;
  bountyType: string;
  batchId: string;
  amount: number;
  status: 'cleared' | 'pending' | 'failed';
}

export function AcademyDashboard({ businessType, tier, onUpgradePrompt, triggerNotification }: AcademyDashboardProps) {
  const [activeSection, setActiveSection] = useState<'study' | 'bounty'>('study');
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [studyFeedback, setStudyFeedback] = useState<string | null>(null);

  // Bounty state
  const [spazas, setSpazas] = useState<SpazaBounty[]>([]);
  const [syncLogs, setSyncLogs] = useState<SyncLog[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'synced' | 'unqualified'>('all');
  
  // Syncing state
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncFeedback, setSyncFeedback] = useState('');

  const isLocked = tier === 'tier1';

  // Load initial enrollments and bounties
  useEffect(() => {
    // 1. Load Enrollments
    try {
      const raw = localStorage.getItem('supabase_academy_enrollments');
      if (raw) {
        setEnrollments(JSON.parse(raw));
      } else {
        const defaultSet = [{ id: 'f101', progress: 50 }];
        localStorage.setItem('supabase_academy_enrollments', JSON.stringify(defaultSet));
        setEnrollments(defaultSet);
      }
    } catch (e) {
      setEnrollments([{ id: 'f101', progress: 50 }]);
    }

    // 2. Load Spazas & Bounties
    try {
      const rawBounties = localStorage.getItem('supabase_academy_bounties');
      if (rawBounties) {
        setSpazas(JSON.parse(rawBounties));
      } else {
        const defaultBounties: SpazaBounty[] = [
          {
            id: 'spaza-01',
            name: 'Gugulethu Spaza Traders',
            owner: 'Thokozani Nkwanyana',
            township: 'Gugulethu',
            registered: true,
            whatsappSales: 5,
            coursesFinished: 2,
            whatsappBountyStatus: 'pending_sync',
            academyBountyStatus: 'pending_sync'
          },
          {
            id: 'spaza-02',
            name: "Dube Grocery Mart",
            owner: 'Lindiwe Dube',
            township: 'Soweto',
            registered: true,
            whatsappSales: 3,
            coursesFinished: 1,
            whatsappBountyStatus: 'unqualified',
            academyBountyStatus: 'unqualified'
          },
          {
            id: 'spaza-03',
            name: "Thabo's Spaza & Paraffin",
            owner: 'Thabo Mokoena',
            township: 'Soweto',
            registered: false,
            whatsappSales: 6,
            coursesFinished: 0,
            whatsappBountyStatus: 'unqualified',
            academyBountyStatus: 'unqualified'
          },
          {
            id: 'spaza-04',
            name: "Nyanga Fresh Staples",
            owner: 'Esther Ndlovu',
            township: 'Nyanga',
            registered: true,
            whatsappSales: 5,
            coursesFinished: 3,
            whatsappBountyStatus: 'synced',
            academyBountyStatus: 'synced'
          },
          {
            id: 'spaza-05',
            name: "Kasi Mini-Market Wholesalers",
            owner: 'Sipho Zulu',
            township: 'Khayelitsha',
            registered: true,
            whatsappSales: 1,
            coursesFinished: 0,
            whatsappBountyStatus: 'unqualified',
            academyBountyStatus: 'unqualified'
          },
          {
            id: 'spaza-06',
            name: "Soweto Corner Store",
            owner: 'Bongiwe Nkosi',
            township: 'Soweto',
            registered: true,
            whatsappSales: 5,
            coursesFinished: 1,
            whatsappBountyStatus: 'pending_sync',
            academyBountyStatus: 'unqualified'
          }
        ];
        localStorage.setItem('supabase_academy_bounties', JSON.stringify(defaultBounties));
        setSpazas(defaultBounties);
      }
    } catch (e) {
      console.error(e);
    }

    // 3. Load Sync Logs
    try {
      const rawLogs = localStorage.getItem('supabase_academy_sync_logs');
      if (rawLogs) {
        setSyncLogs(JSON.parse(rawLogs));
      } else {
        const defaultLogs: SyncLog[] = [
          {
            id: "tx-7201",
            timestamp: new Date(Date.now() - 48 * 3600000).toLocaleString(),
            spazaName: "Nyanga Fresh Staples",
            owner: "Esther Ndlovu",
            bountyType: "SEFA WhatsApp Integration (R350)",
            batchId: "SEFA-BATCH-409A",
            amount: 350,
            status: "cleared"
          },
          {
            id: "tx-7202",
            timestamp: new Date(Date.now() - 48 * 3600000).toLocaleString(),
            spazaName: "Nyanga Fresh Staples",
            owner: "Esther Ndlovu",
            bountyType: "SMME Academy Training Certification (R350)",
            batchId: "SEFA-BATCH-409A",
            amount: 350,
            status: "cleared"
          }
        ];
        localStorage.setItem('supabase_academy_sync_logs', JSON.stringify(defaultLogs));
        setSyncLogs(defaultLogs);
      }
    } catch (e) {
      console.error(e);
    }
  }, []);

  const saveAndSyncEnrollments = (updated: Enrollment[]) => {
    setEnrollments(updated);
    try {
      localStorage.setItem('supabase_academy_enrollments', JSON.stringify(updated));
    } catch (e) {}
  };

  // Enroll in a Course / Study Sim
  const handleEnrollCourse = (courseId: string) => {
    const exists = enrollments.find(e => e.id === courseId);
    if (!exists) {
      const updated = [...enrollments, { id: courseId, progress: 0 }];
      saveAndSyncEnrollments(updated);
      setStudyFeedback(`Successfully enrolled! Click "Resume Course" to begin module study.`);
      if (triggerNotification) {
        triggerNotification("Course Enrolled", `Began learning "${getCourseTitle(courseId)}"`, "info");
      }
      setTimeout(() => setStudyFeedback(null), 4000);
    } else {
      const updated = enrollments.map(e => {
        if (e.id === courseId) {
          const nextProgress = Math.min(100, e.progress + 25);
          if (nextProgress === 100) {
            setStudyFeedback(`🎉 Congratulations! You have completed "${getCourseTitle(courseId)}" and earned your SMME411 Professional Trade Certificate!`);
            
            // Also attempt to propagate course finish to user's registered spaza (spaza-01)
            incrementUserSpazaCourses();

            if (triggerNotification) {
              triggerNotification(
                "SMME Certificate Earned! 🏆", 
                `Completed "${getCourseTitle(courseId)}". This qualifies you for R350 bounty progress!`, 
                "success"
              );
            }
          } else {
            setStudyFeedback(`Studied Module ${Math.floor(nextProgress / 25)} of 4. Course study is now ${nextProgress}% complete!`);
          }
          return { ...e, progress: nextProgress };
        }
        return e;
      });
      saveAndSyncEnrollments(updated);
      setTimeout(() => setStudyFeedback(null), 5000);
    }
  };

  const getCourseTitle = (courseId: string) => {
    return allCourses.find(c => c.id === courseId)?.title || 'SMME Course';
  };

  // Automatically update the user's personal business courses complete counter when studying
  const incrementUserSpazaCourses = () => {
    const updated = spazas.map(s => {
      if (s.id === 'spaza-01') {
        const nextFinished = s.coursesFinished + 1;
        const eligible = s.registered && nextFinished >= 2;
        let bStatus = s.academyBountyStatus;
        if (eligible && bStatus === 'unqualified') {
          bStatus = 'pending_sync';
        }
        return {
          ...s,
          coursesFinished: nextFinished,
          academyBountyStatus: bStatus
        };
      }
      return s;
    });
    setSpazas(updated);
    try {
      localStorage.setItem('supabase_academy_bounties', JSON.stringify(updated));
    } catch(e){}
  };

  // Combine courses into lists
  const allCourses = [...courses.spaza, ...courses.smallBusiness, ...courses.shared];
  const currentTrackCourses = businessType === 'spaza' ? courses.spaza : courses.smallBusiness;

  // Recommendations are 1 primary course from your track, plus 1 popular shared course
  const recommendedCourses = [
    currentTrackCourses[0],
    courses.shared[0]
  ];

  const getProgress = (id: string) => {
    return enrollments.find(e => e.id === id)?.progress;
  };

  // Get enrolled courses that are still in progress (< 100)
  const learningCourses = enrollments
    .filter(e => e.progress < 100)
    .map(e => {
      const match = allCourses.find(c => c.id === e.id);
      return match ? { ...match, progress: e.progress } : null;
    })
    .filter(Boolean) as (Course & { progress: number })[];

  // Completed certificates (progress === 100)
  const completedCourses = enrollments
    .filter(e => e.progress === 100)
    .map(e => allCourses.find(c => c.id === e.id))
    .filter(Boolean) as Course[];

  // Real completion rate for this learner, derived from their own
  // enrollment history rather than an invented platform-wide figure.
  const completionRate = enrollments.length > 0
    ? Math.round((completedCourses.length / enrollments.length) * 100)
    : 0;

  // -------------------------------------------------------------
  // BOUNTY BREAKDOWN DYNAMIC STATE MUTATORS & CALCS
  // -------------------------------------------------------------
  const updateSpazaValue = (
    id: string, 
    key: 'whatsappSales' | 'coursesFinished' | 'registered', 
    val: number | boolean
  ) => {
    const updated = spazas.map(s => {
      if (s.id === id) {
        const updatedSpaza = { ...s };
        if (key === 'whatsappSales') updatedSpaza.whatsappSales = Math.max(0, val as number);
        if (key === 'coursesFinished') updatedSpaza.coursesFinished = Math.max(0, val as number);
        if (key === 'registered') updatedSpaza.registered = val as boolean;

        // Apply rules: SEFA WhatsApp Integration R350 Bounty
        const waEligible = updatedSpaza.registered && updatedSpaza.whatsappSales >= 5;
        if (waEligible) {
          if (updatedSpaza.whatsappBountyStatus === 'unqualified') {
            updatedSpaza.whatsappBountyStatus = 'pending_sync';
          }
        } else {
          if (updatedSpaza.whatsappBountyStatus === 'pending_sync') {
            updatedSpaza.whatsappBountyStatus = 'unqualified';
          }
        }

        // Apply rules: SMME Academy Certification R350 Bounty
        const acEligible = updatedSpaza.registered && updatedSpaza.coursesFinished >= 2;
        if (acEligible) {
          if (updatedSpaza.academyBountyStatus === 'unqualified') {
            updatedSpaza.academyBountyStatus = 'pending_sync';
          }
        } else {
          if (updatedSpaza.academyBountyStatus === 'pending_sync') {
            updatedSpaza.academyBountyStatus = 'unqualified';
          }
        }

        return updatedSpaza;
      }
      return s;
    });

    setSpazas(updated);
    try {
      localStorage.setItem('supabase_academy_bounties', JSON.stringify(updated));
    } catch (e) {}
  };

  // Sync Action
  const triggerBountySync = () => {
    // Collect all pending sync bounties
    const pendingWhatsapp = spazas.filter(s => s.whatsappBountyStatus === 'pending_sync');
    const pendingAcademy = spazas.filter(s => s.academyBountyStatus === 'pending_sync');

    if (pendingWhatsapp.length === 0 && pendingAcademy.length === 0) {
      if (triggerNotification) {
        triggerNotification(
          "No Pending Bounties", 
          "Adjust a spaza's stats in the roster to qualify them for an R350 bounty payout first!", 
          "alert"
        );
      } else {
        alert("No pending bounties to sync. Increase sales to >= 5 or completed modules to >= 2 to qualify a spaza!");
      }
      return;
    }

    setIsSyncing(true);
    // Used to claim real external calls happening here -- "Connecting to
    // municipal permit registrations & CIPC API...", "Uploading
    // cryptographic training records to SEFA Ledger..." -- while nothing in
    // this function ever contacts CIPC, a municipality, or SEFA. This is a
    // local sandbox ledger only (see the honest disclaimer already shown
    // once the sync completes below); the intermediate steps now say so too.
    setSyncFeedback("🔍 Reviewing eligible bounty entries in this sandbox roster...");

    setTimeout(() => {
      setSyncFeedback("📋 Grouping entries into a sandbox batch...");
      setTimeout(() => {
        setSyncFeedback("🧾 Recording sandbox bounty ledger entries (no real payment)...");
        setTimeout(() => {
          // Commit Sync
          const newLogs: SyncLog[] = [];
          const updatedSpazas = spazas.map(s => {
            const nextSpaza = { ...s };
            const batchNum = `SANDBOX-BATCH-${Math.floor(100+Math.random()*900)}${String.fromCharCode(65 + Math.floor(Math.random()*26))}`;
            
            if (s.whatsappBountyStatus === 'pending_sync') {
              nextSpaza.whatsappBountyStatus = 'synced';
              newLogs.push({
                id: `tx-${Math.floor(10000 + Math.random()*90000)}`,
                timestamp: new Date().toLocaleString(),
                spazaName: s.name,
                owner: s.owner,
                bountyType: "WhatsApp Integration Bounty (R350)",
                batchId: batchNum,
                amount: 350,
                status: 'pending'
              });
            }

            if (s.academyBountyStatus === 'pending_sync') {
              nextSpaza.academyBountyStatus = 'synced';
              newLogs.push({
                id: `tx-${Math.floor(10000 + Math.random()*90000)}`,
                timestamp: new Date().toLocaleString(),
                spazaName: s.name,
                owner: s.owner,
                bountyType: "SMME Academy Training Certification (R350)",
                batchId: batchNum,
                amount: 350,
                status: 'pending'
              });
            }

            return nextSpaza;
          });

          const consolidatedLogs = [...newLogs, ...syncLogs].slice(0, 50);
          setSpazas(updatedSpazas);
          setSyncLogs(consolidatedLogs);

          try {
            localStorage.setItem('supabase_academy_bounties', JSON.stringify(updatedSpazas));
            localStorage.setItem('supabase_academy_sync_logs', JSON.stringify(consolidatedLogs));
          } catch(e){}

          // Calculate total synced in this batch
          const totalDisbursed = newLogs.reduce((sum, item) => sum + item.amount, 0);

          setIsSyncing(false);
          setSyncFeedback("");

          if (triggerNotification) {
            triggerNotification(
              "Sandbox Sync Complete",
              `R${totalDisbursed} recorded in this local sandbox ledger. This is a simulation -- no real bank transfer has occurred.`,
              "success"
            );
          }
        }, 1200);
      }, 1000);
    }, 1000);
  };

  // Financial calculations
  const totalStores = spazas.length;
  const potentialMaxAcrossAll = totalStores * 700; // Each spaza is eligible for R700 max
  
  // Actually synced amount (cleared logs)
  const totalSyncedAndClearedCash = syncLogs.reduce((sum, item) => sum + item.amount, 0);

  // Still pending sync across all loaded spazas
  const pendingBountiesCount = spazas.reduce((acc, s) => {
    let count = 0;
    if (s.whatsappBountyStatus === 'pending_sync') count++;
    if (s.academyBountyStatus === 'pending_sync') count++;
    return acc + count;
  }, 0);
  const totalPendingCleanCashValue = pendingBountiesCount * 350;

  // Filter spazas
  const filteredSpazas = spazas.filter(s => {
    // Search query
    const matchSearch = 
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.owner.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.township.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchSearch) return false;

    // Filter by type
    if (statusFilter === 'all') return true;
    if (statusFilter === 'pending') {
      return s.whatsappBountyStatus === 'pending_sync' || s.academyBountyStatus === 'pending_sync';
    }
    if (statusFilter === 'synced') {
      return s.whatsappBountyStatus === 'synced' || s.academyBountyStatus === 'synced';
    }
    if (statusFilter === 'unqualified') {
      return s.whatsappBountyStatus === 'unqualified' || s.academyBountyStatus === 'unqualified';
    }
    return true;
  });

  return (
    <div className="space-y-8 font-sans select-none" id="smme-academy-mainframe">
      
      {/* ACADEMY BRANDING HEADER */}
      <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950 border border-slate-800 rounded-3xl p-6 lg:p-8 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-radial-gradient from-indigo-500/10 to-transparent pointer-events-none rounded-full" />
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-950 text-indigo-400 border border-indigo-900/40 text-xs font-mono font-bold tracking-wider uppercase">
              <GraduationCap className="w-3.5 h-3.5" />
              SMME411 Business Academy & Rewards
            </div>
            <h1 className="text-2xl lg:text-3xl font-black text-white tracking-tight leading-none">
              Business Academy & SEFA Bounty Tracker
            </h1>
            <p className="text-xxs text-slate-400 max-w-2xl leading-relaxed">
              Accelerate local trading, master CIPC compliance, and earn direct trade-reward bounties. Spazas that achieve 5+ consecutive WhatsApp sales or complete academy courses qualify for the SEFA **R350 integration bounty**.
            </p>
          </div>

          <div className="shrink-0 flex gap-2">
            <button
              onClick={() => setActiveSection('study')}
              className={`px-4 py-2.5 rounded-xl font-bold font-mono text-[10px] uppercase tracking-wider transition-all flex items-center gap-2 border ${
                activeSection === 'study' 
                  ? 'bg-indigo-600 text-white border-indigo-500 shadow-lg shadow-indigo-500/15' 
                  : 'bg-slate-950/80 text-slate-400 border-slate-800 hover:text-white'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              Learning Tracks
            </button>
            <button
              onClick={() => setActiveSection('bounty')}
              className={`px-4 py-2.5 rounded-xl font-bold font-mono text-[10px] uppercase tracking-wider transition-all flex items-center gap-2 border ${
                activeSection === 'bounty' 
                  ? 'bg-emerald-600 text-white border-emerald-500 shadow-lg shadow-emerald-500/15' 
                  : 'bg-slate-950/80 text-slate-400 border-slate-800 hover:text-white'
              }`}
            >
              <Coins className="w-3.5 h-3.5 animate-pulse" />
              Bounty Breakdown Roster
              {pendingBountiesCount > 0 && (
                <span className="bg-orange-500 text-white font-sans text-[9px] px-1.5 py-0.5 rounded-full font-bold">
                  {pendingBountiesCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* RENDER STUDY SESSIONS TAB */}
      {activeSection === 'study' && (
        <>
          {/* FLOATING ACTION NOTIFIER */}
          {studyFeedback && (
            <div className="p-4 bg-indigo-950/20 border border-indigo-800/40 rounded-2xl text-xxs text-slate-200 flex items-start gap-2.5 animate-fade-in shadow-xl">
              <BookOpen className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <span className="font-bold text-white block">Active Study Session</span>
                <p className="text-slate-300 leading-normal">{studyFeedback}</p>
              </div>
            </div>
          )}

          {/* TWO COLUMN GRID: LEFT COMPLETED LOGS & ONGOING COURSE MATRIX, RIGHT STATS */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            
            {/* LEFT COLUMN: ACTIVE SESSIONS & TRACKS (9 COLS) */}
            <div className="lg:col-span-9 space-y-8">
              
              {/* CONTINUE LEARNING PROGRESS TRACK */}
              {learningCourses.length > 0 && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 border-b border-slate-850 pb-2">
                    <BookOpen className="w-4 h-4 text-sky-400" />
                    <h2 className="text-sm font-black text-white uppercase tracking-tight">Continue Learning</h2>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {learningCourses.map(course => (
                      <CourseCard 
                        key={course.id} 
                        course={course} 
                        progress={course.progress}
                        onEnroll={() => handleEnrollCourse(course.id)} 
                        locked={false}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* RECOMMENDED FOR YOU (MATCHES TIER OR AUDIENCE) */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 border-b border-slate-850 pb-2">
                  <Compass className="w-4 h-4 text-amber-400" />
                  <h2 className="text-sm font-black text-white uppercase tracking-tight">Recommended for You</h2>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {recommendedCourses.map(course => {
                    const lockedState = isLocked && course.id !== 'f101';
                    return (
                      <CourseCard 
                        key={course.id} 
                        course={course} 
                        locked={lockedState}
                        progress={getProgress(course.id)}
                        onEnroll={() => handleEnrollCourse(course.id)}
                        onUpgradePrompt={onUpgradePrompt}
                      />
                    );
                  })}
                </div>
              </div>

              {/* ACADEMY TRACKS (FULLY ACCESSIBLE TO ALL SMMES) */}
              <div className="space-y-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-850 pb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">🎯</span>
                      <div>
                        <h2 className="text-sm font-black text-white uppercase tracking-tight">Spaza Shop Mastery Track</h2>
                        <p className="text-[10px] text-slate-500 font-medium">Specifically designed for spaza shop owners & informal food retailers (Standard & Small Businesses)</p>
                      </div>
                    </div>
                    <span className="text-[8px] bg-sky-950 text-sky-400 px-2 py-0.5 rounded font-mono font-black uppercase">ALL ROLES ACCESSIBLE</span>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {courses.spaza.map(course => (
                      <CourseCard 
                        key={course.id} 
                        course={course} 
                        locked={isLocked}
                        progress={getProgress(course.id)}
                        onEnroll={() => handleEnrollCourse(course.id)}
                        onUpgradePrompt={onUpgradePrompt}
                      />
                    ))}
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-850 pb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">📈</span>
                      <div>
                        <h2 className="text-sm font-black text-white uppercase tracking-tight">Small Business Growth Track</h2>
                        <p className="text-[10px] text-slate-500 font-medium">Specifically tailored for registered Pty Ltd entities, legal cooperatives, and enterprise scaling</p>
                      </div>
                    </div>
                    <span className="text-[8px] bg-indigo-950 text-indigo-400 px-2 py-0.5 rounded font-mono font-black uppercase">GROWTH SCALE</span>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {courses.smallBusiness.map(course => (
                      <CourseCard 
                        key={course.id} 
                        course={course} 
                        locked={isLocked}
                        progress={getProgress(course.id)}
                        onEnroll={() => handleEnrollCourse(course.id)}
                        onUpgradePrompt={onUpgradePrompt}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* SHARED TRACK FOR BOTH */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 border-b border-slate-850 pb-2">
                  <Layers className="w-4 h-4 text-pink-400" />
                  <h2 className="text-sm font-black text-white uppercase tracking-tight">Essential Business Skills</h2>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {courses.shared.map(course => {
                    const lockedState = isLocked && course.id !== 'f101';
                    return (
                      <CourseCard 
                        key={course.id} 
                        course={course} 
                        locked={lockedState}
                        progress={getProgress(course.id)}
                        onEnroll={() => handleEnrollCourse(course.id)}
                        onUpgradePrompt={onUpgradePrompt}
                      />
                    );
                  })}
                </div>
              </div>

              {/* CERTIFICATE SHOWCASE */}
              {!isLocked && (
                <div className="space-y-4 bg-slate-950/30 p-5 rounded-2xl border border-dashed border-slate-800">
                  <div className="flex items-center gap-2 border-b border-slate-850 pb-2">
                    <Award className="w-4.5 h-4.5 text-emerald-400" />
                    <h3 className="text-sm font-black text-white">Your Earned Trade Certificates</h3>
                  </div>

                  {completedCourses.length === 0 ? (
                    <div className="text-center py-6 text-slate-500 space-y-1">
                      <Trophy className="w-8 h-8 text-slate-700 mx-auto" />
                      <p className="text-[10px] font-bold">No certificates earned yet</p>
                      <p className="text-[9px]">Finish a study track module up to 100% to generate your verifiable credentials.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {completedCourses.map(course => (
                        <div key={course.id} className="bg-slate-950 border border-emerald-500/20 p-4 rounded-xl flex items-center justify-between gap-3">
                          <div className="space-y-1">
                            <span className="text-[8px] font-mono text-emerald-400 uppercase tracking-widest font-black block">VERIFIED REDEEMABLE</span>
                            <h4 className="text-xxs font-black text-white leading-snug">{course.title}</h4>
                            <span className="text-[8px] text-slate-500 block font-mono">ID: {course.id.toUpperCase()}-SME411</span>
                          </div>
                          <div className="shrink-0 animate-bounce">
                            <span className="w-10 h-10 bg-emerald-500/10 rounded-full flex items-center justify-center text-emerald-400 font-bold text-md select-none">
                              🎓
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

            </div>

            {/* RIGHT COLUMN: INSTITUTIONAL TRAINED STATS */}
            <div className="lg:col-span-3 space-y-6">
              
              <div className="bg-slate-950 border border-slate-850 rounded-2xl p-5 space-y-4 shadow-xl">
                <h3 className="text-xxs text-slate-500 block uppercase font-mono tracking-widest font-black">YOUR ACADEMY SCORECARD</h3>

                <div className="space-y-4">
                  <div className="border-b border-slate-900 pb-3">
                    <span className="text-xl font-black text-white tracking-tight block">{completedCourses.length}</span>
                    <span className="text-[9px] text-slate-400 font-medium">Courses Completed</span>
                  </div>

                  <div className="border-b border-slate-900 pb-3">
                    <span className="text-xl font-black text-sky-400 tracking-tight block">{allCourses.length} Course Units</span>
                    <span className="text-[9px] text-slate-400 font-medium">Available across Spaza, Growth & Shared tracks</span>
                  </div>

                  <div className="border-b border-slate-900 pb-3">
                    <span className="text-xl font-black text-purple-400 tracking-tight block">{learningCourses.length}</span>
                    <span className="text-[9px] text-slate-400 font-medium">Courses In Progress</span>
                  </div>

                  <div>
                    <span className="text-xl font-black text-emerald-400 tracking-tight block">{completionRate}%</span>
                    <span className="text-[9px] text-slate-400 font-medium">Your completion rate</span>
                  </div>
                </div>
              </div>

              <div className="bg-slate-950 border border-slate-850 rounded-2xl p-5 space-y-3">
                <span className="text-[8px] bg-amber-500/10 border border-amber-500/20 text-amber-400 px-2 py-0.5 rounded font-mono font-bold uppercase inline-block font-sans">
                  Tip of the Day
                </span>
                <p className="text-[10px] text-slate-300 font-medium leading-relaxed">
                  "Registering as a formal entity with CIPC allows Spazas to qualify for corporate wholesale rebates and exemption from local municipal vending permit fees."
                </p>
              </div>

            </div>

          </div>
        </>
      )}

      {/* RENDER BOUNTY BREAKDOWN TAB */}
      {activeSection === 'bounty' && (
        <div className="space-y-6 animate-fade-in" id="bounty-breakdown-section">

          {/* SANDBOX DISCLAIMER -- this roster and its "sync" action are a local,
              browser-only simulation of how the SEFA bounty program would work.
              No backend or bank integration is wired up: nothing here reflects
              real businesses, and no real funds are ever moved. */}
          <div className="p-3.5 bg-amber-950/20 border border-amber-600/30 rounded-2xl flex items-start gap-2.5">
            <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <p className="text-[10px] text-amber-200/90 leading-relaxed">
              <strong className="text-amber-300 font-bold">Sandbox preview.</strong> This roster and its "sync" action run entirely in your browser to demonstrate how the SEFA bounty program will work. No real businesses are represented and no real funds are disbursed.
            </p>
          </div>

          {/* DYNAMIC METRIC KPI SCORECARD */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            
            <div className="bg-slate-950 border border-slate-850 p-5 rounded-2xl space-y-2 relative overflow-hidden">
              <div className="absolute right-3 top-3 w-10 h-10 rounded-full bg-indigo-500/10 flex items-center justify-center text-indigo-400">
                <Smartphone className="w-5 h-5" />
              </div>
              <span className="text-[8px] text-slate-500 block font-mono font-bold uppercase tracking-widest">REGISTERED ROSTER</span>
              <p className="text-2xl font-black text-white">{totalStores}</p>
              <p className="text-[9px] text-indigo-300">Managed local micro-trader entities</p>
            </div>

            <div className="bg-slate-950 border border-slate-850 p-5 rounded-2xl space-y-2 relative overflow-hidden">
              <div className="absolute right-3 top-3 w-10 h-10 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-400">
                <Coins className="w-5 h-5" />
              </div>
              <span className="text-[8px] text-slate-500 block font-mono font-bold uppercase tracking-widest">DISBURSED & CLEARED CASH</span>
              <p className="text-2xl font-black text-emerald-400">R {totalSyncedAndClearedCash}</p>
              <p className="text-[9px] text-slate-400">Successfully synced & verified cash-outs</p>
            </div>

            <div className="bg-slate-950 border border-orange-500/30 p-5 rounded-2xl space-y-2 relative overflow-hidden">
              <div className="absolute right-3 top-3 w-10 h-10 rounded-full bg-orange-500/15 flex items-center justify-center text-orange-400 animate-pulse">
                <RefreshCw className="w-5 h-5 animate-spin-slow" />
              </div>
              <span className="text-[8px] text-orange-400 block font-mono font-bold uppercase tracking-widest">PENDING LEDGER SYNC</span>
              <p className="text-2xl font-black text-orange-500">R {totalPendingCleanCashValue}</p>
              <p className="text-[9px] text-slate-400">{pendingBountiesCount} claims awaiting bank clearance</p>
            </div>

            <div className="bg-gradient-to-br from-indigo-950 to-slate-950 border border-indigo-850 p-5 rounded-2xl space-y-2 relative overflow-hidden flex flex-col justify-between">
              <div className="space-y-1">
                <span className="text-[8px] text-indigo-400 block font-mono font-bold uppercase tracking-widest">DISBURSEMENT PIPELINE</span>
                <p className="text-sm font-black text-white leading-tight">SEFA Wholesale Fund</p>
                <p className="text-[9px] text-slate-400 leading-normal">Bounty pool cap: R {potentialMaxAcrossAll}</p>
              </div>

              <button 
                onClick={triggerBountySync}
                disabled={isSyncing || pendingBountiesCount === 0}
                className={`w-full mt-2 py-2 rounded-xl text-[9px] uppercase tracking-wider font-extrabold flex items-center justify-center gap-1.5 transition-all text-white ${
                  pendingBountiesCount > 0 
                  ? 'bg-gradient-to-r from-orange-600 to-amber-500 hover:from-orange-500 hover:to-amber-400 shadow-md shadow-orange-500/10' 
                  : 'bg-slate-850 text-slate-500 border border-slate-800 cursor-not-allowed'
                }`}
              >
                {isSyncing ? (
                  <>
                    <RefreshCw className="w-3 h-3 animate-spin" />
                    Syncing...
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-3 h-3" />
                    Sync {pendingBountiesCount} Pending claims →
                  </>
                )}
              </button>
            </div>

          </div>

          {/* ACTIVE SYNC PROCESSOR BANNER */}
          {isSyncing && (
            <div className="p-4 bg-amber-950/20 border border-amber-600/30 rounded-2xl flex items-center gap-3 animate-bounce shadow-xl">
              <RefreshCw className="w-5 h-5 text-amber-500 animate-spinShrink shrink-0" />
              <div>
                <span className="text-[8px] font-mono text-amber-400 uppercase font-black block">LEDGER PROTOCOL ACTIVE</span>
                <p className="text-xxs text-slate-200 font-bold leading-normal">{syncFeedback}</p>
              </div>
            </div>
          )}

          {/* SEARCH, FILTER, AND SUBMISSION ROSTER */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            
            {/* SPASAS ROSTER LIST (8 COLS) */}
            <div className="lg:col-span-8 space-y-4">
              
              {/* FILTERS */}
              <div className="bg-slate-950 border border-slate-850 p-4 rounded-2xl flex flex-col sm:flex-row items-center gap-4 justify-between">
                <div className="relative w-full sm:max-w-xs">
                  <Search className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                  <input
                    type="text"
                    placeholder="Search by Spaza, Owner, or Township..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-slate-980 border border-slate-900 pl-9 pr-3 py-2 text-xxs font-semibold text-white rounded-xl placeholder-slate-600 outline-none focus:border-slate-800 focus:bg-slate-950 focus:text-slate-100"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
                  {(['all', 'pending', 'synced', 'unqualified'] as const).map((filter) => (
                    <button
                      key={filter}
                      onClick={() => setStatusFilter(filter)}
                      className={`px-3 py-1.5 rounded-lg text-[9px] font-mono font-bold uppercase transition-all ${
                        statusFilter === filter 
                          ? 'bg-slate-800 text-white' 
                          : 'bg-slate-950 text-slate-500 border border-slate-900 hover:text-slate-350'
                      }`}
                    >
                      {filter === 'all' && 'All Spazas'}
                      {filter === 'pending' && 'Pending Sync'}
                      {filter === 'synced' && 'Has Cleared'}
                      {filter === 'unqualified' && 'Needs Activity'}
                    </button>
                  ))}
                </div>
              </div>

              {/* ROSTER CONTAINER */}
              {filteredSpazas.length === 0 ? (
                <div className="bg-slate-950/20 border border-slate-900 rounded-3xl p-12 text-center space-y-2">
                  <AlertTriangle className="w-10 h-10 text-slate-700 mx-auto" />
                  <h4 className="text-xs font-black text-slate-400">No Spaza shops matched the filter criteria</h4>
                  <p className="text-[10px] text-slate-600">Try matching by spelling, resetting filter status or adjusting trader attributes.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredSpazas.map((s) => {
                    // Check local qualifications
                    const isWaQualified = s.registered && s.whatsappSales >= 5;
                    const isAcQualified = s.registered && s.coursesFinished >= 2;

                    // Compute overall qualified indicator
                    const isSubstantialEarner = isWaQualified || isAcQualified;

                    return (
                      <div 
                        key={s.id} 
                        className={`bg-slate-950 border rounded-2xl p-5 space-y-4 transition-all relative overflow-hidden ${
                          isSubstantialEarner 
                            ? 'border-emerald-600/20 shadow-lg shadow-emerald-950/5' 
                            : 'border-slate-850 hover:border-slate-800'
                        }`}
                      >
                        {/* AMBIENT SUCCESS SHADOW IF QUALIFIED */}
                        {isSubstantialEarner && (
                          <div className="absolute -top-10 -right-10 w-24 h-24 bg-gradient-radial from-emerald-500/10 to-transparent rounded-full pointer-events-none" />
                        )}

                        {/* ROW HEADER PART: SPAZA INFO */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-900 pb-3">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="text-xs font-black text-white">{s.name}</h3>
                              <span className="text-[8px] bg-slate-900 border border-slate-850 text-slate-400 px-2 py-0.5 rounded font-mono uppercase">
                                {s.township}
                              </span>
                              {s.id === 'spaza-01' && (
                                <span className="bg-indigo-950 text-indigo-400 border border-indigo-900 text-[8px] px-1.5 py-0.5 rounded font-black font-mono">
                                  MY STORE
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] text-slate-400">
                              Owner: <span className="text-slate-350 font-bold">{s.owner}</span>
                            </p>
                          </div>

                          {/* CIPC REGISTERED BADGE & TOGGLE */}
                          <div className="flex items-center gap-3">
                            <span className="text-[8px] text-slate-500 font-mono font-bold uppercase">CIPC Entity:</span>
                            <button
                              onClick={() => updateSpazaValue(s.id, 'registered', !s.registered)}
                              className={`px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-wider flex items-center gap-1 border transition-all ${
                                s.registered 
                                ? 'bg-emerald-950 text-emerald-400 border-emerald-900/60' 
                                : 'bg-rose-950 text-rose-400 border-rose-900/60'
                              }`}
                            >
                              {s.registered ? (
                                <>
                                  <Check className="w-2.5 h-2.5 text-emerald-400" />
                                  REGISTERED
                                </>
                              ) : (
                                <>
                                  <XCircle className="w-2.5 h-2.5 text-rose-400" />
                                  UNREGISTERED
                                </>
                              )}
                            </button>
                          </div>
                        </div>

                        {/* ROW MID PART: INTERACTIVE CALCULATORS & COUNTERS */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          
                          {/* STAGE 1: WHATSAPP sales simulator */}
                          <div className="bg-slate-980/50 p-4 rounded-xl border border-slate-900 space-y-3">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
                                <span className="text-[9px] font-mono font-bold text-slate-400 uppercase">WhatsApp Consecutive Sales</span>
                              </div>
                              <span className={`text-[9px] font-mono font-black ${s.whatsappSales >= 5 ? 'text-blue-400' : 'text-slate-500'}`}>
                                {s.whatsappSales}/5 Required
                              </span>
                            </div>

                            <div className="flex items-center justify-between gap-3">
                              {/* INCREMENT DECREMENT BUTTONS */}
                              <div className="flex items-center gap-1.5 bg-slate-950 border border-slate-900 p-1 rounded-lg">
                                <button
                                  onClick={() => updateSpazaValue(s.id, 'whatsappSales', s.whatsappSales - 1)}
                                  className="w-5 h-5 bg-slate-900 hover:bg-slate-800 text-slate-350 rounded flex items-center justify-center transition-all"
                                  id={`btn-dec-sales-${s.id}`}
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                                <span className="text-xxs font-black text-white px-2 min-w-[16px] text-center font-mono">
                                  {s.whatsappSales}
                                </span>
                                <button
                                  onClick={() => updateSpazaValue(s.id, 'whatsappSales', s.whatsappSales + 1)}
                                  className="w-5 h-5 bg-slate-900 hover:bg-slate-800 text-slate-350 rounded flex items-center justify-center transition-all"
                                  id={`btn-inc-sales-${s.id}`}
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                              </div>

                              {/* VISUAL BOUNTY EARNINGS PIL Badge */}
                              <div className="text-right">
                                {s.whatsappBountyStatus === 'unqualified' && (
                                  <span className="text-[8px] text-slate-500 font-mono uppercase bg-slate-900/40 px-2 py-1 rounded border border-slate-900">
                                    Needs 5 Sales & CIPC
                                  </span>
                                )}
                                {s.whatsappBountyStatus === 'pending_sync' && (
                                  <span className="text-[8px] text-orange-400 font-mono uppercase bg-orange-950/20 px-2 py-1 rounded border border-orange-900/30 font-black animate-pulse flex items-center gap-1">
                                    <Sparkle className="w-2.5 h-2.5 text-orange-400 animate-spin-slow" />
                                    R350 Ready to Sync
                                  </span>
                                )}
                                {s.whatsappBountyStatus === 'synced' && (
                                  <span className="text-[8px] text-emerald-400 font-mono uppercase bg-emerald-950/20 px-2 py-1 rounded border border-emerald-900/30 font-black flex items-center gap-1">
                                    <Check className="w-3 h-3 text-emerald-400" />
                                    R350 Disbursed
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* PROGRESS SCALE */}
                            <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden">
                              <div 
                                className={`h-full transition-all duration-300 ${s.whatsappSales >= 5 ? 'bg-gradient-to-r from-emerald-500 to-teal-400' : 'bg-blue-600'}`}
                                style={{ width: `${Math.min(100, (s.whatsappSales / 5) * 100)}%` }}
                              />
                            </div>
                          </div>

                          {/* STAGE 2: ACADEMY INCENTIVE simulator */}
                          <div className="bg-slate-980/50 p-4 rounded-xl border border-slate-900 space-y-3">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-purple-400" />
                                <span className="text-[9px] font-mono font-bold text-slate-400 uppercase">Academy Courses Completed</span>
                              </div>
                              <span className={`text-[9px] font-mono font-black ${s.coursesFinished >= 2 ? 'text-purple-400' : 'text-slate-500'}`}>
                                {s.coursesFinished}/2 Required
                              </span>
                            </div>

                            <div className="flex items-center justify-between gap-3">
                              {/* INCREMENT DECREMENT BUTTONS */}
                              <div className="flex items-center gap-1.5 bg-slate-950 border border-slate-900 p-1 rounded-lg">
                                <button
                                  onClick={() => updateSpazaValue(s.id, 'coursesFinished', s.coursesFinished - 1)}
                                  className="w-5 h-5 bg-slate-900 hover:bg-slate-800 text-slate-355 rounded flex items-center justify-center transition-all"
                                  id={`btn-dec-courses-${s.id}`}
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                                <span className="text-xxs font-black text-white px-2 min-w-[16px] text-center font-mono">
                                  {s.coursesFinished}
                                </span>
                                <button
                                  onClick={() => updateSpazaValue(s.id, 'coursesFinished', s.coursesFinished + 1)}
                                  className="w-5 h-5 bg-slate-900 hover:bg-slate-800 text-slate-355 rounded flex items-center justify-center transition-all"
                                  id={`btn-inc-courses-${s.id}`}
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                              </div>

                              {/* VISUAL BOUNTY EARNINGS PIL Badge */}
                              <div className="text-right">
                                {s.academyBountyStatus === 'unqualified' && (
                                  <span className="text-[8px] text-slate-500 font-mono uppercase bg-slate-900/40 px-2 py-1 rounded border border-slate-900">
                                    Needs 2 Modules & CIPC
                                  </span>
                                )}
                                {s.academyBountyStatus === 'pending_sync' && (
                                  <span className="text-[8px] text-orange-400 font-mono uppercase bg-orange-950/20 px-2 py-1 rounded border border-orange-900/30 font-black animate-pulse flex items-center gap-1">
                                    <Sparkle className="w-2.5 h-2.5 text-orange-400 animate-spin-slow" />
                                    R350 Ready to Sync
                                  </span>
                                )}
                                {s.academyBountyStatus === 'synced' && (
                                  <span className="text-[8px] text-emerald-400 font-mono uppercase bg-emerald-950/20 px-2 py-1 rounded border border-emerald-900/30 font-black flex items-center gap-1">
                                    <Check className="w-3 h-3 text-emerald-400" />
                                    R350 Disbursed
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* PROGRESS SCALE */}
                            <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden">
                              <div 
                                className={`h-full transition-all duration-300 ${s.coursesFinished >= 2 ? 'bg-gradient-to-r from-emerald-500 to-teal-400' : 'bg-purple-600'}`}
                                style={{ width: `${Math.min(100, (s.coursesFinished / 2) * 100)}%` }}
                              />
                            </div>
                          </div>

                        </div>

                        {/* ROW BOTTOM SUMMARY FOOTER: QUALIFYING BOUNTY CALCULATION */}
                        <div className="bg-slate-980 border border-slate-900/80 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xxs tracking-normal leading-relaxed">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-slate-400 font-bold">Payout Breakdown Matrix:</span>
                            <div className="flex items-center gap-1.5">
                              <span className={`w-2 h-2 rounded-full ${isWaQualified ? 'bg-emerald-400 animate-ping' : 'bg-slate-600'}`} />
                              <span className={isWaQualified ? 'text-white font-extrabold' : 'text-slate-550'}>
                                WhatsApp integration (R350)
                              </span>
                            </div>
                            <span className="text-slate-700 font-bold font-mono">|</span>
                            <div className="flex items-center gap-1.5">
                              <span className={`w-2 h-2 rounded-full ${isAcQualified ? 'bg-emerald-400 animate-ping' : 'bg-slate-600'}`} />
                              <span className={isAcQualified ? 'text-white font-extrabold' : 'text-slate-550'}>
                                Trade Academy certificate (R350)
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="text-slate-500 font-mono">Potential:</span>
                            <span className="text-[11px] font-black font-mono text-white bg-slate-900 border border-slate-800 px-2 py-0.5 rounded">
                              R {
                                (s.whatsappBountyStatus === 'synced' ? 350 : 0) + 
                                (s.academyBountyStatus === 'synced' ? 350 : 0) +
                                (s.whatsappBountyStatus === 'pending_sync' ? 350 : 0) + 
                                (s.academyBountyStatus === 'pending_sync' ? 350 : 0)
                              } Earned / R700 Max
                            </span>
                          </div>
                        </div>

                      </div>
                    );
                  })}
                </div>
              )}

            </div>

            {/* SYNC HISTORY LOG SECTION (4 COLS) */}
            <div className="lg:col-span-4 bg-slate-950 border border-slate-850 rounded-2xl p-5 space-y-4 shadow-xl">
              <div className="flex items-center gap-2 border-b border-slate-900 pb-2.5">
                <History className="w-4 h-4 text-emerald-400 animate-pulse" />
                <div>
                  <h3 className="text-xs font-black text-white">Sandbox Sync Audit Logs</h3>
                  <p className="text-[9px] text-slate-500 font-medium">Simulated ledger entries, stored locally in this browser only</p>
                </div>
              </div>

              {/* LIST OF HISTORICAL SYNC LOGS */}
              {syncLogs.length === 0 ? (
                <div className="text-center py-10 text-slate-650 space-y-1">
                  <CheckSquare className="w-8 h-8 text-slate-800 mx-auto" />
                  <p className="text-[10px] font-bold">No sync logs available</p>
                  <p className="text-[9px]">Disbursed earnings will propagate log entries here in real-time.</p>
                </div>
              ) : (
                <div className="space-y-3.5 max-h-[480px] overflow-y-auto pr-1 select-none scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent">
                  {syncLogs.map((log) => (
                    <div key={log.id} className="bg-slate-980 border border-slate-900 rounded-xl p-3.5 space-y-2.5 relative overflow-hidden text-[10px] sm:text-[11px]">
                      {/* ACCENT COLORED LEFT BORDER */}
                      <div className="absolute left-0 top-0 bottom-0 w-1 bg-emerald-500" />

                      <div className="flex items-center justify-between text-[9px] text-slate-500 font-mono leading-none">
                        <span>{log.timestamp}</span>
                        <span className="font-bold text-slate-400">ID: {log.id}</span>
                      </div>

                      <div className="space-y-0.5">
                        <span className="text-[10px] font-black text-white block truncate leading-tight">
                          {log.spazaName}
                        </span>
                        <span className="text-[9px] text-slate-400 font-medium block">
                          Owner: {log.owner}
                        </span>
                      </div>

                      <div className="bg-slate-950/40 p-2 rounded border border-slate-900/50 space-y-1">
                        <span className="text-[8px] text-slate-450 block font-mono font-bold leading-none uppercase">BOUNTY UNIT</span>
                        <span className="text-[9px] text-slate-300 font-bold block leading-snug">
                          {log.bountyType}
                        </span>
                      </div>

                      <div className="text-[7.5px] text-amber-500 font-mono font-bold uppercase">
                        Sandbox record -- no real payment sent
                      </div>
                      <div className="flex items-center justify-between text-[9px] font-mono leading-none border-t border-slate-900 pt-2">
                        <span className="text-slate-500">BATCH: {log.batchId}</span>
                        <span className="text-emerald-400 font-extrabold text-xs">
                          + ZAR {log.amount}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>

        </div>
      )}

    </div>
  );
}
