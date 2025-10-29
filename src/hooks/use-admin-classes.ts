import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'

export interface AdminClass {
  id: string
  name: string
  subjects: string[]
  created_at: string
  sections?: AdminSection[]
}

export interface AdminSection {
  id: string
  name: string
  grade: string
  class_id: string
  created_at: string
}

async function fetchClasses(): Promise<AdminClass[]> {
  const response = await fetch('/api/classes')
  if (!response.ok) {
    throw new Error('Failed to fetch classes')
  }
  return response.json()
}

async function createClass(classData: { name: string; subjects: string[] }): Promise<AdminClass> {
  const response = await fetch('/api/classes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(classData),
  })
  if (!response.ok) {
    throw new Error('Failed to create class')
  }
  return response.json()
}

async function deleteClass(id: string): Promise<void> {
  const response = await fetch(`/api/classes/${id}`, {
    method: 'DELETE',
  })
  if (!response.ok) {
    throw new Error('Failed to delete class')
  }
}

export function useAdminClasses() {
  return useQuery({
    queryKey: ['admin', 'classes'],
    queryFn: fetchClasses,
    staleTime: 15 * 60 * 1000, // 15 minutes
    gcTime: 60 * 60 * 1000, // 1 hour
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  })
}

export function useCreateClass() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: createClass,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'classes'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] })
    },
  })
}

export function useDeleteClass() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: deleteClass,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'classes'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] })
    },
  })
}