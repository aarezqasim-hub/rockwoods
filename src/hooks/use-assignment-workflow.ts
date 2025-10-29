import { useQuery } from '@tanstack/react-query'

export interface AssignmentWorkflowData {
  sections: any[]
  classes: any[]
  assignments: any[]
  teachers: any[]
}

import { supabase } from '@/src/integrations/supabase/client'

async function fetchAssignmentWorkflowData(): Promise<AssignmentWorkflowData> {
  const { data: { session } } = await supabase.auth.getSession()
  const response = await fetch('/api/admin/assignment-workflow', {
    headers: {
      'Authorization': `Bearer ${session?.access_token}`
    }
  })
  if (!response.ok) {
    throw new Error('Failed to fetch assignment workflow data')
  }
  return response.json()
}

export function useAssignmentWorkflow() {
  return useQuery({
    queryKey: ['admin', 'workflow', 'assignment'],
    queryFn: fetchAssignmentWorkflowData,
    staleTime: 15 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  })
}