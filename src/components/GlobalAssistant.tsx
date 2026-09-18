import React, { useState } from 'react';
import BackButton from './ui/BackButton';
import AIActionButtons from './ai/AIActionButtons';
import { 
  Sparkles, 
  GraduationCap, 
  Map, 
  MessageSquare, 
  BookOpen, 
  Send, 
  CheckCircle2, 
  ShieldCheck, 
  RefreshCw, 
  AlertCircle, 
  Award, 
  Check, 
  ArrowRight,
  Mic,
  MicOff
} from 'lucide-react';
import { SavedCourse } from '../types';
import { VoiceBusinessAssistant } from '../lib/ai/voice-assistant';

interface GlobalAssistantProps {
  score: number;
  businessName: string;
  onAdvanceTrustScore?: (increase: number) => void;
  triggerNotification?: (title: string, desc: string, type: 'success' | 'alert' | 'info') => void;
}

interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

interface CourseQuiz {
  courseId: string;
  questions: QuizQuestion[];
}

const ACADEMY_QUIZZES: Record<string, QuizQuestion[]> = {
  'c-1': [
    {
      question: "What is the primary indicator of positive township spaza cash-flow velocity?",
      options: [
        "A. Gross revenue in non-cash client credit logs",
        "B. Liquid cash from daily checkout sales exceeding wholesaler replenishment expenses",
        "C. General density of products stacked on shelves regardless of sells rate"
      ],
      correctIndex: 1,
      explanation: "Liquid cash flow velocity ensures you have active capital to purchase next day stock without taking expensive informal loans."
    },
    {
      question: "Why should a spaza keep continuous double-entry ledger audits?",
      options: [
        "A. To show off system coordinates to local ward members",
        "B. Due to strict demands that do not have real business benefit",
        "C. To pre-vet transactions for commercial lenders like SEFA and banks"
      ],
      correctIndex: 2,
      explanation: "Formal investors and microcredit providers require verified, continuous ledger entries to prove operating viability and debt repayment capacity."
    }
  ],
  'c-2': [
    {
      question: "Which document allows informal Western Cape spaza shops to request fast-tracked municipal compliance clearances?",
      options: [
        "A. Certified Municipal Zoning Permit combined with a Local Tax Exemption sworn affidavit",
        "B. General corporate bylaws with no regional alignment",
        "C. Standard retail membership cards of Cape Town supermarkets"
      ],
      correctIndex: 0,
      explanation: "A local zoning permit combined with a tax compliance affidavit provides immediate municipal enforcement clearance for township SMMEs."
    },
    {
      question: "What is the maximum B-BBEE contributor level informal traders can claim automatically upon standard registration?",
      options: [
        "A. Level 8 support guidelines",
        "B. Level 1 Contributor status with a certified Commissioner of Oaths affidavit",
        "C. No level status is allowed under current national regulations"
      ],
      correctIndex: 1,
      explanation: "Township micro-enterprises with 100% black ownership are automatically pre-vetted as Level 1 B-BBEE partners upon sworn affidavit filing."
    }
  ],
  'c-3': [
    {
      question: "What is the primary operational mechanism behind cooperative Shop-to-Shop buying pools?",
      options: [
        "A. Forcing multiple competing spazas to share physical shelves in one room",
        "B. Pointing out competitors to decrease their regional rating score",
        "C. Aggregating checkout purchase weights to trigger bulk carrier discounts"
      ],
      correctIndex: 2,
      explanation: "Cooperative buying combines order volumes of neighboring stores, bypassing small-retailer markups and triggering massive volume discounts up to 35%."
    },
    {
      question: "Which carrier delivery SLA guarantees lowest logistics friction in township corridors?",
      options: [
        "A. Waiting up to 10 days for international cargo container ships",
        "B. Regional dispatch operators backing same-day ward-level distribution",
        "C. Self-carriage using unreliable unverified local transporters"
      ],
      correctIndex: 1,
      explanation: "Pre-vetted regional delivery agents bound by same-day logistics guarantee zero shelf dead-time and constant velocity."
    }
  ],
  'c-4': [
    {
      question: "How do Kasi traders organically build long-term local customer retention campaigns?",
      options: [
        "A. Spending massive amounts of capital on target LinkedIn ads",
        "B. Setting up client WhatsApp order queues, local coordinate delivery lists, and ward point multipliers",
        "C. Advertising exclusively on national newspapers"
      ],
      correctIndex: 1,
      explanation: "Township retention relies heavily on hyper-local community tools like WhatsApp broadcasts, micro-credit logs, and Ward Captain references."
    }
  ]
};

