import React, { useState, useEffect, useRef } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  Home, 
  BookOpen, 
  CalendarCheck, 
  FileText, 
  Calendar, 
  Briefcase, 
  ShoppingBag, 
  Search, 
  Sparkles, 
  User, 
  Menu, 
  X, 
  LogOut, 
  Bell, 
  Search as SearchIcon, 
  GraduationCap,
  CircleDot,
  Shield,
  BellOff,
  CheckCheck,
  Clock,
  Trash2,
  Megaphone,
  AlertTriangle,
  ShieldAlert
} from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { getSafeMessaging } from '../lib/firebase';

interface NotificationItem {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  type: 'notice' | 'attendance' | 'notes' | 'system' | 'event';
  read: boolean;
  linkTo?: string;
}

const MainLayout: React.FC = () => {
  const { profile, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  
  // Clean, formatted time state for the portal header
  const [currentTime, setCurrentTime] = useState<string>('');

  // Notification states
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifDropdownRef = useRef<HTMLDivElement>(null);

  // FCM Cloud Messaging states
  const [fcmToken, setFcmToken] = useState<string>('');
  const [fcmPermission, setFcmPermission] = useState<'default' | 'granted' | 'denied'>('default');
  const [fcmInitializing, setFcmInitializing] = useState(false);
  const [fcmStatus, setFcmStatus] = useState<string>('Unregistered');

  // Register global listener for custom real-time notification events
  useEffect(() => {
    const handleGlobalNotif = (e: Event) => {
      const customEvent = e as CustomEvent<Omit<NotificationItem, 'id' | 'timestamp' | 'read'>>;
      if (customEvent.detail) {
        const payload = customEvent.detail;
        const newNotif: NotificationItem = {
          id: 'evt-' + Math.random().toString(36).substring(2, 9),
          title: payload.title,
          message: payload.message,
          timestamp: 'Just now',
          type: payload.type,
          read: false,
          linkTo: payload.linkTo
        };
        setNotifications(prev => [newNotif, ...prev]);
        
        // Trigger actual native browser push notifications if granted!
        if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
          try {
            new Notification(payload.title, {
              body: payload.message,
              icon: '/favicon.ico'
            });
          } catch (err) {
            console.warn("Native Notification constructor rejected in this sandbox:", err);
          }
        }
      }
    };

    window.addEventListener('sistec-notification', handleGlobalNotif);
    return () => window.removeEventListener('sistec-notification', handleGlobalNotif);
  }, []);

  // Check state on mount & request FCM as needed
  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setFcmPermission(Notification.permission as any);
      if (Notification.permission === 'granted') {
        initFcmMessaging();
      }
    }
  }, []);

  const initFcmMessaging = async () => {
    setFcmInitializing(true);
    setFcmStatus('Connecting...');
    try {
      const { getToken, onMessage } = await import('firebase/messaging');
      const messaging = await getSafeMessaging();
      if (messaging) {
        // Retrieve messaging client token using standard VAPID key
        const token = await getToken(messaging, {
          vapidKey: 'BPr7CSTpM2fT9WbEq-B0h7z3WpT_t2Y-T20Z_bL92-E2A-9W3J3P5E2A8V8_S-v8D'
        });
        if (token) {
          setFcmToken(token);
          setFcmStatus('Cloud Active');
          setFcmPermission('granted');
          
          // Connect real-time foreground messaging handler
          onMessage(messaging, (payload) => {
            const newNotif: NotificationItem = {
              id: 'fcm-' + Math.random().toString(36).substring(2, 9),
              title: payload.notification?.title || payload.data?.title || 'FCM Real-Time Direct',
              message: payload.notification?.body || payload.data?.body || 'New live update payload synced.',
              timestamp: 'Just now',
              type: (payload.data?.type || 'system') as any,
              read: false,
              linkTo: payload.data?.linkTo
            };
            setNotifications(prev => [newNotif, ...prev]);

            if (Notification.permission === 'granted') {
              try {
                new Notification(newNotif.title, { body: newNotif.message });
              } catch (e) {
                console.warn("Sandbox local Notification error on incoming message:", e);
              }
            }
          });
        } else {
          setFcmStatus('Token Blocked');
        }
      } else {
        setFcmStatus('Sandbox Fallback');
      }
    } catch (err) {
      console.warn("FCM registration or initialization warning:", err);
      setFcmStatus('Sandbox Fallback Mode');
    } finally {
      setFcmInitializing(false);
    }
  };

  const handleRequestFcmPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      alert("This device does not support native browser push notifications.");
      return;
    }

    try {
      const permission = await Notification.requestPermission();
      setFcmPermission(permission);
      if (permission === 'granted') {
        await initFcmMessaging();
      } else {
        setFcmStatus('Blocked');
      }
    } catch (err) {
      console.warn("Permission request rejected by sandbox constraints:", err);
      setFcmStatus('Sandbox Fallback');
    }
  };

  // Generate initial role-specific notification cards
  useEffect(() => {
    const role = (profile?.role || 'student').toLowerCase();
    
    let items: NotificationItem[] = [];
    
    if (role === 'admin') {
      items = [
        {
          id: 'admin-1',
          title: '⚡ Database Nodes Live Sync',
          message: 'Active session: SQLite buffer & MongoDB synchronized with localized REST endpoints.',
          timestamp: '2 mins ago',
          type: 'system',
          read: false,
          linkTo: '/admin'
        },
        {
          id: 'admin-2',
          title: '👤 User Approvals Pending',
          message: 'There are 4 guest signup accounts waiting for secure role assignment checks.',
          timestamp: '3 hours ago',
          type: 'system',
          read: false,
          linkTo: '/admin'
        },
        {
          id: 'admin-3',
          title: '💬 Portal Health Diagnostics',
          message: 'Telemetry status: Codebase fully linted, compiled, and actively optimized on port 3000.',
          timestamp: 'Yesterday',
          type: 'system',
          read: true,
          linkTo: '/admin'
        }
      ];
    } else if (role === 'hod') {
      items = [
        {
          id: 'hod-1',
          title: '🚨 Attendance Warning Limit',
          message: 'IT Department: 12 students fell under the critical 75% classroom checklist boundary.',
          timestamp: '5 mins ago',
          type: 'attendance',
          read: false,
          linkTo: '/attendance'
        },
        {
          id: 'hod-2',
          title: '📊 Semester Syllabus Logs',
          message: 'Professor James submitted Chemistry Cycle syllabus progress. Signature required.',
          timestamp: '2 hours ago',
          type: 'notice',
          read: false,
          linkTo: '/department'
        },
        {
          id: 'hod-3',
          title: '📌 Upcoming NAAC Visit Panel',
          message: 'SISTec accreditation core guidelines ready. Review department compliance boards.',
          timestamp: 'Yesterday',
          type: 'notice',
          read: true,
          linkTo: '/department'
        },
        {
          id: 'hod-4',
          title: '⚙️ Classroom SB-402 Repair',
          message: 'Projector repair complain registered in academic wing. Maintenance notified.',
          timestamp: '1 day ago',
          type: 'system',
          read: true,
          linkTo: '/'
        }
      ];
    } else if (role === 'teacher') {
      items = [
        {
          id: 'teacher-1',
          title: '📝 Log Student Attendance',
          message: 'Yesterday\'s lecture "Database Systems" is pending roster lock confirmation.',
          timestamp: '10 mins ago',
          type: 'attendance',
          read: false,
          linkTo: '/attendance'
        },
        {
          id: 'teacher-2',
          title: '📋 Reference Material Audit',
          message: '38 students successfully pulled slide-deck notes for "Processor Scheduling".',
          timestamp: '4 hours ago',
          type: 'notes',
          read: false,
          linkTo: '/notes'
        },
        {
          id: 'teacher-3',
          title: '📣 Guest Lecture Confirmed',
          message: 'HOD approved scheduling corporate cloud architect webinar this upcoming Friday.',
          timestamp: 'Yesterday',
          type: 'event',
          read: true,
          linkTo: '/events'
        }
      ];
    } else {
      // Default: Student role
      items = [
        {
          id: 'stud-1',
          title: '⚠️ Critical Attendance Alert',
          message: 'Your presence in "Operating Systems" falls at 66.6%. Please check in soon and verify.',
          timestamp: '1 min ago',
          type: 'attendance',
          read: false,
          linkTo: '/attendance'
        },
        {
          id: 'stud-2',
          title: '📚 New AVL Trees Study Material',
          message: 'Dr. Arthur published high-fidelity notes and practice papers on self-balancing trees.',
          timestamp: '1 hour ago',
          type: 'notes',
          read: false,
          linkTo: '/notes'
        },
        {
          id: 'stud-3',
          title: '🚀 Mass Campus Hiring 25-26',
          message: 'Cognizant & TCS mass placement drives opened today. Submit profile and resume package.',
          timestamp: '5 hours ago',
          type: 'event',
          read: false,
          linkTo: '/placements'
        },
        {
          id: 'stud-4',
          title: '🎉 Annual Sports Meet Approved',
          message: 'SISTec Sports Gala event schedule is officially live. Registrations open.',
          timestamp: 'Yesterday',
          type: 'event',
          read: true,
          linkTo: '/events'
        },
        {
          id: 'stud-5',
          title: '💡 Free Textbook Listing',
          message: 'A senior registered a "Fundamentals of Algorithms" book in the Campus Marketplace.',
          timestamp: '2 days ago',
          type: 'notice',
          read: true,
          linkTo: '/marketplace'
        }
      ];
    }
    
    setNotifications(items);
  }, [profile?.role]);

  // Click outside to close notifications dropdown
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (notifDropdownRef.current && !notifDropdownRef.current.contains(event.target as Node)) {
        setNotifOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const unreadCount = notifications.filter(n => !n.read).length;

  const handleMarkAllRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  const handleClearAll = () => {
    setNotifications([]);
  };

  const handleDismissOne = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  const handleNotifClick = (item: NotificationItem) => {
    // Mark as read
    setNotifications(prev => prev.map(n => n.id === item.id ? { ...n, read: true } : n));
    setNotifOpen(false);
    if (item.linkTo) {
      navigate(item.linkTo);
    }
  };

  // Simulating targeted Firebase Messaging alerts
  const handleSimulateAlert = (targetType: 'event' | 'deadline' | 'attendance') => {
    let title = '';
    let message = '';
    let type: 'notice' | 'attendance' | 'notes' | 'system' | 'event' = 'system';
    let linkTo = '/';

    if (targetType === 'event') {
      title = '📅 FCM Real-Time: Annual Sports Gala Reminder';
      message = 'Your registered event "SISTec Athletic Fest" commences tomorrow at 09:00 AM in Campus Stadium. Set your reminders!';
      type = 'event';
      linkTo = '/events';
    } else if (targetType === 'deadline') {
      title = '📕 FCM Real-Time: Operating Systems Assignment Due';
      message = 'Submission boundary closing soon for Lab-3 Scheduler Implementation. Upload material before 11:59 PM.';
      type = 'notes';
      linkTo = '/notes';
    } else if (targetType === 'attendance') {
      title = '🚨 FCM Real-Time: Attendance Shortage Alert';
      message = 'Your lecture attendance in Computer Networks is marked at 71.4%. Presence required in the next lecture to avoid roster locked status.';
      type = 'attendance';
      linkTo = '/attendance';
    }

    const newNotif: NotificationItem = {
      id: 'fcm-sim-' + Math.random().toString(36).substring(2, 9),
      title,
      message,
      timestamp: 'Just now',
      type,
      read: false,
      linkTo
    };

    setNotifications(prev => [newNotif, ...prev]);

    // Fire client notification if granted
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      try {
        new window.Notification(title, { body: message });
      } catch (err) {
        console.warn("Native Notification constructor rejected in this sandbox:", err);
      }
    }
  };

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString('en-US', { hour12: true }));
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  const menuItems = [
    { to: '/', icon: Home, label: 'Dashboard' },
    { to: '/department', icon: BookOpen, label: 'Department' },
    { to: '/attendance', icon: CalendarCheck, label: 'Attendance' },
    { to: '/notes', icon: FileText, label: 'Study Notes' },
    { to: '/events', icon: Calendar, label: 'Events' },
    { to: '/placements', icon: Briefcase, label: 'Placements' },
    { to: '/marketplace', icon: ShoppingBag, label: 'Marketplace' },
    { to: '/lost-found', icon: Search, label: 'Lost & Found' },
    { to: '/ai-assistant', icon: Sparkles, label: 'AI Assistant' },
    { to: '/profile', icon: User, label: 'Profile' },
    { to: '/admin', icon: Shield, label: 'Admin Panel' }
  ];

  const getFilteredMenuItems = () => {
    const role = (profile?.role || 'student').toLowerCase();
    
    if (role === 'admin') {
      return menuItems.filter(item => 
        ['/', '/events', '/profile', '/admin'].includes(item.to)
      );
    }
    
    if (role === 'hod') {
      return menuItems.filter(item => 
        ['/', '/department', '/attendance', '/notes', '/events', '/placements', '/profile'].includes(item.to)
      );
    }
    
    if (role === 'teacher') {
      return menuItems.filter(item => 
        ['/', '/department', '/attendance', '/notes', '/events', '/profile'].includes(item.to)
      );
    }
    
    // Default student role
    return menuItems.filter(item => 
      !['/admin'].includes(item.to)
    );
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  // Get current section label from pathname
  const getCurrentLabel = () => {
    const matched = menuItems.find(item => item.to === location.pathname);
    if (matched) return matched.label;
    if (location.pathname.startsWith('/quizzes')) return 'Quizzes';
    if (location.pathname.startsWith('/library')) return 'Library';
    if (location.pathname.startsWith('/fees')) return 'Fees';
    if (location.pathname.startsWith('/complaints')) return 'Complaints';
    if (location.pathname.startsWith('/chat')) return 'Chat';
    return 'Dashboard';
  };

  // Human names first initial
  const getInitial = () => {
    if (profile?.name) return profile.name.charAt(0).toUpperCase();
    return 'D';
  };

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-800 font-sans">
      
      {/* 1. DESKTOP LEFT SIDEBAR */}
      <aside className="hidden md:flex md:w-64 lg:w-72 flex-col bg-[#0b1224] text-white shrink-0 shadow-xl border-r border-[#15203b]">
        
        {/* Sidebar Brand Header */}
        <div className="p-6 flex items-center gap-3 border-b border-[#141f3a]">
          <div className="h-10 w-10 rounded-xl bg-blue-600 flex items-center justify-center text-white shrink-0 shadow-lg shadow-blue-500/20">
            <GraduationCap size={22} className="stroke-[2.5]" />
          </div>
          <div>
            <h1 className="text-sm font-black tracking-wide leading-none select-none">SISTec</h1>
            <p className="text-[9px] font-bold text-slate-400 tracking-widest uppercase mt-1 leading-none">Digital Portal</p>
          </div>
        </div>

        {/* Sidebar Menu Items */}
        <nav className="flex-1 overflow-y-auto px-4 py-6 space-y-1.5 custom-scrollbar">
          {getFilteredMenuItems().map((item) => {
            const isActive = location.pathname === item.to || (item.to === '/' && location.pathname === '');
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "flex items-center gap-3.5 px-4 py-3 rounded-xl text-xs font-semibold tracking-wide transition-all duration-250 select-none",
                  isActive 
                    ? "bg-blue-600 text-white shadow-md shadow-blue-600/10" 
                    : "text-slate-400 hover:text-white hover:bg-[#14203b]"
                )}
              >
                <item.icon size={18} className={cn("stroke-[2]", isActive ? "text-white" : "text-slate-400")} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Bottom Section: Profile Box & Sign Out */}
        <div className="p-4 border-t border-[#141f3a] space-y-3 bg-[#0d162a]">
          {/* User profile detail block */}
          <div className="flex items-center gap-3 p-3 bg-[#131e35] rounded-2xl border border-[#1d2c4b]">
            <div className="h-10 w-10 rounded-xl bg-blue-700 font-black text-sm flex items-center justify-center text-white shrink-0 border border-blue-500/30">
              {getInitial()}
            </div>
            <div className="min-w-0 flex-1">
              <h4 className="text-xs font-bold truncate text-white">{profile?.name || 'Dipanshu Chaturvedi'}</h4>
              <span className="text-[9px] font-black tracking-wider text-slate-400 uppercase">{profile?.role || 'ADMIN'}</span>
            </div>
          </div>
          
          {/* Sign Out Button */}
          <button
            onClick={handleSignOut}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold hover:bg-[#1f2d4d] text-red-400 transition"
          >
            <LogOut size={16} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* 2. MAIN CONTENT AREA */}
      <div className="flex-1 flex flex-col min-w-0">
        
        {/* Header Top Bar */}
        <header className="sticky top-0 z-40 bg-white border-b border-slate-200/80 px-4 md:px-8 py-4 shrink-0 flex items-center justify-between">
          
          {/* Mobile menu trigger + Screen Title */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-2 text-slate-500 hover:bg-slate-100 rounded-xl transition"
            >
              <Menu size={20} />
            </button>
            <h2 className="text-lg md:text-xl font-bold tracking-tight text-slate-900 select-none">
              {getCurrentLabel()}
            </h2>
          </div>

          {/* Desktop Right Side Widgets */}
          <div className="flex items-center gap-4">
            
            {/* Live Sync Status indicator */}
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-teal-50 text-teal-800 border border-teal-100 rounded-full select-none">
              <CircleDot size={12} className="text-teal-600 animate-pulse fill-teal-600" />
              <span className="text-[10px] font-black tracking-wider uppercase">Live Sync</span>
            </div>

            {/* Search Glass icon */}
            <button className="p-2 text-slate-500 hover:bg-slate-100 rounded-xl transition shrink-0">
              <SearchIcon size={18} />
            </button>

            {/* Notification Bell Dropdown */}
            <div className="relative z-50 shrink-0 select-none" ref={notifDropdownRef}>
              <button 
                onClick={() => setNotifOpen(!notifOpen)}
                className="relative p-2 text-slate-500 hover:bg-slate-100 rounded-xl transition shrink-0 cursor-pointer focus:outline-none"
                aria-label="Notifications"
              >
                <Bell size={18} />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 h-2 w-2 bg-red-500 rounded-full ring-2 ring-white animate-pulse"></span>
                )}
              </button>

              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 15, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 mt-3 w-80 md:w-96 bg-white border border-slate-200/90 rounded-2xl shadow-2xl z-50 overflow-hidden flex flex-col"
                  >
                    {/* Header */}
                    <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                      <div>
                        <h4 className="text-[11px] font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                          <Bell size={12} className="text-blue-600" />
                          SISTec Bulletins ({unreadCount} new)
                        </h4>
                        <p className="text-[8px] text-slate-400 font-extrabold uppercase tracking-widest mt-0.5">
                          Portal Notification Center
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {unreadCount > 0 && (
                          <button
                            onClick={handleMarkAllRead}
                            className="text-[8px] font-extrabold text-blue-600 hover:text-blue-800 uppercase tracking-widest cursor-pointer hover:underline"
                          >
                            Mark All Read
                          </button>
                        )}
                        {notifications.length > 0 && (
                          <button
                            onClick={handleClearAll}
                            className="text-[8px] font-extrabold text-slate-500 hover:text-red-500 uppercase tracking-widest cursor-pointer hover:underline flex items-center gap-0.5"
                          >
                            <Trash2 size={10} />
                            Clear
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Messages Body Scroll */}
                    <div className="max-h-[340px] overflow-y-auto divide-y divide-slate-100 custom-scrollbar">
                      {notifications.length === 0 ? (
                        <div className="p-8 text-center text-slate-400 space-y-2 select-none">
                          <div className="h-12 w-12 rounded-full bg-slate-50 border border-slate-100/80 flex items-center justify-center mx-auto text-slate-350">
                            <BellOff size={18} />
                          </div>
                          <div>
                            <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">Perfect Serenity</p>
                            <p className="text-[9px] text-slate-400 mt-0.5">You have zero alert logs on this academic node cycle.</p>
                          </div>
                        </div>
                      ) : (
                        notifications.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => handleNotifClick(item)}
                            className={cn(
                              "w-full text-left p-4 hover:bg-slate-50/80 transition flex gap-3 relative cursor-pointer group focus:outline-none",
                              !item.read ? "bg-blue-50/25" : ""
                            )}
                          >
                            {/* Unread mark bullet */}
                            {!item.read && (
                              <span className="absolute left-2 top-1/2 -translate-y-1/2 h-1.5 w-1.5 bg-blue-600 rounded-full"></span>
                            )}

                            {/* Icon context */}
                            <div className="shrink-0 mt-0.5 pointer-events-none">
                              {item.type === 'attendance' && (
                                <div className="h-7 w-7 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
                                  <AlertTriangle size={14} />
                                </div>
                              )}
                              {item.type === 'notes' && (
                                <div className="h-7 w-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                                  <FileText size={14} />
                                </div>
                              )}
                              {item.type === 'event' && (
                                <div className="h-7 w-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                                  <Calendar size={14} />
                                </div>
                              )}
                              {item.type === 'notice' && (
                                <div className="h-7 w-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                                  <Megaphone size={14} />
                                </div>
                              )}
                              {item.type === 'system' && (
                                <div className="h-7 w-7 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center">
                                  <CircleDot size={14} />
                                </div>
                              )}
                            </div>

                            {/* Message details */}
                            <div className="flex-1 min-w-0 font-sans pointer-events-none">
                              <div className="flex items-center justify-between gap-1 leading-none">
                                <h5 className="font-extrabold text-[10px] text-slate-800 uppercase tracking-wide truncate">
                                  {item.title}
                                </h5>
                                <span className="text-[7px] text-slate-400 font-bold whitespace-nowrap shrink-0 flex items-center gap-1 font-mono">
                                  <Clock size={8} />
                                  {item.timestamp}
                                </span>
                              </div>
                              <p className="text-[9px] text-slate-500 leading-normal mt-0.5 whitespace-pre-wrap break-words">
                                {item.message}
                              </p>
                              {item.linkTo && (
                                <span className="text-[8px] text-blue-600 group-hover:underline font-extrabold uppercase tracking-widest inline-block mt-0.5">
                                  Action Link →
                                </span>
                              )}
                            </div>

                            {/* Dismiss button */}
                            <button
                              type="button"
                              onClick={(e) => handleDismissOne(item.id, e)}
                              className="text-slate-300 hover:text-slate-600 rounded-lg p-1 hover:bg-slate-100 self-start shrink-0 cursor-pointer transition opacity-0 group-hover:opacity-100 focus:outline-none"
                              title="Dismiss Alert"
                            >
                              <X size={10} />
                            </button>

                          </button>
                        ))
                      )}
                    </div>

                    {/* FCM Dashboard Control Compartment */}
                    <div className="p-3 bg-slate-50/90 border-t border-slate-100 space-y-2 select-none font-sans">
                      <div className="flex items-center justify-between border-b border-slate-200/60 pb-1.5">
                        <div className="flex flex-col">
                          <span className="text-[9px] font-black tracking-wider text-slate-800 uppercase flex items-center gap-1">
                            <CircleDot size={10} className="text-blue-600 fill-blue-600 animate-pulse" />
                            FCM Cloud Node
                          </span>
                          <span className="text-[7px] text-slate-400 font-mono tracking-widest uppercase font-black mt-0.5">
                            {fcmStatus}
                          </span>
                        </div>

                        {fcmPermission !== 'granted' ? (
                          <button
                            type="button"
                            onClick={handleRequestFcmPermission}
                            className="px-2 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-[8px] font-black uppercase tracking-widest cursor-pointer shadow-xs transition-all focus:outline-none"
                          >
                            Enable Alerts
                          </button>
                        ) : (
                          <div className="flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200 px-1.5 py-0.5 rounded-md text-[7px] font-black uppercase tracking-widest font-mono">
                            <span>● Push Live</span>
                          </div>
                        )}
                      </div>

                      {/* Display retrieved Client Token if available */}
                      {fcmToken && (
                        <div className="bg-slate-100 p-1.5 rounded-lg border border-slate-200/60">
                          <span className="text-[7px] text-slate-500 font-mono block select-all break-all overflow-hidden line-clamp-1">
                            Token: {fcmToken}
                          </span>
                        </div>
                      )}

                      {/* Simulation Categories Grid */}
                      <div className="space-y-1">
                        <span className="text-[8px] font-black uppercase tracking-widest text-slate-400 block pb-1">
                          Trigger FCM Core Bulletins
                        </span>
                        
                        <div className="grid grid-cols-3 gap-1">
                          <button
                            type="button"
                            onClick={() => handleSimulateAlert('deadline')}
                            className="bg-white hover:bg-rose-50 text-slate-705 hover:text-rose-700 border border-slate-200/80 hover:border-rose-200 px-1 py-1.5 rounded-lg text-[7.5px] font-black uppercase tracking-wider flex flex-col items-center gap-1 cursor-pointer transition-all focus:outline-none"
                            title="Simulate Real-Time Homework/Assignment alert"
                          >
                            <FileText size={10} />
                            <span>Deadlines</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleSimulateAlert('attendance')}
                            className="bg-white hover:bg-amber-50 text-slate-705 hover:text-amber-700 border border-slate-200/80 hover:border-amber-200 px-1 py-1.5 rounded-lg text-[7.5px] font-black uppercase tracking-wider flex flex-col items-center gap-1 cursor-pointer transition-all focus:outline-none"
                            title="Simulate Real-Time attendance progress alert"
                          >
                            <CalendarCheck size={10} />
                            <span>Attendance</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleSimulateAlert('event')}
                            className="bg-white hover:bg-blue-50 text-slate-705 hover:text-blue-700 border border-slate-200/80 hover:border-blue-200 px-1 py-1.5 rounded-lg text-[7.5px] font-black uppercase tracking-wider flex flex-col items-center gap-1 cursor-pointer transition-all focus:outline-none"
                            title="Simulate Real-Time campus activity alert"
                          >
                            <Calendar size={10} />
                            <span>Events</span>
                          </button>
                        </div>
                      </div>
                    </div>

                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* User Details Badge */}
            <div className="hidden md:flex items-center gap-3 border-l border-slate-250 pl-4">
              <div className="text-right">
                <p className="text-xs font-extrabold text-slate-800">{profile?.name || 'Dipanshu Chaturvedi'}</p>
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{profile?.role || 'ADMIN'}</p>
              </div>
              <div className="h-9 w-9 rounded-full bg-[#0b1224] font-black text-xs text-white flex items-center justify-center select-none shrink-0 border border-slate-200">
                {getInitial()}
              </div>
            </div>

          </div>
        </header>

        {/* Dynamic Nested Page Content Container */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8 pb-24 md:pb-8">
          <div className="mx-auto max-w-6xl w-full">
            <Outlet />
          </div>
        </main>
      </div>

      {/* 3. MOBILE DRAWER OVERLAY */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          {/* Backdrop gray clickout trigger */}
          <div 
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
          />
          
          {/* Custom sliding drawer menu panel */}
          <div className="relative flex w-full max-w-xs flex-col bg-[#0b1224] text-white p-6 shadow-2xl">
            <button 
              onClick={() => setMobileMenuOpen(false)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-xl bg-[#131e35] transition"
            >
              <X size={18} />
            </button>

            {/* Brand item */}
            <div className="flex items-center gap-3 mb-8">
              <div className="h-10 w-10 rounded-xl bg-blue-600 flex items-center justify-center text-white shrink-0">
                <GraduationCap size={22} />
              </div>
              <div>
                <h1 className="text-sm font-black tracking-wide leading-none">SISTec</h1>
                <p className="text-[9px] font-bold text-slate-400 tracking-wider uppercase mt-1 leading-none">Digital Portal</p>
              </div>
            </div>

            {/* Sidebar menu lists */}
            <nav className="flex-1 overflow-y-auto space-y-1">
              {getFilteredMenuItems().map((item) => {
                const isActive = location.pathname === item.to || (item.to === '/' && location.pathname === '');
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      "flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold transition-all",
                      isActive ? "bg-blue-600 text-white" : "text-slate-400 hover:text-white hover:bg-[#14203b]"
                    )}
                  >
                    <item.icon size={18} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            {/* Bottom Section */}
            <div className="mt-auto pt-6 border-t border-[#141f3a] space-y-4">
              <div className="flex items-center gap-3 p-3 bg-[#131e35] rounded-2xl">
                <div className="h-9 w-9 rounded-lg bg-blue-700 flex items-center justify-center text-white font-bold shrink-0">
                  {getInitial()}
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="text-xs font-bold truncate">{profile?.name || 'Dipanshu Chaturvedi'}</h4>
                  <span className="text-[9px] font-extrabold text-slate-400 uppercase">{profile?.role || 'ADMIN'}</span>
                </div>
              </div>
              <button
                onClick={handleSignOut}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-red-950/40 text-red-400 transition"
              >
                <LogOut size={16} />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* 4. MOBILE BOTTOM BAR NAVIGATION (Visible on screens < md) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-45 border-t border-slate-200 bg-white/90 pb-safe pt-2 backdrop-blur-lg flex items-center justify-around px-2 text-slate-500">
        {getFilteredMenuItems().slice(0, 5).map((item) => {
          const isActive = location.pathname === item.to || (item.to === '/' && location.pathname === '');
          return (
            <Link
              key={item.to}
              to={item.to}
              className={cn(
                "flex flex-col items-center gap-1 py-1 px-3 transition-all",
                isActive ? "text-blue-600" : "text-slate-400"
              )}
            >
              <item.icon size={18} />
              <span className="text-[8px] font-bold uppercase tracking-wider">{item.label.split(' ')[0]}</span>
            </Link>
          );
        })}
      </nav>

    </div>
  );
};

export default MainLayout;
