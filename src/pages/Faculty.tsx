import React from 'react';
import { motion } from 'motion/react';
import { User, Mail, Phone, MessageSquare } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Faculty: React.FC = () => {
  const { profile } = useAuth();
  
  const facultyList = [
    { name: 'Dr. Rajesh Kumar', role: 'HOD', email: 'rajesh.kumar@sistec.ac.in', phone: '+91 98260 XXXXX' },
    { name: 'Prof. Sunita Sharma', role: 'Associate Professor', email: 'sunita.sharma@sistec.ac.in', phone: '+91 98260 XXXXX' },
    { name: 'Mr. Amit Gupta', role: 'Assistant Professor', email: 'amit.gupta@sistec.ac.in', phone: '+91 98260 XXXXX' },
    { name: 'Ms. Priya Verma', role: 'Assistant Professor', email: 'priya.verma@sistec.ac.in', phone: '+91 98260 XXXXX' },
  ];

  return (
    <div className="space-y-6">
      <section>
        <h2 className="text-xl font-bold text-slate-900">Department Faculty</h2>
        <p className="text-xs text-slate-500">Connect with your teachers in {profile?.department}</p>
      </section>

      <div className="space-y-4">
        {facultyList.map((f, i) => (
          <motion.div
            key={f.email}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="rounded-3xl bg-white p-4 shadow-sm border border-slate-100"
          >
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400">
                <User size={24} />
              </div>
              <div className="flex-1">
                <h4 className="text-sm font-bold text-slate-900">{f.name}</h4>
                <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest">{f.role}</p>
              </div>
            </div>
            
            <div className="mt-4 grid grid-cols-3 gap-2">
              <button className="flex flex-col items-center gap-1 rounded-xl bg-slate-50 py-2 text-slate-500 hover:bg-emerald-50 hover:text-emerald-600 transition-colors">
                <Mail size={16} />
                <span className="text-[8px] font-bold uppercase">Email</span>
              </button>
              <button className="flex flex-col items-center gap-1 rounded-xl bg-slate-50 py-2 text-slate-500 hover:bg-emerald-50 hover:text-emerald-600 transition-colors">
                <Phone size={16} />
                <span className="text-[8px] font-bold uppercase">Call</span>
              </button>
              <button className="flex flex-col items-center gap-1 rounded-xl bg-slate-50 py-2 text-slate-500 hover:bg-emerald-50 hover:text-emerald-600 transition-colors">
                <MessageSquare size={16} />
                <span className="text-[8px] font-bold uppercase">Chat</span>
              </button>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

export default Faculty;
