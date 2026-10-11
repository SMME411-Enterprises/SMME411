// src/components/spaza/KazangServices.tsx
import React, { useState } from 'react';
import { Sparkles, Phone, Zap, Tv, Receipt, CreditCard, DollarSign, Truck, Check, Printer, FileText, RefreshCw } from 'lucide-react';
import { sellVAS } from '../../lib/kazang/kazang.service';

interface KazangServicesProps {
  businessId: string;
  onTxSuccess?: () => void;
  triggerNotification?: (title: string, msg: string, type: 'success' | 'alert' | 'info') => void;
}

export function KazangServices({ 
  businessId, 
  onTxSuccess, 
  triggerNotification 
}: KazangServicesProps) {
  const services = [
    { id: 'airtime', label: 'Airtime & Data', icon: '📱', color: 'border-blue-500/30 text-blue-400 bg-blue-950/20', min: 5, max: 1000, placeholder: 'Enter Customer Cell No' },
    { id: 'electricity', label: 'Prepaid Electricity', icon: '💡', color: 'border-amber-500/30 text-amber-400 bg-amber-950/20', min: 10, max: 5000, placeholder: 'Enter Meter Number' },
    { id: 'dstv', label: 'DStv Subscription', icon: '📺', color: 'border-red-500/30 text-red-400 bg-red-950/20', min: 50, max: 1000, placeholder: 'Enter Box Account No' },
    { id: 'bill', label: 'Bill Payment', icon: '📄', color: 'border-sky-500/30 text-sky-400 bg-sky-950/20', min: 10, max: 10000, placeholder: 'Enter Account / Bill Ref' },
    { id: 'card_payment', label: 'Card Swipe', icon: '💳', color: 'border-purple-500/30 text-purple-400 bg-purple-950/20', min: 10, max: 15000, placeholder: 'Tap or Swipe Customer Card' },
    { id: 'cash_withdrawal', label: 'TymeBank CashOut', icon: '💸', color: 'border-emerald-500/30 text-emerald-400 bg-emerald-950/20', min: 20, max: 3000, placeholder: 'Enter TymeBank Account No' },
    { id: 'supplier_payment', label: 'Pay FMCG Supplier', icon: '🚚', color: 'border-pink-500/30 text-pink-400 bg-pink-950/20', min: 100, max: 20000, placeholder: 'Select Wholesaler / Supplier' },
  ];

  const [activeService, setActiveService] = useState<string | null>(null);
  const [amount, setAmount] = useState<string>('50');
  const [targetId, setTargetId] = useState<string>('');
  const [extraDetail, setExtraDetail] = useState<string>('MTN'); // e.g. Network for airtime or Supplier for suppliers
  
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [successSlip, setSuccessSlip] = useState<any | null>(null);

  const selectedService = services.find(s => s.id === activeService);

  const handleSale = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeService) return;
    
    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount < (selectedService?.min || 5) || parsedAmount > (selectedService?.max || 10000)) {
      if (triggerNotification) {
        triggerNotification(
          "Invalid Amount", 
          `Please enter an amount between R${selectedService?.min} and R${selectedService?.max}`, 
          "alert"
        );
      }
      return;
    }

    if (!targetId.trim()) {
      if (triggerNotification) {
        triggerNotification("Required Input Missing", `Please enter details in the required field`, "alert");
      }
      return;
    }

    setIsLoading(true);
    try {
      // Perform VAS sale
      const serviceKey = activeService === 'bill' ? 'bill_payment' : activeService as any;
      const res = await sellVAS(
        businessId, 
        serviceKey, 
        parsedAmount, 
        targetId, 
        { network: extraDetail, supplier: extraDetail }
      );

      if (res.success && res.pending) {
        // Only reached when a real KAZANG_API_KEY is configured on the
        // backend -- the sale isn't complete yet (no commission exists to
        // show) until Kazang's own signed webhook confirms it
        // (backend/routes/kazang.js POST /webhook).
        if (triggerNotification) {
          triggerNotification(
            "Awaiting Kazang Confirmation",
            `Sale of R${parsedAmount} ${selectedService?.label} was sent to the Kazang network. Commission will post automatically once Kazang confirms the transaction.`,
            "info"
          );
        }
        setTargetId('');
        if (onTxSuccess) onTxSuccess();
      } else if (res.success) {
        const commissionEarned = res.commissionEarned ?? 0;
        setSuccessSlip({
          id: res.transactionId,
          kazangRef: res.kazangRef,
          clientRef: res.clientReference,
          amount: parsedAmount,
          commission: commissionEarned,
          type: activeService,
          target: targetId,
          detail: extraDetail,
          // Always true here -- a real (non-simulated) sale resolves via
          // the "Awaiting Kazang Confirmation" branch above instead, since
          // it can only ever complete asynchronously via Kazang's webhook.
          simulated: res.simulated !== false,
          date: new Date().toLocaleDateString('en-ZA', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
        });

        if (triggerNotification) {
          triggerNotification(
            "Transaction Successful",
            `(Simulated demo) Sold R${parsedAmount} ${selectedService?.label}. Earned +R${commissionEarned.toFixed(2)} Kazang commission and +5 Trust Score Points! No real Kazang network was contacted.`,
            "success"
          );
        }

        // Reset Form
        setTargetId('');
        if (onTxSuccess) onTxSuccess();
      }
    } catch (err: any) {
      if (triggerNotification) {
        triggerNotification("Transaction Refused", err.message || "Failed to process sale", "alert");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6" id="kazang-vas-services-control">
      
      {/* SECTION TITLE */}
      <div className="border-b border-slate-900 pb-3 flex items-center justify-between">
        <div>
          <h4 className="text-sm font-extrabold text-white">Value Added Services (VAS)</h4>
          <p className="text-xxs text-slate-400">Generate extra monthly revenues with airtime, power bills & cash services</p>
        </div>
        <span className="text-[9px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2.5 py-0.5 rounded-full font-black uppercase tracking-wider flex items-center gap-1 shrink-0 animate-pulse">
          <Sparkles className="w-2.5 h-2.5" /> 
          Commission Active (5%)
        </span>
      </div>

      {/* COMPONENT GRID VIEW */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {services.map(service => (
          <button
            key={service.id}
            onClick={() => {
              setActiveService(service.id);
              setSuccessSlip(null);
            }}
            className={`p-4 border rounded-2xl flex flex-col items-center justify-center text-center transition-all cursor-pointer hover:scale-[1.03] active:scale-95 ${
              activeService === service.id
                ? 'bg-indigo-600 border-indigo-400 text-white shadow-lg shadow-indigo-600/10'
                : `bg-slate-950/80 hover:bg-slate-900 border-slate-800 hover:border-slate-700 text-slate-300`
            }`}
            id={`btn-service-${service.id}`}
          >
            <div className={`text-2xl mb-2 w-11 h-11 rounded-xl border flex items-center justify-center ${
              activeService === service.id ? 'bg-indigo-700 border-indigo-500' : service.color
            }`}>
              {service.icon}
            </div>
            <h5 className="text-[11px] font-mono font-black uppercase tracking-tight truncate max-w-full">
              {service.label}
            </h5>
            <p className={`text-[9px] font-mono mt-1 ${activeService === service.id ? 'text-indigo-200' : 'text-slate-500'}`}>
              R{service.min} - R{service.max}
            </p>
          </button>
        ))}
      </div>

      {/* TRANSACTION COMPLETED SLIP */}
      {successSlip && (
        <div className={`bg-slate-900/50 border p-5 rounded-2xl space-y-4 animate-fade-in ${successSlip.simulated ? 'border-amber-500/20' : 'border-emerald-500/20'}`}>
          <div className={`flex items-center gap-2.5 ${successSlip.simulated ? 'text-amber-400' : 'text-emerald-400'}`}>
            <div className={`w-6 h-6 rounded-full border flex items-center justify-center shrink-0 ${successSlip.simulated ? 'bg-amber-500/10 border-amber-500/20' : 'bg-emerald-500/10 border-emerald-500/20'}`}>
              <Check className="w-4 h-4" />
            </div>
            <div>
              <span className="text-xs font-black uppercase font-mono">
                {successSlip.simulated ? 'Simulated Kazang Receipt' : 'Kazang Receipt Generated'}
              </span>
              <p className="text-[9px] text-slate-400">
                {successSlip.simulated
                  ? 'Demo transaction -- no real Kazang network was contacted (KAZANG_API_KEY not configured)'
                  : 'Transaction registered & approved on network'}
              </p>
            </div>
          </div>

          {/* PRINTABLE SLIP PREVIEW */}
          <div className={`bg-white text-slate-900 p-4 rounded-xl font-mono text-xs space-y-3 shadow-md max-w-md mx-auto border-l-4 ${successSlip.simulated ? 'border-amber-500' : 'border-emerald-500'}`}>
            <div className="text-center border-b border-dashed border-slate-300 pb-2">
              <h6 className="font-extrabold text-sm tracking-wide">KAZANG SMART SLIP{successSlip.simulated ? ' (SIMULATED)' : ''}</h6>
              <p className="text-[9.5px] text-slate-500">SMME411 OPERATING SYSTEM</p>
              <p className="text-[9px] text-slate-400 mt-0.5">{successSlip.date}</p>
            </div>

            <div className="space-y-1 text-xxs">
              <div className="flex justify-between">
                <span>TX REF:</span>
                <span className="font-bold">{successSlip.kazangRef}</span>
              </div>
              <div className="flex justify-between">
                <span>CLIENT REF:</span>
                <span className="font-bold">{successSlip.clientRef}</span>
              </div>
              <div className="flex justify-between">
                <span>SERVICE:</span>
                <span className="font-bold uppercase">{successSlip.type.toUpperCase()}</span>
              </div>
              <div className="flex justify-between">
                <span>DESTINATION:</span>
                <span className="font-bold">{successSlip.target}</span>
              </div>
              {successSlip.detail && (
                <div className="flex justify-between">
                  <span>NETWORK/SUPPLIER:</span>
                  <span className="font-bold uppercase">{successSlip.detail}</span>
                </div>
              )}
            </div>

            <div className="border-t border-dashed border-slate-300 pt-2 flex justify-between items-baseline font-extrabold text-sm">
              <span>TOTAL VALUE:</span>
              <span>R{successSlip.amount.toFixed(2)}</span>
            </div>

            <div className="bg-emerald-50 p-2 rounded text-center text-[10px] text-emerald-800 font-extrabold">
              COMMISSION EARNED: R{successSlip.commission.toFixed(2)} (5%)
            </div>

            <div className="text-center text-[9px] text-slate-400 border-t border-dashed border-slate-300 pt-2">
              *** THANK YOU FOR TRADING NATIVE ***
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-2">
            <button
              onClick={() => {
                if (triggerNotification) {
                  triggerNotification("Printer Ready", "Triggering hardware thermal receipt printing sequence...", "info");
                }
              }}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 text-xxs font-bold uppercase rounded-lg flex items-center gap-1.5 transition-all"
            >
              <Printer className="w-3.5 h-3.5" />
              Thermal Print
            </button>
            <button
              onClick={() => {
                if (triggerNotification) {
                  triggerNotification("SMS Dispatched", `Sending virtual slip SMS to customer phone: ${successSlip.target}`, "success");
                }
              }}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xxs font-bold uppercase rounded-lg flex items-center gap-1.5 transition-all"
            >
              <FileText className="w-3.5 h-3.5" />
              SMS Slip to Customer
            </button>
            <button
              onClick={() => setSuccessSlip(null)}
              className="px-4 py-2 bg-slate-950 text-slate-400 text-xxs font-bold uppercase rounded-lg border border-slate-900 hover:text-white"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* ACTIVE SERVICE INTERACTIVE FORM */}
      {activeService && !successSlip && (
        <form onSubmit={handleSale} className="bg-slate-900/30 border border-slate-800 p-5 rounded-2xl space-y-4 animate-slide-up">
          <div className="flex justify-between items-center border-b border-slate-800 pb-2">
            <div className="flex items-center gap-2">
              <span className="text-xl">{selectedService?.icon}</span>
              <div>
                <span className="text-xs font-black uppercase font-mono text-slate-200">
                  Configure {selectedService?.label}
                </span>
                <p className="text-[9.5px] text-slate-400 font-mono">
                  Range: R{selectedService?.min} - R{selectedService?.max}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveService(null)}
              className="text-slate-500 hover:text-slate-300 text-xs font-bold"
            >
              ✕
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            
            {/* Field 1: Amount */}
            <div>
              <label className="text-[9px] font-mono text-slate-400 uppercase block mb-1">Sale Amount (ZAR)</label>
              <div className="relative">
                <span className="absolute left-3 top-2 text-xs font-mono font-bold text-slate-400">R</span>
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  min={selectedService?.min}
                  max={selectedService?.max}
                  className="w-full bg-slate-950/80 border border-slate-800 rounded-xl pl-7 pr-3 py-1.5 text-xs text-white font-mono focus:outline-none focus:border-indigo-500"
                  placeholder="50"
                  required
                />
              </div>
            </div>

            {/* Field 2: Target ID / Details */}
            <div>
              <label className="text-[9px] font-mono text-slate-400 uppercase block mb-1">
                {selectedService?.label === 'Pay FMCG Supplier' ? 'FMCG Supplier Partner' : 'Target / Customer Ref'}
              </label>
              
              {activeService === 'supplier_payment' ? (
                <select
                  value={targetId}
                  onChange={(e) => {
                    setTargetId(e.target.value);
                    setExtraDetail(e.target.options[e.target.selectedIndex].text);
                  }}
                  className="w-full bg-slate-950/80 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-white font-mono focus:outline-none focus:border-indigo-500"
                  required
                >
                  <option value="">-- Select Wholesaler --</option>
                  <option value="sup-metro">Metro Cash & Carry</option>
                  <option value="sup-tiger">Tiger Brands Direct</option>
                  <option value="sup-macro">Makro Business Hub</option>
                  <option value="sup-seda">SEFA Equipment Coop</option>
                </select>
              ) : (
                <input
                  type="text"
                  value={targetId}
                  onChange={(e) => setTargetId(e.target.value)}
                  className="w-full bg-slate-950/80 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-white font-mono focus:outline-none focus:border-indigo-500"
                  placeholder={selectedService?.placeholder}
                  required
                />
              )}
            </div>

            {/* Field 3: Extra Network / Detail selection */}
            <div>
              <label className="text-[9px] font-mono text-slate-400 uppercase block mb-1">
                {activeService === 'airtime' ? 'Mobile Network' : activeService === 'electricity' ? 'Power Vendor' : 'Operating Channel'}
              </label>
              
              {activeService === 'airtime' ? (
                <select
                  value={extraDetail}
                  onChange={(e) => setExtraDetail(e.target.value)}
                  className="w-full bg-slate-950/80 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-white font-mono focus:outline-none focus:border-indigo-500"
                >
                  <option value="MTN">MTN Network</option>
                  <option value="Vodacom">Vodacom Network</option>
                  <option value="Cell C">Cell C SA</option>
                  <option value="Telkom">Telkom Mobile</option>
                </select>
              ) : activeService === 'electricity' ? (
                <select
                  value={extraDetail}
                  onChange={(e) => setExtraDetail(e.target.value)}
                  className="w-full bg-slate-950/80 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-white font-mono focus:outline-none focus:border-indigo-500"
                >
                  <option value="Eskom">Eskom Direct</option>
                  <option value="CityPower">City Power (Joburg)</option>
                  <option value="CapeTownMunicipal">Cape Town Municipality</option>
                </select>
              ) : (
                <input
                  type="text"
                  value={extraDetail}
                  onChange={(e) => setExtraDetail(e.target.value)}
                  className="w-full bg-slate-950/80 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-white font-mono focus:outline-none focus:border-indigo-500"
                  placeholder="e.g. Standard"
                />
              )}
            </div>

          </div>

          <div className="flex gap-2 pt-2 justify-end">
            <button
              type="button"
              onClick={() => setActiveService(null)}
              className="px-4 py-1.5 bg-slate-950 text-slate-400 text-xs font-bold uppercase rounded-xl border border-slate-900 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="px-5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-mono font-black uppercase rounded-xl border border-indigo-500 flex items-center gap-1.5 transition-all shadow-md shadow-indigo-600/10 disabled:opacity-50"
              id="btn-submit-vas-sale"
            >
              {isLoading && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
              {isLoading ? 'Authorizing Kazang Terminal...' : `Authorize VAS Sale • R${amount}`}
            </button>
          </div>
        </form>
      )}

    </div>
  );
}
