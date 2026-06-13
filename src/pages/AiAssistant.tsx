import React, { useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sparkles, 
  Send, 
  Bot, 
  Compass, 
  Laptop, 
  BookMarked, 
  HelpCircle,
  AlertCircle 
} from 'lucide-react';

interface Msg {
  _id: string;
  sender: 'user' | 'ai';
  text: string;
  createdAt: string;
}

const AiAssistant: React.FC = () => {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [text, setText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Initial welcome message
    setMessages([
      {
        _id: 'welcome',
        sender: 'ai',
        text: `👋 Greetings! I am **SISTec AI Guide**, your dedicated on-campus companion. 

How can I assist your studies today? Feel free to ask about:
- 📊 **Smart QR Attendance** rules
- 💼 **Active Placement Matches** and company packaging eligibility
- 📝 **Department MCQ Quizzes**
- 📚 **Library Catalog Listings** and return pipelines`,
        createdAt: new Date().toISOString()
      }
    ]);
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleSendPrompt = async (userPrompt: string) => {
    if (!userPrompt.trim()) return;

    const userMsg: Msg = {
      _id: 'u-' + Math.random().toString(36).substr(2, 9),
      sender: 'user',
      text: userPrompt,
      createdAt: new Date().toISOString()
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsTyping(true);

    try {
      const response = await fetch('/api/gemini/chatbot', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ message: userPrompt })
      });

      if (!response.ok) throw new Error('Response rejected by campus proxy.');
      const data = await response.json();

      const aiMsg: Msg = {
        _id: 'ai-' + Math.random().toString(36).substr(2, 9),
        sender: 'ai',
        text: data.text || 'Could not parse response.',
        createdAt: new Date().toISOString()
      };

      setMessages((prev) => [...prev, aiMsg]);
    } catch (err: any) {
      const errorMsg: Msg = {
        _id: 'ai-err-' + Math.random().toString(36).substr(2, 9),
        sender: 'ai',
        text: `⚠️ **AI Proxy Notice**  
Could not build network connection with the Google GenAI server gateway.
Please make sure your \`GEMINI_API_KEY\` is configured in details!`,
        createdAt: new Date().toISOString()
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    const currentPrompt = text;
    setText('');
    handleSendPrompt(currentPrompt);
  };

  // Suggestion chips handler
  const suggestionChips = [
    { text: 'Compare active TCS vs Amazon packages', icon: <Compass size={13} /> },
    { text: 'List data structure quiz topics', icon: <Laptop size={13} /> },
    { text: 'Recommend reference algorithms textbooks', icon: <BookMarked size={13} /> },
    { text: 'Why was my QR attendance rejected?', icon: <HelpCircle size={13} /> }
  ];

  return (
    <div className="flex flex-col h-[calc(100vh-140px)] bg-white border border-slate-150 rounded-3xl overflow-hidden relative shadow-sm">
      
      {/* Header bar */}
      <section className="bg-slate-900 text-white p-4 shrink-0 flex items-center justify-between gap-4 shadow-md">
        <div className="flex items-center gap-2.5">
          <div className="h-10 w-10 bg-emerald-500 rounded-2xl flex items-center justify-center text-white shadow-md shadow-emerald-500/10">
            <Sparkles size={20} className="animate-pulse" />
          </div>
          <div>
            <h2 className="text-sm font-black tracking-wide">SISTEC AI ACADEMIC GUIDE</h2>
            <p className="text-[10px] text-emerald-300 font-bold uppercase tracking-wider font-mono">Server-Side Gemini Flash v3.5 Ready</p>
          </div>
        </div>
      </section>

      {/* CHAT DISPLAY */}
      <div className="flex-1 overflow-y-auto p-5 space-y-5 bg-slate-50/50">
        {messages.map((m) => {
          const isAi = m.sender === 'ai';
          return (
            <div 
              key={m._id}
              className={`flex gap-3 max-w-[85%] ${isAi ? 'mr-auto' : 'ml-auto flex-row-reverse'}`}
            >
              <div className={`h-8 w-8 rounded-xl flex items-center justify-center shrink-0 border shadow-xs ${
                isAi ? 'bg-slate-900 border-slate-800 text-white' : 'bg-emerald-600 border-emerald-500 text-white'
              }`}>
                {isAi ? <Bot size={15} /> : <span className="text-[10px] font-bold">ME</span>}
              </div>

              <div className="space-y-1">
                <div className={`p-4 rounded-3xl text-xs leading-relaxed font-semibold shadow-xs ${
                  isAi ? 'bg-white text-slate-700 border border-slate-150 rounded-tl-none markdown-body' : 'bg-slate-900 text-white rounded-tr-none'
                }`}>
                  {isAi ? (
                    <ReactMarkdown>{m.text}</ReactMarkdown>
                  ) : (
                    <p className="whitespace-pre-wrap">{m.text}</p>
                  )}
                </div>
                <p className={`text-[7px] font-mono text-slate-400 px-2 ${!isAi && 'text-right'}`}>
                  {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>
          );
        })}

        {/* Pulse Loader bubble */}
        {isTyping && (
          <div className="flex gap-3 max-w-[70%] mr-auto">
            <div className="h-8 w-8 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0 border">
              <Bot size={15} />
            </div>
            <div className="bg-white border rounded-3xl rounded-tl-none p-4 flex items-center gap-1.5 shadow-xs">
              <span className="h-2 w-2 bg-emerald-500 rounded-full animate-bounce duration-500 delay-100" />
              <span className="h-2 w-2 bg-emerald-500 rounded-full animate-bounce duration-500 delay-200" />
              <span className="h-2 w-2 bg-emerald-500 rounded-full animate-bounce duration-500 delay-300" />
            </div>
          </div>
        )}
        <div ref={scrollRef} />
      </div>

      {/* SUGGESTION CHIPS BOX (Only render on empty chats or before prompt inputs) */}
      {!isTyping && (
        <section className="bg-slate-50 px-4 py-2 shrink-0 border-t border-slate-100 flex items-center gap-2 overflow-x-auto scrollbar-none">
          {suggestionChips.map((chip, idx) => (
            <button
              key={idx}
              onClick={() => handleSendPrompt(chip.text)}
              className="flex items-center gap-1.5 bg-white hover:bg-slate-100 border border-slate-200 px-3 py-1.5 rounded-full text-[10px] font-black text-slate-600 transition tracking-wide whitespace-nowrap active:scale-95"
            >
              {chip.icon}
              {chip.text}
            </button>
          ))}
        </section>
      )}

      {/* FOOT PROMPT INPUT FORM */}
      <form 
        onSubmit={handleFormSubmit}
        className="bg-white border-t border-slate-100 p-3.5 shrink-0 flex items-center gap-3"
      >
        <input 
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Ask SISTec AI Guide about curriculum, placements, quizzes, libraries, fees..."
          className="flex-1 rounded-xl border border-slate-150 bg-slate-50 py-3.5 px-4 text-xs font-bold outline-none transition focus:border-emerald-500 focus:bg-white"
        />
        <button
          type="submit"
          className="h-11 w-11 shrink-0 bg-emerald-600 border border-emerald-500 text-white flex items-center justify-center rounded-xl hover:bg-emerald-700 transition shadow-md shadow-emerald-600/10 active:scale-95"
        >
          <Send size={16} />
        </button>
      </form>
    </div>
  );
};

export default AiAssistant;
