import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Calendar, 
  MapPin, 
  Plus, 
  CheckCircle, 
  AlertCircle, 
  Bell, 
  Filter,
  Users,
  Award,
  X
} from 'lucide-react';
import { cn } from '../lib/utils';

interface CampusEvent {
  id: string;
  title: string;
  department: string;
  date: string;
  month: string;
  day: string;
  time: string;
  venue: string;
  category: 'tech' | 'cultural' | 'placements' | 'sports';
  description: string;
  registeredCount: number;
}

const INITIAL_EVENTS: CampusEvent[] = [
  {
    id: 'ev-1',
    title: 'Tech-Fusion National Hackathon',
    department: 'SISTec Computer Science Department',
    date: 'March 15, 2026',
    month: 'MAR',
    day: '15',
    time: '10:00 AM',
    venue: 'Block B Auditorium',
    category: 'tech',
    description: 'A 24-hour national codefest focusing on AI solutions for sustainable cities. Grand price pool of ₹1,00,000.',
    registeredCount: 42
  },
  {
    id: 'ev-2',
    title: 'Annual Mega Placement Drive',
    department: 'Sagar Group Career Cell',
    date: 'April 02, 2026',
    month: 'APR',
    day: '02',
    time: '09:30 AM',
    venue: 'Placements Seminar Hall',
    category: 'placements',
    description: 'Exclusive placement pipeline with top tech giants including Amazon, TCS Digital, and Cognizant.',
    registeredCount: 154
  },
  {
    id: 'ev-3',
    title: 'SISTec Cultural Fest "Sagar Sangam"',
    department: 'Sagar Group Student Council',
    date: 'April 20, 2026',
    month: 'APR',
    day: '20',
    time: '04:00 PM',
    venue: 'Open Air Amphitheatre',
    category: 'cultural',
    description: 'An evening of musical ensembles, diverse theatricals, modern choreography, and fine arts booths.',
    registeredCount: 310
  },
  {
    id: 'ev-4',
    title: 'Inter-College Volleyball Championship',
    department: 'SISTec Sports Committee',
    date: 'May 05, 2026',
    month: 'MAY',
    day: '05',
    time: '08:30 AM',
    venue: 'Main Campus Sports Ground',
    category: 'sports',
    description: 'Cheer for the home team as SISTec volleyball giants defend their championship crown against top tier contenders.',
    registeredCount: 19
  }
];

