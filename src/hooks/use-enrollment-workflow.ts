import { useQuery } from '@tanstack/react-query'

export interface EnrollmentWorkflowData {
  sections: any[]
  students: any[]
  enrollments: any[]
}

import { supabase } from '@/src/integrations/supabase/client'

async function fetchEnrollmentWorkflowData(): Promise<EnrollmentWorkflowData> {
  const { data: { session } } = await supabase.auth.getSession()
  const response = await fetch('/api/admin/enrollment-workflow', {
    headers: {
      'Authorization': `Bearer ${session?.access_token}`
    }
  })
  if (!response.ok) {
    throw new Error('Failed to fetch enrollment workflow data')
  }
  return response.json()
}

export function useEnrollmentWorkflow() {
  return useQuery({
    queryKey: ['admin', 'workflow', 'enrollment'],
    queryFn: fetchEnrollmentWorkflowData,
    staleTime: 15 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  })
}