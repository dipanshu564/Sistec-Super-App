import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Briefcase, 
  MapPin, 
  DollarSign, 
  Calendar, 
  ExternalLink,
  ChevronRight,
  Plus,
  X,
  ShieldCheck
} from 'lucide-react';

interface PlacementItem {
  _id: string;
  company: string;
  role: string;
  package: string;
  eligibility: string;
  deadline: string;
  link: string;
  createdAt?: string;
}

const Placements: React.FC = () => {
  const { profile } = useAuth();
  const [placements, setPlacements] = useState<PlacementItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Form State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formCompany, setFormCompany] = useState('');
  const [formRole, setFormRole] = useState('');
  const [formPackage, setFormPackage] = useState('');
  const [formEligibility, setFormEligibility] = useState('');
  const [formDeadline, setFormDeadline] = useState('');
  const [formLink, setFormLink] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchPlacements();
  }, []);

  const fetchPlacements = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.from('placements').select('*');
      if (error) throw error;
      setPlacements(data || []);
    } catch (err) {
      console.error('Error loading placements from MongoDB:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formCompany || !formRole || !formPackage || !formEligibility || !formDeadline || !formLink) {
      setFormError('Please complete all job placement details before publishing.');
      return;
    }

    setSubmitting(true);
    setFormError('');
    try {
      const { error } = await supabase.from('placements').insert([
        {
          company: formCompany,
          role: formRole,
          package: formPackage,
          eligibility: formEligibility,
          deadline: formDeadline,
          link: formLink,
        }
      ]);
      if (error) throw error;

      // Reset
      setIsModalOpen(false);
      setFormCompany('');
      setFormRole('');
      setFormPackage('');
      setFormEligibility('');
      setFormDeadline('');
      setFormLink('');
      await fetchPlacements();
    } catch (err: any) {
      setFormError(err.message || 'Error occurred while publishing job description.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Placement Cell</h2>
          <p className="text-xs text-slate-500">Career opportunities stored dynamically in MongoDB</p>
        </div>
        {profile?.role !== 'student' && (
          <button 
            onClick={() => setIsModalOpen(true)}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg shadow-emerald-200 hover:bg-emerald-700 active:scale-95 transition-all"
          >
            <Plus size={20} />
          </button>
        )}
      </section>

      {/* Dynamic Career Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4.5 rounded-[24px] border border-slate-150/80 shadow-xs flex flex-col justify-between transition hover:shadow-sm">
          <span className="text-[9px] font-black uppercase text-slate-400 tracking-widest font-mono">Active Drives</span>
          <div className="flex items-baseline gap-1 mt-2.5">
            <span className="text-2xl font-black text-slate-900 leading-none">{placements.length}</span>
            <span className="text-[10px] text-emerald-600 font-extrabold uppercase font-mono tracking-wider bg-emerald-50 px-1.5 py-0.5 rounded-md">Live</span>
          </div>
        </div>
        <div className="bg-white p-4.5 rounded-[24px] border border-slate-150/80 shadow-xs flex flex-col justify-between transition hover:shadow-sm">
          <span className="text-[9px] font-black uppercase text-slate-400 tracking-widest font-mono">Highest Package</span>
          <div className="flex items-baseline gap-1 mt-2.5">
            <span className="text-2xl font-black text-slate-900 leading-none">₹24.0 L</span>
            <span className="text-[10px] text-blue-600 font-extrabold uppercase font-mono tracking-wider bg-blue-50 px-1.5 py-0.5 rounded-md">CTC</span>
          </div>
        </div>
        <div className="bg-white p-4.5 rounded-[24px] border border-slate-150/80 shadow-xs flex flex-col justify-between transition hover:shadow-sm">
          <span className="text-[9px] font-black uppercase text-slate-400 tracking-widest font-mono">Placement Rate</span>
          <div className="flex items-baseline gap-1 mt-2.5">
            <span className="text-2xl font-black text-slate-900 leading-none">92.4%</span>
            <span className="text-[10px] text-purple-600 font-extrabold uppercase font-mono tracking-wider bg-purple-50 px-1.5 py-0.5 rounded-md">2026</span>
          </div>
        </div>
        <div className="bg-white p-4.5 rounded-[24px] border border-slate-150/80 shadow-xs flex flex-col justify-between transition hover:shadow-sm">
          <span className="text-[9px] font-black uppercase text-slate-400 tracking-widest font-mono">Avg Package</span>
          <div className="flex items-baseline gap-1 mt-2.5">
            <span className="text-2xl font-black text-slate-900 leading-none">₹5.8 L</span>
            <span className="text-[10px] text-amber-600 font-extrabold uppercase font-mono tracking-wider bg-amber-50 px-1.5 py-0.5 rounded-md">CTC</span>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-10">
          <p className="text-xs text-slate-400">Loading placement drive opportunities...</p>
        </div>
      ) : (
        <div className="space-y-4">
          {placements.length === 0 ? (
            <div className="text-center py-12 rounded-2xl bg-slate-50 border border-dashed border-slate-200">
              <Briefcase className="mx-auto h-8 w-8 text-slate-300" />
              <p className="mt-2 text-xs font-medium text-slate-400">No active job drives registered yet.</p>
            </div>
          ) : (
            placements.map((job, i) => (
              <motion.div
                key={job._id || job.company}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className="overflow-hidden rounded-3xl bg-white shadow-sm border border-slate-100"
              >
                <div className="bg-slate-50 px-4 py-3 flex items-center justify-between border-b border-slate-100">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center font-black text-emerald-600">
                      {job.company.substring(0, 1).toUpperCase()}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">{job.company}</h4>
                      <p className="text-[10px] text-slate-500 font-medium">{job.role}</p>
                    </div>
                  </div>
                  <div className="rounded-full bg-emerald-100 px-3 py-1 text-[10px] font-bold text-emerald-600">
                    {job.package}
                  </div>
                </div>
                
                <div className="p-4 space-y-3">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex items-center gap-2 text-slate-500">
                      <ShieldCheck size={14} className="text-slate-400" />
                      <span className="text-[10px] font-medium leading-none">{job.eligibility}</span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-500">
                      <Calendar size={14} className="text-slate-400" />
                      <span className="text-[10px] font-medium leading-none">Deadline: {job.deadline}</span>
                    </div>
                  </div>
                  
                  <a 
                    href={job.link}
                    target="_blank" 
                    rel="noreferrer"
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3.5 text-xs font-bold text-white transition-all hover:bg-emerald-700 active:scale-[0.98]"
                  >
                    Apply Now
                    <ExternalLink size={14} />
                  </a>
                </div>
              </motion.div>
            ))
          )}
        </div>
      )}

      {/* Add Placement Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-sm overflow-hidden rounded-3xl bg-white p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900">Add Recruitment Drive</h3>
                <button 
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-full bg-slate-50 p-1.5 text-slate-400 hover:bg-slate-100"
                >
                  <X size={18} />
                </button>
              </div>

              {formError && (
                <p className="rounded-lg bg-red-50 p-2.5 text-xs text-red-600 font-medium border border-red-100">{formError}</p>
              )}

              <form onSubmit={handleSubmit} className="space-y-3.5 text-left">
                <div className="space-y-0.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Company Name</label>
                  <input 
                    type="text" 
                    required
                    placeholder="e.g. Amazon India"
                    className="w-full rounded-xl border border-slate-200 bg-white p-3 text-xs outline-none focus:border-emerald-500"
                    value={formCompany}
                    onChange={(e) => setFormCompany(e.target.value)}
                  />
                </div>

                <div className="space-y-0.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Job Role Name</label>
                  <input 
                    type="text" 
                    required
                    placeholder="e.g. SDE Intern"
                    className="w-full rounded-xl border border-slate-200 bg-white p-3 text-xs outline-none focus:border-emerald-500"
                    value={formRole}
                    onChange={(e) => setFormRole(e.target.value)}
                  />
                </div>

                <div className="space-y-0.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Compensation CTC (Package)</label>
                  <input 
                    type="text" 
                    required
                    placeholder="e.g. 14.5 LPA"
                    className="w-full rounded-xl border border-slate-200 bg-white p-3 text-xs outline-none focus:border-emerald-500"
                    value={formPackage}
                    onChange={(e) => setFormPackage(e.target.value)}
                  />
                </div>

                <div className="space-y-0.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Eligibility Requirements</label>
                  <input 
                    type="text" 
                    required
                    placeholder="e.g. CS/IT, > 7.5 CGPA"
                    className="w-full rounded-xl border border-slate-200 bg-white p-3 text-xs outline-none focus:border-emerald-500"
                    value={formEligibility}
                    onChange={(e) => setFormEligibility(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-0.5">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Deadline</label>
                    <input 
                      type="date" 
                      required
                      className="w-full rounded-xl border border-slate-200 bg-white p-3 text-xs outline-none focus:border-emerald-500"
                      value={formDeadline}
                      onChange={(e) => setFormDeadline(e.target.value)}
                    />
                  </div>

                  <div className="space-y-0.5">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Apply Link / URL</label>
                    <input 
                      type="url" 
                      required
                      placeholder="https://..."
                      className="w-full rounded-xl border border-slate-200 bg-white p-3 text-xs outline-none focus:border-emerald-500"
                      value={formLink}
                      onChange={(e) => setFormLink(e.target.value)}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full mt-2 rounded-xl bg-emerald-600 py-3 text-xs font-bold text-white shadow-md shadow-emerald-100 hover:bg-emerald-700 active:scale-98 transition-all disabled:opacity-50"
                >
                  {submitting ? 'Connecting and publishing...' : 'Register Hiring Drive'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Placements;