const Events: React.FC = () => {
  const { profile } = useAuth();
  
  const [events, setEvents] = useState<CampusEvent[]>(() => {
    const saved = localStorage.getItem('sistec_events');
    return saved ? JSON.parse(saved) : INITIAL_EVENTS;
  });

  const [activeTab, setActiveTab] = useState<'all' | 'tech' | 'placements' | 'cultural' | 'sports'>('all');
  
  // Custom Create Forms
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [title, setTitle] = useState('');
  const [dept, setDept] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [eventTime, setEventTime] = useState('10:00 AM');
  const [venue, setVenue] = useState('');
  const [category, setCategory] = useState<'tech' | 'cultural' | 'placements' | 'sports'>('tech');
  const [description, setDescription] = useState('');

  // State toast feedback
  const [feedback, setFeedback] = useState<string | null>(null);

  // Persistence handler
  const saveEvents = (newEvents: CampusEvent[]) => {
    setEvents(newEvents);
    localStorage.setItem('sistec_events', JSON.stringify(newEvents));
  };

  const handleRegister = (id: string, eventTitle: string) => {
    // Check if student has already registered (stored in localStorage)
    const registered = localStorage.getItem(`registered_event_${id}`);
    if (registered) {
      setFeedback(`You have already registered for ${eventTitle}! Your seat is confirmed.`);
      return;
    }

    // Increment registration count
    const updated = events.map(ev => {
      if (ev.id === id) {
        return { ...ev, registeredCount: ev.registeredCount + 1 };
      }
      return ev;
    });
    saveEvents(updated);
    localStorage.setItem(`registered_event_${id}`, 'true');
    setFeedback(`Success! Your registration ticket for "${eventTitle}" has been booked.`);
  };

  const handleCreateEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !eventDate || !venue) {
      alert('Please fill out Title, Date, and Venue.');
      return;
    }

    // Process dates values
    const dateObj = new Date(eventDate);
    const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
    const monthStr = isNaN(dateObj.getTime()) ? 'MAY' : months[dateObj.getMonth()];
    const dayStr = isNaN(dateObj.getTime()) ? '12' : String(dateObj.getDate()).padStart(2, '0');

    const formattedDate = isNaN(dateObj.getTime()) 
      ? eventDate 
      : dateObj.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

    const newEvent: CampusEvent = {
      id: 'ev-' + Math.random().toString(36).substring(2, 9),
      title,
      department: dept || profile?.department || 'Sagar Group Faculty Council',
      date: formattedDate,
      month: monthStr,
      day: dayStr,
      time: eventTime,
      venue,
      category,
      description,
      registeredCount: 0
    };

    const newEvents = [newEvent, ...events];
    saveEvents(newEvents);
    setShowCreateModal(false);
    
    // Reset forms
    setTitle('');
    setDept('');
    setEventDate('');
    setEventTime('10:00 AM');
    setVenue('');
    setCategory('tech');
    setDescription('');
    
    setFeedback(`New campus event "${title}" successfully published!`);
  };

  const filteredEvents = activeTab === 'all' 
    ? events 
    : events.filter(ev => ev.category === activeTab);

  return (
    <div className="space-y-6 pb-12">
      
      {/* HEADER SECTION WITH ACTION FOR TEACHERS */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-800 font-sans">Campus Events</h2>
          <p className="text-xs text-slate-500 font-medium">Keep track of hackathons, symposiums, and cultural fests</p>
        </div>

        {profile?.role !== 'student' && (
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl py-3 px-5 text-xs font-black uppercase tracking-widest transition active:scale-95 shadow-md shadow-blue-500/10 cursor-pointer"
          >
            <Plus size={16} />
            <span>Publish Event</span>
          </button>
        )}
      </section>

      {/* FILTER TABS */}
      <div className="flex gap-2 overflow-x-auto pb-1 select-none custom-scrollbar">
        {['all', 'tech', 'placements', 'cultural', 'sports'].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab as any)}
            className={cn(
              "p-2.5 px-5 rounded-2xl text-[10px] font-black uppercase tracking-widest transition cursor-pointer select-none",
              activeTab === tab 
                ? "bg-slate-900 text-white" 
                : "bg-white hover:bg-slate-100 text-slate-450 border border-slate-200"
            )}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* EVENTS CARD GRID */}
      {filteredEvents.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center text-slate-400">
          <Calendar size={48} className="mx-auto text-slate-300 mb-2" />
          <p className="text-xs font-semibold italic">No campus events published in this category yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredEvents.map((ev) => {
            const hasRegistered = localStorage.getItem(`registered_event_${ev.id}`) === 'true';
            return (
              <motion.div
                key={ev.id}
                layout
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-white border border-slate-200/80 rounded-3xl p-6 shadow-xs flex flex-col justify-between hover:border-blue-300 transition-colors"
              >
                <div>
                  {/* Top line with Date container and meta details */}
                  <div className="flex gap-4 items-start">
                    <div className="h-16 w-16 rounded-2xl bg-blue-50/70 text-blue-700 font-sans flex flex-col items-center justify-center border border-blue-100 shrink-0 select-none">
                      <span className="text-[10px] font-black uppercase tracking-wider">{ev.month}</span>
                      <span className="text-2xl font-black leading-none">{ev.day}</span>
                    </div>

                    <div className="space-y-1 min-w-0">
                      <span className="text-[9px] font-black tracking-widest uppercase bg-blue-50 border border-blue-100 text-blue-600 px-2.5 py-0.5 rounded-md">
                        {ev.category}
                      </span>
                      <h4 className="text-sm font-black text-slate-900 leading-snug mt-1.5">{ev.title}</h4>
                      <p className="text-[10px] font-bold text-slate-400 truncate uppercase mt-0.5">{ev.department}</p>
                    </div>
                  </div>

                  {/* Body Context Description */}
                  <div className="mt-4 text-xs font-semibold text-slate-500 leading-relaxed">
                    {ev.description}
                  </div>
                </div>

                {/* Bottom line coordinates registration stats and submission triggers */}
                <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
                  
                  {/* Stats metadata */}
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 text-slate-400">
                      <Users size={14} />
                      <span className="text-[10px] font-black text-[#586c91] font-mono leading-none">{ev.registeredCount}</span>
                    </div>
                    <span className="text-[8px] font-bold uppercase tracking-wider text-slate-400 block">Registered</span>
                  </div>

                  {/* Detail coordinate box and action button */}
                  <div className="flex items-center gap-2.5">
                    <div className="text-right hidden sm:block">
                      <span className="text-[10px] font-black tracking-widest uppercase text-slate-700 block">{ev.time}</span>
                      <span className="text-[8px] font-bold text-slate-400 uppercase tracking-wider leading-none block mt-0.5 truncate max-w-[140px]">
                        📍 {ev.venue}
                      </span>
                    </div>

                    <button
                      onClick={() => handleRegister(ev.id, ev.title)}
                      className={cn(
                        "text-[9px] font-black uppercase tracking-widest py-2.5 px-4 rounded-xl transition active:scale-95 cursor-pointer shrink-0",
                        hasRegistered 
                          ? "bg-emerald-50 text-emerald-600 border border-emerald-100" 
                          : "bg-slate-900 hover:bg-slate-800 text-white"
                      )}
                    >
                      {hasRegistered ? "Attending ✔" : "RSVP Registration"}
                    </button>
                  </div>

                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* CREATE NEW EVENT MODAL DIALOG */}
      <AnimatePresence>
        {showCreateModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 px-4 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl p-6 lg:p-8 w-full max-w-lg border border-slate-100 shadow-2xl relative overflow-y-auto max-h-[90vh]"
            >
              <button
                onClick={() => setShowCreateModal(false)}
                className="absolute top-4 right-4 p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 transition cursor-pointer"
              >
                <X size={16} />
              </button>

              <div className="mb-6">
                <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest">Publish New Campus Event</h3>
                <p className="text-[10px] text-slate-500 mt-1 uppercase">Announce seminars, hackathons, and activities</p>
              </div>

              <form onSubmit={handleCreateEvent} className="space-y-4">
                
                <div className="space-y-1">
                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Event Title</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Annual Tech Symposium"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 p-3 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Organizing Department</label>
                  <input
                    type="text"
                    placeholder="e.g. Computer Science Department"
                    value={dept}
                    onChange={(e) => setDept(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 p-3 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Event Date</label>
                    <input
                      type="date"
                      required
                      value={eventDate}
                      onChange={(e) => setEventDate(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 p-3 rounded-xl text-xs font-bold text-slate-850 focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Event Time</label>
                    <input
                      type="text"
                      placeholder="e.g. 10:00 AM"
                      value={eventTime}
                      onChange={(e) => setEventTime(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 p-3 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Venue / Hall</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Block B Auditorium"
                      value={venue}
                      onChange={(e) => setVenue(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 p-3 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Category</label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value as any)}
                      className="w-full bg-slate-50 border border-slate-200 p-3 rounded-xl text-xs font-bold text-slate-800 focus:outline-none"
                    >
                      <option value="tech">Tech</option>
                      <option value="placements">Placements</option>
                      <option value="cultural">Cultural</option>
                      <option value="sports">Sports</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Description</label>
                  <textarea
                    rows={3}
                    placeholder="Provide details about registration rules, cash prizes, and prerequisites..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 p-3 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg shadow-blue-500/15 cursor-pointer mt-4"
                >
                  Create Event Announcement
                </button>

              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* FEEDBACK POPUP NOTIFIER */}
      <AnimatePresence>
        {feedback && (
          <motion.div 
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-6 right-6 z-50 bg-slate-900 border border-slate-800 text-white rounded-2xl p-4 shadow-2xl flex items-center gap-3 max-w-sm"
          >
            <CheckCircle className="text-blue-400 shrink-0" size={18} />
            <div className="text-left font-semibold text-[10px] leading-relaxed uppercase tracking-wider flex-1">
              {feedback}
            </div>
            <button 
              onClick={() => setFeedback(null)}
              className="p-1 text-slate-400 hover:text-white shrink-0 ml-1.5 cursor-pointer bg-slate-800 rounded-lg"
            >
              <X size={12} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
};

export default Events;
