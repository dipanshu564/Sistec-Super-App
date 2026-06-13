import React from 'react';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';
import { Bell, Calendar, Info, AlertTriangle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Notices: React.FC = () => {
  const { profile } = useAuth();

  const notices = [
    { id: '1', title: 'Mid-Semester Exam Schedule', type: 'important', date: 'Mar 12, 2024', icon: AlertTriangle, color: 'text-red-500', bg: 'bg-red-50' },
    { id: '2', title: 'Hackathon Registration Open', type: 'event', date: 'Mar 10, 2024', icon: Calendar, color: 'text-blue-500', bg: 'bg-blue-50' },
    { id: '3', title: 'New Library Timings', type: 'info', date: 'Mar 08, 2024', icon: Info, color: 'text-emerald-500', bg: 'bg-emerald-50' },
  ];

  return (
    <div className="space-y-6">
      <section>
        <h2 className="text-xl font-bold text-slate-900">Notices & Updates</h2>
        <p className="text-xs text-slate-500">Stay informed with latest campus news</p>
      </section>

      <div className="space-y-4">
        {notices.map((notice, i) => (
          <motion.div
            key={notice.id}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.1 }}
            className="flex gap-4 rounded-3xl bg-white p-4 shadow-sm border border-slate-100"
          >
            <div className={cn("flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl", notice.bg, notice.color)}>
              <notice.icon size={24} />
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <span className={cn("text-[8px] font-black uppercase tracking-widest", notice.color)}>
                  {notice.type}
                </span>
                <span className="text-[8px] font-bold text-slate-400">{notice.date}</span>
              </div>
              <h4 className="mt-1 text-sm font-bold text-slate-900">{notice.title}</h4>
              <button className="mt-2 text-[10px] font-bold text-emerald-600 uppercase tracking-widest">Read More</button>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

export default Notices;
