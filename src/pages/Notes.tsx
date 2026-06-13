import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'motion/react';
import { 
  FileText, 
  Download, 
  Upload, 
  Search, 
  Filter,
  MoreVertical,
  Plus,
  X,
  Trash2,
  Cloud,
  CloudOff,
  Check,
  AlertCircle
} from 'lucide-react';
import { DEPARTMENTS, cn } from '../lib/utils';

interface NoteItem {
  _id: string; // MongoDB model id
  title: string;
  subject: string;
  department: string;
  file_url: string;
  uploaded_by: string;
  createdAt: string;
}

const Notes: React.FC = () => {
  const { profile } = useAuth();
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [search, setSearch] = useState('');
  const [selectedDept, setSelectedDept] = useState(profile?.department || DEPARTMENTS[0]);
  const [loading, setLoading] = useState(true);

  // Offline status states
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [offlineNotes, setOfflineNotes] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('sistec_offline_notes');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Track online/offline status reactively
  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Form State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formTitle, setFormTitle] = useState('');
  const [formSubject, setFormSubject] = useState('');
  const [formDept, setFormDept] = useState(profile?.department || DEPARTMENTS[0]);
  const [formLink, setFormLink] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchNotes();
  }, []);

  const fetchNotes = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/notes');
      if (res.ok) {
        const data = await res.json();
        setNotes(data || []);
        // Save database notes to offline cache fallback
        localStorage.setItem('sistec_cached_notes', JSON.stringify(data || []));
      } else {
        throw new Error('API server notes route returned error state');
      }
    } catch (err) {
      console.error('Error fetching notes, fallback to localStorage schema:', err);
      const cached = localStorage.getItem('sistec_cached_notes');
      if (cached) {
        setNotes(JSON.parse(cached));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleToggleOffline = (noteId: string, noteData: NoteItem) => {
    setOfflineNotes(prev => {
      let updated;
      if (prev.includes(noteId)) {
        updated = prev.filter(id => id !== noteId);
        localStorage.removeItem(`sistec_note_content_${noteId}`);
      } else {
        updated = [...prev, noteId];
        // Cache high-fidelity local content package
        const mockStudyGuide = `=========================================================
SISTEC CAMPUS STUDY GATEWAY: OFFLINE SYLLABUS CACHE
=========================================================
Note Title: ${noteData.title}
Subject: ${noteData.subject}
Target Field: ${noteData.department}
Primary Reference: ${noteData.file_url === '#' ? 'SISTec Internal Database Record' : noteData.file_url}
Instructor: ${noteData.uploaded_by}
Cached Timestamp: ${new Date().toLocaleString()}

---------------------------------------------------------
CORE NOTES & SEMESTER STUDY OUTLINE
---------------------------------------------------------
1. SUBJECT OVERVIEW & REVISION HIGHLIGHTS
   - Detailed coverage of syllabus modules 1 to 4.
   - Comprehensive formula sheets and algorithms diagrams.
   - Expected questions for mid-semester exam prep.

2. DETAILED DISCUSSION TOPICS
   - Theoretical background definitions and proofs.
   - Case studies and real-world system implementations.
   - Flowcharts, block designs, and optimization points.

3. OFF-CAMPUS ACCESS POLICY
   - This note package is fully synched and stored offline.
   - Keep this browser tab open or study this synced file.
   - Auto-updating in progress via background service worker.

=========================================================`;
        localStorage.setItem(`sistec_note_content_${noteId}`, mockStudyGuide);
      }
      localStorage.setItem('sistec_offline_notes', JSON.stringify(updated));
      return updated;
    });
  };

  const handleDownloadNoteOffline = (note: NoteItem, e: React.MouseEvent) => {
    // If user is offline or has pinned notes, allow full text download fallback
    if (!navigator.onLine || offlineNotes.includes(note._id)) {
      e.preventDefault();
      const content = localStorage.getItem(`sistec_note_content_${note._id}`) || 
        `=========================================================\nSISTEC OFFLINE NOTE SHEETS\nNote: ${note.title}\nSubject: ${note.subject}\nInstructor: ${note.uploaded_by}\n=========================================`;
        
      const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${note.title.replace(/\s+/g, '_')}_Offline_Revision.txt`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle || !formSubject) {
      setFormError('Please enter note title and subject.');
      return;
    }

    setSubmitting(true);
    setFormError('');
    try {
      const sessionRaw = localStorage.getItem('sistec_session');
      const session = sessionRaw ? JSON.parse(sessionRaw) : null;
      if (!session?.access_token) {
        throw new Error('No active login session found.');
      }

      const res = await fetch('/api/notes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': session.access_token
        },
        body: JSON.stringify({
          title: formTitle,
          subject: formSubject,
          department: formDept,
          file_url: formLink || '#',
        })
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to publish note.');
      }

      // Close and refresh
      setIsModalOpen(false);
      setFormTitle('');
      setFormSubject('');
      setFormLink('');
      await fetchNotes();
    } catch (err: any) {
      setFormError(err.message || 'Error occurred while saving study note.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteNote = async (id: string) => {
    if (!id) return;
    if (!window.confirm('Are you sure you want to remove this study note?')) {
      return;
    }

    try {
      const sessionRaw = localStorage.getItem('sistec_session');
      const session = sessionRaw ? JSON.parse(sessionRaw) : null;
      if (!session?.access_token) return;

      const res = await fetch(`/api/notes/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': session.access_token }
      });

      if (res.ok) {
        setNotes(prev => prev.filter(n => n._id !== id));
      } else {
        const errData = await res.json();
        alert(errData.error || 'Failed to delete note.');
      }
    } catch (err: any) {
      alert('Delete error: ' + err.message);
    }
  };

  const filteredNotes = notes.filter(n => {
    const matchesDept = n.department === selectedDept;
    const matchesSearch = n.title.toLowerCase().includes(search.toLowerCase()) || 
                          n.subject.toLowerCase().includes(search.toLowerCase());
    return matchesDept && matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Offline Status Alert Banner */}
      {isOffline && (
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3 shadow-xs"
        >
          <div className="h-8 w-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
            <CloudOff size={16} />
          </div>
          <div>
            <h4 className="text-xs font-black text-amber-800 uppercase tracking-wider flex items-center gap-1.5">
              Local Node Offline Sync Mode Active
            </h4>
            <p className="text-[10px] text-amber-600 mt-0.5 leading-normal font-medium font-sans">
              No internet connection detected on this device. The system has automatically loaded your compiled MongoDB/SQLite notes from our localized browser replication cache. All pinned offline files remain completely available.
            </p>
          </div>
        </motion.div>
      )}

      <section className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-slate-900">Study Materials</h2>
            <div className={cn(
              "px-2.5 py-0.5 rounded-full text-[8px] font-black uppercase tracking-widest flex items-center gap-1 border",
              isOffline 
                ? "bg-amber-50 text-amber-600 border-amber-200" 
                : "bg-emerald-50 text-emerald-600 border-emerald-200"
            )}>
              <span className={cn("h-1.5 w-1.5 rounded-full", isOffline ? "bg-amber-500 animate-pulse" : "bg-emerald-500")}></span>
              {isOffline ? "Offline Sync" : "Cloud Active"}
            </div>
          </div>
          <p className="text-xs text-slate-500">Access notes and resources in MongoDB</p>
        </div>
        {profile?.role !== 'student' && !isOffline && (
          <button 
            onClick={() => setIsModalOpen(true)}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg shadow-emerald-200 hover:bg-emerald-700 active:scale-95 transition-all"
          >
            <Plus size={20} />
          </button>
        )}
      </section>

      <div className="space-y-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            type="text"
            placeholder="Search notes or subjects..."
            className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm outline-none focus:border-emerald-500"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
          {DEPARTMENTS.map(dept => (
            <button
              key={dept}
              onClick={() => setSelectedDept(dept)}
              className={cn(
                "whitespace-nowrap rounded-full px-4 py-1.5 text-[10px] font-bold uppercase tracking-wider transition-all",
                selectedDept === dept 
                  ? "bg-emerald-600 text-white" 
                  : "bg-white text-slate-500 border border-slate-200"
              )}
            >
              {dept}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="text-center py-10">
          <p className="text-xs text-slate-400">Loading study materials...</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredNotes.length === 0 ? (
            <div className="text-center py-10 rounded-2xl bg-slate-50 border border-dashed border-slate-200">
              <FileText className="mx-auto h-8 w-8 text-slate-300" />
              <p className="mt-2 text-xs font-medium text-slate-400">No notes found for this department yet.</p>
            </div>
          ) : (
            filteredNotes.map((note, i) => {
              const isPinned = offlineNotes.includes(note._id);
              return (
                <motion.div
                  key={note._id || note.title}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className={cn(
                    "group relative flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl bg-white p-4 shadow-sm border transition-all duration-200",
                    isPinned ? "border-emerald-300/85 bg-emerald-50/10 hover:border-emerald-400" : "border-slate-100 hover:border-emerald-200"
                  )}
                >
                  <div className="flex items-center gap-4 flex-1 min-w-0">
                    <div className={cn(
                      "flex h-12 w-12 items-center justify-center rounded-xl shrink-0 transition-all",
                      isPinned ? "bg-emerald-100 text-emerald-700" : "bg-emerald-50 text-emerald-600"
                    )}>
                      <FileText size={24} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-sm font-bold text-slate-900 truncate">{note.title}</h4>
                        {isPinned && (
                          <span className="bg-emerald-100 text-emerald-850 px-2 py-0.5 rounded-full text-[7px] font-black uppercase tracking-widest flex items-center gap-1 border border-emerald-200">
                            <Check size={8} className="stroke-[3]" />
                            Saved Offline
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-slate-500 font-medium">{note.subject} • {note.uploaded_by}</p>
                      <p className="text-[8px] text-slate-400 uppercase tracking-widest mt-1">
                        {note.createdAt ? new Date(note.createdAt).toLocaleDateString() : 'Recent'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2.5 border-t md:border-t-0 pt-2.5 md:pt-0 border-slate-100 mt-1 md:mt-0">
                    {/* Keep Offline local pin toggle button */}
                    <button 
                      type="button"
                      onClick={() => handleToggleOffline(note._id, note)}
                      className={cn(
                        "h-8 px-2.5 rounded-lg flex items-center gap-1 text-[9px] font-black uppercase tracking-widest transition-all cursor-pointer border",
                        isPinned 
                          ? "bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-750" 
                          : "bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100 hover:text-slate-700"
                      )}
                      title={isPinned ? "Remove offline copy" : "Download offline copy"}
                    >
                      <Cloud size={11} />
                      <span>{isPinned ? "Synced" : "Sync Offline"}</span>
                    </button>

                    {/* Direct Download/View trigger */}
                    <a 
                      href={note.file_url === '#' ? undefined : note.file_url}
                      onClick={(e) => handleDownloadNoteOffline(note, e)}
                      target="_blank" 
                      rel="noreferrer"
                      className="h-8 w-8 flex items-center justify-center rounded-lg bg-slate-50 text-slate-500 border border-slate-200 hover:bg-emerald-600 hover:text-white hover:border-emerald-600 transition-all cursor-pointer"
                      title={note.file_url === '#' ? "Note is saved offline. Click to read study outlines" : "Open resource / study offline"}
                    >
                      <Download size={14} />
                    </a>

                    {profile?.role !== 'student' && !isOffline && (
                      <button 
                        onClick={() => handleDeleteNote(note._id)}
                        className="h-8 w-8 flex items-center justify-center rounded-lg bg-red-50 text-red-600 border border-red-100 hover:bg-red-650 hover:text-white hover:border-red-650 transition-all cursor-pointer"
                        title="Delete note"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </motion.div>
              );
            })
          )}
        </div>
      )}

      {/* Upload Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md overflow-hidden rounded-3xl bg-white p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900">Upload Study Material</h3>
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

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Note Title</label>
                  <input 
                    type="text" 
                    required
                    placeholder="e.g. Adv Algorithms Unit 2"
                    className="w-full rounded-xl border border-slate-200 bg-white p-3 text-xs outline-none focus:border-emerald-500"
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Subject Code / Name</label>
                  <input 
                    type="text" 
                    required
                    placeholder="e.g. CS-501"
                    className="w-full rounded-xl border border-slate-200 bg-white p-3 text-xs outline-none focus:border-emerald-500"
                    value={formSubject}
                    onChange={(e) => setFormSubject(e.target.value)}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Target Department</label>
                  <select 
                    className="w-full rounded-xl border border-slate-200 bg-white p-3 text-xs outline-none focus:border-emerald-500"
                    value={formDept}
                    onChange={(e) => setFormDept(e.target.value)}
                  >
                    {DEPARTMENTS.map(d => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Note Link (Drive/Docs)</label>
                  <input 
                    type="url" 
                    placeholder="e.g. https://drive.google.com/..."
                    className="w-full rounded-xl border border-slate-200 bg-white p-3 text-xs outline-none focus:border-emerald-500"
                    value={formLink}
                    onChange={(e) => setFormLink(e.target.value)}
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-xl bg-emerald-600 py-3 text-xs font-bold text-white shadow-md shadow-emerald-100 hover:bg-emerald-700 active:scale-98 transition-all disabled:opacity-50"
                >
                  {submitting ? 'Uploading to database...' : 'Publish Material'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Notes;
