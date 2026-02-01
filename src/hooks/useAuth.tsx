import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { isInvalidSessionError } from '@/lib/authErrors';

type UserRole = 'admin' | 'teacher' | 'student';

interface Profile {
  id: string;
  user_id: string;
  role: UserRole;
  is_active: boolean;
  full_name: string | null;
  class_id: string | null;
  group_number: number | null;
  is_open_mode: boolean;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  signIn: (email: string, password: string, expectedRole?: string) => Promise<{ error: Error | null }>;
  signUp: (email: string, password: string, fullName?: string) => Promise<{ error: Error | null; data?: { user: User | null } }>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ error: Error | null }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const navigate = useNavigate();

  const fetchProfile = async (userId: string): Promise<Profile | null> => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();

      if (error) {
        console.error('Error fetching profile:', error);
        return null;
      }

      // If profile exists, return it
      if (data) {
        return data as Profile;
      }

      // No profile found - try to create one via ensure-profile edge function
      console.log('No profile found, calling ensure-profile...');
      const { data: ensureData, error: ensureError } = await supabase.functions.invoke('ensure-profile');
      
      if (ensureError) {
        console.error('Error ensuring profile:', ensureError);
        // If token is invalid / user deleted, force logout + redirect to login.
        // Check both message and error name for FunctionsHttpError
        const errorMessage = ensureError.message || '';
        const isSessionError = isInvalidSessionError(errorMessage) || 
          ensureError.name === 'FunctionsHttpError';
        
        if (isSessionError) {
          toast.error('הסשן פג תוקף', {
            description: 'החשבון לא זמין (ייתכן שנמחק). יש להתחבר מחדש.',
          });
          try {
            await supabase.auth.signOut();
          } finally {
            navigate('/auth', { replace: true });
          }
        }
        return null;
      }

      if (ensureData?.profile) {
        console.log('Profile created/fetched via ensure-profile:', ensureData.profile);
        return ensureData.profile as Profile;
      }

      return null;
    } catch (error) {
      console.error('Error fetching profile:', error);
      return null;
    }
  };

  useEffect(() => {
    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);

        // Defer profile fetch with setTimeout to avoid deadlock
        if (session?.user) {
          setTimeout(() => {
            fetchProfile(session.user.id).then(setProfile);
          }, 0);
        } else {
          setProfile(null);
        }
      }
    );

    // THEN check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      
      if (session?.user) {
        fetchProfile(session.user.id).then((p) => {
          setProfile(p);
          setLoading(false);
        });
      } else {
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const signIn = async (email: string, password: string) => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        return { error };
      }

      // Check if user is active
      if (data.user) {
        const profileData = await fetchProfile(data.user.id);
        if (profileData && !profileData.is_active) {
          await supabase.auth.signOut();
          return { error: new Error('החשבון שלך אינו פעיל. פנה למנהל המערכת.') };
        }
        
        // Update profile state immediately to trigger redirect
        setProfile(profileData);
      }

      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  };

  const signUp = async (email: string, password: string, fullName?: string) => {
    try {
      const redirectUrl = `${window.location.origin}/`;
      
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: redirectUrl,
          data: {
            full_name: fullName || '',
          },
        },
      });

      if (error) {
        return { error };
      }

      return { error: null, data: { user: data.user } };
    } catch (error) {
      return { error: error as Error };
    }
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    setProfile(null);
  };

  const resetPassword = async (email: string) => {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      return { error };
    } catch (error) {
      return { error: error as Error };
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        loading,
        signIn,
        signUp,
        signOut,
        resetPassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
