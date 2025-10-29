import { supabase } from "@/src/integrations/supabase/client";
import { api } from "@/src/lib/api";
import type { UserRole, Profile } from "@/src/types/database";

export interface AuthUser {
  id: string;
  email: string;
  profile?: Profile;
}

export async function signUp(email: string, password: string, userData: { 
  first_name: string; 
  last_name: string; 
  role?: UserRole 
}) {
  const redirectUrl = `${window.location.origin}/`;
  
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: redirectUrl,
      data: {
        first_name: userData.first_name,
        last_name: userData.last_name,
        role: userData.role || 'STUDENT'
      }
    }
  });
  
  return { data, error };
}

export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  
  return { data, error };
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  return { error };
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) return null;
  
  // Get profile data
  const profile = await api.profiles.findByUserId(user.id);
  
  return {
    id: user.id,
    email: user.email!,
    profile: profile || undefined
  };
}

export function hasPermission(userRole: UserRole, requiredRole: UserRole): boolean {
  const roleHierarchy = {
    STUDENT: 1,
    TEACHER: 2,
    ADMIN: 3
  };
  
  return roleHierarchy[userRole] >= roleHierarchy[requiredRole];
}