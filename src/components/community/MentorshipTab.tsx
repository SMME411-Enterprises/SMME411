import React, { useState, useEffect } from 'react';
import { Handshake, Star, UserCheck } from 'lucide-react';
import { mentorshipNetwork, Mentor } from '../../lib/network/mentorship';

interface MentorshipTabProps {
  triggerNotification?: (title: string, message: string, type: 'info' | 'success' | 'alert') => void;
}

export function MentorshipTab({ triggerNotification }: MentorshipTabProps) {
  const [mentors, setMentors] = useState<Mentor[]>([]);
  const [selectedMentor, setSelectedMentor] = useState<Mentor | null>(null);
  const [mentorGoal, setMentorGoal] = useState('');
  const [requesting, setRequesting] = useState(false);

  useEffect(() => {
    loadMentors();
  }, []);

  const loadMentors = async () => {
    try {
      const list = await mentorshipNetwork.findMentors('b-gugulethu-trader');
      setMentors(list);
    } catch (err) {
      console.error('Error loading mentors:', err);
    }
  };

  const handleRequestMentorship = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMentor) return;

    setRequesting(true);
    try {
      await mentorshipNetwork.requestMentorship('b-gugulethu-trader', selectedMentor.id || 'm-001');
      if (triggerNotification) {
        triggerNotification(
          'Mentorship Request Dispatched 🤝',
          `Connected with ${selectedMentor.name}. Check your WhatsApp for introduction details.`,
          'success'
        );
      }
      setSelectedMentor(null);
      setMentorGoal('');
    } catch (err) {
      console.error('Error requesting mentorship:', err);
    } finally {
      setRequesting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Handshake className="text-amber-400" size={20} />
            <span>Township Peer Mentorship & Executive Coaching</span>
          </h2>
          <p className="text-xs text-slate-400">
            Learn directly from veteran township business owners who have scaled retail, agri-processing, and logistics enterprises.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          {mentors.map((mentor, idx) => (
            <div
              key={idx}
              className="bg-slate-950 border border-slate-800 hover:border-amber-500/40 p-5 rounded-2xl space-y-4 flex flex-col justify-between transition-all"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 font-extrabold text-base">
                      {mentor.name.substring(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-white">{mentor.name}</h3>
                      <span className="text-xs text-amber-400 font-mono font-bold block">{mentor.industry}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 bg-amber-500/15 border border-amber-500/30 px-2 py-1 rounded-lg text-amber-300 font-mono text-xs font-bold">
                    <Star size={12} className="fill-amber-400 text-amber-400" />
                    <span>{mentor.rating}</span>
                  </div>
                </div>

                <div className="space-y-1.5 text-xs text-slate-300 font-sans">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Track Record:</span>
                    <strong className="text-slate-200">{mentor.experience}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Trust Score:</span>
                    <strong className="text-emerald-400 font-mono">{mentor.trustScore} / 1000</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Availability:</span>
                    <strong className="text-indigo-400 font-mono">{mentor.availability}</strong>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedMentor(mentor)}
                className="w-full py-2.5 bg-amber-600/80 hover:bg-amber-600 text-white font-mono font-bold text-xs uppercase rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <UserCheck size={14} />
                <span>Request Mentorship Connection</span>
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* MODAL: REQUEST MENTORSHIP */}
      {selectedMentor && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-lg w-full space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-white">Request Mentorship from {selectedMentor.name}</h3>
            <p className="text-xs text-slate-400">
              Share your business growth goals. Mentor will connect with you via WhatsApp or 1-on-1 voice call.
            </p>

            <form onSubmit={handleRequestMentorship} className="space-y-4">
              <div>
                <label className="text-xs font-mono text-slate-300 block mb-1">Your Key Business Challenge / Goal</label>
                <textarea
                  rows={3}
                  required
                  placeholder="e.g., Want advice on expanding inventory and qualifying for bank micro-loans..."
                  value={mentorGoal}
                  onChange={(e) => setMentorGoal(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-indigo-500 font-sans"
                ></textarea>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedMentor(null)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl text-xs font-mono font-bold uppercase cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={requesting}
                  className="px-5 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-mono font-bold uppercase shadow-lg cursor-pointer"
                >
                  {requesting ? 'Sending...' : 'Send Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
