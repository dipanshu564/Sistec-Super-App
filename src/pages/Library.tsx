import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { QRCodeSVG } from 'qrcode.react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BookOpen, 
  Search, 
  ArrowUpRight, 
  ArrowDownLeft, 
  Calendar, 
  BookMarked,
  Grid,
  CreditCard,
  Plus,
  AlertCircle
} from 'lucide-react';

interface Book {
  _id: string;
  title: string;
  author: string;
  category: string;
  isbn?: string;
  total_copies: number;
  available_copies: number;
  issues: {
    student_id: string;
    student_name: string;
    issue_date: string;
    due_date: string;
    status: 'borrowed' | 'returned';
  }[];
}

const Library: React.FC = () => {
  const { profile } = useAuth();
  const [books, setBooks] = useState<Book[]>([]);

  const getSafeSession = () => {
    try {
      const sessionRaw = localStorage.getItem('sistec_session');
      if (sessionRaw && sessionRaw !== 'undefined') {
        return JSON.parse(sessionRaw);
      }
    } catch (e) {
      console.error('Error parsing session:', e);
    }
    return null;
  };
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [error, setError] = useState<string | null>(null);

  // Form states (Teacher/Librarian adding new textbooks)
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newAuthor, setNewAuthor] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [newIsbn, setNewIsbn] = useState('');
  const [newCopies, setNewCopies] = useState(3);

  const fetchBooks = async () => {
    try {
      const response = await fetch('/api/books');
      if (!response.ok) throw new Error('Could not retrieve textbook catalog');
      const data = await response.json();
      setBooks(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBooks();
  }, []);

  const handleIssue = async (id: string) => {
    try {
      const session = getSafeSession();
      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      if (session?.access_token) headers['Authorization'] = session.access_token;

      const res = await fetch(`/api/books/${id}/issue`, {
        method: 'POST',
        headers
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Borrow action rejected by server.');

      alert(`Successfully borrowed book! Please return within 14 days.`);
      fetchBooks();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleReturn = async (id: string) => {
    try {
      const session = getSafeSession();
      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      if (session?.access_token) headers['Authorization'] = session.access_token;

      const res = await fetch(`/api/books/${id}/return`, {
        method: 'POST',
        headers
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Return request rejected.');

      alert(`Thank you for returning the book back to the department catalog!`);
      fetchBooks();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleCreateBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle || !newAuthor || !newCategory) {
      alert('Please fill out essential fields.');
      return;
    }

    try {
      const session = getSafeSession();
      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      if (session?.access_token) headers['Authorization'] = session.access_token;

      const res = await fetch('/api/books', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          title: newTitle,
          author: newAuthor,
          category: newCategory,
          isbn: newIsbn,
          total_copies: newCopies
        })
      });

      if (!res.ok) throw new Error('Could not add book to index.');

      setNewTitle('');
      setNewAuthor('');
      setNewCategory('');
      setNewIsbn('');
      setNewCopies(3);
      setShowAddForm(false);
      fetchBooks();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Find currently borrowed books
  const currentStudentId = profile?.id || 'mock-student-id-1';
  const borrowedBooks = books.filter(b => 
    b.issues?.some(i => (i.student_id === currentStudentId || i.student_name === profile?.name) && i.status === 'borrowed')
  );

  const categories = ['All', 'Computer Science', 'Mechanical Engineering', 'General Study'];

  // Filter books list
  const filteredBooks = books.filter(b => {
    const matchesSearch = b.title.toLowerCase().includes(search.toLowerCase()) || 
                          b.author.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || b.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-6 pb-12">
      {/* Upper Title banner */}
      <section className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-800">SISTec Virtual Library</h2>
          <p className="text-xs text-slate-500 font-medium">Borrow academic publications & textbook catalogs instantly</p>
        </div>
        {profile?.role !== 'student' && (
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="flex items-center gap-1 bg-emerald-600 px-4 py-2 rounded-xl text-xs font-bold text-white transition-all active:scale-95 shadow-sm"
          >
            {showAddForm ? 'View Catalog' : <><Plus size={16} /> Add Textbook</>}
          </button>
        )}
      </section>

      {error && (
        <div className="bg-red-50 text-red-600 p-3 rounded-xl border border-red-100 flex items-center gap-2 text-xs">
          <AlertCircle size={14} />
          {error}
        </div>
      )}

      {/* QR DIGITAL MEMBERSHIP CARD CARDS FOR STUDENTS */}
      {profile?.role === 'student' && (
        <section className="bg-gradient-to-br from-emerald-600 to-teal-800 rounded-3xl p-6 text-white shadow-xl flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="space-y-3 flex-1">
            <div className="flex items-center gap-2">
              <CreditCard size={20} className="opacity-70" />
              <span className="text-[10px] uppercase font-bold tracking-widest bg-white/15 px-2.5 py-1 rounded-full">
                SISTec Digital Card
              </span>
            </div>
            <div>
              <h3 className="text-lg font-black">{profile?.name}</h3>
              <p className="text-xs opacity-75 mt-0.5">{profile?.student_id || 'SISTEC-CAMPUS-2026'}</p>
              <p className="text-[10px] font-mono tracking-wide opacity-50 uppercase mt-2">
                Dept: {profile?.department}
              </p>
            </div>
            <p className="text-[9px] text-emerald-100 border-t border-white/10 pt-2 leading-tight">
              Present this code at any campus physical scanner to authenticate instant physical books pickup!
            </p>
          </div>
          <div className="bg-white p-3.5 rounded-2xl flex flex-col items-center justify-center shrink-0 border border-emerald-500/10 shadow-lg">
            <QRCodeSVG 
              value={`SISTEC-LIBRARY-${currentStudentId}`}
              size={90}
              bgColor={"#ffffff"}
              fgColor={"#0f172a"}
              level={"M"}
              includeMargin={false}
            />
            <p className="text-[8px] font-bold text-slate-500 font-mono tracking-widest mt-2 uppercase">
              SCAN_MEMBERSHIP
            </p>
          </div>
        </section>
      )}

      {/* BORROWED BOOKS SHELF SECTION */}
      {profile?.role === 'student' && borrowedBooks.length > 0 && (
        <section className="space-y-2">
          <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2 flex items-center gap-1.5">
            <BookMarked size={14} className="text-emerald-600" /> My Active Borrowed Books ({borrowedBooks.length})
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {borrowedBooks.map((book) => {
              const activeIssue = book.issues.find(i => (i.student_id === currentStudentId || i.student_name === profile?.name) && i.status === 'borrowed');
              return (
                <div 
                  key={book._id} 
                  className="bg-emerald-50/40 border border-emerald-100/70 p-4 rounded-3xl flex items-start justify-between gap-4"
                >
                  <div className="flex-1 space-y-1">
                    <h4 className="text-xs font-bold text-slate-800">{book.title}</h4>
                    <p className="text-[10px] text-slate-500 font-medium">by {book.author}</p>
                    <p className="text-[9px] text-emerald-700 font-semibold flex items-center gap-1 pt-1">
                      <Calendar size={12} /> Due date: {activeIssue?.due_date}
                    </p>
                  </div>
                  <button 
                    onClick={() => handleReturn(book._id)}
                    className="flex items-center gap-1 bg-white text-emerald-700 hover:bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200 text-[10px] font-bold transition active:scale-95 shadow-sm"
                  >
                    <ArrowDownLeft size={12} /> Return Book
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* TEXTBOOK PUBLISHER ADD FORM (TEACHER/HOD ONLY) */}
      <AnimatePresence>
        {showAddForm && (
          <motion.form 
            onSubmit={handleCreateBook}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-white border border-slate-150 p-6 rounded-3xl space-y-4 shadow-sm overflow-hidden"
          >
            <div className="border-b border-slate-50 pb-2">
              <h4 className="text-sm font-bold text-slate-800">Index New Textbook Manual</h4>
              <p className="text-[10px] text-slate-400">Register textbooks to the campus virtual index</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Book Title</label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. Modern Software Architecture Principles"
                  value={newTitle} 
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full text-xs font-medium p-3 border border-slate-200 rounded-xl bg-slate-50 outline-none focus:bg-white focus:border-emerald-600"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Primary Author</label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. Martin Fowler"
                  value={newAuthor} 
                  onChange={(e) => setNewAuthor(e.target.value)}
                  className="w-full text-xs font-medium p-3 border border-slate-200 rounded-xl bg-slate-50 outline-none focus:bg-white focus:border-emerald-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Category Category</label>
                <select 
                  value={newCategory} 
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="w-full text-xs font-medium p-3 border border-slate-200 rounded-xl bg-slate-50 outline-none focus:bg-white focus:border-emerald-600"
                >
                  <option value="">Select Category</option>
                  <option value="Computer Science">Computer Science</option>
                  <option value="Mechanical Engineering">Mechanical Engineering</option>
                  <option value="General Study">General Study</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">ISBN Number (Optional)</label>
                <input 
                  type="text" 
                  placeholder="e.g. 978-0262033848"
                  value={newIsbn} 
                  onChange={(e) => setNewIsbn(e.target.value)}
                  className="w-full text-xs font-medium p-3 border border-slate-200 rounded-xl bg-slate-50 outline-none focus:bg-white focus:border-emerald-600"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Inventory Copies</label>
                <input 
                  type="number" 
                  min={1}
                  required
                  value={newCopies} 
                  onChange={(e) => setNewCopies(parseInt(e.target.value) || 1)}
                  className="w-full text-xs font-medium p-3 border border-slate-200 rounded-xl bg-slate-50 outline-none focus:bg-white focus:border-emerald-600"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-50">
              <button 
                type="button" 
                onClick={() => setShowAddForm(false)}
                className="text-xs font-bold text-slate-400 hover:text-slate-600 px-4 py-2"
              >
                Cancel
              </button>
              <button 
                type="submit"
                className="bg-emerald-600 hover:bg-emerald-700 font-bold px-5 py-2 rounded-xl text-xs text-white transition shadow-sm"
              >
                Save Textbook
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* CATALOG SEARCH BAR */}
      <section className="bg-white border border-slate-100 p-4 rounded-3xl shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input 
            type="text" 
            placeholder="Search titles or authors..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-slate-150 bg-slate-50 py-2.5 pl-9 pr-4 text-xs font-medium outline-none transition focus:border-emerald-500 focus:bg-white"
          />
        </div>

        {/* Categories togglers */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-1 md:pb-0 scrollbar-none">
          {categories.map((cat) => {
            const isSel = selectedCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-full text-[10px] font-bold whitespace-nowrap transition ${
                  isSel ? 'bg-slate-900 text-white shadow-sm' : 'bg-slate-50 text-slate-450 hover:bg-slate-100'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </section>

      {/* TEXTBOOKS MAIN CATALOG GRID */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {loading ? (
          <div className="col-span-3 text-center py-12 text-xs text-slate-400">Querying textbook catalog directory...</div>
        ) : filteredBooks.length === 0 ? (
          <div className="col-span-3 text-center py-16 border border-dashed border-slate-200 rounded-3xl bg-slate-50/50">
            <BookOpen size={40} className="mx-auto text-slate-300 mb-2" />
            <p className="text-xs font-bold text-slate-500">No books found matching the filter.</p>
            <p className="text-[10px] text-slate-400 mt-1">Try tweaking your search term or category filters.</p>
          </div>
        ) : (
          filteredBooks.map((book) => {
            const copiesShort = book.available_copies === 0;
            const alreadyBorrowed = book.issues?.some(i => (i.student_id === currentStudentId || i.student_name === profile?.name) && i.status === 'borrowed');

            return (
              <div 
                key={book._id}
                className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2">
                  <span className="text-[8px] font-bold text-slate-400 uppercase tracking-wider font-mono">
                    {book.category}
                  </span>
                  <h3 className="text-xs font-bold text-slate-800 leading-snug line-clamp-2">{book.title}</h3>
                  <p className="text-[10px] text-slate-400 font-medium">{book.author}</p>
                </div>

                <div className="pt-3 border-t border-slate-50 flex items-center justify-between text-[10px]">
                  <div>
                    <span className={`font-black ${copiesShort ? 'text-red-500' : 'text-emerald-600'}`}>
                      {book.available_copies}
                    </span>
                    <span className="text-slate-400 font-bold"> / {book.total_copies} available</span>
                  </div>
                  {book.isbn && (
                    <span className="text-[8px] font-mono text-slate-350">ISBN: {book.isbn.slice(0,10)}..</span>
                  )}
                </div>

                {profile?.role === 'student' && (
                  <div className="mt-2">
                    {alreadyBorrowed ? (
                      <button 
                        onClick={() => handleReturn(book._id)}
                        className="w-full flex items-center justify-center gap-1 bg-emerald-50 text-emerald-700 font-bold py-2 rounded-xl text-[10px] transition hover:bg-emerald-100"
                      >
                        <ArrowDownLeft size={11} /> Return Back To Library
                      </button>
                    ) : (
                      <button 
                        onClick={() => handleIssue(book._id)}
                        disabled={copiesShort}
                        className="w-full flex items-center justify-center gap-1 bg-slate-900 hover:bg-slate-800 text-white font-bold py-2 rounded-xl text-[10px] transition disabled:opacity-40 disabled:hover:bg-slate-900"
                      >
                        <ArrowUpRight size={11} /> Borrow Edition
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </section>
    </div>
  );
};

export default Library;
