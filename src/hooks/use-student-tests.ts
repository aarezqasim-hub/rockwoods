import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/src/lib/api-client';
import { useAuth } from '@/src/hooks/use-auth';

export interface StudentTest {
  id: string;
  title: string;
  description?: string;
  duration: number;
  status: 'NOT_STARTED' | 'IN_PROGRESS' | 'SUBMITTED' | 'GRADED';
  score?: number;
  scorePercentage?: number;
  subject: string;
  section: string;
  class: string;
  teacher: {
    first_name: string;
    last_name: string;
  };
  window_start?: string;
  window_end?: string;
  created_at: string;
  attempt_id?: string;
}

export function useStudentTests() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['student-tests', user?.id],
    queryFn: async (): Promise<StudentTest[]> => {
      if (!user?.id) {
        throw new Error('User not authenticated');
      }
      return await apiClient.tests.getAllAvailable();
    },
    enabled: !!user?.id,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 30 * 60 * 1000, // 30 minutes
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
  });
}