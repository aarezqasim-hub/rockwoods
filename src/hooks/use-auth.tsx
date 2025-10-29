import { createContext, useContext, useEffect, useState, ReactNode, useRef } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/src/integrations/supabase/client';
import { api } from '@/src/lib/api';
import type { Profile, UserRole } from '@/src/types/database';

interface AuthContextType {
  user: User | null;
  profile: Profile | null;
  session: Session | null;
  loading: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const profileFetchInProgress = useRef(false);
  const currentUserId = useRef<string | null>(null);

  // Helper function to check for existing session in storage
  const checkExistingSession = async (): Promise<{ session: Session | null; user: User | null }> => {
    try {

      const { data: { session }, error } = await supabase.auth.getSession();
      if (error) {
        console.error('Error checking existing session:', error);
        return { session: null, user: null };
      }

      return { session, user: session?.user ?? null };
    } catch (error) {
      console.error('Error checking existing session:', error);
      return { session: null, user: null };
    }
  };

  // Helper function to fetch or create profile with caching (background operation)
  const fetchOrCreateProfile = async (userId: string, currentUser: User): Promise<void> => {
    // Skip if already fetching or already have profile for this user
    if (profileFetchInProgress.current ||
        (currentUserId.current === userId && profile)) {

      return;
    }


    profileFetchInProgress.current = true;
    currentUserId.current = userId;

    try {
      // First try to fetch existing profile

      const profileData = await api.profiles.findByUserId(userId);

      if (profileData) {
        setProfile(profileData);
      }
    } catch (error) {
      // Only create profile if fetch failed due to not found
      if (!currentUser) {
        console.warn('No user data available for profile creation');
        setProfile(null);
        return;
      }

      const firstName = currentUser.user_metadata?.first_name ||
                       currentUser.email?.split('@')[0] || 'User';
      const lastName = currentUser.user_metadata?.last_name || '';

      try {
        // Create new profile using self-registration endpoint
        const newProfile = await api.profiles.register({
          user_id: userId,
          first_name: firstName,
          last_name: lastName,
          role: 'STUDENT' as UserRole
        });
        if (newProfile) {
          setProfile(newProfile);
        }
      } catch (createError) {
        console.error('Failed to create profile:', createError);
        setProfile(null);
      }
    } finally {
      profileFetchInProgress.current = false;
    }
  };

  useEffect(() => {
    let isMounted = true;

    // Set up auth state listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (!isMounted) return;

        try {
          // Immediately set session and user state
          setSession(session);
          setUser(session?.user ?? null);

          if (session?.user) {
            // Set loading to false immediately after user data is available
            setLoading(false);
            // Fetch or create profile in background without blocking UI
            fetchOrCreateProfile(session.user.id, session.user).catch(error => {
              console.error('Error fetching profile in background:', error);
            });
          } else {
            setProfile(null);
            currentUserId.current = null;
            setLoading(false);
          }
        } catch (error) {
          console.error('Error in auth state change:', error);
          if (isMounted) {
            setLoading(false);
          }
        }
      }
    );

    // Check for existing session first (session-first approach)
    const initializeAuth = async () => {
      try {
        const { session, user } = await checkExistingSession();

        if (!isMounted) return;

        // Immediately set session and user state
        setSession(session);
        setUser(user);

        if (user) {
          // Set loading to false immediately after user data is available
          setLoading(false);
          // Fetch or create profile in background without blocking UI
          fetchOrCreateProfile(user.id, user).catch(error => {
            console.error('Error fetching profile in background:', error);
          });
        } else {
          // No existing session, set loading to false
          setLoading(false);
        }
      } catch (error) {
        console.error('Error initializing auth:', error);
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    // Initialize auth immediately
    initializeAuth();

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    // Clear local state immediately
    setUser(null);
    setProfile(null);
    setSession(null);
    // Redirect will happen automatically via auth state change
  };

  return (
    <AuthContext.Provider value={{
      user,
      profile,
      session,
      loading,
      signOut: handleSignOut,
    }}>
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