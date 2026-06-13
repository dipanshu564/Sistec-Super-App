import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { motion } from 'motion/react';
import { 
  Users, 
  Calendar, 
  FileText, 
  Bell, 
  BookOpen,
  ChevronRight,
  UserCheck,
  ClipboardList,
  Sparkles,
  Award,
  BookMarked,
  Receipt,
  Inbox,
  MessageSquare
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { cn } from '../lib/utils';

const Department: React.FC = () => {
  const { profile } = useAuth();
  const navigate = useNavigate();

  const modules = [
    { title: 'Attendance', icon: UserCheck, color: 'bg-emerald-500', path: '/attendance', desc: 'Mark or view attendance' },
    { title: 'Notes', icon: FileText, color: 'bg-blue-500', path: '/notes', desc: 'Study materials & resources' },
    { title: 'Academic Quizzes', icon: Award, color: 'bg-yellow-500', path: '/quizzes', desc: 'Continuous assessment MCQ Challenges' },
    { title: 'Virtual Library', icon: BookMarked, color: 'bg-teal-500', path: '/library', desc: 'Search, borrow, and return textbook editions' },
    { title: 'Fees Statement', icon: Receipt, color: 'bg-rose-500', path: '/fees', desc: 'View financial balance dues & mock-pay credits' },
    { title: 'Lobby Chat', icon: MessageSquare, color: 'bg-purple-500', path: '/chat', desc: 'Instant Department collaboration logs' },
    { title: 'Grievance Suggestion Box', icon: Inbox, color: 'bg-amber-500', path: '/complaints', desc: 'Lodge admin feedback privately or anonymously' },
    { title: 'SISTec AI Guide', icon: Sparkles, color: 'bg-indigo-600', path: '/ai-assistant', desc: 'Conversational Gemini Academic Chatbot' },
    { title: 'Events', icon: Calendar, color: 'bg-purple-400', path: '/events', desc: 'Departmental activities' },
    { title: 'Faculty List', icon: Users, color: 'bg-orange-500', path: '/faculty', desc: 'List of department faculty' },
    { title: 'Notices', icon: Bell, color: 'bg-red-500', path: '/notices', desc: 'Important announcements' },
    { title: 'Curriculum', icon: BookOpen, color: 'bg-indigo-400', path: '/curriculum', desc: 'Syllabus & course plan' },
  ];

  return (
    <div className="space-y-6">
      <section>
        <h2 className="text-xl font-bold text-slate-900">{profile?.department}</h2>
        <p className="text-xs text-slate-500">Academic Management Hub</p>
      </section>

      <div className="grid grid-cols-1 gap-4">
        {modules.map((module, i) => (
          <motion.button
            key={module.title}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.05 }}
            onClick={() => navigate(module.path)}
            className="flex items-center gap-4 rounded-3xl bg-white p-4 shadow-sm border border-slate-100 text-left hover:border-emerald-200 transition-all active:scale-[0.98]"
          >
            <div className={cn("flex h-12 w-12 items-center justify-center rounded-2xl text-white shadow-lg", module.color)}>
              <module.icon size={24} />
            </div>
            <div className="flex-1">
              <h4 className="text-sm font-bold text-slate-900">{module.title}</h4>
              <p className="text-[10px] text-slate-500 font-medium">{module.desc}</p>
            </div>
            <ChevronRight size={20} className="text-slate-300" />
          </motion.button>
        ))}
      </div>

      <section className="rounded-3xl bg-emerald-600 p-6 text-white shadow-xl shadow-emerald-200">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold uppercase tracking-widest">HOD's Message</h3>
          <ClipboardList size={20} className="opacity-50" />
        </div>
        <p className="text-xs leading-relaxed opacity-90 italic">
          "Welcome to the {profile?.department} department. We are committed to excellence in education and innovation. Stay updated with your attendance and upcoming hackathons."
        </p>
        <div className="mt-4 flex items-center gap-3">
          <div className="h-8 w-8 rounded-full bg-white/20 border border-white/30"></div>
          <div>
            <p className="text-[10px] font-bold">Dr. Rajesh Kumar</p>
            <p className="text-[8px] opacity-70">Head of Department</p>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Department;
