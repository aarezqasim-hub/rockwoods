// API layer using Supabase directly for frontend
import { supabase } from '@/src/integrations/supabase/client';

// Generate UUID for browser compatibility
const generateId = () => self.crypto.randomUUID();

export const api = {
  // Profile operations
  profiles: {
    findByUserId: async (user_id: string) => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', user_id)
        .single();

      if (error) throw error;
      return data;
    },
    
    findByRole: async (role: string) => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('role', role)
        .order('first_name');
      
      if (error) throw error;
      return data;
    },
    
    create: async (data: any) => {
      const { data: result, error } = await supabase
        .from('profiles')
        .insert([data])
        .select()
        .single();

      if (error) throw error;
      return result;
    },

    register: async (data: any) => {
      const session = await supabase.auth.getSession();
      const token = session.data.session?.access_token;
      
      if (!token) {
        throw new Error('No authentication token available');
      }

      const response = await fetch('/api/profiles/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(data)
      });

      if (!response.ok) {
        throw new Error(`Failed to register profile: ${response.statusText}`);
      }

      return await response.json();
    }
  },

  // Class operations
  classes: {
    findAll: async () => {
      const { data, error } = await supabase
        .from('classes')
        .select('*, sections(*)')
        .order('name');
      
      if (error) throw error;
      return data;
    },

    getSubjects: async (classId: string) => {
      const { data, error } = await supabase
        .from('classes')
        .select('subjects')
        .eq('id', classId)
        .single();
      
      if (error) throw error;
      return data?.subjects || [];
    },
    
    create: async (data: any) => {
      const { data: result, error } = await supabase
        .from('classes')
        .insert([{
          id: generateId(),
          name: data.name,
          subjects: data.subjects,
          created_at: new Date().toISOString()
        }])
        .select()
        .single();
      
      if (error) throw error;
      return result;
    }
  },

  // Section operations
  sections: {
    findAll: async () => {
      const { data, error } = await supabase
        .from('sections')
        .select('*, class:classes(*)')
        .order('grade');
      
      if (error) throw error;
      return data;
    },
    
    create: async (data: any) => {
      const selectedClass = await supabase
        .from('classes')
        .select('name')
        .eq('id', data.class_id)
        .single();
      
      const { data: result, error } = await supabase
        .from('sections')
        .insert([{
          id: generateId(),
          name: data.name,
          grade: selectedClass.data?.name || '',
          class_id: data.class_id,
          created_at: new Date().toISOString()
        }])
        .select('*, class:classes(*)')
        .single();
      
      if (error) throw error;
      return result;
    }
  },

  // Enrollment operations
  enrollments: {
    create: async (data: any) => {
      const { data: result, error } = await supabase
        .from('enrollments')
        .insert([{
          id: generateId(),
          section_id: data.section_id,
          student_id: data.student_id,
          enrolled_at: new Date().toISOString()
        }])
        .select('*, section:sections(*, class:classes(*)), student:profiles(*)')
        .single();
      
      if (error) throw error;
      return result;
    },

    findAll: async () => {
      const { data, error } = await supabase
        .from('enrollments')
        .select('*, section:sections(*, class:classes(*)), student:profiles(*)')
        .order('enrolled_at', { ascending: false });
      
      if (error) throw error;
      return data;
    },

    findBySection: async (section_id: string) => {
      const { data, error } = await supabase
        .from('enrollments')
        .select('*, student:profiles(*)')
        .eq('section_id', section_id)
        .order('enrolled_at', { ascending: false });
      
      if (error) throw error;
      return data;
    }
  },

  // Assignment operations
  assignments: {
    create: async (data: any) => {
      const { data: result, error } = await supabase
        .from('assignments')
        .insert([{
          id: generateId(),
          class_id: data.class_id,
          section_id: data.section_id,
          subject_name: data.subject_name,
          subjects: data.subjects || [data.subject_name],
          teacher_id: data.teacher_id,
          created_at: new Date().toISOString()
        }])
        .select('*, class:classes(*), section:sections(*), teacher:profiles(*)')
        .single();
      
      if (error) throw error;
      return result;
    },

    findAll: async () => {
      const { data, error } = await supabase
        .from('assignments')
        .select('*, class:classes(*), section:sections(*), teacher:profiles(*)')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data;
    },

    findByTeacher: async (teacher_id: string) => {
      const { data, error } = await supabase
        .from('assignments')
        .select('*, class:classes(*), section:sections(*)')
        .eq('teacher_id', teacher_id)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data;
    }
  },

  // Question operations
  questions: {
    findByCreator: async (created_by: string) => {
      const { data, error } = await supabase
        .from('questions')
        .select('*')
        .eq('created_by', created_by)
        .eq('type', 'MCQ')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data;
    },

    findBySubjects: async (subjects: string[], created_by?: string) => {
      let query = supabase
        .from('questions')
        .select('*')
        .in('subject', subjects)
        .eq('type', 'MCQ')
        .order('subject', { ascending: true })
        .order('created_at', { ascending: false });
      
      if (created_by) {
        query = query.eq('created_by', created_by);
      }
      
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
    
    bulkCreate: async (questionsData: any[]) => {
      // Format data for Supabase
      const formattedData = questionsData.map(q => ({
        id: generateId(),
        text: q.text,
        type: 'MCQ',
        options: JSON.stringify(q.options), // Convert array to JSON string
        correct_answer: q.correct_answer,
        points: q.points,
        tags: q.tags,
        subject: q.subject || 'General',
        difficulty: q.difficulty || 'MEDIUM',
        created_by: q.created_by,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }));
      
      const { data: result, error } = await supabase
        .from('questions')
        .insert(formattedData)
        .select();
      
      if (error) {
        throw error;
      }
      return result;
    }
  }
};