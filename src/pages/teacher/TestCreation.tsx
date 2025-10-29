import { useState, useEffect } from 'react';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import { Textarea } from '@/src/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/src/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/src/components/ui/select';
import { Badge } from '@/src/components/ui/badge';
import { Checkbox } from '@/src/components/ui/checkbox';
import { Skeleton } from '@/src/components/ui/skeleton';
import { Plus, Save, Eye } from 'lucide-react';
import { supabase } from '@/src/integrations/supabase/client';
import { useAuth } from '@/src/hooks/use-auth';
import { useToast } from '@/src/components/ui/use-toast';
import { useTestCreationWorkflow } from '@/src/hooks/use-test-creation-workflow';

export default function TestCreation() {
  const { profile } = useAuth();
  const { toast } = useToast();
  const [selectedQuestions, setSelectedQuestions] = useState<string[]>([]);
  
  const { data, isLoading } = useTestCreationWorkflow();
  const assignments = data?.assignments || [];
  const questions = data?.questions || [];
  const [testData, setTestData] = useState({
    title: '',
    description: '',
    duration: 60,
    assignment_ids: [] as string[],
    status: 'PUBLISHED' as const
  });

  // Clear selected questions when assignments change
  useEffect(() => {
    setSelectedQuestions([]);
  }, [testData.assignment_ids]);

  const handleCreateTest = async () => {
    // Comprehensive form validation
    const errors: string[] = [];

    if (!testData.title.trim()) {
      errors.push('Test title is required');
    }

    if (testData.assignment_ids.length === 0) {
      errors.push('Please select at least one assignment');
    }

    if (testData.duration < 5) {
      errors.push('Test duration must be at least 5 minutes');
    }

    if (testData.duration > 480) {
      errors.push('Test duration cannot exceed 8 hours');
    }

    if (selectedQuestions.length === 0) {
      errors.push('Please select at least one question');
    }

    if (selectedQuestions.length > 100) {
      errors.push('Cannot add more than 100 questions to a test');
    }

    // Check for duplicate questions
    const uniqueQuestions = new Set(selectedQuestions);
    if (uniqueQuestions.size !== selectedQuestions.length) {
      errors.push('Duplicate questions detected');
    }

    if (!profile?.user_id) {
      errors.push('User authentication required');
    }

    if (errors.length > 0) {
      toast({
        title: 'Validation Error',
        description: errors.join('. '),
        variant: 'destructive'
      });
      return;
    }

    try {
      // Create test with comprehensive data
      const testPayload = {
        title: testData.title.trim(),
        description: testData.description?.trim() || undefined,
        duration: testData.duration,
        assignment_ids: testData.assignment_ids,
        created_by: profile.user_id,
        status: 'PUBLISHED'
      };

      const session = await supabase.auth.getSession();
      const token = session.data.session?.access_token;
      const response = await fetch('/api/tests', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(testPayload)
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Test creation failed');
      }

      const createdTest = result.data?.test || result.test || result.data;

      if (!createdTest || !createdTest.id) {
        console.error('Test response missing test:', result);
        throw new Error('Test creation failed - invalid response received');
      }

      // Add questions to the created test
      if (selectedQuestions.length > 0) {
        if (!createdTest.id) {
          throw new Error('Test creation failed - no test ID returned');
        }

        const testQuestions = selectedQuestions.map((qId: any, index: any) => ({
          question_id: qId,
          points: questions.find(q => q.id === qId)?.points || 1,
          order_index: index
        }));
        
        const questionsResponse = await fetch(`/api/tests/${createdTest.id}/questions`, {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ questions: testQuestions })
        });
        
        if (!questionsResponse.ok) {
          const errorData = await questionsResponse.json();
          throw new Error(errorData.error || 'Failed to add questions to test');
        }
      }

      // Always publish the test
      const publishResponse = await fetch(`/api/tests/${createdTest.id}/publish`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (!publishResponse.ok) {
        const errorData = await publishResponse.json();
        throw new Error(errorData.error || 'Failed to publish test');
      }

      const combinedSubjects = result.data?.combined_subjects || result.combined_subjects || [];
      const assignmentsCount = result.data?.assignments_count || result.assignments_count || 1;

      toast({
        title: 'Combined test created successfully',
        description: `${selectedQuestions.length} questions added to combined test (${combinedSubjects.length} subjects from ${assignmentsCount} assignments)`
      });

      // Reset form
      setTestData({
        title: '',
        description: '',
        duration: 60,
        assignment_ids: [],
        status: 'PUBLISHED'
      });
      setSelectedQuestions([]);

    } catch (error: any) {

      // Handle specific error types
      if (error.message?.includes('duplicate key')) {
        toast({
          title: 'Duplicate Test',
          description: 'A test with this title already exists for this assignment',
          variant: 'destructive'
        });
      } else if (error.message?.includes('foreign key')) {
        toast({
          title: 'Invalid Assignment',
          description: 'The selected assignment is no longer valid',
          variant: 'destructive'
        });
      } else {
        toast({
          title: 'Error creating test',
          description: error.message || 'Please try again',
          variant: 'destructive'
        });
      }
    }
  };

  const toggleQuestion = (questionId: string) => {
    setSelectedQuestions(prev => 
      prev.includes(questionId) 
        ? prev.filter(id => id !== questionId)
        : [...prev, questionId]
    );
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        {/* Header Skeleton */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-4 w-64" />
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <Skeleton className="h-9 w-32" />
            <Skeleton className="h-9 w-32" />
          </div>
        </div>

        {/* Main Content Skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Test Details Skeleton */}
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <Skeleton className="h-6 w-32" />
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-10 w-full" />
                </div>
                <div className="space-y-2">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-20 w-full" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-20" />
                    <Skeleton className="h-10 w-full" />
                  </div>
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-10 w-full" />
                  </div>
                </div>
                <div className="space-y-4 pt-4 border-t">
                  <div className="flex items-center gap-2">
                    <Skeleton className="h-4 w-4" />
                    <Skeleton className="h-4 w-32" />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {[...Array(4)].map((_, i) => (
                      <div key={i} className="flex items-center space-x-2">
                        <Skeleton className="h-4 w-4" />
                        <Skeleton className="h-4 w-32" />
                      </div>
                    ))}
                  </div>
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="h-10 w-48" />
                </div>
              </CardContent>
            </Card>

            {/* Question Selection Skeleton */}
            <Card>
              <CardHeader>
                <Skeleton className="h-6 w-48" />
              </CardHeader>
              <CardContent>
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="p-4 border rounded-lg">
                      <div className="flex items-start justify-between">
                        <div className="flex-1 space-y-2">
                          <Skeleton className="h-5 w-full" />
                          <div className="flex items-center gap-2">
                            <Skeleton className="h-5 w-16" />
                            <Skeleton className="h-5 w-12" />
                            <Skeleton className="h-5 w-20" />
                          </div>
                        </div>
                        <Skeleton className="h-5 w-5 rounded-full" />
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Test Summary Skeleton */}
          <div>
            <Card>
              <CardHeader>
                <Skeleton className="h-6 w-32" />
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Skeleton className="h-4 w-20 mb-2" />
                  <Skeleton className="h-8 w-16" />
                </div>
                <div>
                  <Skeleton className="h-4 w-24 mb-2" />
                  <Skeleton className="h-8 w-20" />
                </div>
                <div>
                  <Skeleton className="h-4 w-20 mb-2" />
                  <Skeleton className="h-8 w-16" />
                </div>
                <div>
                  <Skeleton className="h-4 w-24 mb-2" />
                  <Skeleton className="h-5 w-48" />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

      </div>
    );
  }

  return (
    <div className="space-y-6" style={{ backgroundColor: '#222831', minHeight: '100vh', padding: '24px' }}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold" style={{ color: '#EEEEEE' }}>Create Test</h1>
          <p style={{ color: '#EEEEEE', opacity: 0.7 }}>Build a new test for your students</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <Button onClick={() => handleCreateTest()} className="border-0" style={{ backgroundColor: '#00ADB5', color: '#EEEEEE' }}>
            <Eye className="mr-2 h-4 w-4" />
            Create & Publish Test
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Test Details */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="border-0" style={{ backgroundColor: '#393E46' }}>
            <CardHeader>
              <CardTitle style={{ color: '#EEEEEE' }}>Test Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium" style={{ color: '#EEEEEE' }}>Test Title</label>
                <Input
                  placeholder="Enter test title"
                  value={testData.title}
                  onChange={(e) => setTestData({...testData, title: e.target.value})}
                  className="border-0"
                  style={{ backgroundColor: '#222831', color: '#EEEEEE' }}
                />
              </div>
              
              <div>
                <label className="text-sm font-medium" style={{ color: '#EEEEEE' }}>Description</label>
                <Textarea
                  placeholder="Test description (optional)"
                  value={testData.description}
                  onChange={(e) => setTestData({...testData, description: e.target.value})}
                  className="border-0"
                  style={{ backgroundColor: '#222831', color: '#EEEEEE' }}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium" style={{ color: '#EEEEEE' }}>Assignments</label>
                  <div className="space-y-3 mt-2">
                    {assignments.map((assignment: any) => (
                      <div key={assignment.id} className="flex items-center space-x-2">
                        <Checkbox
                          id={assignment.id}
                          checked={testData.assignment_ids.includes(assignment.id)}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              setTestData({
                                ...testData,
                                assignment_ids: [...testData.assignment_ids, assignment.id]
                              });
                            } else {
                              setTestData({
                                ...testData,
                                assignment_ids: testData.assignment_ids.filter(id => id !== assignment.id)
                              });
                            }
                          }}
                        />
                        <label htmlFor={assignment.id} className="text-sm font-normal cursor-pointer" style={{ color: '#EEEEEE' }}>
                          {assignment.subject_name} - {assignment.class?.name} - {assignment.section?.name}
                        </label>
                      </div>
                    ))}
                  </div>
                  {testData.assignment_ids.length === 0 && (
                    <p className="text-sm mt-2" style={{ color: '#EEEEEE', opacity: 0.7 }}>Please select at least one assignment</p>
                  )}
                </div>

                <div>
                  <label className="text-sm font-medium" style={{ color: '#EEEEEE' }}>Duration (minutes)</label>
                  <Input
                    type="number"
                    value={testData.duration}
                    onChange={(e) => setTestData({...testData, duration: parseInt(e.target.value)})}
                    className="border-0"
                    style={{ backgroundColor: '#222831', color: '#EEEEEE' }}
                  />
                </div>
              </div>


            </CardContent>
          </Card>

          {/* Question Selection */}
          <Card className="border-0" style={{ backgroundColor: '#393E46' }}>
            <CardHeader>
              <CardTitle style={{ color: '#EEEEEE' }}>Select Questions ({selectedQuestions.length} selected)</CardTitle>
            </CardHeader>
            <CardContent>
              {testData.assignment_ids.length === 0 ? (
                <p className="text-center py-8" style={{ color: '#EEEEEE', opacity: 0.7 }}>
                  Please select assignments first to see available questions.
                </p>
              ) : questions.length === 0 ? (
                <p className="text-center py-8" style={{ color: '#EEEEEE', opacity: 0.7 }}>
                  No questions available for selected assignments. Create questions first.
                </p>
              ) : (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {questions.filter((q: any) => testData.assignment_ids.includes(q.assignment_id)).map((question: any) => (
                    <div
                      key={question.id}
                      className={`p-4 border-0 rounded-lg cursor-pointer transition-colors`}
                      style={{
                        backgroundColor: selectedQuestions.includes(question.id) ? '#00ADB5' : '#222831',
                        opacity: selectedQuestions.includes(question.id) ? 1 : 0.8
                      }}
                      onClick={() => toggleQuestion(question.id)}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <p className="font-medium" style={{ color: '#EEEEEE' }}>{question.text}</p>
                          <div className="flex items-center gap-2 mt-2">
                            <Badge variant="outline">{question.type}</Badge>
                            <Badge variant="secondary">{question.points} pts</Badge>
                            {question.tags?.map(tag => (
                              <Badge key={tag} variant="outline" className="text-xs">
                                {tag}
                              </Badge>
                            ))}
                          </div>
                        </div>
                        {selectedQuestions.includes(question.id) && (
                          <div className="ml-2">
                            <div className="w-5 h-5 rounded-full flex items-center justify-center" style={{ backgroundColor: '#EEEEEE' }}>
                              <span className="text-xs" style={{ color: '#00ADB5' }}>✓</span>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Test Summary */}
        <div>
          <Card className="border-0" style={{ backgroundColor: '#393E46' }}>
            <CardHeader>
              <CardTitle style={{ color: '#EEEEEE' }}>Test Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm" style={{ color: '#EEEEEE', opacity: 0.7 }}>Questions</p>
                <p className="text-2xl font-bold" style={{ color: '#EEEEEE' }}>{selectedQuestions.length}</p>
              </div>
              
              <div>
                <p className="text-sm" style={{ color: '#EEEEEE', opacity: 0.7 }}>Total Points</p>
                <p className="text-2xl font-bold" style={{ color: '#EEEEEE' }}>
                  {selectedQuestions.reduce((sum, qId) => {
                    const question = questions.find(q => q.id === qId);
                    return sum + (question?.points || 0);
                  }, 0)}
                </p>
              </div>

              <div>
                <p className="text-sm" style={{ color: '#EEEEEE', opacity: 0.7 }}>Duration</p>
                <p className="text-2xl font-bold" style={{ color: '#EEEEEE' }}>{testData.duration} min</p>
              </div>

              {testData.assignment_ids.length > 0 && (
                <div>
                  <p className="text-sm" style={{ color: '#EEEEEE', opacity: 0.7 }}>Combined Test ({testData.assignment_ids.length} assignments)</p>
                  <div className="space-y-2">
                    <div>
                      <p className="text-sm font-medium" style={{ color: '#00ADB5' }}>Selected Assignments:</p>
                      <div className="space-y-1 mt-1">
                        {testData.assignment_ids.map(assignmentId => {
                          const assignment = assignments.find(a => a.id === assignmentId);
                          return assignment ? (
                            <p key={assignmentId} className="text-xs" style={{ color: '#EEEEEE', opacity: 0.7 }}>
                              {assignment.subject_name} - {assignment.class?.name} - {assignment.section?.name}
                            </p>
                          ) : null;
                        })}
                      </div>
                    </div>
                    <div>
                      <p className="text-sm font-medium" style={{ color: '#00ADB5' }}>Combined Subjects:</p>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {Array.from(new Set(
                          testData.assignment_ids.map(id => {
                            const assignment = assignments.find(a => a.id === id);
                            return assignment?.subject_name;
                          }).filter(Boolean)
                        )).map(subject => (
                          <span key={subject} className="px-2 py-1 text-xs rounded-full" style={{ backgroundColor: '#00ADB5', color: '#EEEEEE', opacity: 0.8 }}>
                            {subject}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}