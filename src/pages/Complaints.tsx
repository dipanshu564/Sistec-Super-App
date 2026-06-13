import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Inbox, 
  Send, 
  CheckCircle, 
  HelpCircle, 
  UserX, 
  UserCheck, 
  FileText,
  Plus,
  AlertCircle
} from 'lucide-react';

interface Complaint {
  _id: string;
  title: string;
  description: string;
  category: string;
  anonymous: boolean;
  filed_by: string;
  department: string;
  status: 'pending' | 'resolved';
  answer?: string;
  createdAt: string;
}

const Complaints: React.FC = () => {
  const { profile } = useAuth();
  const [complaints, setComplaints] = useState<Complaint[]>([]);

  const getSafeSession = () => {
    try {
      const sessionRaw = localStorage.getItem('sistec_session');
      if (sessionRaw && sessionRaw !== 'undefined') {
        return JSON.parse(sessionRaw);
      }
    } catch (e) {
      console.error('Error parsing session:', e);
    }
    return null;
  };
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // New complaint form state
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Academics');
  const [anonymous, setAnonymous] = useState(false);

  // Resolve action modal state
  const [resolveTarget, setResolveTarget] = useState<Complaint | null>(null);
  const [resolveAnswer, setResolveAnswer] = useState('');

  const fetchComplaints = async () => {
    try {
      const session = getSafeSession();
      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      if (session?.access_token) headers['Authorization'] = session.access_token;

      const response = await fetch('/api/complaints', { headers });
      if (!response.ok) throw new Error('Could not pull feedback entries');
      const data = await response.json();
      setComplaints(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComplaints();
  }, []);

  const handleSubmitComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !description) {
      alert('Must populate title and description text.');
      return;
    }

    try {
      const session = getSafeSession();
      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      if (session?.access_token) headers['Authorization'] = session.access_token;

      const res = await fetch('/api/complaints', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          title,
          description,
          category,
          anonymous
        })
      });

      if (!res.ok) throw new Error('Action failed.');

      setTitle('');
      setDescription('');
      setCategory('Academics');
      setAnonymous(false);
      setShowForm(false);
      fetchComplaints();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleResolveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolveTarget) return;

    try {
      const session = getSafeSession();
      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      if (session?.access_token) headers['Authorization'] = session.access_token;

      const res = await fetch(`/api/complaints/${resolveTarget._id}/resolve`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          answer: resolveAnswer,
          status: 'resolved'
        })
      });

      if (!res.ok) throw new Error('Could not authorize resolution.');

      setResolveTarget(null);
      setResolveAnswer('');
      fetchComplaints();
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="space-y-6 pb-20">
      {/* Upper info tab */}
      <section className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Support & Grievances</h2>
          <p className="text-xs text-slate-500 font-medium font-sans">Open-communication SUGGESTION box for academic & hostel improvements</p>
        </div>
        {profile?.role === 'student' && !resolveTarget && (
          <button
            onClick={() => setShowForm(!showForm)}
            className="flex items-center gap-1 bg-emerald-600 px-4 py-2 rounded-xl text-xs font-bold text-white transition-all active:scale-95 shadow-sm"
          >
            {showForm ? 'Back to Suggestions' : <><Plus size={16} /> Lodge Suggestion</>}
          </button>
        )}
      </section>

      {error && (
        <div className="bg-red-50 text-red-600 p-3 rounded-xl border border-red-100 flex items-center gap-2 text-xs">
          <AlertCircle size={14} />
          {error}
        </div>
      )}

      {/* NEW SUGGESTION FILE SECTION */}
      <AnimatePresence>
        {showForm && (
          <motion.form 
            onSubmit={handleSubmitComplaint}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-white border border-slate-150 p-6 rounded-3xl space-y-4 shadow-sm overflow-hidden"
          >
            <div className="border-b border-slate-50 pb-2">
              <h4 className="text-xs font-bold text-slate-800">Submit Concerns or Feedback</h4>
              <p className="text-[10px] text-slate-450 mt-1">This goes straight to your HOD and college principal cabinet.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Concern Subject</label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. Broken bench in room 305"
                  value={title} 
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full text-xs font-medium p-3 border border-slate-200 rounded-xl bg-slate-50 outline-none focus:bg-white focus:border-emerald-600"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Department Classification</label>
                <select 
                  value={category} 
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full text-xs font-medium p-3 border border-slate-200 rounded-xl bg-slate-50 outline-none focus:bg-white focus:border-emerald-600 animate-none"
                >
                  <option value="Academics">Academics</option>
                  <option value="Hostel Facilities">Hostel Facilities</option>
                  <option value="Transport Cell">Transport Cell</option>
                  <option value="Hygiene & Amenities">Hygiene & Amenities</option>
                  <option value="General Suggestion">General Suggestion</option>
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Detailed Description</label>
              <textarea 
                required
                placeholder="Elaborate with date, exact coordinates, or classroom details so we can take immediate action..."
                value={description} 
                onChange={(e) => setDescription(e.target.value)}
                className="w-full text-xs font-medium p-3 border border-slate-200 rounded-xl bg-slate-50 outline-none focus:bg-white focus:border-emerald-600 h-28 resize-none"
              />
            </div>

            {/* Toggle Anonymous */}
            <div className="bg-slate-50 p-4 rounded-2xl flex items-center justify-between border border-slate-200/60">
              <div className="flex gap-2 items-center">
                <div className="bg-slate-200 rounded-lg p-1 text-slate-600">
                  {anonymous ? <UserX size={16} /> : <UserCheck size={16} />}
                </div>
                <div>
                  <h5 className="text-[10px] font-black text-slate-700">Send Anonymously</h5>
                  <p className="text-[8px] text-slate-400">If toggled, administrative readers will not know your identity.</p>
                </div>
              </div>
              
              <button
                type="button"
                onClick={() => setAnonymous(!anonymous)}
                className={`h-6 w-11 rounded-full p-0.5 transition-colors duration-250 shrink-0 ${anonymous ? 'bg-emerald-600' : 'bg-slate-300'}`}
              >
                <div className={`h-5 w-5 rounded-full bg-white transition-transform duration-250 shadow-xs ${anonymous ? 'translate-x-5' : 'translate-x-0'}`} />
              </button>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-50">
              <button 
                type="button" 
                onClick={() => setShowForm(false)}
                className="text-xs font-bold text-slate-400 hover:text-slate-600 px-4 py-2"
              >
                Cancel
              </button>
              <button 
                type="submit"
                className="bg-emerald-600 hover:bg-emerald-700 font-bold px-5 py-2.5 rounded-xl text-xs text-white transition shadow-sm"
              >
                Lodge Grievance
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* VIEW PREVIOUS COMPLAINTS FEED */}
        <div className="lg:col-span-2 space-y-4">
          <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Suggestions Ledger Feed</h3>
          
          {loading ? (
            <div className="text-center py-12 text-xs text-slate-400">Querying counselor suggestion archives...</div>
          ) : complaints.length === 0 ? (
            <div className="text-center py-12 border border-dashed border-slate-200 rounded-3xl bg-slate-50/50">
              <Inbox size={40} className="mx-auto text-slate-300 mb-2" />
              <p className="text-xs font-bold text-slate-500">The feedback box is currently empty.</p>
              <p className="text-[10px] text-slate-450 mt-1">Outstanding! The campus environment is high quality.</p>
            </div>
          ) : (
            complaints.map((issue) => {
              const isResolved = issue.status === 'resolved';

              return (
                <div 
                  key={issue._id}
                  className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm space-y-4 hover:shadow-md transition relative"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <span className="text-[8px] font-bold text-slate-400 uppercase tracking-wider font-mono">
                        {issue.category}
                      </span>
                      <h4 className="text-sm font-bold text-slate-800 mt-1">{issue.title}</h4>
                      <p className="text-[10px] text-slate-500 leading-normal mt-1">{issue.description}</p>
                    </div>

                    {isResolved ? (
                      <span className="text-[8px] font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 border border-emerald-100 rounded-full flex items-center gap-0.5 shrink-0">
                        <CheckCircle size={10} /> Resolved
                      </span>
                    ) : (
                      <span className="text-[8px] font-bold text-amber-500 bg-amber-50 px-2.5 py-1 border border-amber-100 rounded-full flex items-center gap-0.5 shrink-0">
                        <Inbox size={10} /> Pending
                      </span>
                    )}
                  </div>

                  {/* Reply container if present */}
                  {issue.answer ? (
                    <div className="bg-emerald-50/50 border border-emerald-100/50 p-4 rounded-2xl text-[11px] text-slate-650 italic">
                      <p className="font-bold text-slate-800 not-italic block uppercase text-[8px] tracking-wider text-emerald-700">Office cabinet answer:</p>
                      <p className="mt-1 font-medium select-none">"{issue.answer}"</p>
                    </div>
                  ) : null}

                  <div className="border-t border-slate-50 pt-3 flex items-center justify-between text-[9px] font-mono font-bold text-slate-400">
                    <p className="flex items-center gap-1">
                      {issue.anonymous ? <UserX size={11} /> : <UserCheck size={11} />}
                      Lodge by: {issue.filed_by}
                    </p>
                    <p className="uppercase tracking-widest">{issue.department || 'CAMPUS'}</p>
                  </div>

                  {/* Admin Resolution Trigger */}
                  {profile?.role !== 'student' && !isResolved && (
                    <div className="pt-2">
                      <button 
                        onClick={() => {
                          setResolveTarget(issue);
                          setResolveAnswer('');
                        }}
                        className="w-full flex items-center justify-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold py-2 rounded-xl text-[10px] transition"
                      >
                        <FileText size={12} /> Post Administrative Reply
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* ADMIN RESOLVE PANEL WIDGET */}
        <div className="space-y-4">
          <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Counselor Desk Response</h3>
          
          {resolveTarget ? (
            <form 
              onSubmit={handleResolveSubmit}
              className="bg-white border-2 border-emerald-600 rounded-3xl p-5 shadow-lg space-y-4 relative"
            >
              <div className="border-b border-slate-100 pb-2">
                <h4 className="text-xs font-black text-slate-800">Post Formal Response</h4>
                <p className="text-[10px] text-slate-400 uppercase font-mono mt-1 font-bold">Issue: {resolveTarget.title}</p>
                <p className="text-[10px] text-slate-500 mt-2 line-clamp-3 bg-slate-55 p-2 rounded-xl">"{resolveTarget.description}"</p>
              </div>

              <div className="space-y-1">
                <label className="text-[9px] font-bold text-slate-400 uppercase">Write Action Taken / Feedback Reply</label>
                <textarea 
                  required
                  placeholder="e.g. Maintenance has scheduled bench repair for room 305 by Friday afternoon. Thank you for notifying us..."
                  value={resolveAnswer}
                  onChange={(e) => setResolveAnswer(e.target.value)}
                  className="w-full text-xs font-medium p-3 border border-slate-200 rounded-xl bg-slate-50 outline-none focus:bg-white focus:border-emerald-600 h-28 resize-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-between gap-3">
                <button 
                  type="button" 
                  onClick={() => setResolveTarget(null)}
                  className="text-xs font-bold text-slate-400 hover:text-slate-600"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 font-bold px-4 py-2 rounded-xl text-xs text-white transition active:scale-95"
                >
                  Publish & Resolve
                </button>
              </div>
            </form>
          ) : (
            <div className="bg-slate-50 border-2 border-dashed border-slate-200 p-8 rounded-3xl text-center">
              <Inbox size={32} className="mx-auto text-slate-300 mb-2" />
              <p className="text-[10px] font-bold text-slate-500 uppercase">Select suggestion resolution</p>
              <p className="text-[9px] text-slate-400 mt-1">Ready for counselor cabinet response lines.</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default Complaints;
