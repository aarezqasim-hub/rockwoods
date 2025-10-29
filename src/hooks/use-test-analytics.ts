import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/src/hooks/use-auth'

export interface TestAnalytics {
  testId: string
  testTitle: string
  totalAttempts: number
  averageScore: number
  completionRate: number
  averageTime: number
  scoreDistribution: Array<{
    range: string
    count: number
    percentage: number
  }>
  studentResults: Array<{
    id: string
    studentName: string
    score: number
    timeSpent: number
    submittedAt: string
    status: string
  }>
}

export function useTestAnalytics(testId: string) {
  const { user } = useAuth()

  return useQuery({
    queryKey: ['teacher', 'test-analytics', testId, user?.id],
    queryFn: async (): Promise<TestAnalytics> => {
      const response = await fetch(`/api/teacher/test-analytics/${testId}`)
      if (!response.ok) throw new Error('Failed to fetch test analytics')
      return response.json()
    },
    enabled: !!user?.id && !!testId,
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  })
}