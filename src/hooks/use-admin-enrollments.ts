import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'

export interface AdminEnrollment {
  id: string
  section_id: string
  student_id: string
  enrolled_at: string
  section?: {
    id: string
    name: string
    grade: string
    class?: {
      id: string
      name: string
    }
  }
  student?: {
    id: string
    first_name: string
    last_name: string
  }
}

import { supabase } from '@/src/integrations/supabase/client'

async function getAuthHeaders() {
  const { data: { session } } = await supabase.auth.getSession()
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${session?.access_token}`
  }
}

async function fetchEnrollments(): Promise<AdminEnrollment[]> {
  const headers = await getAuthHeaders()
  const response = await fetch('/api/enrollments', { headers })
  if (!response.ok) {
    throw new Error('Failed to fetch enrollments')
  }
  return response.json()
}

async function createEnrollment(enrollmentData: {
  section_id: string
  student_id: string
}): Promise<AdminEnrollment> {
  const headers = await getAuthHeaders()
  const response = await fetch('/api/enrollments', {
    method: 'POST',
    headers,
    body: JSON.stringify(enrollmentData),
  })
  if (!response.ok) {
    throw new Error('Failed to create enrollment')
  }
  return response.json()
}

async function deleteEnrollment(enrollmentId: string): Promise<void> {
  const headers = await getAuthHeaders()
  const response = await fetch(`/api/enrollments/${enrollmentId}`, {
    method: 'DELETE',
    headers,
  })
  if (!response.ok) {
    throw new Error('Failed to delete enrollment')
  }
}

export function useAdminEnrollments() {
  return useQuery({
    queryKey: ['admin', 'enrollments'],
    queryFn: fetchEnrollments,
    staleTime: 15 * 60 * 1000, // 15 minutes
    gcTime: 60 * 60 * 1000, // 1 hour
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  })
}

export function useCreateEnrollment() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: createEnrollment,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'enrollments'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'workflow', 'enrollment'] })
    },
  })
}

export function useDeleteEnrollment() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: deleteEnrollment,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'enrollments'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'workflow', 'enrollment'] })
    },
  })
}