const INITIAL_COURSES: SavedCourse[] = [
  { id: 'c-1', title: 'Basic Bookkeeping for Spaza Retail', category: 'Finance', completed: false, duration: '20 mins' },
  { id: 'c-2', title: 'Navigating CIPC & Tax Affidavit filings', category: 'Compliance', completed: false, duration: '15 mins' },
  { id: 'c-3', title: 'Optimizing Bulk Order Logistics', category: 'Wholesale logistics', completed: false, duration: '25 mins' },
  { id: 'c-4', title: 'Social Media Marketing in the Township', category: 'Marketing', completed: false, duration: '30 mins' }
];

export default function GlobalAssistant({ 
  score, 
  businessName, 
  onAdvanceTrustScore,
  triggerNotification
}: GlobalAssistantProps) {
  const [activeAssistant, setActiveAssistant] = useState<'kasi' | 'compliance' | 'funding' | 'academy'>('kasi');
  const [aiMode, setAiMode] = useState<'fast' | 'complex' | 'general'>('fast');
  const [activeModelInfo, setActiveModelInfo] = useState<{ model: string; latencyMs?: number }>({ model: 'gemini-3.1-flash-lite' });
  const [academyCourses, setAcademyCourses] = useState<SavedCourse[]>(INITIAL_COURSES);
  const [assistantReply, setAssistantReply] = useState<string>('');
  const [interestInput, setInterestInput] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Assistant Query states
  const voiceAssistantRef = React.useRef(new VoiceBusinessAssistant());
  const [isVoiceProcessing, setIsVoiceProcessing] = useState(false);

  const handleProcessVoiceAssistant = async () => {
    setIsVoiceProcessing(true);
    try {
      // Simulate/Process voice audio blob command using VoiceBusinessAssistant
      const mockBlob = new Blob(['sample-voice'], { type: 'audio/wav' });
      const response = await voiceAssistantRef.current.processVoiceCommand(mockBlob);
      setAssistantReply(`🎙️ [Voice Assistant Input Classified: ${response.intent.toUpperCase()}]\n\n${response.message}`);
      if (triggerNotification) {
        triggerNotification('Voice Command Processed', response.message, 'success');
      }
    } catch (err: any) {
      setAssistantReply('Failed to process voice command. Please try again.');
    } finally {
      setIsVoiceProcessing(false);
    }
  };

  // Quiz Modal/SLA overlay states
  const [activeQuizCourse, setActiveQuizCourse] = useState<SavedCourse | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedOptionIndex, setSelectedOptionIndex] = useState<number | null>(null);
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [quizError, setQuizError] = useState(false);
  const [quizSuccess, setQuizSuccess] = useState(false);

  const handleQuerySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!interestInput.trim()) return;

    setIsLoading(true);
    setAssistantReply('');

    let promptSuffix = '';
    if (activeAssistant === 'compliance') promptSuffix = ' Focus exclusively on municipal permits, CIPC bylaws, tax exemption affidavits, and BBBEE levels.';
    if (activeAssistant === 'funding') promptSuffix = ' Focus exclusively on NEF/SEFA micro-loan parameters, cash balance ratios, and bank account linkages.';

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: interestInput + promptSuffix,
          score,
          name: businessName,
          mode: aiMode
        })
      });

      if (res.ok) {
        const data = await res.json();
        setAssistantReply(data.reply);
        setActiveModelInfo({
          model: data.model || (aiMode === 'fast' ? 'gemini-3.1-flash-lite' : aiMode === 'complex' ? 'gemini-3.1-pro-preview' : 'gemini-3.5-flash'),
          latencyMs: data.latencyMs
        });
      } else {
        throw new Error('API failure');
      }
    } catch (_) {
      // Fallback
      setTimeout(() => {
        let text = `Hello! Regarding your query on "${interestInput}", let's optimize your ${businessName} stats immediately. Keeping continuous ledger checkouts validates cash flows to unlock micro-loans and supplier pools.`;
        if (activeAssistant === 'compliance') {
          text = `🇿🇦 **SMME411 Compliance Guide**:\n\n• For your query on "${interestInput}": The central bylaw requires informal traders in Western Cape to map coordinates via land use guidelines.\n• Check the **Compliance Hub** to instantly query CIPC Registries!`;
        } else if (activeAssistant === 'funding') {
          text = `💳 **SMME Financing Guide**:\n\n• SEFA microfinance schemes require: 1. Business registration, 2. A linked transactional zero-fee card.\n• Keep logs above 15 records to pre-vet automatically!`;
        }
        setAssistantReply(text);
      }, 800);
    } finally {
      setIsLoading(false);
      setInterestInput('');
    }
  };

  const startQuiz = (course: SavedCourse) => {
    const questions = ACADEMY_QUIZZES[course.id] || [];
    setActiveQuizCourse(course);
    setCurrentQuestionIndex(0);
    setSelectedOptionIndex(null);
    setQuizQuestions(questions);
    setQuizError(false);
    setQuizSuccess(false);
  };

  const handleAnswerSubmit = () => {
    if (selectedOptionIndex === null) return;

    const currentQ = quizQuestions[currentQuestionIndex];
    if (selectedOptionIndex !== currentQ.correctIndex) {
      setQuizError(true);
      // Let them retry or check
      if (triggerNotification) {
        triggerNotification("Incorrect Response ✕", "Audit your operational bylaws and retry the question.", "alert");
      }
    } else {
      setQuizError(false);
      if (currentQuestionIndex < quizQuestions.length - 1) {
        setCurrentQuestionIndex(prev => prev + 1);
        setSelectedOptionIndex(null);
      } else {
        // Passed the entire quiz!
        setQuizSuccess(true);
        setAcademyCourses(prev => prev.map(c => c.id === activeQuizCourse!.id ? { ...c, completed: true } : c));
        
        // reward Trust DNA Score
        if (onAdvanceTrustScore) {
          onAdvanceTrustScore(5); // Grant +5% trust DNA credentials!
        }
        
        if (triggerNotification) {
          triggerNotification(
            "Course Completed! 🎓", 
            `You passed the "${activeQuizCourse!.title}" quiz. Trust DNA boosted by +5%!`, 
            "success"
          );
        }
      }
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-5" id="global-assistants-panel">
      <div className="flex justify-between items-center border-b border-slate-800 pb-3">
        <BackButton showHome id="assistant-back-btn" />
      </div>
      
      {/* SELECTION TABS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 border-b border-slate-800 pb-3" id="assistants-grid-layout">
        <button
          onClick={() => setActiveAssistant('kasi')}
          className={`p-3 rounded-xl border text-center space-y-1 transition-all ${
            activeAssistant === 'kasi'
              ? 'border-blue-500/30 bg-blue-500/10 text-white'
              : 'border-slate-850 bg-slate-950/40 text-slate-400 hover:text-slate-100'
          }`}
        >
          <Sparkles className="w-4 h-4 mx-auto text-blue-400" />
          <span className="font-extrabold block text-xxs leading-none pt-1">General Assistant</span>
        </button>

        <button
          onClick={() => setActiveAssistant('compliance')}
          className={`p-3 rounded-xl border text-center space-y-1 transition-all ${
            activeAssistant === 'compliance'
              ? 'border-blue-500/30 bg-blue-500/10 text-white'
              : 'border-slate-850 bg-slate-950/40 text-slate-400 hover:text-slate-100'
          }`}
        >
          <ShieldCheck className="w-4 h-4 mx-auto text-emerald-400" />
          <span className="font-extrabold block text-xxs leading-none pt-1">Compliance Assistant</span>
        </button>

        <button
          onClick={() => setActiveAssistant('funding')}
          className={`p-3 rounded-xl border text-center space-y-1 transition-all ${
            activeAssistant === 'funding'
              ? 'border-blue-500/30 bg-blue-500/10 text-white'
              : 'border-slate-850 bg-slate-950/40 text-slate-400 hover:text-slate-100'
          }`}
        >
          <Map className="w-4 h-4 mx-auto text-sky-400" />
          <span className="font-extrabold block text-xxs leading-none pt-1">Funding Assistant</span>
        </button>

        <button
          onClick={() => setActiveAssistant('academy')}
          className={`p-3 rounded-xl border text-center space-y-1 transition-all relative ${
            activeAssistant === 'academy'
              ? 'border-blue-500/30 bg-blue-500/10 text-white'
              : 'border-slate-850 bg-slate-950/40 text-slate-400 hover:text-slate-100'
          }`}
        >
          <div className="absolute top-1.5 right-1.5 flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-purple-500"></span>
          </div>
          <img src="https://images.unsplash.com/photo-1546410531-bb4caa6b424d?auto=format&fit=crop&q=80&w=200" className="hidden" alt="preloader" referrerPolicy="no-referrer" />
          <GraduationCap className="w-4 h-4 mx-auto text-purple-400 animate-pulse" />
          <span className="font-extrabold block text-xxs leading-none pt-1">Economic Academy</span>
        </button>
      </div>

      <div className="space-y-4">
        
        {/* ASSISTANT AI MODULE */}
        {activeAssistant !== 'academy' ? (
          <div className="space-y-4">
            {/* Model Mode Selection Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-950 p-2 border border-slate-850 rounded-xl font-mono text-xxs">
              <div className="flex items-center gap-1.5">
                <span className="text-slate-400 font-bold uppercase tracking-wider text-[9px] mr-1">AI Speed/Reasoning:</span>
                <button
                  type="button"
                  onClick={() => setAiMode('fast')}
                  className={`px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 transition-all ${
                    aiMode === 'fast'
                      ? 'bg-amber-500/20 border border-amber-500/40 text-amber-300 shadow-sm'
                      : 'text-slate-400 hover:text-white hover:bg-slate-900'
                  }`}
                >
                  ⚡ Fast (gemini-3.1-flash-lite)
                </button>
                <button
                  type="button"
                  onClick={() => setAiMode('complex')}
                  className={`px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 transition-all ${
                    aiMode === 'complex'
                      ? 'bg-purple-500/20 border border-purple-500/40 text-purple-300 shadow-sm'
                      : 'text-slate-400 hover:text-white hover:bg-slate-900'
                  }`}
                >
                  🧠 Complex (gemini-3.1-pro-preview)
                </button>
                <button
                  type="button"
                  onClick={() => setAiMode('general')}
                  className={`px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 transition-all ${
                    aiMode === 'general'
                      ? 'bg-blue-500/20 border border-blue-500/40 text-blue-300 shadow-sm'
                      : 'text-slate-400 hover:text-white hover:bg-slate-900'
                  }`}
                >
                  ✨ General (gemini-3.5-flash)
                </button>
              </div>

              {activeModelInfo.latencyMs !== undefined && (
                <span className="text-emerald-400 font-mono text-[9px] font-bold bg-emerald-950/40 border border-emerald-800/40 px-2 py-0.5 rounded-md">
                  ⚡ Latency: {activeModelInfo.latencyMs}ms ({activeModelInfo.model})
                </span>
              )}
            </div>

            <div className="bg-slate-950 border border-slate-850 rounded-xl p-4 min-h-[120px] flex items-start gap-2.5 text-xs text-slate-300 leading-relaxed font-sans relative">
              <span className="absolute bottom-1 right-2.5 text-[9px] font-mono text-slate-600 uppercase select-none">
                Model: {activeModelInfo.model || 'gemini-3.1-flash-lite'} ● SMME411 AI
              </span>
              
              {isLoading ? (
                <div className="flex items-center gap-2 text-slate-400">
                  <RefreshCw className="w-4 h-4 animate-spin text-indigo-400" />
                  <span>
                    {aiMode === 'fast' ? '⚡ Gemini Flash Lite generating sub-second response...' : aiMode === 'complex' ? '🧠 Gemini Pro Preview analyzing deep strategic business reasoning...' : '✨ Gemini 3.5 Flash processing request...'}
                  </span>
                </div>
              ) : (
                <div className="w-full space-y-3">
                  <div className="whitespace-pre-wrap">{assistantReply || "Molo! Ask me anything about growing your township business, CIPC compliance, SARS PINs, or SEFA funding lines."}</div>
                  {assistantReply && <AIActionButtons />}
                </div>
              )}
            </div>

            <form onSubmit={handleQuerySubmit} className="flex gap-2">
              <input
                type="text"
                required
                value={interestInput}
                onChange={e => setInterestInput(e.target.value)}
                placeholder={
                  activeAssistant === 'compliance'
                    ? 'Ask about bylaws, permits, corporate tax affidavits, B-BBEE...'
                    : activeAssistant === 'funding'
                    ? 'Ask about EBITDA margin ratios, financial pitch decks, SEFA lines...'
                    : 'Ask any township trading optimization or customer growth questions...'
                }
                className="flex-1 bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none"
              />
              <button
                type="submit"
                className="bg-blue-600 hover:bg-blue-500 text-white px-4 rounded-xl text-xs font-bold transition-all active:scale-95 flex items-center justify-center shadow"
              >
                Query
              </button>
            </form>
          </div>

        ) : (
          /* ACADEMY/TRAINING HUB (Refined with Quiz and Trust DNA awards) */
          <div className="space-y-4">
            
            {/* ACTIVE INTEGRATED QUIZ MODAL SHEET */}
            {activeQuizCourse ? (
              <div className="bg-slate-950 border border-purple-500/25 p-5 rounded-2xl space-y-4 animate-fade-in font-sans">
                
                <div className="flex justify-between items-center pb-2 border-b border-slate-850">
                  <div>
                    <span className="text-[9px] bg-purple-500/20 text-purple-300 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider font-mono">
                      {activeQuizCourse.category} Tutorial Quiz
                    </span>
                    <h5 className="font-extrabold text-sm text-slate-100 mt-1">{activeQuizCourse.title}</h5>
                  </div>
                  <button 
                    onClick={() => setActiveQuizCourse(null)} 
                    className="text-slate-400 hover:text-white font-extrabold text-xs"
                  >
                    Quit Exam
                  </button>
                </div>

                {!quizSuccess ? (
                  <div className="space-y-4">
                    
                    {/* Progress tracking */}
                    <div className="flex justify-between items-center text-xxs text-slate-405 font-mono">
                      <span>Question {currentQuestionIndex + 1} of {quizQuestions.length}</span>
                      <span className="text-purple-400">Award: +5% Trust DNA Passport Pin</span>
                    </div>

                    <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-850 font-medium text-slate-200">
                      {quizQuestions[currentQuestionIndex]?.question}
                    </div>

                    {/* Radio Options */}
                    <div className="space-y-2 text-xxs font-semibold">
                      {quizQuestions[currentQuestionIndex]?.options.map((opt, oIdx) => (
                        <div 
                          key={oIdx}
                          onClick={() => {
                            setSelectedOptionIndex(oIdx);
                            setQuizError(false);
                          }}
                          className={`p-3 border rounded-xl cursor-pointer transition-all leading-normal flex items-center justify-between ${
                            selectedOptionIndex === oIdx 
                              ? 'bg-purple-950/15 border-purple-500 text-purple-300 text-bold' 
                              : 'bg-slate-900/40 border-slate-850 text-slate-400 hover:border-slate-800'
                          }`}
                        >
                          <span>{opt}</span>
                          <input 
                            type="radio" 
                            name={`quiz-option-${currentQuestionIndex}`}
                            checked={selectedOptionIndex === oIdx}
                            onChange={() => {}}
                            className="accent-purple-500 shrink-0"
                          />
                        </div>
                      ))}
                    </div>

                    {/* Feedback and Submission */}
                    {quizError && (
                      <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-xxs text-rose-455 flex items-start gap-2 text-rose-300">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <p>
                          Incorrect response. {quizQuestions[currentQuestionIndex]?.explanation} Retry with compliance logic.
                        </p>
                      </div>
                    )}

                    <div className="flex justify-end pt-2">
                      <button
                        onClick={handleAnswerSubmit}
                        disabled={selectedOptionIndex === null}
                        className={`text-xxs font-black px-4 py-2 rounded-xl uppercase tracking-wider flex items-center gap-1 shadow-md transition-all ${
                          selectedOptionIndex === null 
                            ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                            : 'bg-purple-600 hover:bg-purple-500 text-slate-50'
                        }`}
                      >
                        Submit Response <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                  </div>
                ) : (
                  /* EXAM PASSED SUCCESS BADGE PIN */
                  <div className="p-4 text-center space-y-4 animate-scale-up font-sans text-xs">
                    <div className="w-14 h-14 bg-purple-500/15 border border-purple-500/30 rounded-full flex items-center justify-center text-purple-400 mx-auto animate-bounce">
                      <Award className="w-7 h-7" />
                    </div>

                    <div className="space-y-1">
                      <span className="font-extrabold text-sm text-white block">Certificate of Literacy Issued!</span>
                      <p className="text-slate-400 max-w-sm mx-auto leading-relaxed">
                        Excellent analysis. You answered all questions correctly and pinned the <strong>{activeQuizCourse.category}</strong> badge to your CIPC Trust Profile.
                      </p>
                    </div>

                    <div className="bg-slate-900 border border-slate-850 p-3 rounded-lg max-w-sm mx-auto text-left font-mono text-[9.5px] leading-relaxed">
                      <span className="text-purple-400 block font-bold">DIGITAL BADGE PIN ✓</span>
                      <span className="text-slate-300 block">Recipient: Gugulethu Spaza Enterprise</span>
                      <span className="text-slate-300 block">Curriculum: {activeQuizCourse.title}</span>
                      <span className="text-emerald-400 block font-bold">TRUST DNA AWARD: +5% GLOBAL RATINGS</span>
                    </div>

                    <button
                      onClick={() => setActiveQuizCourse(null)}
                      className="bg-purple-600 hover:bg-purple-500 text-slate-50 font-bold px-5 py-2 rounded-xl text-xxs uppercase tracking-wider transition-all"
                    >
                      Return to Courses
                    </button>
                  </div>
                )}

              </div>
            ) : (
              /* COURSES TILES GRID */
              <div className="space-y-4 font-sans text-xs">
                <div className="flex justify-between items-center pb-2 border-b border-slate-800">
                  <h4 className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">Interactive Literacy Tutorials ({academyCourses.length})</h4>
                  <p className="text-[10px] text-purple-400 font-bold">Pass curriculum quizzes to boost Trust DNA Score!</p>
                </div>

                {/* Banner introducing training benefits */}
                <div className="p-3.5 bg-gradient-to-r from-purple-950/40 to-slate-900 border border-purple-500/15 rounded-xl flex items-center gap-3">
                  <div className="p-2 bg-purple-500/10 text-purple-450 rounded-lg shrink-0">
                    <GraduationCap className="w-5 h-5 text-purple-400" />
                  </div>
                  <div>
                    <span className="font-black text-slate-100 block">Kasi Economic Literacy Certification</span>
                    <p className="text-xxs text-slate-400 leading-normal mt-0.5">
                      Donors, institutions, and wholesale syndicates require basic certified literacy before underwriting cash-advances. Pass all modules to lock pristine ratings.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {academyCourses.map(course => (
                    <div key={course.id} className="p-3.5 bg-slate-950 border border-slate-850 rounded-2xl flex flex-col justify-between gap-3 text-xxxs">
                      <div>
                        <div className="flex justify-between items-center gap-2 mb-1">
                          <span className="text-slate-500 uppercase block tracking-wider text-[9px] font-bold font-mono">{course.category}</span>
                          <span className="text-slate-400 italic">{course.duration}</span>
                        </div>

                        <strong className="text-slate-205 text-xs block leading-snug font-extrabold">{course.title}</strong>
                      </div>

                      <div className="flex justify-between items-center pt-2 border-t border-slate-900 gap-2">
                        <span className="text-purple-400 font-mono text-[9px]">Potential: <strong>+5% DNA score</strong></span>
                        
                        {course.completed ? (
                          <span className="text-emerald-450 font-bold flex items-center gap-1 text-xxs font-mono text-emerald-400">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Certified ✓
                          </span>
                        ) : (
                          <button
                            onClick={() => startQuiz(course)}
                            className="bg-purple-600 hover:bg-purple-505 text-white font-extrabold text-[10px] py-1 px-2.5 rounded-lg transition-all active:scale-95 flex items-center gap-1 shadow-md uppercase tracking-wider"
                          >
                            <BookOpen className="w-3 h-3" /> Start Quiz
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

      </div>

    </div>
  );
}
