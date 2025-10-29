import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/src/hooks/use-auth'

export interface TestCreationWorkflowData {
  assignments: any[]
  questions: any[]
}

export function useTestCreationWorkflow() {
  const { user, session } = useAuth()

  return useQuery({
    queryKey: ['teacher', 'test-creation-workflow', user?.id],
    queryFn: async (): Promise<TestCreationWorkflowData> => {
      const response = await fetch('/api/teacher/test-creation-workflow', {
        headers: {
          'Authorization': `Bearer ${session?.access_token}`
        }
      })
      if (!response.ok) throw new Error('Failed to fetch test creation data')
      return response.json()
    },
    enabled: !!user?.id && !!session?.access_token,
    staleTime: 15 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  })
}