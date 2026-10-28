import React, { useState, useEffect } from 'react';
import { STAGES, StageDetails } from '../../lib/onboarding/OnboardingEngine';
import { BusinessInfo, Mission } from '../../types';
import { 
  Sparkles, 
  Trophy, 
  ArrowRight, 
  Compass, 
  ShieldAlert, 
  BadgeCheck, 
  CheckCircle2, 
  Activity, 
  Terminal, 
  Search, 
  Check, 
  X, 
  RotateCw, 
  ShieldCheck,
  Award
} from 'lucide-react';
import IdeaValidatorTool from './IdeaValidatorTool';
import { clampTrustScore } from '../../lib/score/trustScale';

const DEFAULT_BUSINESS_INFO: BusinessInfo = {
  id: 'biz-default',
  name: 'Gugulethu Spaza Traders',
  ownerName: 'Siyabonga Nkosi',
  stage: 'survivalist',
  trustScore: 785,
  verificationStatus: 'verified',
  province: 'Western Cape',
  township: 'Gugulethu',
  sector: 'Retail & Grocery'
} as unknown as BusinessInfo;

interface TransformationDashboardProps {
  businessInfo?: BusinessInfo;
  activeMissions?: Mission[];
  onTriggerMissionAction?: (missionId: string) => void;
  onAdvanceStage?: () => void;
  triggerNotification?: (title: string, desc: string, type: 'success' | 'alert' | 'info') => void;
  onUpdateBusinessFields?: (fields: Partial<BusinessInfo>) => void;
}

