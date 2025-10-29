import { useQuery } from '@tanstack/react-query'

export interface AdminDashboardData {
  stats: {
    totalUsers: number
    totalClasses: number
    totalSections: number
    totalAssignments: number
    totalEnrollments: number
    recentEnrollments: number
  }
  userDistribution: {
    students: number
    teachers: number
    admins: number
  }
}

import { supabase } from '@/src/integrations/supabase/client'

async function fetchAdminDashboard(): Promise<AdminDashboardData> {
  const { data: { session } } = await supabase.auth.getSession()
  const response = await fetch('/api/admin/dashboard', {
    headers: {
      'Authorization': `Bearer ${session?.access_token}`
    }
  })
  if (!response.ok) {
    throw new Error('Failed to fetch admin dashboard data')
  }
  return response.json()
}

export function useAdminDashboard() {
  return useQuery({
    queryKey: ['admin', 'dashboard'],
    queryFn: fetchAdminDashboard,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 30 * 60 * 1000, // 30 minutes
  })
}