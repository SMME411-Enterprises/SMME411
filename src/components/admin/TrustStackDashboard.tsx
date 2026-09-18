// src/components/admin/TrustStackDashboard.tsx
import { useState, useEffect } from 'react';
import { 
  ShieldCheck, Banknote, Award, MapPin, 
  CheckCircle, PlusCircle, UserCheck, RefreshCw, 
  TrendingUp, Building2, HelpCircle, Activity,
  ChevronRight, ArrowRight, Check, X, ShieldAlert
} from 'lucide-react';
import { supabase } from '../../lib/db/supabase';
import { trustStackService, TrustCategory, TrustElement, BusinessTrustStackItem } from '../../lib/trust/trust-stack';
import { OfflineQRVerifier } from '../../lib/security/OfflineQRVerifier';

export function TrustStackDashboard() {
  const [businesses, setBusinesses] = useState<any[]>([]);
  const [selectedBusiness, setSelectedBusiness] = useState<any | null>(null);
  const [categories, setCategories] = useState<TrustCategory[]>([]);
  const [elements, setElements] = useState<TrustElement[]>([]);
  const [verifiedStack, setVerifiedStack] = useState<BusinessTrustStackItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    loadTrustMetadata();
    loadBusinesses();
  }, []);

  useEffect(() => {
    if (selectedBusiness) {
      loadBusinessTrustStack(selectedBusiness.id);
    } else {
      setVerifiedStack([]);
    }
  }, [selectedBusiness]);

  const loadTrustMetadata = async () => {
    try {
      const cats = await trustStackService.getTrustCategories();
      const els = await trustStackService.getTrustElements();
      setCategories(cats);
      setElements(els);
    } catch (err) {
      console.error('Error loading trust metadata:', err);
    }
  };

  const loadBusinesses = async () => {
    setLoading(true);
    try {
      const { data } = await supabase.from('businesses').select('*');
      if (data) {
        setBusinesses(data);
        // Default select first business if none selected
        if (data.length > 0 && !selectedBusiness) {
          setSelectedBusiness(data[0]);
        }
      }
    } catch (err) {
      console.error('Error loading businesses:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadBusinessTrustStack = async (bizId: string) => {
    try {
      const stack = await trustStackService.getBusinessTrustStack(bizId);
      setVerifiedStack(stack);
    } catch (err) {
      console.error('Error loading business trust stack:', err);
    }
  };

  const handleVerifyElement = async (elementId: string) => {
    if (!selectedBusiness) return;
    setActionLoading(elementId);
    setNotification(null);

    try {
      // Simulate API call delay
      await new Promise(r => setTimeout(r, 800));

      // Build mock proof payload
      const proof: any = {
        verifiedAt: new Date().toISOString(),
        auditorId: 'usr-admin-411',
        digitalHash: `SHA-256-${Math.random().toString(36).substring(2, 15).toUpperCase()}`
      };

      if (elementId === 'cipc_verification') {
        proof.cipcNumber = selectedBusiness.cipcNumber || '2021/458329/07';
        proof.companyName = selectedBusiness.name;
        proof.status = 'ACTIVE';
      } else if (elementId === 'bank_verification') {
        proof.bankName = selectedBusiness.bankName || 'Standard Bank';
        proof.accountNumber = selectedBusiness.bankAccountNumber || '62828374921';
        proof.accountHolder = selectedBusiness.owner;
      } else if (elementId === 'tax_clearance') {
        proof.taxPin = `TAX-${Math.floor(100000 + Math.random() * 900000)}`;
        proof.compliant = true;
      } else if (elementId === 'location_gps') {
        proof.latitude = -26.2583;
        proof.longitude = 27.8542;
        proof.sitePhotos = ['front_view.jpg', 'interior.jpg'];
        proof.captainId = 'cap-1';
      }

      const res = await trustStackService.addTrustVerification(
        selectedBusiness.id,
        elementId,
        proof,
        'SMME411 Trust System'
      );

      if (res.success) {
        // Trigger sound feedback
        playChime();
        setNotification({
          message: `Successfully verified "${elements.find(e => e.id === elementId)?.name}"! Overall trust score recalculated.`,
          type: 'success'
        });
        
        // Reload business details and their trust stack
        await loadBusinesses();
        // Update currently selected business state with new score
        const updatedBiz = businesses.find(b => b.id === selectedBusiness.id);
        if (updatedBiz) {
          // Add locally expected score increment for instant visual feedback
          const weight = elements.find(e => e.id === elementId)?.points_weight || 0;
          setSelectedBusiness({
            ...selectedBusiness,
            trustScore: Math.min(100, (selectedBusiness.trustScore || 45) + weight)
          });
        }
        await loadBusinessTrustStack(selectedBusiness.id);
      } else {
        setNotification({
          message: res.error || 'Failed to apply verification',
          type: 'error'
        });
      }
    } catch (err: any) {
      setNotification({
        message: err.message || 'Verification failed',
        type: 'error'
      });
    } finally {
      setActionLoading(null);
    }
  };

  const playChime = () => {
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioContextClass) {
        const ctx = new AudioContextClass();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
        osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.1); // E5
        osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.2); // G5
        osc.frequency.setValueAtTime(1046.50, ctx.currentTime + 0.3); // C6
        
        gain.gain.setValueAtTime(0.1, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
        
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.5);
      }
    } catch (e) {}
  };

  const isVerified = (elementId: string) => {
    return verifiedStack.some(item => item.element_id === elementId && item.status === 'verified');
  };

  const getIcon = (iconName: string) => {
    switch (iconName) {
      case 'ShieldCheck': return <ShieldCheck className="w-5 h-5" />;
      case 'Banknote': return <Banknote className="w-5 h-5" />;
      case 'Award': return <Award className="w-5 h-5" />;
      case 'MapPin': return <MapPin className="w-5 h-5" />;
      default: return <ShieldCheck className="w-5 h-5" />;
    }
  };

  return (
    <div className="space-y-6" id="trust-stack-dashboard-node">
      {/* Upper overview widgets */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex items-center gap-4">
          <div className="p-3 bg-indigo-500/10 text-indigo-400 rounded-xl">
            <Activity className="w-6 h-6" />
          </div>
          <div>
            <div className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">Verified Stack Engines</div>
            <div className="text-xl font-bold text-white">4 Dimensional Matrix</div>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex items-center gap-4">
          <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-xl">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <div className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">Compliance Multipliers</div>
            <div className="text-xl font-bold text-white">Up to +100 Score Pts</div>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex items-center gap-4">
          <div className="p-3 bg-amber-500/10 text-amber-400 rounded-xl">
            <UserCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">Simulated Registrations</div>
            <div className="text-xl font-bold text-white">{businesses.length} SMMEs Vetted</div>
          </div>
        </div>
      </div>

      {notification && (
        <div className={`p-4 rounded-xl text-xs font-mono flex items-center gap-2 border ${
          notification.type === 'success' 
            ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
            : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
        }`}>
          {notification.type === 'success' ? <CheckCircle className="w-5 h-5" /> : <ShieldAlert className="w-5 h-5" />}
          <span>{notification.message}</span>
        </div>
      )}

      {/* Main split workarea */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Businesses list (4 cols) */}
        <div className="lg:col-span-4 bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-4">
          <div className="flex justify-between items-center border-b border-slate-800 pb-3">
            <h3 className="font-bold text-sm text-white font-mono uppercase tracking-wider">Enterprise Accounts</h3>
            <button 
              onClick={loadBusinesses} 
              className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition-all"
              title="Refresh ledger"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>

          <div className="space-y-2.5 max-h-[450px] overflow-y-auto pr-1">
            {businesses.map((biz) => {
              const score = biz.trustScore || biz.trust_score || 45;
              const isSelected = selectedBusiness?.id === biz.id;
              
              return (
                <button
                  key={biz.id}
                  onClick={() => setSelectedBusiness(biz)}
                  className={`w-full p-3.5 rounded-xl text-left border transition-all cursor-pointer flex justify-between items-center gap-3 ${
                    isSelected 
                      ? 'bg-indigo-500/15 border-indigo-500/40 text-white shadow-md' 
                      : 'bg-slate-950/40 border-slate-850 hover:bg-slate-950 text-slate-300'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="font-bold text-xs truncate max-w-[150px]">{biz.name}</div>
                    <div className="text-[10px] text-slate-400 font-mono">{biz.location}</div>
                  </div>
                  
                  <div className="text-right">
                    <span className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded-md ${
                      score >= 75 
                        ? 'bg-emerald-500/10 text-emerald-400' 
                        : score >= 50 
                        ? 'bg-amber-500/10 text-amber-400' 
                        : 'bg-indigo-500/10 text-indigo-400'
                    }`}>
                      {score} PTS
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Column: Trust Stack Verification Grid (8 cols) */}
        <div className="lg:col-span-8 bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6">
          {selectedBusiness ? (
            <div className="space-y-6">
              {/* Header profile banner */}
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-slate-950/60 p-4 rounded-xl border border-slate-800 gap-4">
                <div>
                  <div className="text-[9px] font-mono text-indigo-400 uppercase tracking-wider">ACTIVE WORKSPACE</div>
                  <h4 className="text-base font-bold text-white uppercase">{selectedBusiness.name}</h4>
                  <p className="text-[10px] text-slate-400">Owner: {selectedBusiness.owner} • Est: {selectedBusiness.established}</p>
                </div>
                
                <div className="flex items-center gap-4">
                  <div className="text-center bg-slate-900 border border-slate-800 px-4 py-2 rounded-xl">
                    <div className="text-[8px] font-mono text-slate-500 uppercase">Current Score</div>
                    <div className="text-lg font-bold text-white font-mono">{selectedBusiness.trustScore || selectedBusiness.trust_score || 45} PTS</div>
                  </div>
                  <div className="text-center bg-slate-900 border border-slate-800 px-4 py-2 rounded-xl">
                    <div className="text-[8px] font-mono text-slate-500 uppercase">Active Credentials</div>
                    <div className="text-lg font-bold text-emerald-400 font-mono">
                      {verifiedStack.filter(v => v.status === 'verified').length} / 6
                    </div>
                  </div>
                </div>
              </div>

              {/* Dimensional Stack Grid */}
              <div className="space-y-6">
                <h5 className="font-bold text-xs text-white font-mono uppercase tracking-wider">Trust Stack Verification Pipeline</h5>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {categories.map((cat) => {
                    // Filter elements inside this category
                    const categoryElements = elements.filter(el => el.category_id === cat.id);
                    
                    return (
                      <div key={cat.id} className="bg-slate-950/40 border border-slate-850 p-4 rounded-xl space-y-4">
                        <div className="flex items-center gap-2 border-b border-slate-800/40 pb-2.5">
                          <div className="p-1.5 bg-indigo-500/10 text-indigo-400 rounded-lg">
                            {getIcon(cat.icon)}
                          </div>
                          <div>
                            <h6 className="font-bold text-xs text-white">{cat.name}</h6>
                            <p className="text-[9px] text-slate-500">{cat.description}</p>
                          </div>
                        </div>

                        <div className="space-y-3">
                          {categoryElements.map((el) => {
                            const isElVerified = isVerified(el.id);
                            const loadingAction = actionLoading === el.id;

                            return (
                              <div key={el.id} className="flex justify-between items-start gap-3 p-3 bg-slate-900/60 border border-slate-850 rounded-xl">
                                <div className="space-y-0.5 flex-1">
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-bold text-[11px] text-white leading-tight">{el.name}</span>
                                    <span className="text-[9px] font-mono text-emerald-400 bg-emerald-500/10 px-1.5 py-0.2 rounded font-extrabold">+{el.points_weight} PTS</span>
                                  </div>
                                  <p className="text-[10px] text-slate-400 leading-normal">{el.description}</p>
                                </div>

                                <div className="shrink-0 pt-0.5">
                                  {isElVerified ? (
                                    <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded-lg">
                                      <Check className="w-3 h-3" />
                                      VERIFIED
                                    </span>
                                  ) : (
                                    <button
                                      onClick={() => handleVerifyElement(el.id)}
                                      disabled={loadingAction || !!actionLoading}
                                      className="text-[10px] font-mono font-extrabold text-indigo-400 hover:text-indigo-300 bg-indigo-500/10 hover:bg-indigo-500/20 disabled:bg-slate-800 disabled:text-slate-500 px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1"
                                    >
                                      {loadingAction ? (
                                        <>
                                          <RefreshCw className="w-3 h-3 animate-spin" />
                                          Vetting...
                                        </>
                                      ) : (
                                        <>
                                          <PlusCircle className="w-3 h-3" />
                                          VET DATA
                                        </>
                                      )}
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="p-12 text-center text-slate-500 font-mono text-[11px]">
              Select an SMME account from the left pane to launch the Trust Stack Simulator.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
