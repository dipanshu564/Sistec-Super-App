import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { 
  User, 
  Mail, 
  Building2, 
  Shield, 
  Phone, 
  LogOut, 
  Settings,
  ChevronRight,
  Camera,
  Award,
  CalendarCheck,
  Upload,
  Link,
  Check,
  Sparkles,
  AlertCircle,
  X,
  UserCheck
} from 'lucide-react';

interface AvatarPreset {
  url: string;
  label: string;
  role: 'student' | 'teacher' | 'hod' | 'admin' | 'any';
}

const PRESET_AVATARS: AvatarPreset[] = [
  // Students
  { url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200', label: 'Tech Enthusiast (F)', role: 'student' },
  { url: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=200', label: 'Innovator (M)', role: 'student' },
  { url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=200', label: 'Developer (F)', role: 'student' },
  { url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200', label: 'Builder (M)', role: 'student' },
  
  // Teachers
  { url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=200', label: 'Lecturer Rose (F)', role: 'teacher' },
  { url: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&q=80&w=200', label: 'Professor James (M)', role: 'teacher' },
  { url: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&q=80&w=200', label: 'Mentor Sarah (F)', role: 'teacher' },
  { url: 'https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?auto=format&fit=crop&q=80&w=200', label: 'Guide Mia (F)', role: 'teacher' },
  
  // HODs
  { url: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=200', label: 'Dean Miller (M)', role: 'hod' },
  { url: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=200', label: 'HOD Dr. Clara (F)', role: 'hod' },
  { url: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=200', label: 'HOD Dr. Arthur (M)', role: 'hod' },
  
  // Admins
  { url: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&q=80&w=200', label: 'Director Shaw (M)', role: 'admin' },
  { url: 'https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&q=80&w=200', label: 'Coordinator Amy (F)', role: 'admin' },
  { url: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&q=80&w=200', label: 'Regulator Diana (F)', role: 'admin' },
];

const Profile: React.FC = () => {
  const { profile, updateProfile, signOut } = useAuth();

  // Photo Changer State
  const [isChangerOpen, setIsChangerOpen] = useState(false);
  const [selectedUrl, setSelectedUrl] = useState(profile?.avatar_url || '');
  const [customWebUrl, setCustomWebUrl] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [activeTab, setActiveTab] = useState<'recommended' | 'all' | 'custom'>('recommended');

  const stats = [
    { label: 'Attendance', value: '75%', icon: CalendarCheck, color: 'text-emerald-600' },
    { label: 'Events', value: '4', icon: Award, color: 'text-blue-600' },
    { label: 'Placements', value: '2 Applied', icon: Shield, color: 'text-purple-600' },
  ];

  const currentUserRole = (profile?.role?.toLowerCase() || 'student') as 'student' | 'teacher' | 'hod' | 'admin';

  // Filters presets role-wise
  const recommendedPresets = PRESET_AVATARS.filter(
    preset => preset.role === currentUserRole
  );

  const handleOpenChanger = () => {
    setSelectedUrl(profile?.avatar_url || '');
    setCustomWebUrl('');
    setErrorMsg('');
    setIsChangerOpen(true);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 1.5 * 1024 * 1024) { // 1.5MB Limit for Base64 storage
        setErrorMsg("Selected image is too large (Limit: 1.5 MB).");
        return;
      }
      
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedUrl(reader.result as string);
        setErrorMsg("");
      };
      reader.onerror = () => {
        setErrorMsg("Failed to read the file. Try another image.");
      };
      reader.readAsDataURL(file);
    }
  };

  const handleApplyCustomUrl = () => {
    if (!customWebUrl.trim()) {
      setErrorMsg("Please enter a valid URL.");
      return;
    }
    if (!customWebUrl.startsWith('http://') && !customWebUrl.startsWith('https://') && !customWebUrl.startsWith('data:')) {
      setErrorMsg("URL must start with http://, https:// or a data uri.");
      return;
    }
    setSelectedUrl(customWebUrl.trim());
    setErrorMsg("");
  };

  const handleSaveChanges = async () => {
    if (!selectedUrl) {
      setErrorMsg("Please select a preset avatar, paste a web URL, or upload a file first.");
      return;
    }
    setIsSaving(true);
    setErrorMsg("");
    try {
      const ok = await updateProfile({ avatar_url: selectedUrl });
      if (ok) {
        setSaveSuccess(true);
        setTimeout(() => {
          setSaveSuccess(false);
          setIsChangerOpen(false);
        }, 1200);
      } else {
        setErrorMsg("Failed to update profile photo on the secure node. Try again.");
      }
    } catch (err: any) {
      setErrorMsg(err.message || "An unexpected error occurred.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="flex flex-col items-center py-4">
        <div className="relative">
          <div 
            onClick={handleOpenChanger}
            className="group cursor-pointer block relative focus:outline-none"
          >
            <div className="h-28 w-28 rounded-full bg-emerald-50 border-4 border-white shadow-xl flex items-center justify-center overflow-hidden transition-all group-hover:scale-[1.03] duration-300">
              {profile?.avatar_url ? (
                <img src={profile.avatar_url} alt={profile.name} className="h-full w-full object-cover" />
              ) : (
                <User size={52} className="text-emerald-650" />
              )}
              {/* Overlap Tint effect */}
              <div className="absolute inset-0 bg-slate-900/10 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-full">
                <span className="text-[10px] font-black uppercase text-white tracking-widest bg-slate-900/60 py-1.5 px-3 rounded-full backdrop-blur-xs">Change</span>
              </div>
            </div>
            <button 
              type="button" 
              onClick={(e) => { e.stopPropagation(); handleOpenChanger(); }} 
              className="absolute bottom-1 right-1 h-9 w-9 rounded-full bg-emerald-600 text-white border-2 border-white flex items-center justify-center shadow-lg hover:bg-emerald-700 transition cursor-pointer"
            >
              <Camera size={18} />
            </button>
          </div>
        </div>
        <h2 className="mt-4 text-xl font-bold text-slate-900 flex items-center gap-1.5">
          {profile?.name}
          <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" title="Secure Core Profile Synced"></span>
        </h2>
        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-0.5">{profile?.role} • {profile?.department}</p>
      </section>

      <section className="grid grid-cols-3 gap-3">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-2xl bg-white p-3 text-center shadow-sm border border-slate-100">
            <stat.icon size={20} className={cn("mx-auto mb-1", stat.color)} />
            <p className="text-lg font-black text-slate-900 leading-tight">{stat.value}</p>
            <p className="text-[8px] font-bold text-slate-400 uppercase tracking-wider">{stat.label}</p>
          </div>
        ))}
      </section>

      <section className="space-y-2">
        <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Account Information</h3>
        <div className="rounded-3xl bg-white shadow-sm border border-slate-100 overflow-hidden">
          <div className="flex items-center gap-4 p-4 border-b border-slate-50">
            <Mail size={18} className="text-slate-400" />
            <div className="flex-1">
              <p className="text-[8px] font-bold text-slate-400 uppercase">Email Address</p>
              <p className="text-sm font-medium text-slate-900">{profile?.email}</p>
            </div>
          </div>
          <div className="flex items-center gap-4 p-4 border-b border-slate-50">
            <Building2 size={18} className="text-slate-400" />
            <div className="flex-1">
              <p className="text-[8px] font-bold text-slate-400 uppercase">Department</p>
              <p className="text-sm font-medium text-slate-900">{profile?.department}</p>
            </div>
          </div>
          <div className="flex items-center gap-4 p-4">
            <Phone size={18} className="text-slate-400" />
            <div className="flex-1">
              <p className="text-[8px] font-bold text-slate-400 uppercase">Phone Number</p>
              <p className="text-sm font-medium text-slate-900">{profile?.phone || 'Not provided'}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-2">
        <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Settings & Security</h3>
        <div className="rounded-3xl bg-white shadow-sm border border-slate-100 overflow-hidden">
          <button className="flex w-full items-center justify-between p-4 border-b border-slate-50 hover:bg-slate-50 transition-colors">
            <div className="flex items-center gap-4">
              <Settings size={18} className="text-slate-400" />
              <span className="text-sm font-medium text-slate-900">App Settings</span>
            </div>
            <ChevronRight size={18} className="text-slate-300" />
          </button>
          <button 
            onClick={() => signOut()}
            className="flex w-full items-center justify-between p-4 text-red-600 hover:bg-red-50 transition-colors"
          >
            <div className="flex items-center gap-4">
              <LogOut size={18} />
              <span className="text-sm font-bold">Sign Out</span>
            </div>
          </button>
        </div>
      </section>

      {/* PHOTO CHANGER MODAL - PERSISTENT & ROLE-WISE COVERS EVERYONE */}
      <AnimatePresence>
        {isChangerOpen && (
          <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4">
            {/* Backdrop with Blur */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !isSaving && setIsChangerOpen(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs"
            />

            {/* Modal Body */}
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-150 overflow-hidden text-left flex flex-col max-h-[85vh]"
            >
              {/* Header */}
              <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                <div>
                  <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="text-emerald-500 fill-emerald-100" size={14} />
                    Customize Profile Photo
                  </h3>
                  <p className="text-[10px] text-slate-400 uppercase tracking-widest font-bold mt-0.5">
                    Role Priority: {profile?.role} Check-in Mode
                  </p>
                </div>
                <button 
                  onClick={() => !isSaving && setIsChangerOpen(false)}
                  disabled={isSaving}
                  className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-400 hover:text-slate-700 transition cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Content Body */}
              <div className="p-6 overflow-y-auto space-y-6 flex-1">
                
                {/* Active Selection / Live Preview Segment */}
                <div className="bg-slate-50 rounded-2xl p-4 border border-slate-150/80 flex items-center gap-4">
                  <div className="relative shrink-0">
                    <div className="h-16 w-16 rounded-full bg-emerald-100 border-2 border-white shadow-md overflow-hidden flex items-center justify-center">
                      {selectedUrl ? (
                        <img src={selectedUrl} alt="Selected Avatar" className="h-full w-full object-cover" />
                      ) : (
                        <User size={32} className="text-emerald-600" />
                      )}
                    </div>
                    <div className="absolute -bottom-1 -right-1 bg-emerald-500 text-white rounded-full p-1 border-2 border-white">
                      <UserCheck size={10} />
                    </div>
                  </div>
                  <div className="flex-1">
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-wider leading-none">Live Active Preview</p>
                    <h4 className="text-xs font-extrabold text-slate-850 mt-1 uppercase">
                      Ready to Sync Profile
                    </h4>
                    <p className="text-[9px] text-slate-400 mt-0.5">
                      Your avatar will appear across all Attendance Reports, Ledger statements, and Class rosters.
                    </p>
                  </div>
                </div>

                {/* Sub-tabs Selection */}
                <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
                  <button
                    type="button"
                    onClick={() => { setActiveTab('recommended'); setErrorMsg(''); }}
                    className={cn(
                      "px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider cursor-pointer transition-colors",
                      activeTab === 'recommended' 
                        ? "bg-slate-900 text-white" 
                        : "bg-slate-50 text-slate-500 hover:bg-slate-100"
                    )}
                  >
                    Recommended
                  </button>
                  <button
                    type="button"
                    onClick={() => { setActiveTab('all'); setErrorMsg(''); }}
                    className={cn(
                      "px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider cursor-pointer transition-colors",
                      activeTab === 'all' 
                        ? "bg-slate-900 text-white" 
                        : "bg-slate-50 text-slate-500 hover:bg-slate-100"
                    )}
                  >
                    All Avatars
                  </button>
                  <button
                    type="button"
                    onClick={() => { setActiveTab('custom'); setErrorMsg(''); }}
                    className={cn(
                      "px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider cursor-pointer transition-colors",
                      activeTab === 'custom' 
                        ? "bg-slate-900 text-white" 
                        : "bg-slate-50 text-slate-500 hover:bg-slate-100"
                    )}
                  >
                    Custom Upload / Link
                  </button>
                </div>

                {/* Tab content logic */}
                {activeTab === 'recommended' && (
                  <div className="space-y-3">
                    <p className="text-[9px] text-slate-400 font-extrabold uppercase tracking-widest leading-none">
                      Selected for you as a SISTec {profile?.role}
                    </p>
                    <div className="grid grid-cols-4 gap-2">
                      {recommendedPresets.map((preset, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => { setSelectedUrl(preset.url); setErrorMsg(''); }}
                          className={cn(
                            "relative aspect-square rounded-2xl border-2 overflow-hidden transition-all duration-300 transform hover:scale-[1.04] p-0 cursor-pointer focus:outline-none",
                            selectedUrl === preset.url 
                              ? "border-emerald-500 ring-2 ring-emerald-500/20" 
                              : "border-slate-200/80 hover:border-slate-300"
                          )}
                        >
                          <img src={preset.url} alt={preset.label} className="h-full w-full object-cover" />
                          {selectedUrl === preset.url && (
                            <div className="absolute inset-x-0 bottom-0 bg-emerald-500/90 text-white py-0.5 text-center text-[7px] font-black uppercase tracking-widest leading-none">
                              Active
                            </div>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {activeTab === 'all' && (
                  <div className="space-y-3">
                    <p className="text-[9px] text-slate-400 font-extrabold uppercase tracking-widest leading-none">
                      All Academic Presets (Dean, Faculty, Students & Admins)
                    </p>
                    <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 max-h-48 overflow-y-auto pr-1">
                      {PRESET_AVATARS.map((preset, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => { setSelectedUrl(preset.url); setErrorMsg(''); }}
                          className={cn(
                            "relative aspect-square rounded-2xl border-2 overflow-hidden transition-all duration-300 transform hover:scale-[1.04] p-0 cursor-pointer focus:outline-none",
                            selectedUrl === preset.url 
                              ? "border-emerald-500 ring-2 ring-emerald-500/20" 
                              : "border-slate-200/80 hover:border-slate-300"
                          )}
                        >
                          <img src={preset.url} alt={preset.label} className="h-full w-full object-cover" />
                          <div className="absolute inset-x-0 bottom-0 bg-slate-900/60 text-white py-0.5 text-center text-[6px] font-black uppercase tracking-widest leading-none">
                            {preset.role}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {activeTab === 'custom' && (
                  <div className="space-y-4">
                    {/* File Upload drag space */}
                    <div className="space-y-2">
                      <p className="text-[9px] text-slate-400 font-extrabold uppercase tracking-widest leading-none">
                        Upload Image File From Device
                      </p>
                      <div className="border-2 border-dashed border-slate-200 rounded-2xl p-4 text-center hover:bg-slate-50/60 hover:border-slate-300 transition-colors relative cursor-pointer group">
                        <input 
                          type="file" 
                          accept="image/*"
                          onChange={handleFileChange}
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        />
                        <Upload size={20} className="mx-auto text-slate-400 group-hover:text-slate-600 mb-1.5 transition-colors" />
                        <span className="text-[10px] font-extrabold text-slate-700 block uppercase tracking-wider">Drag & Drop Image or Click</span>
                        <span className="text-[8px] text-slate-400 block mt-0.5">Supports PNG, JPG up to 1.5 MB</span>
                      </div>
                    </div>

                    <div className="relative flex items-center justify-center my-3">
                      <div className="absolute inset-x-0 h-px bg-slate-100" />
                      <span className="relative bg-white px-3 text-[8px] font-black text-slate-400 uppercase tracking-widest">OR</span>
                    </div>

                    {/* Web URL Entry */}
                    <div className="space-y-2">
                      <p className="text-[9px] text-slate-400 font-extrabold uppercase tracking-widest leading-none">
                        Paste Public Online Image Link
                      </p>
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <Link size={12} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                          <input 
                            type="url"
                            placeholder="https://example.com/avatar.png"
                            value={customWebUrl}
                            onChange={(e) => setCustomWebUrl(e.target.value)}
                            className="w-full text-[10px] pl-8 pr-3 py-2 border border-slate-200 rounded-xl font-mono focus:outline-none focus:border-emerald-500"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={handleApplyCustomUrl}
                          className="px-3.5 bg-slate-900 text-white rounded-xl text-[9px] font-black uppercase tracking-wider hover:bg-slate-800 transition cursor-pointer"
                        >
                          Apply
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Error Banner */}
                {errorMsg && (
                  <div className="bg-rose-50 border border-rose-150 rounded-2xl p-3.5 flex items-start gap-2 text-rose-700">
                    <AlertCircle size={14} className="shrink-0 mt-0.5" />
                    <p className="text-[10px] font-semibold leading-normal">{errorMsg}</p>
                  </div>
                )}

                {/* Success Banner */}
                {saveSuccess && (
                  <div className="bg-emerald-50 border border-emerald-150 rounded-2xl p-3.5 flex items-start gap-2 text-emerald-800">
                    <Check size={14} className="shrink-0 mt-0.5" />
                    <p className="text-[10px] font-black uppercase tracking-wider leading-normal">
                      Profile picture change synced successfully!
                    </p>
                  </div>
                )}

              </div>

              {/* Action Buttons Footer */}
              <div className="p-5 border-t border-slate-100 flex items-center justify-end gap-3 bg-slate-50">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => setIsChangerOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-[10px] font-black uppercase tracking-wider transition cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveChanges}
                  disabled={isSaving || saveSuccess}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[10px] font-black uppercase tracking-wider shadow-lg shadow-emerald-600/15 transition flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {isSaving ? (
                    <span className="flex items-center gap-1">
                      <span className="h-1.5 w-1.5 rounded-full bg-white animate-bounce"></span>
                      <span className="h-1.5 w-1.5 rounded-full bg-white animate-bounce [animation-delay:0.2s]"></span>
                      Saving...
                    </span>
                  ) : (
                    <>
                      <Check size={11} />
                      Sync Photo
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Profile;
