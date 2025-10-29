import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/src/hooks/use-auth'

export interface QuestionBankWorkflowData {
  questions: any[]
  assignments: any[]
}

export function useQuestionBankWorkflow() {
  const { user, session } = useAuth()

  return useQuery({
    queryKey: ['teacher', 'question-bank-workflow', user?.id],
    queryFn: async (): Promise<QuestionBankWorkflowData> => {
      const response = await fetch('/api/teacher/question-bank-workflow', {
        headers: {
          'Authorization': `Bearer ${session?.access_token}`
        }
      })
      if (!response.ok) throw new Error('Failed to fetch question bank data')
      return response.json()
    },
    enabled: !!user?.id && !!session?.access_token,
    staleTime: 15 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  })
}