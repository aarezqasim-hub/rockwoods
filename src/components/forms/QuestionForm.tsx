import { useState, useEffect } from 'react';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import { Textarea } from '@/src/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/src/components/ui/select';
import { Label } from '@/src/components/ui/label';
import { useAuth } from '@/src/hooks/use-auth';
import { apiClient } from '@/src/lib/api-client';
import type { Question } from '@/src/types/database';

interface QuestionFormProps {
  editingQuestion?: Question | null;
  onSubmit: (data: any) => void;
}

export default function QuestionForm({ editingQuestion, onSubmit }: QuestionFormProps) {
  const { profile } = useAuth();
  const [questionType, setQuestionType] = useState<'MCQ' | 'SHORT_ANSWER' | 'TRUE_FALSE'>(editingQuestion?.type || 'MCQ');
  const [options, setOptions] = useState<string[]>(
    editingQuestion?.options ? (Array.isArray(editingQuestion.options) ? editingQuestion.options as string[] : []) : ['', '', '', '']
  );
  const [assignments, setAssignments] = useState<any[]>([]);
  const [selectedAssignment, setSelectedAssignment] = useState<string>('');

  useEffect(() => {
    if (profile?.user_id) {
      fetchAssignments();
    }
  }, [profile]);

  const fetchAssignments = async () => {
    try {
      const data = await apiClient.assignments.findByTeacher(profile!.user_id);
      setAssignments(data || []);
    } catch (error) {
      console.error('Failed to fetch assignments:', error);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData(e.target as HTMLFormElement);
    
    const questionData = {
      text: formData.get('text') as string,
      type: questionType,
      options: questionType === 'MCQ' ? options.filter(opt => opt.trim()) : null,
      correct_answer: formData.get('correct_answer') as string,
      points: parseInt(formData.get('points') as string),
      tags: formData.get('tags') ? (formData.get('tags') as string).split(',').map(t => t.trim()) : [],
      assignment_id: selectedAssignment,
      created_by: profile?.user_id
    };
    
    console.log('=== CREATE NEW QUESTION - PAYLOAD FROM FORM ===');
    console.log(JSON.stringify(questionData, null, 2));
    console.log('===============================================');
    
    onSubmit(questionData);
  };

  const updateOption = (index: number, value: string) => {
    const newOptions = [...options];
    newOptions[index] = value;
    setOptions(newOptions);
  };

  return (
    <div style={{ backgroundColor: '#393E46', padding: '24px', borderRadius: '8px' }}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <Label htmlFor="assignment" style={{ color: '#EEEEEE' }}>Assignment *</Label>
        <Select value={selectedAssignment} onValueChange={setSelectedAssignment} required>
          <SelectTrigger className="border-0" style={{ backgroundColor: '#222831', color: '#EEEEEE' }}>
            <SelectValue placeholder="Select assignment" />
          </SelectTrigger>
          <SelectContent style={{ backgroundColor: '#222831', color: '#EEEEEE' }}>
            {assignments.map((assignment: any) => (
              <SelectItem key={assignment.id} value={assignment.id}>
                {assignment.subject_name} - {assignment.class?.name || 'Unknown Class'} - {assignment.section?.name || 'Unknown Section'}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label htmlFor="text" style={{ color: '#EEEEEE' }}>Question Text</Label>
        <Textarea 
          name="text" 
          placeholder="Enter your question..." 
          defaultValue={editingQuestion?.text} 
          required 
          className="min-h-[80px] border-0"
          style={{ backgroundColor: '#222831', color: '#EEEEEE' }}
        />
      </div>

      <div>
        <Label htmlFor="type" style={{ color: '#EEEEEE' }}>Question Type</Label>
        <Select value={questionType} onValueChange={(value) => setQuestionType(value as 'MCQ' | 'SHORT_ANSWER' | 'TRUE_FALSE')}>
          <SelectTrigger className="border-0" style={{ backgroundColor: '#222831', color: '#EEEEEE' }}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent style={{ backgroundColor: '#222831', color: '#EEEEEE' }}>
            <SelectItem value="MCQ">Multiple Choice</SelectItem>
            <SelectItem value="TRUE_FALSE">True/False</SelectItem>
            <SelectItem value="SHORT_ANSWER">Short Answer</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {questionType === 'MCQ' && (
        <div>
          <Label style={{ color: '#EEEEEE' }}>Answer Options</Label>
          <div className="space-y-2">
            {options.map((option, index) => (
              <Input
                key={index}
                placeholder={`Option ${String.fromCharCode(65 + index)}`}
                value={option}
                onChange={(e) => updateOption(index, e.target.value)}
                className="border-0"
                style={{ backgroundColor: '#222831', color: '#EEEEEE' }}
              />
            ))}
          </div>
        </div>
      )}

      <div>
        <Label htmlFor="correct_answer" style={{ color: '#EEEEEE' }}>Correct Answer</Label>
        {questionType === 'MCQ' && (
          <Select name="correct_answer" defaultValue={editingQuestion?.correct_answer}>
            <SelectTrigger className="border-0" style={{ backgroundColor: '#222831', color: '#EEEEEE' }}>
              <SelectValue placeholder="Select correct option" />
            </SelectTrigger>
            <SelectContent style={{ backgroundColor: '#222831', color: '#EEEEEE' }}>
              {options.map((option, index) => (
                option.trim() && (
                  <SelectItem key={index} value={String.fromCharCode(65 + index)}>
                    {String.fromCharCode(65 + index)}: {option}
                  </SelectItem>
                )
              ))}
            </SelectContent>
          </Select>
        )}
        {questionType === 'TRUE_FALSE' && (
          <Select name="correct_answer" defaultValue={editingQuestion?.correct_answer || 'true'}>
            <SelectTrigger className="border-0" style={{ backgroundColor: '#222831', color: '#EEEEEE' }}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent style={{ backgroundColor: '#222831', color: '#EEEEEE' }}>
              <SelectItem value="true">True</SelectItem>
              <SelectItem value="false">False</SelectItem>
            </SelectContent>
          </Select>
        )}
        {questionType === 'SHORT_ANSWER' && (
          <Input 
            name="correct_answer" 
            placeholder="Expected answer" 
            defaultValue={editingQuestion?.correct_answer} 
            required 
            className="border-0"
            style={{ backgroundColor: '#222831', color: '#EEEEEE' }}
          />
        )}
      </div>

      <div>
        <Label htmlFor="points" style={{ color: '#EEEEEE' }}>Points</Label>
        <Input 
          name="points" 
          type="number" 
          placeholder="Points" 
          defaultValue={editingQuestion?.points} 
          required 
          min="1"
          className="border-0"
          style={{ backgroundColor: '#222831', color: '#EEEEEE' }}
        />
      </div>

      <div>
        <Label htmlFor="tags" style={{ color: '#EEEEEE' }}>Tags (comma separated)</Label>
        <Input 
          name="tags" 
          placeholder="e.g. math, algebra, basic" 
          defaultValue={editingQuestion?.tags?.join(', ')} 
          className="border-0"
          style={{ backgroundColor: '#222831', color: '#EEEEEE' }}
        />
      </div>

      <Button type="submit" className="w-full border-0" style={{ backgroundColor: '#00ADB5', color: '#EEEEEE' }} disabled={!selectedAssignment}>
        {editingQuestion ? 'Update' : 'Create'} Question
      </Button>
      </form>
    </div>
  );
}