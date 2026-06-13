import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  User, 
  Mail, 
  Phone, 
  Trash2, 
  Plus, 
  ShieldAlert, 
  Sparkles, 
  Send, 
  Loader2, 
  Building, 
  PlusCircle, 
  X, 
  Lock,
  UserCheck,
  Building2
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { DEPARTMENTS } from '../lib/utils';

interface HOD {
  _id: string;
  name: string;
  email: string;
  department: string;
  phone?: string;
}

interface Message {
  sender: 'user' | 'assistant';
  text: string;
}

const AdminPanel: React.FC = () => {
  const { profile } = useAuth();
  const [hods, setHods] = useState<HOD[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Add HOD modal and form states
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPassword, setFormPassword] = useState('password123');
  const [formDept, setFormDept] = useState(DEPARTMENTS[0]);
  const [formPhone, setFormPhone] = useState('');
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Admin AI Assistant states
  const [aiMessage, setAiMessage] = useState('');
  const [chatLog, setChatLog] = useState<Message[]>([
    { sender: 'assistant', text: 'Welcome Admin! I am your SISTec Administrative Assistant. Ask me how to add HODs, manage departmental permissions, or view regulatory compliance rules.' }
  ]);
  const [aiLoading, setAiLoading] = useState(false);

  useEffect(() => {
    fetchHods();
  }, []);

  const fetchHods = async () => {
    try {
      setLoading(true);
      setError(null);
      const sessionRaw = localStorage.getItem('sistec_session');
      const session = sessionRaw ? JSON.parse(sessionRaw) : null;
      if (!session?.access_token) {
        throw new Error('No active session token found. Please sign in again.');
      }

      const res = await fetch('/api/admin/hods', {
        headers: { 'Authorization': session.access_token }
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to fetch HOD profiles.');
      }
      const data = await res.json();
      setHods(data);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Error occurred while loading HOD data.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateHOD = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormSubmitting(true);
    setFormError(null);

    try {
      const sessionRaw = localStorage.getItem('sistec_session');
      const session = sessionRaw ? JSON.parse(sessionRaw) : null;
      if (!session?.access_token) {
        throw new Error('No active session.');
      }

      const res = await fetch('/api/admin/hods', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': session.access_token
        },
        body: JSON.stringify({
          name: formName,
          email: formEmail,
          password: formPassword,
          department: formDept,
          phone: formPhone
        })
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to assign HOD.');
      }

      // Refresh list & reset
      await fetchHods();
      setIsAddOpen(false);
      setFormName('');
      setFormEmail('');
      setFormPassword('password123');
      setFormPhone('');
    } catch (err: any) {
      setFormError(err.message);
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleRemoveHOD = async (id: string) => {
    if (!window.confirm('Are you absolutely sure you want to remove this HOD from their department role?')) {
      return;
    }

    try {
      const sessionRaw = localStorage.getItem('sistec_session');
      const session = sessionRaw ? JSON.parse(sessionRaw) : null;
      if (!session?.access_token) return;

      const res = await fetch(`/api/admin/hods/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': session.access_token }
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to delete HOD.');
      }

      // Update state
      setHods(prev => prev.filter(h => h._id !== id));
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleSendAiQuery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiMessage.trim() || aiLoading) return;

    const userText = aiMessage;
    setChatLog(prev => [...prev, { sender: 'user', text: userText }]);
    setAiMessage('');
    setAiLoading(true);

    try {
      const response = await fetch('/api/gemini/admin-chatbot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userText })
      });

      if (!response.ok) {
        throw new Error('AI Assist returned an error. Please retry.');
      }

      const data = await response.json();
      setChatLog(prev => [...prev, { sender: 'assistant', text: data.text }]);
    } catch (err: any) {
      setChatLog(prev => [...prev, { sender: 'assistant', text: '⚠️ Connection timeout. Please check your internet connectivity or key settings.' }]);
    } finally {
      setAiLoading(false);
    }
  };

  const quickQuotes = [
    "How do I add a new HOD?",
    "Can one department have multiple HODs?",
    "How to remove an HOD?"
  ];

  const handleQuickQuote = (quote: string) => {
    setAiMessage(quote);
  };

  return (
    <div className="space-y-8 pb-12">
      {/* 1. Header Hero Banner */}
      <div className="rounded-[32px] bg-gradient-to-br from-[#0c1a30] to-[#040e1f] p-6 lg:p-8 text-white shadow-lg border border-[#1b345b] relative overflow-hidden">
        <div className="absolute right-0 bottom-0 opacity-10 pointer-events-none translate-x-[15%] translate-y-[15%]">
          <Building2 size={300} className="stroke-[1.5]" />
        </div>
        
        <div className="relative z-10 space-y-2">
          <span className="text-[10px] font-black tracking-widest text-blue-400 uppercase block">ADMINISTRATION SUITE</span>
          <h2 className="text-2xl lg:text-3xl font-black text-white leading-tight font-sans tracking-tight">
            Campus HOD Control Panel
          </h2>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            Provision or revoke department-wise Head of Department (HOD) roles, review active profiles, and consult the AI administrator assistant instantly.
          </p>
        </div>
      </div>

      {/* 2. Admin Security Check Shield */}
      {profile && profile.role?.toLowerCase() !== 'admin' && (
        <div className="rounded-3xl bg-amber-500/10 border border-amber-500/25 p-4 flex gap-3 text-amber-800">
          <ShieldAlert size={20} className="shrink-0 text-amber-500 mt-0.5" />
          <div className="text-xs space-y-1">
            <h4 className="font-bold uppercase tracking-wider text-amber-900 leading-none">Demonstration Mode Portal</h4>
            <p className="text-amber-700 leading-relaxed">
              We detected your active credential role is "{profile?.role}". For continuous testing and presentation ease, you are fully authorized to preview and adjust HOD assignments, review profiles, and test administrative assistants in this trial workspace.
            </p>
          </div>
        </div>
      )}

      {/* 2. Total HOD Stat Card & Title Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="bg-white px-5 py-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-3">
            <div className="h-10 w-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center border border-blue-105">
              <UserCheck size={20} />
            </div>
            <div>
              <span className="text-[9px] font-black tracking-wider text-slate-400 uppercase block">Total HODs</span>
              <p className="text-xl font-bold text-slate-800 leading-none mt-1">{hods.length}</p>
            </div>
          </div>
        </div>

        {/* Action triggers: ADD HOD */}
        <button
          onClick={() => setIsAddOpen(true)}
          className="flex items-center gap-2 px-5 py-3.5 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white text-xs font-black uppercase tracking-wider rounded-2xl shadow-md transition-all self-start sm:self-center"
        >
          <Plus size={16} />
          <span>Add HOD with Dept</span>
        </button>
      </div>

      {/* 3. Main Dashboard layout: Left HOD Profile Lists (Dept-wise) / Right AI Assistant */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Column - HOD profiles sorted by department */}
        <div className="lg:col-span-7 space-y-6">
          <div className="flex items-center gap-2">
            <span className="h-2 w-3 rounded bg-blue-600 block"></span>
            <h3 className="text-xs font-black uppercase text-slate-800 tracking-wider">HOD Profiles Department-Wise</h3>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center p-12 bg-white rounded-3xl border border-slate-200/80">
              <Loader2 size={32} className="text-blue-600 animate-spin" />
              <p className="text-xs text-slate-400 mt-3 font-semibold">Querying assigned records...</p>
            </div>
          ) : error ? (
            <div className="p-6 bg-red-50 rounded-3xl border border-red-100 text-center text-red-600 text-xs">
              {error}
            </div>
          ) : hods.length === 0 ? (
            <div className="p-8 text-center bg-white rounded-[24px] border border-slate-200/85">
              <div className="h-12 w-12 bg-slate-50 border border-slate-100 rounded-full flex items-center justify-center mx-auto text-slate-400 mb-3">
                <User size={20} />
              </div>
              <h4 className="text-sm font-bold text-slate-800">No HODs Assigned</h4>
              <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto">Click "Add HOD with Dept" above to map your first Head of Department.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {DEPARTMENTS.map((dept) => {
                const deptHods = hods.filter(h => h.department === dept);
                return (
                  <div key={dept} className="space-y-3.5">
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest bg-slate-100/70 border-l-2 border-slate-400 px-3 py-1 bg-opacity-40">
                      {dept}
                    </h4>

                    {deptHods.length === 0 ? (
                      <p className="text-[10px] font-semibold italic text-slate-400 px-3 py-1">No Head of Department currently set</p>
                    ) : (
                      <div className="grid grid-cols-1 gap-3">
                        {deptHods.map((hod) => (
                          <motion.div
                            key={hod._id}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 h-full relative group hover:border-blue-300 transition-colors shadow-xs"
                          >
                            <div className="flex items-center gap-3.5">
                              {/* Avatar Icon */}
                              <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-blue-100 to-blue-50 border border-blue-200 text-blue-700 font-black text-xs flex items-center justify-center shrink-0 uppercase shadow-xs">
                                {hod.name.slice(0, 2)}
                              </div>
                              <div className="space-y-1">
                                <h4 className="text-xs font-extrabold text-slate-900">{hod.name}</h4>
                                <div className="flex flex-col sm:flex-row sm:items-center gap-x-3 gap-y-1 text-[10px] text-slate-500">
                                  <span className="flex items-center gap-1">
                                    <Mail size={12} className="text-slate-400" />
                                    <span>{hod.email}</span>
                                  </span>
                                  {hod.phone && (
                                    <span className="flex items-center gap-1">
                                      <Phone size={12} className="text-slate-400" />
                                      <span>{hod.phone}</span>
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Remove Trigger */}
                            <button
                              onClick={() => handleRemoveHOD(hod._id)}
                              className="px-3 py-2 rounded-xl border border-red-200/80 bg-red-50/50 text-red-650 hover:bg-red-50 hover:text-red-700 hover:border-red-300 transition-colors flex items-center justify-center gap-1.5 self-start sm:self-center"
                              title="Delete HOD assignment"
                            >
                              <Trash2 size={13} />
                              <span className="text-[9px] font-black uppercase tracking-wider">Remove</span>
                            </button>
                          </motion.div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column - Dedicated Admin AI assistant */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center gap-2">
            <span className="h-2 w-3 rounded bg-emerald-600 block"></span>
            <h3 className="text-xs font-black uppercase text-slate-800 tracking-wider">Regulatory Assistant AI</h3>
          </div>

          <div className="rounded-3xl border border-slate-205 bg-white p-4 shadow-sm flex flex-col h-[480px]">
            {/* Header Sparkles */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-3 shrink-0">
              <div className="flex items-center gap-1.5">
                <div className="h-7 w-7 bg-emerald-50 text-emerald-600 border border-emerald-100 rounded-lg flex items-center justify-center">
                  <Sparkles size={14} className="animate-spin-slow" />
                </div>
                <div>
                  <h4 className="text-[11px] font-extrabold text-slate-800 tracking-wide uppercase leading-none">SISTec Admin Assistant</h4>
                  <p className="text-[8px] text-slate-400 mt-1 uppercase font-bold tracking-wider">Direct Gemini Node</p>
                </div>
              </div>
            </div>

            {/* Chat Messages */}
            <div className="flex-1 overflow-y-auto space-y-3.5 pr-1 text-xs custom-scrollbar">
              {chatLog.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl p-3 text-xs leading-relaxed ${
                      msg.sender === 'user'
                        ? 'bg-blue-600 text-white font-semibold'
                        : 'bg-slate-100 text-slate-800 border border-slate-200'
                    }`}
                    style={{ whiteSpace: 'pre-line' }}
                  >
                    {msg.text}
                  </div>
                </div>
              ))}
              {aiLoading && (
                <div className="flex justify-start">
                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 flex items-center gap-2">
                    <Loader2 size={14} className="text-emerald-600 animate-spin" />
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Generating counsel...</span>
                  </div>
                </div>
              )}
            </div>

            {/* Recommended Questions chips */}
            <div className="pt-3 border-t border-slate-100 shrink-0">
              <span className="text-[8px] font-black uppercase text-slate-400 tracking-widest block mb-1.5">Quick Academic Prompts:</span>
              <div className="flex flex-wrap gap-1.5">
                {quickQuotes.map((q, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleQuickQuote(q)}
                    className="text-[9px] font-bold py-1 px-2 border border-slate-200 rounded-lg bg-slate-50 text-slate-600 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 transition-all text-left"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            {/* Input form */}
            <form onSubmit={handleSendAiQuery} className="mt-3 flex items-center gap-2 shrink-0">
              <input
                type="text"
                required
                placeholder="Ask administrative queries..."
                value={aiMessage}
                onChange={(e) => setAiMessage(e.target.value)}
                className="flex-1 text-xs rounded-xl border border-slate-200 bg-white py-2.5 px-3.5 outline-none focus:border-emerald-500 transition-all font-semibold"
              />
              <button
                type="submit"
                disabled={!aiMessage.trim() || aiLoading}
                className="h-10 w-10 shrink-0 bg-emerald-600 text-white rounded-xl flex items-center justify-center hover:bg-emerald-700 transition active:scale-95 disabled:opacity-40"
              >
                <Send size={15} />
              </button>
            </form>
          </div>
        </div>

      </div>

      {/* 4. MODAL: ADD NEW HOD FORM - SLIDE-OVER OR MODAL BLUR */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="w-full max-w-md bg-white rounded-3xl border border-slate-200/80 shadow-2xl p-6 relative overflow-hidden"
          >
            {/* Modal header details */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 bg-blue-50 text-blue-600 border border-blue-100 rounded-lg flex items-center justify-center">
                  <PlusCircle size={16} />
                </div>
                <div>
                  <h3 className="text-sm font-black uppercase text-slate-850 tracking-wider">Assign HOD Profile</h3>
                  <p className="text-[9px] font-bold text-slate-400 mt-0.5 leading-none">Map HOD credentials department-wise</p>
                </div>
              </div>
              <button
                onClick={() => setIsAddOpen(false)}
                className="h-8 w-8 rounded-lg text-slate-450 hover:bg-slate-50 border border-slate-100 hover:text-slate-700 flex items-center justify-center"
              >
                <X size={16} />
              </button>
            </div>

            {/* Error badge */}
            {formError && (
              <div className="mb-4 text-[11px] font-semibold text-red-600 bg-red-50 border border-red-100 p-3 rounded-xl">
                {formError}
              </div>
            )}

            {/* Form list fields */}
            <form onSubmit={handleCreateHOD} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[9px] font-black uppercase text-slate-500 tracking-wider">HOD Full Name</label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
                  <input
                    type="text"
                    required
                    placeholder="e.g. Dr. Ramesh Kumar"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="w-full text-xs py-2.5 pl-10 pr-4 rounded-xl border border-slate-200 outline-none focus:border-blue-500 transition-all font-semibold"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[9px] font-black uppercase text-slate-500 tracking-wider">Official College Email</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
                  <input
                    type="email"
                    required
                    placeholder="e.g. name.domain@sistec.ac.in"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    className="w-full text-xs py-2.5 pl-10 pr-4 rounded-xl border border-slate-200 outline-none focus:border-blue-500 transition-all font-semibold"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[9px] font-black uppercase text-slate-500 tracking-wider">Assigned Department</label>
                <div className="relative">
                  <Building className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
                  <select
                    value={formDept}
                    onChange={(e) => setFormDept(e.target.value)}
                    className="w-full text-xs py-2.5 pl-10 pr-4 rounded-xl border border-slate-200 outline-none focus:border-blue-500 transition-all font-semibold bg-white cursor-pointer appearance-none"
                  >
                    {DEPARTMENTS.map(dept => (
                      <option key={dept} value={dept}>{dept}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[9px] font-black uppercase text-slate-500 tracking-wider">Phone Number</label>
                <div className="relative">
                  <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
                  <input
                    type="text"
                    required
                    placeholder="e.g. +91 98260 1XXXX"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    className="w-full text-xs py-2.5 pl-10 pr-4 rounded-xl border border-slate-200 outline-none focus:border-blue-500 transition-all font-semibold"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[9px] font-black uppercase text-slate-500 tracking-wider">Temporary Password</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
                  <input
                    type="password"
                    required
                    placeholder="Default is password123"
                    value={formPassword}
                    onChange={(e) => setFormPassword(e.target.value)}
                    className="w-full text-xs py-2.5 pl-10 pr-4 rounded-xl border border-slate-200 outline-none focus:border-blue-500 transition-all font-semibold"
                  />
                </div>
              </div>

              {/* Actions submit buttons */}
              <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-500 border border-slate-200 rounded-xl hover:bg-slate-50 active:scale-95 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={formSubmitting}
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 shadow-md active:scale-95 transition disabled:opacity-50"
                >
                  {formSubmitting ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>Assign Profile</span>
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default AdminPanel;
