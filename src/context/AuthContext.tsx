import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase, Profile } from '../lib/supabase';
import { User } from '@supabase/supabase-js';

interface AuthContextType {
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  signOut: () => Promise<void>;
  updateProfile: (updates: Partial<Profile>) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check active sessions and sets the user
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchProfile(session.user.id);
      } else {
        setLoading(false);
      }
    });

    // Listen for changes on auth state (sign in, sign out, etc.)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        await fetchProfile(session.user.id);
      } else {
        setProfile(null);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchProfile = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (error) {
        if (error.code === 'PGRST204') {
          console.warn('Profile not found for user:', userId);
        } else if (error.message.includes('column')) {
          console.error('Database Schema Mismatch: The "profiles" table is missing columns. Please run the SQL schema in Supabase SQL Editor.');
        }
        throw error;
      }
      setProfile(data);
    } catch (error: any) {
      const isUnauthorized = error?.message?.includes('Unauthorized') || 
                             error?.message?.includes('unauthorized') || 
                             error?.message?.includes('Fetch failed');

      if (isUnauthorized) {
        console.warn('Session is unauthorized or stale (possibly due to database migration). Cleaning up credentials...');
        supabase.auth.signOut();
      } else {
        console.error('Error fetching profile:', error);
      }
    } finally {
      setLoading(false);
    }
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  const updateProfile = async (updates: Partial<Profile>) => {
    try {
      const { data } = await supabase.auth.getSession();
      const userId = data?.session?.user?.id;
      if (!userId) return false;

      const res = await fetch('/api/auth/profile/update', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': userId
        },
        body: JSON.stringify(updates)
      });

      if (!res.ok) {
        throw new Error('Failed to update profile via API.');
      }

      const responseData = await res.json();
      if (responseData.success) {
        // Update local memory state
        setProfile(prev => prev ? { ...prev, ...updates } : null);
        
        // Save in localStorage as well
        const localProfileRaw = localStorage.getItem('sistec_profile');
        if (localProfileRaw) {
          try {
            const localProfile = JSON.parse(localProfileRaw);
            localStorage.setItem('sistec_profile', JSON.stringify({ ...localProfile, ...updates }));
          } catch (e) {
            console.error('Error parsing local profile:', e);
          }
        }
        return true;
      }
      return false;
    } catch (err) {
      console.error('Error updating profile:', err);
      return false;
    }
  };

  return (
    <AuthContext.Provider value={{ user, profile, loading, signOut, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
