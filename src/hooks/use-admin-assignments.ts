import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'

export interface AdminAssignment {
  id: string
  class_id: string
  section_id: string
  subject_name: string
  teacher_id: string
  created_at: string
  class?: {
    id: string
    name: string
  }
  section?: {
    id: string
    name: string
    grade: string
  }
  teacher?: {
    id: string
    first_name: string
    last_name: string
  }
}

async function fetchAssignments(): Promise<AdminAssignment[]> {
  const response = await fetch('/api/assignments')
  if (!response.ok) {
    throw new Error('Failed to fetch assignments')
  }
  return response.json()
}

async function createAssignment(assignmentData: {
  class_id: string
  section_id: string
  subject_name: string
  teacher_id: string
}): Promise<AdminAssignment> {
  const response = await fetch('/api/assignments', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(assignmentData),
  })
  if (!response.ok) {
    throw new Error('Failed to create assignment')
  }
  return response.json()
}

export function useAdminAssignments() {
  return useQuery({
    queryKey: ['admin', 'assignments'],
    queryFn: fetchAssignments,
    staleTime: 15 * 60 * 1000, // 15 minutes
    gcTime: 60 * 60 * 1000, // 1 hour
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  })
}

export function useCreateAssignment() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: createAssignment,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'assignments'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] })
    },
  })
}