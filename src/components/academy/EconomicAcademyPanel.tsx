// src/components/academy/EconomicAcademyPanel.tsx
//
// Extracted out of GlobalAssistant.tsx, which used to bolt this hardcoded
// 4-course quiz module onto the same component/file as its three AI-chat
// tabs (General/Compliance/Funding Assistant) -- an audit finding flagged
// that conflation (quiz content vs. AI assistant) as its own problem,
// distinct from any redundancy question. This file now owns the quiz
// content on its own; GlobalAssistant.tsx renders it as its 'academy' tab.
//
// Note: this is a separate, much smaller course set (4 hardcoded courses,
// no backend persistence) from the real academy/AcademyDashboard.tsx
// (6 courses, enrollment/progress tracking, R350 bounty integration,
// wired into HomePortal directly). Whether to merge the two into one
// academy experience is a real product decision -- which course set is
// canonical, whether completion/progress should be shared -- not
// something to collapse unreviewed while splitting this file out; left
// as a documented, known gap (same treatment as src/lib/ux/deduplication.ts
// gives other un-merged dashboards).
import React, { useState } from 'react';
import { GraduationCap, BookOpen, Award, CheckCircle2, AlertCircle, ArrowRight } from 'lucide-react';
import { SavedCourse } from '../../types';

interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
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
      explanation: "Clean, continuous ledgers are the single biggest trust signal commercial lenders and funders look for."
    }
  ],
  'c-2': [
    {
      question: "What happens if a registered company misses two consecutive CIPC Annual Returns?",
      options: [
        "A. A small warning email is sent with no further action",
        "B. CIPC automatically triggers a deregistration process, freezing assets",
        "C. Nothing -- annual returns are optional for small businesses"
      ],
      correctIndex: 1,
      explanation: "Two consecutive missed Annual Returns triggers CIPC's deregistration flow, which can freeze bank accounts and forfeit assets to the state."
    },
    {
      question: "What is a Tax Compliance Affidavit used for?",
      options: [
        "A. Declaring you have no tax obligations ever",
        "B. Self-affirming your current SARS compliance status for procurement/tender purposes",
        "C. A replacement for registering with SARS entirely"
      ],
      correctIndex: 1,
      explanation: "A compliance affidavit self-affirms your standing for a specific purpose (like a tender) -- it doesn't replace real SARS registration or filings."
    }
  ],
  'c-3': [
    {
      question: "What is the main financial benefit of a cooperative bulk-buying pool?",
      options: [
        "A. Individual traders pay more per unit for personalized service",
        "B. Collective order volume unlocks wholesale pricing no single trader could get alone",
        "C. It replaces the need for any supplier relationship"
      ],
      correctIndex: 1,
      explanation: "Pooling orders with other traders reaches the volume thresholds wholesalers reserve their best pricing for."
    },
    {
      question: "What should you track to know if a bulk order is actually worth it?",
      options: [
        "A. Only the sticker price per case",
        "B. The all-in landed cost per unit (price, delivery, storage) vs. your normal supplier",
        "C. How many other traders joined the pool, regardless of cost"
      ],
      correctIndex: 1,
      explanation: "A bulk deal only helps if the landed cost per unit, including delivery and storage, is actually lower than your usual supplier."
    }
  ],
  'c-4': [
    {
      question: "What's the most cost-effective way for a township business to market on social media?",
      options: [
        "A. Paying for broad, untargeted ads with no location targeting",
        "B. Consistent, authentic local content (photos of stock, community engagement) plus WhatsApp catalogs",
        "C. Posting only once a year during December"
      ],
      correctIndex: 1,
      explanation: "Authentic, consistent local content paired with WhatsApp catalogs reaches your actual customer base far more cheaply than broad paid ads."
    },
    {
      question: "Why keep a WhatsApp broadcast list of repeat customers?",
      options: [
        "A. It has no real retention benefit",
        "B. Direct, permission-based reach for deals/restocks drives repeat visits at near-zero cost",
        "C. It's only useful for very large retail chains"
      ],
      correctIndex: 1,
      explanation: "A permission-based broadcast list is one of the cheapest, highest-return retention channels available to a small trader."
    }
  ]
};

const INITIAL_COURSES: SavedCourse[] = [
  { id: 'c-1', title: 'Basic Bookkeeping for Spaza Retail', category: 'Finance', completed: false, duration: '20 mins' },
  { id: 'c-2', title: 'Navigating CIPC & Tax Affidavit filings', category: 'Compliance', completed: false, duration: '15 mins' },
  { id: 'c-3', title: 'Optimizing Bulk Order Logistics', category: 'Wholesale logistics', completed: false, duration: '25 mins' },
  { id: 'c-4', title: 'Social Media Marketing in the Township', category: 'Marketing', completed: false, duration: '30 mins' }
];

interface EconomicAcademyPanelProps {
  businessName: string;
  onAdvanceTrustScore?: (increase: number) => void;
  triggerNotification?: (title: string, desc: string, type: 'success' | 'alert' | 'info') => void;
}

