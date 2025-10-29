import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/src/lib/api';
import { useAuth } from '@/src/hooks/use-auth';
import { useToast } from '@/src/components/ui/use-toast';
import { supabase } from '@/src/integrations/supabase/client';
import type { Question } from '@/src/types/database';

// Query keys for consistent caching
export const questionKeys = {
  all: ['questions'] as const,
  byCreator: (creatorId: string) => ['questions', 'creator', creatorId] as const,
  detail: (id: string) => ['questions', 'detail', id] as const,
};

// Custom hook for fetching questions by creator
export function useQuestions() {
  const { profile } = useAuth();

  return useQuery({
    queryKey: questionKeys.byCreator(profile?.user_id || ''),
    queryFn: async () => {
      if (!profile?.user_id) {
        throw new Error('User ID is required');
      }
      return await api.questions.findByCreator(profile.user_id);
    },
    enabled: !!profile?.user_id,
    staleTime: 5 * 60 * 1000, // 5 minutes - questions don't change frequently
    gcTime: 30 * 60 * 1000, // 30 minutes
  });
}

// Custom hook for creating a question
export function useCreateQuestion() {
  const { profile } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (questionData: Omit<Question, 'id' | 'created_at' | 'updated_at'>) => {
      if (!profile?.user_id) {
        throw new Error('User must be logged in');
      }
      const session = await supabase.auth.getSession();
      const token = session.data.session?.access_token;
      
      const payload = {
        ...questionData,
        created_by: profile.user_id,
      };
      
      console.log('=== CREATE NEW QUESTION - FINAL PAYLOAD TO BACKEND ===');
      console.log('Endpoint: POST /api/questions');
      console.log('Payload:', JSON.stringify(payload, null, 2));
      console.log('======================================================');
      
      const response = await fetch('/api/questions', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('Failed to create question');
      return await response.json();
    },
    onSuccess: () => {
      toast({ title: 'Question created successfully' });
      // Invalidate and refetch questions
      queryClient.invalidateQueries({ queryKey: questionKeys.all });
    },
    onError: (error) => {
      toast({
        title: 'Error creating question',
        variant: 'destructive',
        description: error.message
      });
    },
  });
}

// Custom hook for updating a question
export function useUpdateQuestion() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Question> }) => {
      const session = await supabase.auth.getSession();
      const token = session.data.session?.access_token;
      const response = await fetch(`/api/questions/${id}`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(data)
      });
      if (!response.ok) throw new Error('Failed to update question');
      return await response.json();
    },
    onSuccess: (_, { id }) => {
      toast({ title: 'Question updated successfully' });
      // Invalidate and refetch questions
      queryClient.invalidateQueries({ queryKey: questionKeys.all });
      queryClient.invalidateQueries({ queryKey: questionKeys.detail(id) });
    },
    onError: (error) => {
      toast({
        title: 'Error updating question',
        variant: 'destructive',
        description: error.message
      });
    },
  });
}

// Custom hook for deleting a question
export function useDeleteQuestion() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const session = await supabase.auth.getSession();
      const token = session.data.session?.access_token;
      const response = await fetch(`/api/questions/${id}`, {
        method: 'DELETE',
        headers: { 
          'Authorization': `Bearer ${token}`
        }
      });
      if (!response.ok) throw new Error('Failed to delete question');
      return await response.json();
    },
    onSuccess: () => {
      toast({ title: 'Question deleted successfully' });
      // Invalidate and refetch questions
      queryClient.invalidateQueries({ queryKey: questionKeys.all });
    },
    onError: (error) => {
      toast({
        title: 'Error deleting question',
        variant: 'destructive',
        description: error.message
      });
    },
  });
}

// Custom hook for bulk importing questions
export function useBulkImportQuestions() {
  const { profile } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (questions: any[]) => {
      if (!profile?.user_id) {
        throw new Error('User must be logged in');
      }

      // Fetch teacher's assignments to match names
      const assignments = await api.assignments.findByTeacher(profile.user_id);
      
      console.log('Available assignments:', assignments.map((a: any) => 
        `${a.subject_name} - ${a.section?.grade} - ${a.section?.name}`
      ));
      
      const questionsToInsert = questions.map(q => {
        // Find assignment by name pattern
        let assignment_id = '';
        if (q.assignment_name) {
          const assignment = assignments.find((a: any) => {
            const assignmentDisplay = `${a.subject_name} - ${a.section?.grade} - ${a.section?.name}`;
            console.log(`Comparing: "${assignmentDisplay}" === "${q.assignment_name}"`);
            return assignmentDisplay === q.assignment_name;
          });
          assignment_id = assignment?.id || '';
          if (!assignment_id) {
            console.warn(`No match found for: "${q.assignment_name}"`);
          }
        }
        
        return {
          text: q.text,
          type: q.type || 'MCQ',
          options: q.options || null,
          correct_answer: q.correct_answer,
          points: q.points,
          tags: q.tags || [],
          difficulty: 'MEDIUM',
          assignment_id,
          created_by: profile.user_id
        };
      });

      // Create questions one by one
      const results = [];
      const skipped = [];
      
      for (const question of questionsToInsert) {
        if (question.assignment_id) {
          const session = await supabase.auth.getSession();
          const token = session.data.session?.access_token;
          const response = await fetch('/api/questions', {
            method: 'POST',
            headers: { 
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(question)
          });
          if (!response.ok) throw new Error('Failed to create question');
          const result = await response.json();
          results.push(result);
        } else {
          skipped.push(question.text);
        }
      }
      
      if (skipped.length > 0) {
        console.warn('Skipped questions without matching assignments:', skipped);
      }
      
      return { results, skipped };
    },
    onSuccess: (data, questions) => {
      const imported = data.results.length;
      const skipped = data.skipped.length;
      
      toast({
        title: `Imported ${imported} of ${questions.length} questions`,
        description: skipped > 0 ? `${skipped} questions skipped (no matching assignment)` : 'All questions imported successfully',
        variant: skipped > 0 ? 'default' : 'default'
      });
      
      queryClient.invalidateQueries({ queryKey: questionKeys.all });
    },
    onError: (error) => {
      toast({
        title: 'Error importing questions',
        variant: 'destructive',
        description: error.message
      });
    },
  });
}

// Custom hook for applying AI improvements to questions
export function useApplyQuestionImprovement() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ questionId, improvedText }: { questionId: string; improvedText: string }) => {
      const session = await supabase.auth.getSession();
      const token = session.data.session?.access_token;
      const response = await fetch(`/api/questions/${questionId}`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ text: improvedText })
      });
      if (!response.ok) throw new Error('Failed to update question');
      return await response.json();
    },
    onSuccess: (_, { questionId }) => {
      // Invalidate and refetch questions
      queryClient.invalidateQueries({ queryKey: questionKeys.all });
      queryClient.invalidateQueries({ queryKey: questionKeys.detail(questionId) });
    },
    onError: (error) => {
      toast({
        title: 'Error applying improvement',
        variant: 'destructive',
        description: error.message
      });
    },
  });
}