export default function TransformationDashboard({
  businessInfo = DEFAULT_BUSINESS_INFO,
  activeMissions = [],
  onTriggerMissionAction = () => {},
  onAdvanceStage = () => {},
  triggerNotification = () => {},
  onUpdateBusinessFields
}: TransformationDashboardProps) {
  const currentStage = businessInfo?.stage || 'survivalist';
  const currentStageIndex = STAGES.findIndex(s => s.id === currentStage);
  const nextStage = currentStageIndex >= 0 && currentStageIndex < STAGES.length - 1 ? STAGES[currentStageIndex + 1] : null;

  // Filter missions to match current stage
  const safeMissions = Array.isArray(activeMissions) ? activeMissions : [];
  const stageMissions = safeMissions.filter(m => m && m.stage === currentStage);
  const allMissionsCompleted = stageMissions.length > 0 && stageMissions.every(m => m.isCompleted);
  const canUnlockNextStage = nextStage ? ((businessInfo?.trustScore || 0) >= nextStage.unlockedAtTrustScore && allMissionsCompleted) : false;

  // Diagnostics scan state
  const [isScanning, setIsScanning] = useState(false);
  const [scanStep, setScanStep] = useState(0);
  const [scanComplete, setScanComplete] = useState(false);
  const [hasClaimedBoost, setHasClaimedBoost] = useState(false);

  const scanSteps = [
    "Reading company registration number & active CIPC records...",
    "Verifying municipal level B-BBEE Level 1 Affidavit credentials...",
    "Parsing local transaction ledger volume, frequency & data density...",
    "Auditing CoCT municipal trading permits under Gugulethu spatial bylaws...",
    "Analysing active team rosters, payroll compliance SLA & shift logs..."
  ];

  useEffect(() => {
    let interval: any;
    if (isScanning) {
      interval = setInterval(() => {
        setScanStep(prev => {
          if (prev < scanSteps.length - 1) {
            return prev + 1;
          } else {
            clearInterval(interval);
            setIsScanning(false);
            setScanComplete(true);
            triggerNotification(
              "Compliance Audit Cleared", 
              "Automated checkpoints verified against township bylaws database.", 
              "success"
            );
            return prev;
          }
        });
      }, 950);
    }
    return () => clearInterval(interval);
  }, [isScanning]);

  const handleStartScan = () => {
    setIsScanning(true);
    setScanStep(0);
    setScanComplete(false);
    triggerNotification("Starting Journey Audit", "Running background compliance crawlers...", "info");
  };

  const handleClaimBoost = () => {
    if (hasClaimedBoost) return;
    if (onUpdateBusinessFields) {
      onUpdateBusinessFields({ trustScore: clampTrustScore(businessInfo.trustScore + 80) });
      setHasClaimedBoost(true);
      triggerNotification("Trust Score Boosted! 🚀", "Claimed compliance continuity bonus: +8% DNA rating.", "success");
    }
  };

  return (
    <div className="space-y-6" id="transformation-panel-root">
      
      {/* HEADER HERO BANNER */}
      <div className="bg-gradient-to-r from-blue-950 via-slate-900 to-slate-900 border border-blue-500/10 rounded-2xl p-5 shadow-2xl relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center gap-5">
        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-bl-full pointer-events-none animate-pulse"></div>
        <div className="space-y-1 z-10">
          <span className="text-[10px] text-blue-400 font-extrabold uppercase tracking-widest block">Operational Growth Journey</span>
          <h2 className="text-xl font-extrabold text-slate-100 tracking-tight">Enterprise Scaling Roadmap</h2>
          <p className="text-xxs text-slate-400 max-w-xl leading-relaxed">
            Transition your business from an Informal Idea Validator to a fully compliant, fundable, employing Township Champion with automated milestones.
          </p>
        </div>

        {/* Current status chip */}
        <div className="p-4 bg-slate-950/80 border border-slate-800 rounded-xl flex items-center gap-3 shrink-0">
          <Trophy className="w-8 h-8 text-yellow-400 animate-bounce" />
          <div>
            <span className="text-[9px] text-slate-500 uppercase tracking-widest block font-bold">Current Stage</span>
            <span className="text-sm font-extrabold block text-slate-200 mt-0.5">
              {STAGES[currentStageIndex]?.label}
            </span>
          </div>
        </div>
      </div>

      {/* ROADMAP TIMELINE */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4" id="transformation-timeline">
        <div className="flex justify-between items-center pb-2 border-b border-sidebar-border border-slate-800">
          <h3 className="text-sm font-bold text-slate-100 flex items-center gap-1.5">
            <Compass className="w-4 h-4 text-blue-400" />
            Venture Lifecycles
          </h3>
          <span className="text-xxs text-slate-500">Unlocks based on DNA and Trust Score</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-8 gap-3 pt-2" id="timeline-horizontal">
          {STAGES.map((stage, idx) => {
            const isCompleted = idx < currentStageIndex;
            const isActive = idx === currentStageIndex;
            const isToCome = idx > currentStageIndex;

            return (
              <div
                key={stage.id}
                className={`p-3 rounded-xl border text-center space-y-1.5 transition-all text-xs flex flex-col justify-between ${
                  isCompleted
                    ? 'border-emerald-500/20 bg-emerald-500/5 text-slate-300'
                    : isActive
                    ? 'border-blue-600 bg-blue-500/10 text-slate-100 font-extrabold scale-[1.03] shadow-md shadow-blue-500/10'
                    : 'border-slate-800 bg-slate-950/50 text-slate-500'
                }`}
              >
                <div className="space-y-1">
                  <span className={`text-[9px] font-black uppercase tracking-wider block ${
                    isActive ? 'text-blue-400' : isCompleted ? 'text-emerald-400' : 'text-slate-600'
                  }`}>
                    Stage {idx + 1}
                  </span>
                  <span className="font-extrabold leading-snug block break-words text-xxs">
                    {stage.label}
                  </span>
                </div>

                <div className="flex justify-center pt-1.5 border-t border-slate-800">
                  {isCompleted ? (
                    <BadgeCheck className="w-4 h-4 text-emerald-400" />
                  ) : isActive ? (
                    <span className="w-2.5 h-2.5 bg-blue-500 rounded-full animate-ping"></span>
                  ) : (
                    <span className="text-[10px] font-semibold text-slate-500">{stage.unlockedAtTrustScore} pts</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* AUTOMATED JOURNEY DIAGNOSTICS & AUDIT CONSOLE */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4" id="journey-diagnostics-compliance-scanner">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-indigo-400 animate-pulse" />
            <div>
              <h3 className="font-extrabold text-slate-100 text-sm uppercase tracking-wider">Automated Enterprise Journey Audit</h3>
              <p className="text-xxs text-slate-400 leading-none">Simulate real-time regulatory compliance diagnostics across township databases</p>
            </div>
          </div>

          {!isScanning && !scanComplete ? (
            <button
              onClick={handleStartScan}
              className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-xxs uppercase tracking-wider rounded-xl shadow-md transition-all font-mono flex items-center gap-1.5"
            >
              <Search className="w-3.5 h-3.5" /> Start compliance audit
            </button>
          ) : isScanning ? (
            <div className="flex items-center gap-2 px-3.5 py-1.5 bg-slate-950 border border-slate-800 text-indigo-400 font-mono text-xxs rounded-xl">
              <RotateCw className="w-3.5 h-3.5 animate-spin" />
              <span>Scanning databases...</span>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={handleStartScan}
                className="px-2.5 py-1.5 bg-slate-950 border border-slate-800 hover:bg-slate-900 text-slate-300 font-bold text-xxs uppercase tracking-wider rounded-xl transition-all font-mono"
              >
                Re-Run Audit
              </button>
              
              {!hasClaimedBoost ? (
                <button
                  onClick={handleClaimBoost}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xxs uppercase tracking-widest rounded-xl transition-all font-mono animate-bounce shadow-md flex items-center gap-1"
                >
                  <Award className="w-3.5 h-3.5" /> Claim +8% DNA rating
                </button>
              ) : (
                <span className="px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 font-black text-xxs uppercase tracking-widest rounded-xl font-mono">
                  ✓ Boosted (+8% DNA)
                </span>
              )}
            </div>
          )}
        </div>

        {/* SCANNING ACTIVE CLI READOUT */}
        {isScanning && (
          <div className="bg-slate-950 p-4 rounded-xl border border-indigo-500/30 font-mono text-xxs text-left whitespace-normal space-y-2 select-none animate-fade-in">
            <div className="flex justify-between text-slate-500 border-b border-slate-900 pb-1.5">
              <span>LEDGER SYSTEM CRAWLER v1.12</span>
              <span className="animate-pulse text-indigo-400">STATUS: CRAWLING</span>
            </div>
            
            <div className="space-y-1 text-slate-300">
              {scanSteps.map((step, idx) => {
                const isActive = scanStep === idx;
                const isPassed = scanStep > idx;
                return (
                  <div key={idx} className="flex items-center gap-2">
                    {isPassed ? (
                      <Check className="w-3 h-3 text-emerald-500 stroke-[3]" />
                    ) : isActive ? (
                      <RotateCw className="w-3 h-3 text-indigo-400 animate-spin" />
                    ) : (
                      <span className="w-3 h-3 block border border-slate-800 rounded-sm"></span>
                    )}
                    <span className={isActive ? "text-slate-100 font-bold" : isPassed ? "text-slate-500" : "text-slate-600"}>
                      {step}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* RESULTS REPORT SCOREBOARD */}
        {scanComplete && !isScanning && (
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4 animate-fade-in font-sans">
            
            {/* SCORE SUMMARY */}
            <div className="md:col-span-2 bg-slate-950 p-4 border border-slate-800 rounded-xl flex flex-col justify-between items-center text-center gap-3">
              <div className="space-y-1">
                <span className="text-[10px] text-slate-500 uppercase font-mono font-bold tracking-wider block">Diagnostics Clearance Rating</span>
                <div className="relative inline-flex items-center justify-center mt-2">
                  <span className="text-3xl font-black text-slate-100 font-mono">
                    {Math.round(
                      ((businessInfo.registered ? 1 : 0) + 
                       (!!businessInfo.beeLevel ? 1 : 0) + 
                       (businessInfo.bankAccountOpened ? 1 : 0) + 
                       (businessInfo.hasSLA ? 1 : 0) + 
                       (businessInfo.permitStatus === 'approved' ? 1 : 0)) / 5 * 100
                    )}%
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-xxs text-slate-400 block max-w-xs font-sans">
                  Compliance and formalization triggers completed successfully. Pass at least 3 categories to raise your SMME creditworthiness.
                </span>
                <div className="w-full h-1 bg-slate-900 rounded-full mt-2 overflow-hidden border border-slate-800">
                  <div 
                    className="bg-indigo-500 h-full"
                    style={{
                      width: `${Math.round(
                        ((businessInfo.registered ? 1 : 0) + 
                         (!!businessInfo.beeLevel ? 1 : 0) + 
                         (businessInfo.bankAccountOpened ? 1 : 0) + 
                         (businessInfo.hasSLA ? 1 : 0) + 
                         (businessInfo.permitStatus === 'approved' ? 1 : 0)) / 5 * 100
                      )}%`
                    }}
                  />
                </div>
              </div>
            </div>

            {/* CHECKPOINT GRID CARDS */}
            <div className="md:col-span-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xxs">
              
              {/* Checkpoint 1 */}
              <div className={`p-3 rounded-xl border flex flex-col justify-between ${
                businessInfo.registered ? 'bg-emerald-950/10 border-emerald-500/20' : 'bg-rose-950/10 border-rose-500/10'
              }`}>
                <div className="flex justify-between items-center">
                  <span className="font-extrabold text-slate-200">1. CIPC Active Profile</span>
                  {businessInfo.registered ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400 stroke-[3]" />
                  ) : (
                    <X className="w-3.5 h-3.5 text-rose-400 stroke-[3]" />
                  )}
                </div>
                <div className="mt-2 text-slate-400">
                  {businessInfo.registered ? (
                    <span>Registered as Pty Ltd. Company number verified.</span>
                  ) : (
                    <span className="text-rose-400 font-medium">Informal Sole Trader. CIPC formal registration required.</span>
                  )}
                </div>
              </div>

              {/* Checkpoint 2 */}
              <div className={`p-3 rounded-xl border flex flex-col justify-between ${
                !!businessInfo.beeLevel ? 'bg-emerald-950/10 border-emerald-500/20' : 'bg-rose-950/10 border-rose-500/10'
              }`}>
                <div className="flex justify-between items-center">
                  <span className="font-extrabold text-slate-200">2. BEE Affidavit Audit</span>
                  {!!businessInfo.beeLevel ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400 stroke-[3]" />
                  ) : (
                    <X className="w-3.5 h-3.5 text-rose-400 stroke-[3]" />
                  )}
                </div>
                <div className="mt-2 text-slate-400">
                  {!!businessInfo.beeLevel ? (
                    <span>Level 1 affidavit linked to profile. Active B2B benefits unlocked.</span>
                  ) : (
                    <span className="text-rose-400 font-medium">Missing sworn affidavit. Limit on formal supplier terms.</span>
                  )}
                </div>
              </div>

              {/* Checkpoint 3 */}
              <div className={`p-3 rounded-xl border flex flex-col justify-between ${
                businessInfo.bankAccountOpened ? 'bg-emerald-950/10 border-emerald-500/20' : 'bg-rose-950/10 border-rose-500/10'
              }`}>
                <div className="flex justify-between items-center">
                  <span className="font-extrabold text-slate-200">3. Business Banking Link</span>
                  {businessInfo.bankAccountOpened ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400 stroke-[3]" />
                  ) : (
                    <X className="w-3.5 h-3.5 text-rose-400 stroke-[3]" />
                  )}
                </div>
                <div className="mt-2 text-slate-400">
                  {businessInfo.bankAccountOpened ? (
                    <span>SMME Account integrated. Direct automated underwriting ready.</span>
                  ) : (
                    <span className="text-rose-400 font-medium">Operating in cash boxes. Bank account connection missing.</span>
                  )}
                </div>
              </div>

              {/* Checkpoint 4 */}
              <div className={`p-3 rounded-xl border flex flex-col justify-between ${
                businessInfo.hasSLA ? 'bg-emerald-950/10 border-emerald-500/20' : 'bg-rose-950/10 border-rose-500/10'
              }`}>
                <div className="flex justify-between items-center">
                  <span className="font-extrabold text-slate-200">4. Wholesaler SLAs & Labor Contracts</span>
                  {businessInfo.hasSLA ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400 stroke-[3]" />
                  ) : (
                    <X className="w-3.5 h-3.5 text-rose-400 stroke-[3]" />
                  )}
                </div>
                <div className="mt-2 text-slate-400">
                  {businessInfo.hasSLA ? (
                    <span>Binding supply chain SLA linked. Decreases reorder risks.</span>
                  ) : (
                    <span className="text-rose-400 font-medium">Bylaw lease agreements/labor SLAs are uncollateralized.</span>
                  )}
                </div>
              </div>

            </div>

          </div>
        )}

        {/* DEFAULT STATE HERO DETAILS */}
        {!isScanning && !scanComplete && (
          <div className="p-6 bg-slate-950 rounded-xl border border-slate-900 text-center space-y-3 font-sans max-w-2xl mx-auto">
            <ShieldCheck className="w-8 h-8 text-indigo-400/40 mx-auto animate-pulse" />
            <h4 className="text-xs font-extrabold text-slate-200 tracking-wider uppercase">Auto-Scan Your SMME Enterprise Data</h4>
            <p className="text-[10px] text-slate-500 leading-relaxed max-w-md mx-auto">
              South African SMME Hub compiles and cross-references your POS ledger volumes, check-in checklists, employee rosters, and legal records to output verified readiness stats for the SA SEFA/NEF loan pipeline automatically.
            </p>
          </div>
        )}

      </div>

      {/* IDEA VALIDATOR AND STRATEGIC BLUEPRINT TOOL */}
      <IdeaValidatorTool 
        businessInfo={businessInfo}
        triggerNotification={triggerNotification}
        onUpdateBusinessFields={onUpdateBusinessFields}
      />

      {/* STAGE UNLOCK CHECKLIST & GROWTH WORKFLOW */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6" id="unlocked-and-missions-grid">
        
        {/* CURRENT LIFE CYCLE SPECIFICATIONS */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
          <h3 className="text-sm font-bold text-slate-200 border-b border-slate-800 pb-2">
            Current Stage: {STAGES[currentStageIndex]?.label}
          </h3>

          <p className="text-xs text-slate-400 leading-relaxed font-sans">
            {STAGES[currentStageIndex]?.description}
          </p>

          <div className="bg-slate-950 rounded-xl p-3.5 border border-slate-800 space-y-3">
            <span className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider block">Stage Clear Benchmarks:</span>
            
            <div className="space-y-2.5 text-xs">
              <div className="flex items-center gap-2">
                <div className={`w-1.5 h-1.5 rounded-full ${allMissionsCompleted ? 'bg-emerald-400' : 'bg-rose-400 animator-pulse'}`}></div>
                <span className="text-slate-300">Compliance Missions Completeness</span>
                <span className={`font-bold ml-auto text-xxs px-2 py-0.5 rounded ${
                  allMissionsCompleted ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'
                }`}>
                  {allMissionsCompleted ? 'Completed' : 'Pending Missions'}
                </span>
              </div>

              {nextStage && (
                <div className="flex items-center gap-2">
                  <div className={`w-1.5 h-1.5 rounded-full ${businessInfo.trustScore >= nextStage.unlockedAtTrustScore ? 'bg-emerald-400' : 'bg-rose-400'}`}></div>
                  <span className="text-slate-300">Min Trust Score Requirements</span>
                  <span className={`font-semibold ml-auto font-mono text-xxs ${
                    businessInfo.trustScore >= nextStage.unlockedAtTrustScore ? 'text-emerald-400' : 'text-slate-500'
                  }`}>
                    {businessInfo.trustScore} / {nextStage.unlockedAtTrustScore}
                  </span>
                </div>
              )}
            </div>
          </div>

          {nextStage ? (
            <div className="pt-2 border-t border-slate-800 flex flex-col gap-2">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-400 text-xxs">Target Stage: <strong className="text-slate-200">{nextStage.label}</strong></span>
                <span className="text-slate-400 text-xxs">Min Score: <strong className="text-blue-400">{nextStage.unlockedAtTrustScore}</strong></span>
              </div>

              <button
                id="btn-advance-stage"
                onClick={onAdvanceStage}
                disabled={!canUnlockNextStage}
                className={`w-full py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-lg ${
                  canUnlockNextStage
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-500/10 hover:scale-[1.01]'
                    : 'bg-slate-800 text-slate-500 border border-slate-700/30 cursor-not-allowed'
                }`}
              >
                <Sparkles className="w-4 h-4" />
                Unlock Next Lifecycle (Formally Advance)
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-3 text-center text-xs text-emerald-400 font-bold">
              🎉 Congratulations! You have unlocked and completed all township enterprise operational stages!
            </div>
          )}
        </div>

        {/* GROWTH COMPLIANCE MISSIONS */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
          <div className="flex justify-between items-center border-b border-slate-800 pb-2">
            <h3 className="text-sm font-bold text-slate-100 flex items-center gap-1.5">
              Active Growth & Compliance Missions
            </h3>
            <span className="text-[10px] bg-slate-800 text-slate-300 font-mono px-2 py-0.5 rounded border border-slate-700/60">
              {stageMissions.filter(m => m.isCompleted).length} / {stageMissions.length} Cleared
            </span>
          </div>

          <div className="space-y-3.5 max-h-[300px] overflow-y-auto scrollbar-thin pr-1">
            {stageMissions.length === 0 ? (
              <div className="text-center py-8 text-slate-500 text-xs">
                Perfect! No pending missions on this tier. Select legal status triggers to generate actions.
              </div>
            ) : (
              stageMissions.map(m => (
                <div
                  key={m.id}
                  className={`p-3 rounded-xl border transition-all space-y-2 flex flex-col justify-between ${
                    m.isCompleted
                      ? 'border-emerald-500/20 bg-emerald-500/5 text-slate-300 opacity-80'
                      : 'border-slate-800 bg-slate-950 text-slate-100 hover:border-slate-700'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="font-extrabold text-xs block">{m.title}</span>
                      <span className="text-xxs text-slate-400 block mt-0.5 leading-relaxed">{m.description}</span>
                    </div>

                    <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded select-none shrink-0 ${
                      m.isCompleted ? 'bg-emerald-500/15 text-emerald-400' : 'bg-blue-500/10 text-blue-400'
                    }`}>
                      +{m.rewardValue} DNA
                    </span>
                  </div>

                  <div className="flex justify-between items-center pt-2 border-t border-slate-900">
                    <span className="text-[10px] text-slate-500 font-medium">Type: {m.type.toUpperCase()}</span>
                    {m.isCompleted ? (
                      <span className="text-[10px] font-bold text-emerald-400 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Complete
                      </span>
                    ) : (
                      <button
                        onClick={() => onTriggerMissionAction(m.id)}
                        className="text-xxs font-extrabold text-blue-400 hover:text-white bg-blue-500/10 hover:bg-blue-600 border border-blue-500/20 rounded px-2.5 py-1 transition-all active:scale-95"
                      >
                        {m.actionLabel}
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