export default function EconomicAcademyPanel({ businessName, onAdvanceTrustScore, triggerNotification }: EconomicAcademyPanelProps) {
  const [academyCourses, setAcademyCourses] = useState<SavedCourse[]>(INITIAL_COURSES);
  const [activeQuizCourse, setActiveQuizCourse] = useState<SavedCourse | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedOptionIndex, setSelectedOptionIndex] = useState<number | null>(null);
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [quizError, setQuizError] = useState(false);
  const [quizSuccess, setQuizSuccess] = useState(false);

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
      if (triggerNotification) {
        triggerNotification("Incorrect Response ✕", "Audit your operational bylaws and retry the question.", "alert");
      }
    } else {
      setQuizError(false);
      if (currentQuestionIndex < quizQuestions.length - 1) {
        setCurrentQuestionIndex(prev => prev + 1);
        setSelectedOptionIndex(null);
      } else {
        setQuizSuccess(true);
        setAcademyCourses(prev => prev.map(c => c.id === activeQuizCourse!.id ? { ...c, completed: true } : c));

        if (onAdvanceTrustScore) {
          onAdvanceTrustScore(50); // Grant +50 Trust Score points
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
    <div className="space-y-4">

      {/* ACTIVE INTEGRATED QUIZ MODAL SHEET */}
      {activeQuizCourse ? (
        <div className="bg-slate-950 border border-purple-500/25 p-5 rounded-2xl space-y-4 animate-fade-in font-sans">

          <div className="flex justify-between items-center pb-2 border-b border-slate-800">
            <div>
              <span className="text-[9px] bg-purple-500/20 text-purple-300 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider font-mono">
                {activeQuizCourse.category} Tutorial Quiz
              </span>
              <h5 className="font-extrabold text-sm text-slate-100 mt-1">{activeQuizCourse.title}</h5>
            </div>
            <button
              onClick={() => setActiveQuizCourse(null)}
              className="text-slate-400 hover:text-slate-100 font-extrabold text-xs"
            >
              Quit Exam
            </button>
          </div>

          {!quizSuccess ? (
            <div className="space-y-4">

              <div className="flex justify-between items-center text-xxs text-slate-400 font-mono">
                <span>Question {currentQuestionIndex + 1} of {quizQuestions.length}</span>
                <span className="text-purple-400">Award: +5% Trust DNA Passport Pin</span>
              </div>

              <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-800 font-medium text-slate-200">
                {quizQuestions[currentQuestionIndex]?.question}
              </div>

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
                        : 'bg-slate-900/40 border-slate-800 text-slate-400 hover:border-slate-800'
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

              {quizError && (
                <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-xxs text-rose-500 flex items-start gap-2 text-rose-300">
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
            <div className="p-4 text-center space-y-4 animate-scale-up font-sans text-xs">
              <div className="w-14 h-14 bg-purple-500/15 border border-purple-500/30 rounded-full flex items-center justify-center text-purple-400 mx-auto animate-bounce">
                <Award className="w-7 h-7" />
              </div>

              <div className="space-y-1">
                <span className="font-extrabold text-sm text-slate-100 block">Certificate of Literacy Issued!</span>
                <p className="text-slate-400 max-w-sm mx-auto leading-relaxed">
                  Excellent analysis. You answered all questions correctly and pinned the <strong>{activeQuizCourse.category}</strong> badge to your CIPC Trust Profile.
                </p>
              </div>

              <div className="bg-slate-900 border border-slate-800 p-3 rounded-lg max-w-sm mx-auto text-left font-mono text-[9.5px] leading-relaxed">
                <span className="text-purple-400 block font-bold">DIGITAL BADGE PIN ✓</span>
                <span className="text-slate-300 block">Recipient: {businessName}</span>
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
        <div className="space-y-4 font-sans text-xs">
          <div className="flex justify-between items-center pb-2 border-b border-slate-800">
            <h4 className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">Interactive Literacy Tutorials ({academyCourses.length})</h4>
            <p className="text-[10px] text-purple-400 font-bold">Pass curriculum quizzes to boost Trust DNA Score!</p>
          </div>

          <div className="p-3.5 bg-gradient-to-r from-purple-950/40 to-slate-900 border border-purple-500/15 rounded-xl flex items-center gap-3">
            <div className="p-2 bg-purple-500/10 text-purple-400 rounded-lg shrink-0">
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
              <div key={course.id} className="p-3.5 bg-slate-950 border border-slate-800 rounded-2xl flex flex-col justify-between gap-3 text-xxxs">
                <div>
                  <div className="flex justify-between items-center gap-2 mb-1">
                    <span className="text-slate-500 uppercase block tracking-wider text-[9px] font-bold font-mono">{course.category}</span>
                    <span className="text-slate-400 italic">{course.duration}</span>
                  </div>

                  <strong className="text-slate-200 text-xs block leading-snug font-extrabold">{course.title}</strong>
                </div>

                <div className="flex justify-between items-center pt-2 border-t border-slate-900 gap-2">
                  <span className="text-purple-400 font-mono text-[9px]">Potential: <strong>+5% DNA score</strong></span>

                  {course.completed ? (
                    <span className="text-emerald-400 font-bold flex items-center gap-1 text-xxs font-mono text-emerald-400">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Certified ✓
                    </span>
                  ) : (
                    <button
                      onClick={() => startQuiz(course)}
                      className="bg-purple-600 hover:bg-purple-500 text-white font-extrabold text-[10px] py-1 px-2.5 rounded-lg transition-all active:scale-95 flex items-center gap-1 shadow-md uppercase tracking-wider"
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
  );
}
