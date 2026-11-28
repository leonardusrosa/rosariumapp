import { createContext, useContext, useEffect, useState } from 'react';
import { supabase, isSupabaseAvailable } from '@/lib/supabase';
import type { User } from '@supabase/supabase-js';
import { apiRequest, queryClient } from '@/lib/queryClient';

export interface RosaryUser {
  id: string;
  email: string;
  username?: string;
}

interface AuthContextType {
  user: RosaryUser | null;
  isLoading: boolean;
  login: (emailOrUsername: string, password: string) => Promise<void>;
  register: (email: string, password: string, username?: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function useAuthContext() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuthContext must be used within an AuthProvider');
  }
  return context;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<RosaryUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check if Supabase is available
    if (!isSupabaseAvailable() || !supabase) {
      console.log('Supabase not available - using guest mode');
      setUser(null);
      setLoading(false);
      return;
    }

    // Get initial session with error handling
    supabase.auth.getSession().then(({ data: { session }, error }) => {
      if (error) {
        console.warn('Session retrieval error:', error);
        setUser(null);
      } else {
        setUser(session?.user ? mapSupabaseUser(session.user) : null);
      }
      setLoading(false);
    }).catch((error) => {
      console.warn('Session initialization error:', error);
      setUser(null);
      setLoading(false);
    });

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ? mapSupabaseUser(session.user) : null);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const mapSupabaseUser = (supabaseUser: User): RosaryUser => ({
    id: supabaseUser.id,
    email: supabaseUser.email!,
    username: supabaseUser.user_metadata?.username || supabaseUser.email,
  });

  const login = async (emailOrUsername: string, password: string) => {
    if (!isSupabaseAvailable() || !supabase) {
      throw new Error('Authentication not available in guest mode');
    }

    if (emailOrUsername.includes('@')) {
      const { data, error } = await supabase.auth.signInWithPassword({email:emailOrUsername,password});
      if (error) throw error;
      if (data.user) await ensureProfile(data.user);
    } else {
      const response = await fetch('/api/auth/username-login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:emailOrUsername,password}),cache:'no-store'});
      if (!response.ok) throw new Error('Usuário ou senha inválidos.');
      const { error } = await supabase.auth.setSession(await response.json());
      if (error) throw error;
    }
  };

  async function ensureProfile(user: User, username?: string) {
    if (!user.email) return;
    const metadataName = user.user_metadata?.username;
    const name = username || (metadataName && metadataName !== user.email ? metadataName : user.email.split('@')[0]);
    try {
      await apiRequest('POST','/api/user-profiles',{userId:user.id,username:name,email:user.email,displayName:name});
    } catch { /* An existing profile or an offline session must not block login. */ }
  }

  const register = async (email: string, password: string, username?: string) => {
    if (!isSupabaseAvailable() || !supabase) {
      throw new Error('Registration not available in guest mode');
    }

    // First, register with Supabase
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          username: username || email,
        },
      },
    });
    
    if (error) throw error;
    
    if (data.user && data.session) await ensureProfile(data.user, username);
  };

  const logout = async () => {
    if (!isSupabaseAvailable() || !supabase) {
      // In guest mode, just clear any local state
      setUser(null);
      return;
    }

    try {
      // Simply attempt to sign out - Supabase will handle gracefully if no session exists
      const { error } = await supabase.auth.signOut();
      if (error && error.message !== 'No session found') {
        console.warn('Logout error:', error);
      }
    } catch (error) {
      // Silently handle logout errors to prevent UI crashes
      console.warn('Logout error:', error);
    } finally {
      // Remove private in-memory data from the previous account.
      queryClient.removeQueries({ predicate: q => String(q.queryKey[0]).startsWith("/api/") });
      setUser(null);
    }
  };

  const value = {
    user,
    isLoading: loading,
    login,
    register,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}