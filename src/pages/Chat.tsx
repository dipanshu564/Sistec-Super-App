import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { Send, MessageSquare, ShieldCheck, UserCheck, AlertCircle } from 'lucide-react';

interface ChatMessage {
  _id: string;
  sender_id: string;
  sender_name: string;
  sender_role: string;
  message: string;
  department: string;
  createdAt: string;
}

const Chat: React.FC = () => {
  const { profile } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);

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
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const bottomRef = useRef<HTMLDivElement>(null);

  const fetchMessages = async () => {
    try {
      const session = getSafeSession();
      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      if (session?.access_token) headers['Authorization'] = session.access_token;

      const res = await fetch('/api/chat', { headers });
      if (!res.ok) throw new Error('Could not pull departmental logs.');
      const data = await res.json();
      setMessages(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMessages();
    // Poll for chats every 5 seconds
    const interval = setInterval(fetchMessages, 5000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;

    const bodyText = text;
    setText('');

    try {
      const session = getSafeSession();
      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      if (session?.access_token) headers['Authorization'] = session.access_token;

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers,
        body: JSON.stringify({ message: bodyText })
      });

      if (!res.ok) throw new Error('Could not broadcast message.');
      fetchMessages();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const myId = profile?.id || 'mock-id';

  return (
    <div className="flex flex-col h-[calc(100vh-140px)] bg-slate-50 border border-slate-150 rounded-3xl overflow-hidden relative shadow-sm">
      
      {/* Header toolbar */}
      <section className="bg-white border-b border-slate-100 p-4 shrink-0 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <div className="h-9 w-9 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center">
            <MessageSquare size={18} />
          </div>
          <div>
            <h2 className="text-xs font-bold text-slate-800 uppercase tracking-widest">{profile?.department || 'CAMPUS'} CHAT</h2>
            <p className="text-[10px] text-slate-400 font-medium">Lively collaboration lounge for research and announcements</p>
          </div>
        </div>
        <span className="text-[8px] font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full uppercase tracking-wider animate-pulse flex items-center gap-1">
          🟢 ONLINE FEED
        </span>
      </section>

      {error && (
        <div className="bg-red-50 text-red-600 p-3 shrink-0 flex items-center gap-2 text-xs">
          <AlertCircle size={14} />
          {error}
        </div>
      )}

      {/* CHAT MESSAGES BODY ACCORDION */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {loading ? (
          <div className="text-center py-12 text-xs text-slate-400 font-sans">Connecting to department chat socket...</div>
        ) : messages.length === 0 ? (
          <div className="text-center py-16 text-slate-400 max-w-sm mx-auto">
            <MessageSquare size={36} className="mx-auto text-slate-350 mb-2" />
            <p className="text-xs font-bold text-slate-500">No announcements posted in {profile?.department} yet.</p>
            <p className="text-[10px] text-slate-400 mt-1">Be the first to salute your peers in the lobby!</p>
          </div>
        ) : (
          messages.map((m) => {
            const isMe = m.sender_id === myId || m.sender_name === profile?.name;
            const isFaculty = m.sender_role ? m.sender_role !== 'student' : false;

            return (
              <div 
                key={m._id}
                className={`flex flex-col max-w-[75%] sm:max-w-[50%] ${isMe ? 'ml-auto items-end' : 'mr-auto items-start'}`}
              >
                {/* Meta details bubble */}
                <div className="flex items-center gap-1.5 px-1.5 pb-1">
                  <span className="text-[8px] text-slate-400 font-bold uppercase tracking-wide">{m.sender_name}</span>
                  {isFaculty && (
                    <span className="text-[7px] font-bold text-red-600 bg-red-50 px-1 py-0.2 border border-red-100 rounded uppercase tracking-widest font-mono flex items-center gap-0.5">
                      <ShieldCheck size={8} /> FACULTY
                    </span>
                  )}
                  {m.sender_role === 'student' && !isMe && (
                    <span className="text-[7px] font-bold text-emerald-600 bg-emerald-50 px-1 py-0.2 border border-emerald-100 rounded uppercase tracking-widest font-mono">
                      CLASS
                    </span>
                  )}
                </div>

                {/* Text bubble */}
                <div 
                  className={`p-3 rounded-2xl text-[11px] leading-relaxed font-medium shadow-xs select-text ${
                    isMe 
                      ? 'bg-slate-900 text-white rounded-tr-none' 
                      : 'bg-white text-slate-700 border border-slate-150 rounded-tl-none'
                  }`}
                >
                  <p className="whitespace-pre-wrap">{m.message}</p>
                </div>

                {/* timestamp */}
                <span className="text-[7px] text-slate-400 font-mono mt-1 px-1">
                  {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* INPUT FORM FIELD */}
      <form 
        onSubmit={handleSend}
        className="bg-white border-t border-slate-100 p-3.5 shrink-0 flex items-center gap-3"
      >
        <input 
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={`Broadcast message to ${profile?.department || 'all peers'}...`}
          className="flex-1 rounded-xl border border-slate-150 bg-slate-50 py-3 px-4 text-xs font-semibold outline-none transition focus:border-emerald-500 focus:bg-white"
        />
        <button
          type="submit"
          className="h-10 w-10 shrink-0 bg-slate-900 border border-slate-750 text-white flex items-center justify-center rounded-xl hover:bg-slate-800 transition active:scale-95"
        >
          <Send size={15} />
        </button>
      </form>
    </div>
  );
};

export default Chat;
