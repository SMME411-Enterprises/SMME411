import React, { useState, useEffect } from 'react';
import { Handshake, Star, UserCheck, Info, Check, X, Award } from 'lucide-react';
import { mentorshipNetwork, Mentor, IncomingMentorshipRequest } from '../../lib/network/mentorship';
import { BusinessInfo } from '../../types';

interface MentorshipTabProps {
  businessInfo?: BusinessInfo;
  triggerNotification?: (title: string, message: string, type: 'info' | 'success' | 'alert') => void;
}

export function MentorshipTab({ businessInfo, triggerNotification }: MentorshipTabProps) {
  const [mentors, setMentors] = useState<Mentor[]>([]);
  const [ownProfile, setOwnProfile] = useState<Mentor | null>(null);
  const [incomingRequests, setIncomingRequests] = useState<IncomingMentorshipRequest[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedMentor, setSelectedMentor] = useState<Mentor | null>(null);
  const [mentorGoal, setMentorGoal] = useState('');
  const [requesting, setRequesting] = useState(false);

  const [showBecomeMentorForm, setShowBecomeMentorForm] = useState(false);
  const [mentorBio, setMentorBio] = useState('');
  const [mentorSpecialties, setMentorSpecialties] = useState('');
  const [mentorAvailability, setMentorAvailability] = useState('Weekly calls & WhatsApp');
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    if (!businessInfo?.id) {
      setLoading(false);
      return;
    }
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [businessInfo?.id]);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [mentorList, own] = await Promise.all([
        mentorshipNetwork.findMentors(),
        mentorshipNetwork.getOwnMentorProfile()
      ]);
      setMentors(mentorList);
      setOwnProfile(own);
      if (own) {
        const incoming = await mentorshipNetwork.getIncomingRequests();
        setIncomingRequests(incoming);
      }
    } catch (err) {
      console.error('Error loading mentorship data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleBecomeMentor = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const mentor = await mentorshipNetwork.becomeMentor({
        bio: mentorBio,
        specialties: mentorSpecialties,
        availability: mentorAvailability
      });
      setOwnProfile(mentor);
      setShowBecomeMentorForm(false);
      if (triggerNotification) {
        triggerNotification('You\'re Listed as a Mentor ✓', 'Other businesses can now find and request mentorship from you.', 'success');
      }
      loadAll();
    } catch (err: any) {
      if (triggerNotification) {
        triggerNotification('Could Not Save Mentor Profile', err.message || 'Please try again.', 'alert');
      }
    } finally {
      setSavingProfile(false);
    }
  };

  const handleRequestMentorship = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMentor) return;

    setRequesting(true);
    try {
      const result = await mentorshipNetwork.requestMentorship(selectedMentor.id, mentorGoal);
      if (!result.success) {
        if (triggerNotification) {
          triggerNotification('Request Failed', result.error || 'Please try again.', 'alert');
        }
        return;
      }
      if (triggerNotification) {
        triggerNotification(
          'Mentorship Request Sent 🤝',
          result.whatsappNotified
            ? `${selectedMentor.name} has been notified via WhatsApp.`
            : `Request sent to ${selectedMentor.name}. They'll see it next time they check their Community Hub.`,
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

  const handleRespond = async (requestId: string, status: 'accepted' | 'declined') => {
    try {
      await mentorshipNetwork.respondToRequest(requestId, status);
      setIncomingRequests((prev) => prev.map((r) => (r.id === requestId ? { ...r, status } : r)));
      if (triggerNotification) {
        triggerNotification(status === 'accepted' ? 'Request Accepted' : 'Request Declined', '', 'info');
      }
    } catch (err: any) {
      if (triggerNotification) {
        triggerNotification('Could Not Update Request', err.message || 'Please try again.', 'alert');
      }
    }
  };

  if (!businessInfo?.id) {
    return (
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-xl">
        <div className="p-5 rounded-xl bg-slate-950 border border-slate-800 flex items-start gap-2.5">
          <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <p className="text-xs text-slate-400">Complete your business profile to browse and request mentorship.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Handshake className="text-amber-400" size={20} />
              <span>Township Peer Mentorship</span>
            </h2>
            <p className="text-xs text-slate-400">
              Learn directly from other verified businesses on SMME411 who've opted in to mentor peers.
            </p>
          </div>

          {ownProfile ? (
            <span className="px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[11px] font-mono font-bold flex items-center gap-1.5 shrink-0">
              <Award size={13} />
              You're listed as a mentor
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setShowBecomeMentorForm(true)}
              className="px-4 py-2 bg-amber-600/80 hover:bg-amber-600 text-white font-mono font-bold text-xs uppercase rounded-xl transition-all cursor-pointer flex items-center gap-2 shrink-0"
            >
              <Award size={14} />
              <span>Become a Mentor</span>
            </button>
          )}
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs font-mono text-slate-400">Loading mentors...</div>
        ) : mentors.length === 0 ? (
          <div className="p-5 rounded-xl bg-slate-950 border border-slate-800 flex items-start gap-2.5">
            <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <p className="text-xs text-slate-400">
              No businesses have opted in as mentors yet. Be the first — click "Become a Mentor" above.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            {mentors.filter((m) => m.businessId !== businessInfo.id).map((mentor) => (
              <div
                key={mentor.id}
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
                  </div>

                  {mentor.bio && <p className="text-xs text-slate-300 font-sans">{mentor.bio}</p>}

                  <div className="space-y-1.5 text-xs text-slate-300 font-sans">
                    {mentor.specialties && (
                      <div className="flex justify-between">
                        <span className="text-slate-400">Specialties:</span>
                        <strong className="text-slate-200 text-right">{mentor.specialties}</strong>
                      </div>
                    )}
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
        )}
      </div>

      {/* INCOMING REQUESTS (only shown to mentors) */}
      {ownProfile && incomingRequests.length > 0 && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Star className="text-amber-400" size={16} />
            <span>Mentorship Requests ({incomingRequests.filter((r) => r.status === 'pending').length} pending)</span>
          </h3>
          <div className="space-y-3">
            {incomingRequests.map((req) => (
              <div key={req.id} className="bg-slate-950 border border-slate-800 p-4 rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-white">{req.requesterBusinessName}</span>
                  <span className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded ${
                    req.status === 'pending' ? 'bg-amber-500/10 text-amber-300' :
                    req.status === 'accepted' ? 'bg-emerald-500/10 text-emerald-300' :
                    req.status === 'declined' ? 'bg-rose-500/10 text-rose-300' : 'bg-slate-800 text-slate-400'
                  }`}>
                    {req.status}
                  </span>
                </div>
                <p className="text-xs text-slate-300 font-sans">{req.goal}</p>
                {req.status === 'pending' && (
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleRespond(req.id, 'accepted')}
                      className="px-3 py-1.5 bg-emerald-600/80 hover:bg-emerald-600 text-white text-[10px] font-mono font-bold uppercase rounded-lg cursor-pointer flex items-center gap-1"
                    >
                      <Check size={12} /> Accept
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRespond(req.id, 'declined')}
                      className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-mono font-bold uppercase rounded-lg cursor-pointer flex items-center gap-1"
                    >
                      <X size={12} /> Decline
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MODAL: BECOME A MENTOR */}
      {showBecomeMentorForm && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-lg w-full space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-white">List Your Business as a Mentor</h3>
            <p className="text-xs text-slate-400">
              Other businesses on SMME411 will be able to find your listing and request mentorship.
            </p>

            <form onSubmit={handleBecomeMentor} className="space-y-4">
              <div>
                <label className="text-xs font-mono text-slate-300 block mb-1">Your Experience / Bio</label>
                <textarea
                  rows={3}
                  placeholder="e.g., 12 years scaling a retail & distribution business across two provinces..."
                  value={mentorBio}
                  onChange={(e) => setMentorBio(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-amber-500 font-sans"
                ></textarea>
              </div>
              <div>
                <label className="text-xs font-mono text-slate-300 block mb-1">Specialties</label>
                <input
                  type="text"
                  placeholder="e.g., FMCG retail, bank micro-loans, stock management"
                  value={mentorSpecialties}
                  onChange={(e) => setMentorSpecialties(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-amber-500 font-mono"
                />
              </div>
              <div>
                <label className="text-xs font-mono text-slate-300 block mb-1">Availability</label>
                <input
                  type="text"
                  value={mentorAvailability}
                  onChange={(e) => setMentorAvailability(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-amber-500 font-mono"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowBecomeMentorForm(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl text-xs font-mono font-bold uppercase cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="px-5 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-mono font-bold uppercase shadow-lg cursor-pointer disabled:opacity-50"
                >
                  {savingProfile ? 'Saving...' : 'List Me as a Mentor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: REQUEST MENTORSHIP */}
      {selectedMentor && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-lg w-full space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-white">Request Mentorship from {selectedMentor.name}</h3>
            <p className="text-xs text-slate-400">
              Share your business growth goals. If they have a WhatsApp number on file, they'll be notified immediately;
              otherwise your request will be waiting for them in their Community Hub.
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
                  className="px-5 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-mono font-bold uppercase shadow-lg cursor-pointer disabled:opacity-50"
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
