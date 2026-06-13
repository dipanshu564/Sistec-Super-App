import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Users, 
  MapPin, 
  FileText, 
  Briefcase, 
  Bell, 
  Sparkles, 
  QrCode, 
  Calendar, 
  ArrowUpRight,
  Sun,
  Building,
  GraduationCap,
  Shield,
  BookOpen,
  User,
  UserCheck,
  Search,
  X,
  ExternalLink,
  ShoppingBag,
  Phone,
  Filter,
  Cloud,
  CloudOff
} from 'lucide-react';
import { cn } from '../lib/utils';
import { supabase } from '../lib/supabase';

const INITIAL_EVENTS_DEFAULT = [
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
    registeredCount: 88
  }
];

const Home: React.FC = () => {
  const { profile } = useAuth();
  const navigate = useNavigate();

  // Offline status states
  const [isOffline, setIsOffline] = useState(!navigator.onLine);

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

  // Dynamic States for fully working dashboard
  const [currentTime, setCurrentTime] = useState<string>('');
  const [totalNotes, setTotalNotes] = useState<number>(12);
  const [totalStudents, setTotalStudents] = useState<number>(32);
  const [totalFaculty, setTotalFaculty] = useState<number>(14);
  const [totalHods, setTotalHods] = useState<number>(0);
  const [notesLoading, setNotesLoading] = useState<boolean>(false);

  // Global Search states
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchCategory, setSearchCategory] = useState<'all' | 'notes' | 'events' | 'marketplace'>('all');
  const [searchNotes, setSearchNotes] = useState<any[]>([]);
  const [searchEvents, setSearchEvents] = useState<any[]>([]);
  const [searchMarketplace, setSearchMarketplace] = useState<any[]>([]);
  const [searchLoading, setSearchLoading] = useState<boolean>(false);

  // Digital clock loop in exactly the format from screenshot: hh:mm:ss AM/PM
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString('en-US', { hour12: true }));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Fetch true statistics from fullstack api in the background if possible
  useEffect(() => {
    const loadStats = async () => {
      setNotesLoading(true);
      try {
        const sessionRaw = localStorage.getItem('sistec_session');
        const session = sessionRaw ? JSON.parse(sessionRaw) : null;
        if (session?.access_token) {
          // Fetch notes
          const resNotes = await fetch('/api/notes', {
            headers: { 'Authorization': session.access_token }
          });
          if (resNotes.ok) {
            const data = await resNotes.json();
            if (Array.isArray(data)) {
              setTotalNotes(data.length);
            }
          }

          // Fetch HODs if admin or hod
          const userRole = (profile?.role || 'student').toLowerCase();
          if (userRole === 'admin' || userRole === 'hod') {
            const resHods = await fetch('/api/admin/hods', {
              headers: { 'Authorization': session.access_token }
            });
            if (resHods.ok) {
              const data = await resHods.json();
              if (Array.isArray(data)) {
                setTotalHods(data.length);
              }
            }
          }
        }
      } catch (err) {
        console.warn('Background stats fetch optional:', err);
      } finally {
        setNotesLoading(false);
      }
    };
    loadStats();
  }, [profile]);

  // Load search data in the background
  useEffect(() => {
    const fetchSearchData = async () => {
      setSearchLoading(true);
      try {
        // 1. Fetch Notes
        const notesRes = await fetch('/api/notes');
        if (notesRes.ok) {
          const notesData = await notesRes.json();
          setSearchNotes(notesData || []);
        }

        // 2. Fetch Marketplace items
        const { data: mData } = await supabase.from('marketplace').select('*');
        setSearchMarketplace(mData || []);

        // 3. Load Events
        const savedEvents = localStorage.getItem('sistec_events');
        const eventsList = savedEvents ? JSON.parse(savedEvents) : INITIAL_EVENTS_DEFAULT;
        setSearchEvents(eventsList || []);
      } catch (err) {
        console.error('Error loading global search data datasets:', err);
      } finally {
        setSearchLoading(false);
      }
    };
    fetchSearchData();
  }, [profile]);

  const filteredResults = React.useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return [];

    let results: any[] = [];

    // 1. Process Notes
    searchNotes.forEach((note) => {
      const matchTitle = note.title?.toLowerCase().includes(q);
      const matchSubject = note.subject?.toLowerCase().includes(q);
      const matchDept = note.department?.toLowerCase().includes(q);
      const matchBy = note.uploaded_by?.toLowerCase().includes(q);

      if (matchTitle || matchSubject || matchDept || matchBy) {
        results.push({
          id: note._id || note.id,
          title: note.title,
          subtitle: `${note.subject} • ${note.department}`,
          category: 'notes',
          description: `Uploaded by ${note.uploaded_by || 'Professor'}`,
          badge: note.department,
          actionUrl: '/notes',
          meta: { file_url: note.file_url }
        });
      }
    });

    // 2. Process Events
    searchEvents.forEach((ev) => {
      const matchTitle = ev.title?.toLowerCase().includes(q);
      const matchDept = ev.department?.toLowerCase().includes(q);
      const matchVenue = ev.venue?.toLowerCase().includes(q);
      const matchDesc = ev.description?.toLowerCase().includes(q);
      const matchCat = ev.category?.toLowerCase().includes(q);

      if (matchTitle || matchDept || matchVenue || matchDesc || matchCat) {
        results.push({
          id: ev.id,
          title: ev.title,
          subtitle: `${ev.department} • ${ev.date} at ${ev.time}`,
          category: 'events',
          description: ev.description,
          badge: ev.category?.toUpperCase() || 'EVENT',
          actionUrl: '/events',
          meta: { venue: ev.venue, date: ev.date, time: ev.time }
        });
      }
    });

    // 3. Process Marketplace Items
    searchMarketplace.forEach((item) => {
      const matchName = item.item_name?.toLowerCase().includes(q);
      const matchDesc = item.description?.toLowerCase().includes(q);
      const matchSeller = item.seller_name?.toLowerCase().includes(q);
      const matchContact = item.contact?.toLowerCase().includes(q);

      if (matchName || matchDesc || matchSeller || matchContact) {
        results.push({
          id: item._id || item.id,
          title: item.item_name,
          subtitle: `₹${item.price} • Sold by ${item.seller_name || 'Anonymous seller'}`,
          category: 'marketplace',
          description: item.description || 'No description provided.',
          badge: `₹${item.price}`,
          actionUrl: '/marketplace',
          meta: { contact: item.contact, image_url: item.image_url }
        });
      }
    });

    // Apply category filter pill
    if (searchCategory !== 'all') {
      results = results.filter((item) => item.category === searchCategory);
    }

    return results;
  }, [searchQuery, searchCategory, searchNotes, searchEvents, searchMarketplace]);

  const categoryCounts = React.useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return { all: 0, notes: 0, events: 0, marketplace: 0 };

    let notesCount = 0;
    let eventsCount = 0;
    let marketplaceCount = 0;

    searchNotes.forEach((note) => {
      if (
        note.title?.toLowerCase().includes(q) ||
        note.subject?.toLowerCase().includes(q) ||
        note.department?.toLowerCase().includes(q) ||
        note.uploaded_by?.toLowerCase().includes(q)
      ) {
        notesCount++;
      }
    });

    searchEvents.forEach((ev) => {
      if (
        ev.title?.toLowerCase().includes(q) ||
        ev.department?.toLowerCase().includes(q) ||
        ev.venue?.toLowerCase().includes(q) ||
        ev.description?.toLowerCase().includes(q) ||
        ev.category?.toLowerCase().includes(q)
      ) {
        eventsCount++;
      }
    });

    searchMarketplace.forEach((item) => {
      if (
        item.item_name?.toLowerCase().includes(q) ||
        item.description?.toLowerCase().includes(q) ||
        item.seller_name?.toLowerCase().includes(q) ||
        item.contact?.toLowerCase().includes(q)
      ) {
        marketplaceCount++;
      }
    });

    return {
      all: notesCount + eventsCount + marketplaceCount,
      notes: notesCount,
      events: eventsCount,
      marketplace: marketplaceCount
    };
  }, [searchQuery, searchNotes, searchEvents, searchMarketplace]);

  const getFilteredQuickActions = () => {
    const role = (profile?.role || 'student').toLowerCase();
    
    if (role === 'admin') {
      return [
        {
          label: 'HOD Control',
          desc: 'Manage HOD credentials',
          icon: Shield,
          colorClass: 'bg-blue-50 text-blue-600 border border-blue-100',
          path: '/admin'
        },
        {
          label: 'Campus Events',
          desc: 'Establish tech calendars',
          icon: Calendar,
          colorClass: 'bg-purple-50 text-purple-600 border border-purple-100',
          path: '/events'
        },
        {
          label: 'My Profile',
          desc: 'View authority matrix',
          icon: User,
          colorClass: 'bg-slate-50 text-slate-700 border border-slate-200',
          path: '/profile'
        }
      ];
    }
    
    if (role === 'hod' || role === 'teacher') {
      return [
        {
          label: 'Attendance Entry',
          desc: 'Verify student check-ins',
          icon: QrCode,
          colorClass: 'bg-blue-50 text-blue-600 border border-blue-100',
          path: '/attendance'
        },
        {
          label: 'Syllabus Notes',
          desc: 'Publish or remove notes',
          icon: FileText,
          colorClass: 'bg-slate-100 text-slate-700 border border-slate-200',
          path: '/notes'
        },
        {
          label: 'My Department',
          desc: 'Oversee department modules',
          icon: BookOpen,
          colorClass: 'bg-amber-50 text-amber-600 border border-[#fef3c7]',
          path: '/department'
        },
        {
          label: 'Campus Events',
          desc: 'Establish hackathons',
          icon: Calendar,
          colorClass: 'bg-purple-50 text-purple-600 border border-purple-100',
          path: '/events'
        }
      ];
    }
    
    // Default student roles
    return [
      {
        label: 'Academic AI',
        desc: 'Gemini study helper',
        icon: Sparkles,
        colorClass: 'bg-emerald-50 text-emerald-600 border border-emerald-100',
        path: '/ai-assistant'
      },
      {
        label: 'Face Attendance',
        desc: 'Scan digital card check-in',
        icon: QrCode,
        colorClass: 'bg-blue-50 text-blue-600 border border-blue-100',
        path: '/attendance'
      },
      {
        label: 'Study Notes',
        desc: 'Browse study records',
        icon: FileText,
        colorClass: 'bg-slate-100 text-slate-700 border border-slate-200',
        path: '/notes'
      },
      {
        label: 'My Department',
        desc: 'Check quizzes & chat room',
        icon: BookOpen,
        colorClass: 'bg-amber-50 text-amber-600 border border-[#fef3c7]',
        path: '/department'
      }
    ];
  };

  const getInitial = () => {
    if (profile?.name) return profile.name.charAt(0).toUpperCase();
    return 'D';
  };

  const currentHour = new Date().getHours();
  const greeting = currentHour < 12 ? 'GOOD MORNING' : currentHour < 18 ? 'WELCOME BACK' : 'GOOD EVENING';

  return (
    <div className="space-y-8 pb-10">
      
      {/* Offline Banner Indicator */}
      {isOffline && (
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-amber-50 border border-amber-200 rounded-[24px] p-4 flex items-start gap-3 shadow-xs"
        >
          <div className="h-9 w-9 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
            <CloudOff size={18} />
          </div>
          <div className="flex-1">
            <h4 className="text-xs font-black text-amber-800 uppercase tracking-widest flex items-center gap-1.5 leading-none">
              Offline Workspace Configured
            </h4>
            <p className="text-[10px] text-amber-600 mt-1.5 leading-normal font-semibold font-sans">
              You are currently viewing campus schedules, notices and cached study resources offline. Pinned documents are completely accessible! Your background service worker is running silently to re-fetch databases once network resumes.
            </p>
          </div>
          <div className="self-center shrink-0">
            <span className="text-[8px] font-black uppercase text-amber-600 border border-amber-300 rounded-lg px-2 py-1 font-mono tracking-widest animate-pulse">
              SYNC FALLBACK
            </span>
          </div>
        </motion.div>
      )}

      {/* 1. HERO BRAND PANEL CONTAINER */}
      <motion.div 
        initial={{ opacity: 0, y: -15 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-[32px] bg-gradient-to-br from-[#042852] to-[#031d3d] p-6 lg:p-8 text-white shadow-xl relative overflow-hidden border border-[#0d3b70]"
      >
        {/* Subtle grid pattern background vector elements */}
        <div className="absolute right-0 bottom-0 opacity-10 pointer-events-none translate-x-[15%] translate-y-[15%]">
          <GraduationCap size={350} className="stroke-[1]" />
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          
          {/* User Bio Block */}
          <div className="flex items-center gap-4 lg:gap-5">
            {/* Round initial circle with exact border styling */}
            <div className="h-16 w-16 lg:h-20 lg:w-20 rounded-[28px] bg-blue-600/35 border-2 border-blue-400 font-extrabold text-2xl lg:text-3xl flex items-center justify-center text-white shrink-0 shadow-lg shadow-blue-500/10">
              {getInitial()}
            </div>
            
            <div className="space-y-1.5">
              <span className="text-[10px] lg:text-[11px] font-black tracking-widest text-slate-300 uppercase block leading-none">
                {greeting}
              </span>
              <h2 className="text-xl lg:text-3xl font-black text-white leading-tight font-sans tracking-tight">
                {profile?.name || 'Dipanshu Chaturvedi'}
              </h2>
              <div className="flex flex-wrap gap-2 pt-1">
                <span className="text-[9px] font-black tracking-wider uppercase bg-blue-500/25 border border-blue-400/40 text-blue-300 px-2.5 py-1 rounded-full">
                  {profile?.role || 'ADMIN'}
                </span>
                <span className="text-[9px] font-black tracking-wider uppercase bg-[#13305a] border border-blue-505/30 text-slate-300 px-2.5 py-1 rounded-full">
                  {profile?.department || 'ALL DEPARTMENTS'}
                </span>
                <span className={cn(
                  "text-[9px] font-black tracking-wider uppercase px-2.5 py-1 rounded-full border flex items-center gap-1",
                  isOffline 
                    ? "bg-amber-550/20 border-amber-500/35 text-amber-300" 
                    : "bg-emerald-500/25 border-emerald-400/30 text-emerald-300"
                )}>
                  <span className={cn("h-1.5 w-1.5 rounded-full", isOffline ? "bg-amber-400 animate-pulse" : "bg-emerald-400")}></span>
                  {isOffline ? "Offline Mode" : "Online Server"}
                </span>
              </div>
            </div>
          </div>

          {/* Time & Weather Side Widgets Row */}
          <div className="flex flex-wrap items-center gap-3 border-t lg:border-t-0 border-slate-700/50 pt-4 lg:pt-0">
            
            {/* Clock panel with matching text */}
            <div className="bg-[#021832] border border-[#0f3460] rounded-2xl p-3 px-4 min-w-[150px] shadow-sm">
              <span className="text-[8px] font-black tracking-wider text-slate-400 block uppercase mb-1">Current Time</span>
              <p className="text-sm font-black tracking-wide text-white font-mono">
                {currentTime || '11:28:01 AM'}
              </p>
            </div>

            {/* Sun/Weather Panel */}
            <div className="bg-[#021832] border border-[#0f3460] rounded-2xl p-3 px-4 flex items-center gap-3 shadow-sm">
              <div className="h-8 w-8 bg-amber-500/15 border border-amber-500/35 text-amber-500 rounded-xl flex items-center justify-center shrink-0 animate-pulse">
                <Sun size={16} />
              </div>
              <div>
                <span className="text-[8px] font-black tracking-wider text-slate-400 block uppercase leading-none">Weather</span>
                <p className="text-[12px] font-black text-white mt-1 uppercase font-sans tracking-wide">
                  28°C Clear
                </p>
              </div>
            </div>

          </div>
        </div>
      </motion.div>

      {/* GLOBAL SEARCH SECTION */}
      <section className="space-y-4">
        {/* Title marker for Global System Query */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="h-2 w-3 rounded bg-blue-600 block"></span>
            <h3 className="text-xs font-black uppercase text-slate-800 tracking-wider">
              Global Platform Search
            </h3>
          </div>
          {searchQuery && (
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono">
              Found {filteredResults.length} matches
            </span>
          )}
        </div>

        <div className="bg-white rounded-[24px] border border-slate-200/80 p-5 shadow-xs space-y-4 transition-all duration-200 hover:border-slate-300">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="Search across study notes, future campus events, or marketplace options..." 
              className="w-full pl-11 pr-12 py-3.5 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500 transition-all text-slate-850 placeholder-slate-400 font-sans shadow-inner"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery ? (
              <button 
                onClick={() => { setSearchQuery(''); setSearchCategory('all'); }}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 hover:bg-slate-200/60 rounded-full transition cursor-pointer"
              >
                <X size={14} />
              </button>
            ) : (
              searchLoading && (
                <div className="absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
              )
            )}
          </div>

          {/* Quick-Filter Pills (shown whenever query exists) */}
          {searchQuery && (
            <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100 mt-2 select-none">
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider mr-1">Filter Coordinates:</span>
              
              <button
                onClick={() => setSearchCategory('all')}
                className={cn(
                  "px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider border cursor-pointer transition-all",
                  searchCategory === 'all' 
                    ? "bg-slate-900 border-slate-900 text-white shadow-xs" 
                    : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                )}
              >
                All ({categoryCounts.all})
              </button>

              <button
                onClick={() => setSearchCategory('notes')}
                className={cn(
                  "px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider border cursor-pointer transition-all flex items-center gap-1",
                  searchCategory === 'notes' 
                    ? "bg-blue-600 border-blue-600 text-white shadow-xs" 
                    : "bg-blue-50/20 border-blue-100 text-blue-600 hover:bg-blue-50"
                )}
              >
                <FileText size={10} />
                Notes ({categoryCounts.notes})
              </button>

              <button
                onClick={() => setSearchCategory('events')}
                className={cn(
                  "px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider border cursor-pointer transition-all flex items-center gap-1",
                  searchCategory === 'events' 
                    ? "bg-purple-600 border-purple-600 text-white shadow-xs" 
                    : "bg-purple-50/20 border-purple-100 text-purple-600 hover:bg-purple-50"
                )}
              >
                <Calendar size={10} />
                Events ({categoryCounts.events})
              </button>

              <button
                onClick={() => setSearchCategory('marketplace')}
                className={cn(
                  "px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider border cursor-pointer transition-all flex items-center gap-1",
                  searchCategory === 'marketplace' 
                    ? "bg-emerald-600 border-emerald-600 text-white shadow-xs" 
                    : "bg-emerald-50/20 border-[#9bf8d3]/40 text-[#059669] hover:bg-emerald-50"
                )}
              >
                <ShoppingBag size={10} />
                Marketplace ({categoryCounts.marketplace})
              </button>
            </div>
          )}

          {/* Search Result panel list */}
          <AnimatePresence>
            {searchQuery && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden space-y-3"
              >
                {filteredResults.length === 0 ? (
                  <div className="p-8 text-center bg-slate-50 border border-slate-100 rounded-2xl select-none">
                    <Search className="h-8 w-8 text-slate-350 mx-auto mb-2 animate-pulse" />
                    <p className="text-xs font-black text-slate-500 uppercase tracking-wide">No Matches Found</p>
                    <p className="text-[10px] text-slate-400 mt-1">We couldn't locate notes, events, or listings matching "{searchQuery}". Try again with alternative terms.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 max-h-[380px] overflow-y-auto pr-1">
                    {filteredResults.map((item) => (
                      <div 
                        key={`${item.category}-${item.id}`}
                        className="bg-slate-50/50 hover:bg-slate-100/60 border border-slate-100 hover:border-slate-205 p-4 rounded-2xl transition flex flex-col justify-between gap-3 relative group"
                      >
                        <div className="flex gap-3 items-start">
                          {/* Left Rounded Category icon */}
                          <div className={cn(
                            "h-9 w-9 rounded-xl flex items-center justify-center shrink-0 pointer-events-none shadow-xs border",
                            item.category === 'notes' && "bg-blue-50 border-blue-100 text-blue-600",
                            item.category === 'events' && "bg-purple-50 border-purple-100 text-purple-600",
                            item.category === 'marketplace' && "bg-emerald-50 border-[#9bf8d3]/40 text-emerald-600",
                          )}>
                            {item.category === 'notes' && <FileText size={16} />}
                            {item.category === 'events' && <Calendar size={16} />}
                            {item.category === 'marketplace' && <ShoppingBag size={16} />}
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <h4 className="text-xs font-black text-slate-800 truncate uppercase tracking-tight">
                                {item.title}
                              </h4>
                              {item.badge && (
                                <span className={cn(
                                  "text-[7px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full whitespace-nowrap shrink-0",
                                  item.category === 'notes' && "bg-blue-100 text-blue-800",
                                  item.category === 'events' && "bg-purple-100 text-purple-800",
                                  item.category === 'marketplace' && "bg-[#d1fae5] text-[#065f46]",
                                )}>
                                  {item.badge}
                                </span>
                              )}
                            </div>
                            <p className="text-[8px] font-extrabold text-slate-400 uppercase tracking-widest leading-none mt-1">
                              {item.subtitle}
                            </p>
                            <p className="text-[10px] text-slate-500 font-medium leading-normal mt-1.5 line-clamp-2">
                              {item.description}
                            </p>
                          </div>
                        </div>

                        {/* Bottom Actions row */}
                        <div className="pt-2 border-t border-slate-100/60 flex items-center justify-between">
                          <span className="text-[8px] font-black tracking-widest text-slate-400 uppercase font-mono">
                            Category: {item.category}
                          </span>
                          
                          <div className="flex items-center gap-2">
                            {/* Dial seller directly if marketplace */}
                            {item.category === 'marketplace' && item.meta?.contact && (
                              <a
                                href={`tel:${item.meta.contact}`}
                                className="px-2.5 py-1 bg-[#ecfdf5] text-[#059669] hover:bg-[#059669] hover:text-white border border-[#a7f3d0] rounded-lg text-[9px] font-black uppercase tracking-widest transition flex items-center gap-1.5"
                                title="Call seller"
                              >
                                <Phone size={10} />
                                Call Seller
                              </a>
                            )}

                            {/* Direct download if note has URL */}
                            {item.category === 'notes' && item.meta?.file_url && (
                              <a
                                href={item.meta.file_url}
                                target="_blank"
                                rel="noreferrer"
                                className="px-2.5 py-1 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-lg text-[9px] font-black uppercase tracking-widest transition border border-blue-105"
                              >
                                View File
                              </a>
                            )}

                            <button
                              onClick={() => navigate(item.actionUrl)}
                              className="px-2.5 py-1 bg-slate-900 text-white hover:bg-slate-800 rounded-lg text-[9px] font-black uppercase tracking-widest transition flex items-center gap-1 cursor-pointer"
                            >
                              <span>Explore</span>
                              <ExternalLink size={8} />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>

      {/* 2. STATS & NOTICES GRID SECTION */}
      <section className="space-y-4">
        {/* Title marker for Departmental Overview */}
        <div className="flex items-center gap-2">
          <span className="h-2 w-3 rounded bg-blue-600 block"></span>
          <h3 className="text-xs font-black uppercase text-slate-800 tracking-wider">
            {profile?.role?.toLowerCase() === 'admin' ? 'Campus Administration Overview' : 'Departmental Overview'}
          </h3>
        </div>

        {profile?.role?.toLowerCase() === 'admin' ? (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            {/* Managed HODs card */}
            <div className="md:col-span-4 bg-[#042852] text-white p-6 rounded-3xl border border-[#0a407f] relative overflow-hidden shadow-xs flex flex-col justify-between min-h-[140px]">
              <UserCheck size={90} className="absolute right-[-10px] bottom-[-10px] text-blue-500/10 stroke-[1.5]" />
              <div>
                <span className="text-[9px] font-black tracking-widest text-[#9abedf] uppercase block">Total HODs Managed</span>
                <p className="text-4xl font-black text-white mt-1 leading-none">{totalHods || 2}</p>
              </div>
              <div className="mt-4 pt-1">
                <div className="flex justify-between text-[9px] font-bold text-slate-300 uppercase tracking-widest mb-1.5">
                  <span>Assigned Academic Sectors</span>
                  <span>100%</span>
                </div>
                <div className="w-full bg-[#0a1e3b] rounded-full h-1.5 overflow-hidden">
                  <div className="bg-blue-500 h-1.5 rounded-full" style={{ width: '100%' }}></div>
                </div>
              </div>
            </div>

            {/* Core Faculty */}
            <div className="md:col-span-2 bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs flex flex-col justify-between min-h-[140px] hover:border-blue-400 transition-colors">
              <div className="h-10 w-10 bg-blue-50 text-blue-600 border border-blue-100 rounded-xl flex items-center justify-center shrink-0">
                <Briefcase size={18} />
              </div>
              <div>
                <span className="text-[9px] font-black tracking-wider text-slate-400 uppercase block">Total Faculty</span>
                <p className="text-3xl font-black text-slate-900 mt-1 lines-none">{totalFaculty || 14}</p>
              </div>
            </div>

            {/* Total Students */}
            <div className="md:col-span-2 bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs flex flex-col justify-between min-h-[140px] hover:border-purple-400 transition-colors">
              <div className="h-10 w-10 bg-purple-50 text-purple-600 border border-purple-100 rounded-xl flex items-center justify-center shrink-0">
                <Users size={18} />
              </div>
              <div>
                <span className="text-[9px] font-black tracking-wider text-slate-400 uppercase block">Total Students</span>
                <p className="text-3xl font-black text-slate-900 mt-1 lines-none">{totalStudents || 32}</p>
              </div>
            </div>

            {/* Admin Memo Info Box */}
            <div className="md:col-span-4 bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs flex flex-col min-h-[140px]">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-3">
                <div className="flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 bg-blue-600 rounded-full"></span>
                  <h4 className="text-xs font-black uppercase text-slate-800 tracking-wider">Administrative Memo</h4>
                </div>
              </div>
              <div className="flex-1 flex flex-col items-center justify-center text-center p-2 opacity-85">
                <div className="h-10 w-10 bg-blue-50 border border-blue-100 text-blue-600 rounded-full flex items-center justify-center mb-1">
                  <Shield size={18} />
                </div>
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">HOD system authorized</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            {/* Main customized Navy blue card in grid */}
            <div className="md:col-span-4 bg-[#042852] text-white p-6 rounded-3xl border border-[#0a407f] relative overflow-hidden shadow-xs flex flex-col justify-between min-h-[140px]">
              {/* Background elements */}
              <Users size={90} className="absolute right-[-10px] bottom-[-10px] text-blue-500/10 stroke-[1.5]" />
              
              <div>
                <span className="text-[9px] font-black tracking-widest text-[#9abedf] uppercase block">Total Students</span>
                <p className="text-4xl font-black text-white mt-1 leading-none">{totalStudents}</p>
              </div>

              {/* Dynamic visual slider */}
              <div className="mt-4 pt-1">
                <div className="flex justify-between text-[9px] font-bold text-slate-300 uppercase tracking-widest mb-1.5">
                  <span>Capacity</span>
                  <span>70%</span>
                </div>
                <div className="w-full bg-[#0a1e3b] rounded-full h-1.5 overflow-hidden">
                  <div className="bg-blue-500 h-1.5 rounded-full" style={{ width: '70%' }}></div>
                </div>
              </div>
            </div>

            {/* Dynamic white card stat - Faculty */}
            <div className="md:col-span-2 bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs flex flex-col justify-between min-h-[140px] hover:border-blue-400 transition-colors">
              <div className="h-10 w-10 bg-blue-50 text-blue-600 border border-blue-100 rounded-xl flex items-center justify-center shrink-0">
                <Briefcase size={18} />
              </div>
              <div>
                <span className="text-[9px] font-black tracking-wider text-slate-400 uppercase block">Faculty</span>
                <p className="text-3xl font-black text-slate-900 mt-1 lines-none">{totalFaculty}</p>
              </div>
            </div>

            {/* Dynamic purple card stat - Active Notes */}
            <div className="md:col-span-2 bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs flex flex-col justify-between min-h-[140px] hover:border-purple-400 transition-colors">
              <div className="h-10 w-10 bg-purple-50 text-purple-600 border border-purple-100 rounded-xl flex items-center justify-center shrink-0">
                <FileText size={18} />
              </div>
              <div>
                <span className="text-[9px] font-black tracking-wider text-slate-400 uppercase block">Notes</span>
                <p className="text-3xl font-black text-slate-900 mt-1 lines-none">{totalNotes}</p>
              </div>
            </div>

            {/* Latest Notices component matching right col */}
            <div className="md:col-span-4 bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs flex flex-col min-h-[140px]">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-3">
                <div className="flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 bg-red-600 rounded-full"></span>
                  <h4 className="text-xs font-black uppercase text-slate-800 tracking-wider">Latest Notices</h4>
                </div>
                <Link to="/notices" className="text-[9px] font-black uppercase text-blue-600 hover:underline">
                  View All
                </Link>
              </div>

              {/* Empty state visually matching matching 'NO NEW NOTICES' in screenshot */}
              <div className="flex-1 flex flex-col items-center justify-center text-center p-2 opacity-85">
                <div className="h-10 w-10 bg-slate-50 border border-slate-100 text-slate-450 rounded-full flex items-center justify-center mb-1">
                  <Bell size={18} className="text-slate-350" />
                </div>
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">No New Notices</span>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 3. QUICK ACTIONS GRID SECTION (Same colors/features) */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <span className="h-2 w-3 rounded bg-emerald-600 block"></span>
          <h3 className="text-xs font-black uppercase text-slate-800 tracking-wider">Quick Actions</h3>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {getFilteredQuickActions().map((action, idx) => (
            <button 
              key={idx}
              onClick={() => navigate(action.path)}
              className="bg-white hover:bg-slate-50 border border-slate-200/85 p-5 rounded-2xl transition shadow-xs flex flex-col items-center text-center gap-3 cursor-pointer group active:scale-95 w-full"
            >
              <div className={cn("h-10 w-10 rounded-xl flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform duration-200", action.colorClass)}>
                <action.icon size={18} />
              </div>
              <div>
                <p className="text-xs font-extrabold text-slate-800">{action.label}</p>
                <p className="text-[8px] text-slate-400 uppercase tracking-wider mt-0.5">{action.desc}</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 4. UPCOMING EVENTS & AI COMPANION PROMO (Matches the screenshot side panel promo card) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        
        {/* Events Sub-Section on Left of bottom grid */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="h-2 w-3 rounded bg-purple-600 block"></span>
              <h3 className="text-xs font-black uppercase text-slate-800 tracking-wider">Upcoming Events</h3>
            </div>
            <Link to="/events" className="text-[10px] font-black uppercase text-blue-600 hover:underline">
              View All
            </Link>
          </div>

          <div className="space-y-3.5">
            <div className="flex gap-4 rounded-3xl bg-white p-4 shadow-xs border border-slate-200/80 hover:border-slate-350 transition-all">
              <div className="h-16 w-16 flex-shrink-0 rounded-2xl bg-blue-50/70 text-blue-700 font-sans flex flex-col items-center justify-center border border-blue-105 shrink-0 select-none">
                <span className="text-[10px] font-black uppercase tracking-wider">MAR</span>
                <span className="text-2xl font-black leading-none">15</span>
              </div>
              <div className="flex flex-col justify-center min-w-0 flex-1">
                <h4 className="text-sm font-extrabold text-slate-900 truncate">Tech-Fusion National Hackathon</h4>
                <p className="text-[10px] font-semibold text-slate-500 mt-0.5">SISTec Computer Science Department • 10:00 AM</p>
                <div className="pt-2">
                  <span className="text-[9px] font-black uppercase tracking-widest text-emerald-600 bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded-md">
                    Register Now
                  </span>
                </div>
              </div>
            </div>

            <div className="flex gap-4 rounded-3xl bg-white p-4 shadow-xs border border-slate-200/80 hover:border-slate-350 transition-all">
              <div className="h-16 w-16 flex-shrink-0 rounded-2xl bg-[#fffcf0] text-amber-600 font-sans flex flex-col items-center justify-center border border-amber-105 shrink-0 select-none">
                <span className="text-[10px] font-black uppercase tracking-wider">APR</span>
                <span className="text-2xl font-black leading-none">02</span>
              </div>
              <div className="flex flex-col justify-center min-w-0 flex-1">
                <h4 className="text-sm font-extrabold text-slate-900 truncate">Annual Mega Placement Drive</h4>
                <p className="text-[10px] font-semibold text-slate-500 mt-0.5">Sagar Group Placements Auditorium • 09:30 AM</p>
                <div className="pt-2">
                  <span className="text-[9px] font-black uppercase tracking-widest text-blue-600 bg-blue-50 border border-blue-100 px-2 py-0.5 rounded-md">
                    Check Eligibility
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* AI Promotions Card on Right of bottom grid (From first screenshot) */}
        {profile?.role?.toLowerCase() === 'admin' ? (
          <div className="lg:col-span-5 bg-[#0e1726] text-white p-6 rounded-[32px] border border-[#1b2d4b] shadow-xl flex flex-col justify-between relative overflow-hidden min-h-[220px]">
            {/* Translucent background spark pattern */}
            <div className="absolute right-0 bottom-0 opacity-15 pointer-events-none translate-x-[15%] translate-y-[15%]">
              <Sparkles size={180} className="stroke-[1.5]" />
            </div>

            <div>
              <div className="h-12 w-12 bg-blue-500/10 border border-blue-400/30 text-blue-400 rounded-2xl flex items-center justify-center shrink-0 mb-4">
                <Shield size={20} className="stroke-[2.5]" />
              </div>
              <h4 className="text-lg font-black tracking-tight leading-snug">Regulatory Admin Assistant</h4>
              <p className="text-[11px] font-semibold text-slate-400 mt-2 leading-relaxed">
                Query compliance guidelines, manage faculty/HOD credentials, view institutional frameworks, and map department roles seamlessly.
              </p>
            </div>

            <button 
              onClick={() => navigate('/admin')}
              className="mt-6 flex items-center gap-1.5 text-xs font-black uppercase tracking-widest text-[#3b82f6] hover:text-blue-300 w-fit select-none hover:underline"
            >
              <span>Consult Assistant AI</span>
              <ArrowUpRight size={14} />
            </button>
          </div>
        ) : (
          <div className="lg:col-span-5 bg-[#0f192b] text-white p-6 rounded-[32px] border border-[#1b2d4b] shadow-xl flex flex-col justify-between relative overflow-hidden min-h-[220px]">
            {/* Translucent background spark pattern */}
            <div className="absolute right-0 bottom-0 opacity-15 pointer-events-none translate-x-[15%] translate-y-[15%]">
              <Sparkles size={180} className="stroke-[1.5]" />
            </div>

            <div>
              <div className="h-12 w-12 bg-blue-500/10 border border-blue-400/30 text-blue-400 rounded-2xl flex items-center justify-center shrink-0 mb-4">
                <Sparkles size={20} className="stroke-[2.5]" />
              </div>
              <h4 className="text-lg font-black tracking-tight leading-snug">AI Academic Assistant</h4>
              <p className="text-[11px] font-semibold text-slate-400 mt-2 leading-relaxed">
                Get instant answers to your academic queries, summarize complex lectures, fetch syllabus logs, and analyze quizzes.
              </p>
            </div>

            <button 
              onClick={() => navigate('/ai-assistant')}
              className="mt-6 flex items-center gap-1.5 text-xs font-black uppercase tracking-widest text-blue-400 hover:text-blue-300 w-fit select-none hover:underline"
            >
              <span>Try Now</span>
              <ArrowUpRight size={14} />
            </button>
          </div>
        )}

      </div>

    </div>
  );
};

export default Home;
