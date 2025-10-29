// Client-side API calls to Next.js API routes with JWT authentication
import { supabase } from '@/src/integrations/supabase/client'

const apiCall = async (url: string, options: RequestInit = {}) => {


    // Get current session for JWT token
    const { data: { session } } = await supabase.auth.getSession()



    // Prepare headers with JWT authentication
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    }

    // Merge additional headers if provided
    if (options.headers) {
      Object.assign(headers, options.headers)
    }

    // Add JWT token if available
    if (session?.access_token) {
      headers['Authorization'] = `Bearer ${session.access_token}`
    }



  const response = await fetch(url, {
    ...options,
    headers,
  })



  if (!response.ok) {
    let errorData = { error: 'Network error' };
    let responseText = '';

    try {
      // Try to read as JSON first
      errorData = await response.json();
    } catch {
      try {
        // If JSON fails, try to read as text
        responseText = await response.text();
        errorData = { error: responseText || 'Unknown error' };
      } catch {
        // If both fail, use generic error
        errorData = { error: 'Failed to read response' };
      }
    }


    throw new Error(errorData.error || `API call failed: ${response.statusText}`)
  }

  const responseData = await response.json();


  return responseData
}

export const apiClient = {
  profiles: {
    create: (data: any) => apiCall('/api/profiles', { method: 'POST', body: JSON.stringify(data) }),
    findByUserId: (userId: string) => apiCall(`/api/profiles/${userId}`),
    updateRole: (userId: string, role: string) => 
      apiCall(`/api/profiles/${userId}`, { method: 'PUT', body: JSON.stringify({ role }) }),
    findByRole: (role: string) => apiCall(`/api/profiles/role/${role}`),
  },

  classes: {
    findAll: () => apiCall('/api/classes'),
    create: (data: any) => apiCall('/api/classes', { method: 'POST', body: JSON.stringify(data) }),
  },

  sections: {
    findAll: () => apiCall('/api/sections'),
    create: (data: any) => apiCall('/api/sections', { method: 'POST', body: JSON.stringify(data) }),
  },

  assignments: {
    findAll: () => apiCall('/api/assignments'),
    create: (data: any) => apiCall('/api/assignments', { method: 'POST', body: JSON.stringify(data) }),
    findByTeacher: (teacherId: string) => apiCall(`/api/assignments/teacher/${teacherId}`),
  },

  enrollments: {
    findAll: () => apiCall('/api/enrollments'),
    create: (data: any) => apiCall('/api/enrollments', { method: 'POST', body: JSON.stringify(data) }),
    findBySection: (sectionId: string) => apiCall(`/api/enrollments/section/${sectionId}`),
  },

  questions: {
    create: (data: any) => apiCall('/api/questions', { method: 'POST', body: JSON.stringify(data) }),

    findByCreator: (creatorId: string) => apiCall(`/api/questions/creator/${creatorId}`),
    findByAssignment: (assignmentId: string) => apiCall(`/api/questions/by-assignment/${assignmentId}`),
    update: (questionId: string, data: any) => apiCall(`/api/questions/${questionId}`, { method: 'PUT', body: JSON.stringify(data) }),
    delete: (questionId: string) => apiCall(`/api/questions/${questionId}`, { method: 'DELETE' }),
  },

  tests: {
    create: (data: any) => apiCall('/api/tests', { method: 'POST', body: JSON.stringify(data) }),
    addQuestions: (testId: string, questions: any[]) =>
      apiCall(`/api/tests/${testId}/questions`, { method: 'POST', body: JSON.stringify(questions) }),
    publish: (testId: string) => apiCall(`/api/tests/${testId}/publish`, { method: 'PUT' }),
    // FIXED: Use JWT authentication instead of x-user-id header
    getAvailable: () => apiCall('/api/tests/available'),
    getAllAvailable: () => apiCall('/api/tests/available-all'),
    getDetails: (testId: string) => apiCall(`/api/tests/${testId}/details`),
    submit: (testId: string, data: any) => apiCall(`/api/tests/${testId}/submit`, {
      method: 'POST',
      body: JSON.stringify(data)
    }),
    take: (testId: string) => apiCall(`/api/tests/${testId}/take`),
    getResults: (testId: string) => apiCall(`/api/student/test-results/${testId}`),
  },

  attempts: {
    create: (data: any) => apiCall('/api/attempts', { method: 'POST', body: JSON.stringify(data) }),
    submit: (attemptId: string, answers: any[], total_score: number) =>
      apiCall(`/api/attempts/${attemptId}/submit`, {
        method: 'PUT',
        body: JSON.stringify({ answers, total_score })
      }),
    grade: (attemptId: string, teacherId: string, answerGrades: any[]) =>
      apiCall(`/api/attempts/${attemptId}/grade`, {
        method: 'PUT',
        body: JSON.stringify({ answerGrades })
      }),
  },

  teacher: {
    // FIXED: Use JWT authentication from session
    dashboard: () => apiCall('/api/teacher/dashboard'),
    getAttemptDetails: (attemptId: string, teacherId: string) =>
      apiCall(`/api/teacher/attempt-details/${attemptId}?teacherId=${teacherId}`),
  },

  student: {
    // FIXED: Use JWT authentication instead of userId parameter
    dashboard: () => apiCall('/api/student/dashboard'),
  }
}