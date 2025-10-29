import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'

export interface AdminSection {
  id: string
  name: string
  grade: string
  class_id: string
  created_at: string
  class?: {
    id: string
    name: string
  }
}

async function fetchSections(): Promise<AdminSection[]> {
  const response = await fetch('/api/sections')
  if (!response.ok) {
    throw new Error('Failed to fetch sections')
  }
  return response.json()
}

async function createSection(sectionData: { name: string; grade: string; class_id: string }): Promise<AdminSection> {
  const response = await fetch('/api/sections', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(sectionData),
  })
  if (!response.ok) {
    throw new Error('Failed to create section')
  }
  return response.json()
}

async function deleteSection(id: string): Promise<void> {
  const response = await fetch(`/api/sections/${id}`, {
    method: 'DELETE',
  })
  if (!response.ok) {
    throw new Error('Failed to delete section')
  }
}

export function useAdminSections() {
  return useQuery({
    queryKey: ['admin', 'sections'],
    queryFn: fetchSections,
    staleTime: 15 * 60 * 1000, // 15 minutes
    gcTime: 60 * 60 * 1000, // 1 hour
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  })
}

export function useCreateSection() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: createSection,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'sections'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] })
    },
  })
}

export function useDeleteSection() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: deleteSection,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'sections'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] })
    },
  })
}