import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/src/integrations/supabase/client';
import { useAuth } from '@/src/hooks/use-auth';

export interface TeacherDashboardData {
  tests: Array<{
    id: string;
    title: string;
    duration: number;
    status: string;
    subject: string;
    section: string;
    grade: string;
    totalAttempts: number;
  }>;
  stats: {
    activeTests: number;
    pendingGrades: number;
  };
}

export function useTeacherDashboard() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['teacher-dashboard', user?.id],
    queryFn: async (): Promise<TeacherDashboardData> => {
      if (!user?.id) {
        throw new Error('User not authenticated');
      }
      const session = await supabase.auth.getSession();
      const token = session.data.session?.access_token;
      const response = await fetch('/api/teacher/dashboard', {
        headers: { 
          'Authorization': `Bearer ${token}`,
          'x-user-id': user.id 
        }
      });
      if (!response.ok) throw new Error('Failed to fetch dashboard data');
      return await response.json();
    },
    enabled: !!user?.id,
    staleTime: 5 * 60 * 1000, // 5 minutes - data considered fresh
    gcTime: 30 * 60 * 1000, // 30 minutes - keep in cache
    refetchOnWindowFocus: false, // Don't refetch when switching tabs
    refetchOnReconnect: true, // Refetch when reconnecting
    refetchInterval: 10 * 60 * 1000, // Background refetch every 10 minutes
    retry: (failureCount, error: any) => {
      // Don't retry on authentication errors
      if (error?.status === 401 || error?.status === 403) {
        return false;
      }
      // Retry up to 3 times for other errors
      return failureCount < 3;
    },
  });
}