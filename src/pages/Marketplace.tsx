import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ShoppingBag, 
  Tag, 
  Phone, 
  Plus, 
  Search,
  X,
  Image as ImageIcon
} from 'lucide-react';

interface MarketItem {
  _id: string;
  item_name: string;
  description: string;
  price: number;
  seller_id: string;
  seller_name: string;
  image_url?: string;
  contact: string;
  createdAt?: string;
}

const Marketplace: React.FC = () => {
  const { profile } = useAuth();
  const [items, setItems] = useState<MarketItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Form State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formName, setFormName] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formPrice, setFormPrice] = useState('');
  const [formContact, setFormContact] = useState('');
  const [formImage, setFormImage] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchItems();
  }, []);

  const fetchItems = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.from('marketplace').select('*');
      if (error) throw error;
      setItems(data || []);
    } catch (err) {
      console.error('Error fetching marketplace listings:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName || !formPrice || !formContact) {
      setFormError('Please enter item name, price, and active contact number.');
      return;
    }

    setSubmitting(true);
    setFormError('');
    try {
      const priceNum = parseFloat(formPrice);
      if (isNaN(priceNum)) {
        throw new Error('Please enter a valid numeric price.');
      }

      const { error } = await supabase.from('marketplace').insert([
        {
          item_name: formName,
          description: formDesc,
          price: priceNum,
          contact: formContact,
          image_url: formImage || `https://picsum.photos/seed/${formName.substring(0, 3)}/200`,
        }
      ]);
      if (error) throw error;

      // Close and refresh
      setIsModalOpen(false);
      setFormName('');
      setFormDesc('');
      setFormPrice('');
      setFormContact('');
      setFormImage('');
      await fetchItems();
    } catch (err: any) {
      setFormError(err.message || 'Error occurred while publishing item.');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredItems = items.filter(item => 
    item.item_name.toLowerCase().includes(search.toLowerCase()) ||
    (item.description && item.description.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="space-y-6">
      <section className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Campus Market</h2>
          <p className="text-xs text-slate-500">Buy & sell items within SISTec, loaded from MongoDB</p>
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
          placeholder="Search items for sale..."
          className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm outline-none focus:border-emerald-500"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="text-center py-10">
          <p className="text-xs text-slate-400">Searching active campus merchandise...</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4">
          {filteredItems.length === 0 ? (
            <div className="col-span-2 text-center py-12 rounded-2xl bg-slate-50 border border-dashed border-slate-200">
              <ShoppingBag className="mx-auto h-8 w-8 text-slate-300" />
              <p className="mt-2 text-xs font-medium text-slate-400">No items available. Be the first to list!</p>
            </div>
          ) : (
            filteredItems.map((item, i) => (
              <motion.div
                key={item._id || item.item_name}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.05 }}
                className="group overflow-hidden rounded-[24px] bg-white shadow-xs border border-slate-150/70 hover:border-emerald-300 flex flex-col justify-between transition-all duration-200 hover:shadow-md"
              >
                <div>
                  <div className="aspect-square bg-slate-100 relative overflow-hidden">
                    <img 
                      src={item.image_url || `https://picsum.photos/seed/${item.item_name}/200`} 
                      alt={item.item_name} 
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" 
                      referrerPolicy="no-referrer" 
                      loading="lazy"
                    />
                    <div className="absolute top-3 right-3 rounded-xl bg-slate-900 border border-slate-800 text-white px-2.5 py-1 text-[11px] font-black shadow-sm font-mono">
                      ₹{item.price}
                    </div>
                  </div>
                  <div className="p-3.5 space-y-1">
                    <h4 className="text-xs font-black text-slate-800 uppercase tracking-tight line-clamp-1">{item.item_name}</h4>
                    {item.description && (
                      <p className="text-[10px] text-slate-500 line-clamp-2 mt-0.5 leading-normal font-medium font-sans">{item.description}</p>
                    )}
                  </div>
                </div>
                
                <div className="p-3 bg-slate-50/50 border-t border-slate-100 flex items-center justify-between">
                  <div className="flex flex-col min-w-0">
                    <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none">Seller</span>
                    <span className="text-[10px] font-extrabold text-slate-700 truncate max-w-[90px] mt-1 font-sans">
                      {item.seller_name || 'STUDENT'}
                    </span>
                  </div>
                  <a 
                    href={`tel:${item.contact}`} 
                    className="h-8 w-8 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center hover:bg-emerald-600 hover:text-white hover:border-emerald-600 transition-all cursor-pointer shadow-xs"
                    title={`Call ${item.seller_name || 'Seller'}`}
                  >
                    <Phone size={12} />
                  </a>
                </div>
              </motion.div>
            ))
          )}
        </div>
      )}

      {/* Sell Modal */}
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
                <h3 className="text-base font-bold text-slate-900">Sell Merchandise</h3>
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
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Item Name / Title</label>
                  <input 
                    type="text" 
                    required
                    placeholder="e.g. Lab Coat (S Size)"
                    className="w-full rounded-xl border border-slate-200 bg-white p-3 text-xs outline-none focus:border-emerald-500"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                  />
                </div>

                <div className="space-y-0.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Item Description</label>
                  <textarea 
                    rows={2}
                    placeholder="Briefly explain the condition and usage..."
                    className="w-full rounded-xl border border-slate-200 bg-white p-3 text-xs outline-none focus:border-emerald-500 resize-none"
                    value={formDesc}
                    onChange={(e) => setFormDesc(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-0.5">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Price (INR)</label>
                    <input 
                      type="number" 
                      required
                      placeholder="e.g. 250"
                      className="w-full rounded-xl border border-slate-200 bg-white p-3 text-xs outline-none focus:border-emerald-500"
                      value={formPrice}
                      onChange={(e) => setFormPrice(e.target.value)}
                    />
                  </div>

                  <div className="space-y-0.5">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Contact Number</label>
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

                <div className="space-y-0.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Image Link / URL (Optional)</label>
                  <input 
                    type="url" 
                    placeholder="https://images.unsplash.com/..."
                    className="w-full rounded-xl border border-slate-200 bg-white p-3 text-xs outline-none focus:border-emerald-500"
                    value={formImage}
                    onChange={(e) => setFormImage(e.target.value)}
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-xl bg-emerald-600 py-3.5 text-xs font-bold text-white shadow-md shadow-emerald-100 hover:bg-emerald-700 active:scale-98 transition-all disabled:opacity-50"
                >
                  {submitting ? 'Adding item to catalog...' : 'Add Marketplace Item'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Marketplace;
