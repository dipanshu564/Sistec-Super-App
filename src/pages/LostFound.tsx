import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Search, 
  MapPin, 
  Phone, 
  Plus, 
  AlertCircle,
  CheckCircle2,
  Clock,
  X
} from 'lucide-react';
import { cn } from '../lib/utils';

interface LostFoundItem {
  _id: string;
  item_name: string;
  description: string;
  location: string;
  status: 'lost' | 'found';
  contact: string;
  image_url?: string;
  createdAt?: string;
}

const LostFound: React.FC = () => {
  const { profile } = useAuth();
  const [items, setItems] = useState<LostFoundItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Form State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formName, setFormName] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formLocation, setFormLocation] = useState('');
  const [formStatus, setFormStatus] = useState<'lost' | 'found'>('lost');
  const [formContact, setFormContact] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchItems();
  }, []);

  const fetchItems = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.from('lost_found').select('*');
      if (error) throw error;
      setItems(data || []);
    } catch (err) {
      console.error('Error fetching lost/found items:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName || !formLocation || !formContact) {
      setFormError('Please enter item name, location found/lost, and contact details.');
      return;
    }

    setSubmitting(true);
    setFormError('');
    try {
      const { error } = await supabase.from('lost_found').insert([
        {
          item_name: formName,
          description: formDesc,
          location: formLocation,
          status: formStatus,
          contact: formContact,
        }
      ]);
      if (error) throw error;

      // Close and reset
      setIsModalOpen(false);
      setFormName('');
      setFormDesc('');
      setFormLocation('');
      setFormStatus('lost');
      setFormContact('');
      await fetchItems();
    } catch (err: any) {
      setFormError(err.message || 'Error occurred while saving report.');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredItems = items.filter(item => 
    item.item_name.toLowerCase().includes(search.toLowerCase()) ||
    item.location.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <section className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Lost & Found</h2>
          <p className="text-xs text-slate-500">Report or find missing items in MongoDB</p>
        </div>
        <button 
          onClick={() => {
            setFormContact(profile?.phone || '');
            setIsModalOpen(true);
          }}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg shadow-emerald-200 hover:bg-emerald-700 active:scale-95 transition-all"
        >
          <Plus size={20} />
        </button>
      </section>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
        <input
          type="text"
          placeholder="Search missing catalog..."
          className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm outline-none focus:border-emerald-500"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="text-center py-10">
          <p className="text-xs text-slate-400">Loading lost & found log entries...</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredItems.length === 0 ? (
            <div className="text-center py-12 rounded-2xl bg-slate-50 border border-dashed border-slate-200">
              <AlertCircle className="mx-auto h-8 w-8 text-slate-300" />
              <p className="mt-2 text-xs font-medium text-slate-400">No active reports found.</p>
            </div>
          ) : (
            filteredItems.map((item, i) => (
              <motion.div
                key={item._id || item.item_name}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className="rounded-2xl bg-white p-4 shadow-sm border border-slate-100 flex items-start gap-4"
              >
                <div className={cn(
                  "h-12 w-12 flex-shrink-0 rounded-xl flex items-center justify-center",
                  item.status === 'lost' ? "bg-red-50 text-red-500" : "bg-emerald-50 text-emerald-500"
                )}>
                  {item.status === 'lost' ? <AlertCircle size={24} /> : <CheckCircle2 size={24} />}
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className={cn(
                      "text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md",
                      item.status === 'lost' ? "bg-red-100 text-red-600" : "bg-emerald-100 text-emerald-600"
                    )}>
                      {item.status}
                    </span>
                    <div className="flex items-center gap-1 text-[8px] font-bold text-slate-400">
                      <Clock size={10} />
                      {item.createdAt ? new Date(item.createdAt).toLocaleDateString() : 'Recent'}
                    </div>
                  </div>
                  <h4 className="mt-1 text-sm font-bold text-slate-900">{item.item_name}</h4>
                  {item.description && (
                    <p className="text-[10px] text-slate-500 mt-1 leading-normal font-medium">{item.description}</p>
                  )}
                  <div className="mt-2 flex items-center gap-1 text-slate-500">
                    <MapPin size={12} className="text-slate-400" />
                    <span className="text-[10px] font-medium">{item.location}</span>
                  </div>
                </div>
                
                <a 
                  href={`tel:${item.contact}`} 
                  className="self-center h-9 w-9 rounded-full bg-slate-50 text-slate-400 flex items-center justify-center hover:bg-emerald-600 hover:text-white transition-all"
                >
                  <Phone size={16} />
                </a>
              </motion.div>
            ))
          )}
        </div>
      )}

      {/* Report Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-sm overflow-hidden rounded-3xl bg-white p-6 shadow-2xl space-y-4 text-left"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900">Report Missing/Found Item</h3>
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

              <form onSubmit={handleSubmit} className="space-y-3.5">
                <div className="space-y-0.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Item Name</label>
                  <input 
                    type="text" 
                    required
                    placeholder="e.g. Mechanical Drafter"
                    className="w-full rounded-xl border border-slate-200 bg-white p-3 text-xs outline-none focus:border-emerald-500"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                  />
                </div>

                <div className="space-y-0.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Item Details / Description</label>
                  <textarea 
                    rows={2}
                    placeholder="Provide unique identifiers or features..."
                    className="w-full rounded-xl border border-slate-200 bg-white p-3 text-xs outline-none focus:border-emerald-500 resize-none"
                    value={formDesc}
                    onChange={(e) => setFormDesc(e.target.value)}
                  />
                </div>

                <div className="space-y-0.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Last Tracked Location</label>
                  <input 
                    type="text" 
                    required
                    placeholder="e.g. Outside Auditorium"
                    className="w-full rounded-xl border border-slate-200 bg-white p-3 text-xs outline-none focus:border-emerald-500"
                    value={formLocation}
                    onChange={(e) => setFormLocation(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-0.5">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Status</label>
                    <select
                      className="w-full rounded-xl border border-slate-200 bg-white p-3 text-xs outline-none focus:border-emerald-500"
                      value={formStatus}
                      onChange={(e) => setFormStatus(e.target.value as 'lost' | 'found')}
                    >
                      <option value="lost">Lost</option>
                      <option value="found">Found</option>
                    </select>
                  </div>

                  <div className="space-y-0.5">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Contact Phone</label>
                    <input 
                      type="tel" 
                      required
                      placeholder="e.g. 9876543210"
                      className="w-full rounded-xl border border-slate-200 bg-white p-3 text-xs outline-none focus:border-emerald-500"
                      value={formContact}
                      onChange={(e) => setFormContact(e.target.value)}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-xl bg-emerald-600 py-3.5 text-xs font-bold text-white shadow-md shadow-emerald-100 hover:bg-emerald-700 active:scale-98 transition-all disabled:opacity-50"
                >
                  {submitting ? 'Submitting to database...' : 'Publish Entry'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default LostFound;
