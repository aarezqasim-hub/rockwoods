import { useQuery } from '@tanstack/react-query';

import { supabase } from '@/src/integrations/supabase/client';
import { useAuth } from '@/src/hooks/use-auth';

export interface StudentDashboardData {
  availableTests: Array<{
    id: string;
    title: string;
    subject: string;
    section: string;
    class: string;
    duration: number;
    status: string;
    teacher: {
      first_name: string;
      last_name: string;
    };
    scorePercentage?: number;
  }>;
  enrollmentData: {
    id: string;
    student_id: string;
    section: {
      id: string;
      name: string;
      grade: string;
      class: {
        id: string;
        name: string;
      };
      assignments: Array<{
        id: string;
        subject_name: string;
        teacher: {
          first_name: string;
          last_name: string;
        };
      }>;
    };
  };
  recentAttempts: Array<{
    id: string;
    status: string;
    started_at: string;
    total_score: number;
    test: {
      title: string;
      duration: number;
      test_questions: Array<{
        points: number;
      }>;
    };
    scorePercentage?: number;
  }>;
  stats: {
    totalTests: number;
    completedTests: number;
    averageScore: number;
    pendingGrades: number;
  };
}

export function useStudentDashboard() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['student-dashboard', user?.id],
    queryFn: async (): Promise<StudentDashboardData> => {
      if (!user?.id) {
        throw new Error('User not authenticated');
      }

      // Fetch all data in parallel for better performance
      const [availableTestsData, enrollmentData, attemptsData] = await Promise.all([
        // Fetch available tests
        (async () => {
          const session = await supabase.auth.getSession();
          const token = session.data.session?.access_token;
          const response = await fetch('/api/tests/available', {
            headers: { 
              'Authorization': `Bearer ${token}`,
              'x-user-id': user.id 
            }
          });
          return response.json();
        })(),

        // Fetch enrollment data
        (async () => {
          const session = await supabase.auth.getSession();
          const token = session.data.session?.access_token;
          const response = await fetch('/api/student/dashboard', {
            headers: { 
              'Authorization': `Bearer ${token}`,
              'x-user-id': user.id 
            }
          });
          if (response.status === 404) {
            return { enrolled: false, section: null, assignments: [] };
          }
          return response.json();
        })(),

        // Fetch recent attempts using Supabase (limited to 3 for dashboard)
        supabase
          .from('test_attempts')
          .select(`
            *,
            test:tests(title, duration, test_questions(points))
          `)
          .eq('student_id', user.id)
          .in('status', ['IN_PROGRESS', 'GRADED'])
          .order('created_at', { ascending: false })
          .limit(3)
      ]);

      // Calculate stats from attempts data
      const totalAttempts = attemptsData.data?.length || 0;
      const completedAttempts = (attemptsData.data as any[])?.filter(a => a.status === 'SUBMITTED' || a.status === 'GRADED') || [];
      const gradedAttempts = (attemptsData.data as any[])?.filter(a => a.status === 'GRADED') || [];
      const pendingGrades = completedAttempts.length - gradedAttempts.length;

      // Compute percentages for graded attempts
      const gradedWithPercent = gradedAttempts.map((a: any) => {
        const maxScore = a.test.test_questions.reduce((sum: number, tq: any) => sum + tq.points, 0);
        const percentage = maxScore > 0 ? Math.round((a.total_score / maxScore) * 100) : 0;
        return { ...a, scorePercentage: percentage };
      });

      const averageScore = gradedWithPercent.length > 0
        ? Math.round(gradedWithPercent.reduce((sum, a) => sum + a.scorePercentage, 0) / gradedWithPercent.length)
        : 0;

      // Add scorePercentage to all recent attempts (null for non-GRADED)
      const recentWithPercent = (attemptsData.data as any[])?.map((a: any) => ({
        ...a,
        scorePercentage: a.status === 'GRADED' ? gradedWithPercent.find(ga => ga.id === a.id)?.scorePercentage : null
      })) || [];

      return {
        availableTests: availableTestsData || [],
        enrollmentData: enrollmentData?.enrolled !== false ? enrollmentData : null,
        recentAttempts: recentWithPercent,
        stats: {
          totalTests: totalAttempts,
          completedTests: completedAttempts.length,
          averageScore,
          pendingGrades
        }
      };
    },
    enabled: !!user?.id,
    staleTime: 30 * 60 * 1000, // 30 minutes - data considered fresh
    gcTime: 60 * 60 * 1000, // 1 hour - keep in cache
    refetchOnWindowFocus: false, // Don't refetch when switching tabs to eliminate unnecessary calls
    refetchOnReconnect: true, // Refetch when reconnecting
    refetchInterval: 5 * 60 * 1000, // Background refetch every 5 minutes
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