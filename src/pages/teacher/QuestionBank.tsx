import { useState, useEffect, useMemo } from 'react';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/src/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/src/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/src/components/ui/select';
import { Badge } from '@/src/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/src/components/ui/table';
import { Plus, Edit, Trash2, Search, BookOpen, Sparkles, Upload } from 'lucide-react';
import { useAuth } from '@/src/hooks/use-auth';
import type { Question } from '@/src/types/database';
import { Skeleton } from '@/src/components/ui/skeleton';
import QuestionForm from '@/src/components/forms/QuestionForm';
import { apiClient } from '@/src/lib/api-client';
import { useQuery } from '@tanstack/react-query';
import {
  useCreateQuestion,
  useUpdateQuestion,
  useDeleteQuestion,
  useBulkImportQuestions,
  useApplyQuestionImprovement
} from '@/src/hooks/use-questions';
import { useQuestionBankWorkflow } from '@/src/hooks/use-question-bank-workflow';

export default function QuestionBank() {
  const { profile } = useAuth();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [aiDialogOpen, setAiDialogOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [selectedQuestion, setSelectedQuestion] = useState<Question | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [assignmentFilter, setAssignmentFilter] = useState<string>('all');

  // React Query hooks
  const { data, isLoading, error } = useQuestionBankWorkflow();
  const questions = data?.questions || [];
  const assignments = data?.assignments || [];
  const createQuestionMutation = useCreateQuestion();
  const updateQuestionMutation = useUpdateQuestion();
  const deleteQuestionMutation = useDeleteQuestion();
  const bulkImportMutation = useBulkImportQuestions();
  const applyImprovementMutation = useApplyQuestionImprovement();

  // Filter questions based on search term, type filter, and assignment filter
  const filteredQuestions = useMemo(() => {
    let filtered = questions;

    if (searchTerm) {
      filtered = filtered.filter(q =>
        q.text.toLowerCase().includes(searchTerm.toLowerCase()) ||
        q.tags?.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }

    if (typeFilter !== 'all') {
      filtered = filtered.filter(q => q.type === typeFilter);
    }

    if (assignmentFilter !== 'all') {
      filtered = filtered.filter(q => q.assignment_id === assignmentFilter);
    }

    return filtered;
  }, [questions, searchTerm, typeFilter, assignmentFilter]);

  const handleSubmit = async (questionData: any) => {
    try {
      if (editingQuestion) {
        await updateQuestionMutation.mutateAsync({
          id: editingQuestion.id,
          data: questionData
        });
      } else {
        await createQuestionMutation.mutateAsync(questionData);
      }

      setDialogOpen(false);
      setEditingQuestion(null);
    } catch (error) {
      // Error handling is done in the mutation hooks
    }
  };

  const handleEdit = (question: Question) => {
    setEditingQuestion(question);
    setDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this question?')) return;

    try {
      await deleteQuestionMutation.mutateAsync(id);
    } catch (error) {
      // Error handling is done in the mutation hooks
    }
  };

  const handleAIAssistance = (question: Question) => {
    setSelectedQuestion(question);
    setAiDialogOpen(true);
  };

  const handleApplyImprovement = async (questionId: string, improvedText: string) => {
    try {
      await applyImprovementMutation.mutateAsync({
        questionId,
        improvedText
      });
    } catch (error) {
      // Error handling is done in the mutation hooks
    }
  };

  const handleBulkImport = async (importedQuestions: any[]) => {
    try {
      await bulkImportMutation.mutateAsync(importedQuestions);
      setUploadDialogOpen(false);
    } catch (error) {
      // Error handling is done in the mutation hooks
    }
  };

  if (isLoading) return (
    <div className="space-y-6" style={{ backgroundColor: '#222831', minHeight: '100vh', padding: '24px' }}>
      <div className="flex justify-between items-center">
        <div className="space-y-2">
          <div className="h-8 w-48 rounded" style={{ backgroundColor: '#393E46' }}></div>
          <div className="h-4 w-64 rounded" style={{ backgroundColor: '#393E46' }}></div>
        </div>
        <div className="h-10 w-32 rounded" style={{ backgroundColor: '#393E46' }}></div>
      </div>
      <Card className="border-0" style={{ backgroundColor: '#393E46' }}>
        <CardHeader>
          <div className="h-6 w-32 rounded" style={{ backgroundColor: '#222831' }}></div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex items-center space-x-4">
                <div className="h-4 w-full rounded" style={{ backgroundColor: '#222831' }}></div>
                <div className="h-4 w-20 rounded" style={{ backgroundColor: '#222831' }}></div>
                <div className="h-4 w-16 rounded" style={{ backgroundColor: '#222831' }}></div>
                <div className="h-8 w-24 rounded" style={{ backgroundColor: '#00ADB5' }}></div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );

  return (
    <div className="space-y-6" style={{ backgroundColor: '#222831', minHeight: '100vh', padding: '24px' }}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold" style={{ color: '#EEEEEE' }}>Question Bank</h1>
          <p style={{ color: '#EEEEEE', opacity: 0.7 }}>Manage your test questions</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" className="border-0" style={{ backgroundColor: '#393E46', color: '#EEEEEE' }}>
                <Upload className="mr-2 h-4 w-4" />
                Import File
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto border-0" style={{ backgroundColor: '#222831' }}>
              <DialogHeader>
                <DialogTitle style={{ color: '#EEEEEE' }}>Import Questions from File</DialogTitle>
              </DialogHeader>
              <div 
                className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-gray-400 transition-colors"
                onDrop={(e) => {
                  e.preventDefault()
                  const file = e.dataTransfer.files[0]
                  if (file) {
                    const reader = new FileReader()
                    reader.onload = (event) => {
                      try {
                        const content = event.target?.result as string
                        if (!content || content.trim() === '') {
                          throw new Error('File is empty')
                        }
                        
                        if (file.name.endsWith('.csv')) {
                          const lines = content.split('\n').filter(line => line.trim())
                          if (lines.length < 2) {
                            throw new Error('CSV file must have a header row and at least one question')
                          }
                          
                          const questions = lines.slice(1).map((line, index) => {
                            // Simple CSV split - handles empty fields correctly
                            const parts = line.split(',').map(p => p.replace(/"/g, '').trim())
                            while (parts.length < 10) parts.push('')
                            
                            const text = parts[0]
                            const type = parts[1]
                            const optionA = parts[2]
                            const optionB = parts[3]
                            const optionC = parts[4]
                            const optionD = parts[5]
                            const correct = parts[6]
                            const points = parts[7]
                            const tags = parts[8]
                            const assignmentName = parts[9]
                            
                            if (!text) {
                              throw new Error(`Row ${index + 2}: Question text is required`)
                            }
                            
                            const correctAnswer = correct
                            const questionType = type?.toUpperCase() || 'MCQ'
                            
                            if (!['MCQ', 'TRUE_FALSE', 'SHORT_ANSWER'].includes(questionType)) {
                              throw new Error(`Row ${index + 2}: Invalid question type '${questionType}'`)
                            }
                            
                            if (!correctAnswer) {
                              throw new Error(`Row ${index + 2}: Correct answer missing`)
                            }
                            
                            const parsedTags = tags?.split(';').map(t => t.trim()).filter(t => t) || []
                            const parsedPoints = parseInt(points || '1')
                            if (isNaN(parsedPoints) || parsedPoints < 1) {
                              throw new Error(`Row ${index + 2}: Points must be a positive number`)
                            }
                            
                            const question: any = {
                              text: text,
                              type: questionType,
                              correct_answer: correctAnswer,
                              points: parsedPoints,
                              tags: parsedTags,
                              assignment_name: assignmentName,
                              created_by: profile?.user_id
                            }
                            
                            if (questionType === 'MCQ') {
                              const options = [optionA, optionB, optionC, optionD]
                                .filter(opt => opt)
                              
                              if (options.length < 2) {
                                throw new Error(`Row ${index + 2}: MCQ must have at least 2 options`)
                              }
                              
                              if (!/^[A-D]$/i.test(correctAnswer)) {
                                throw new Error(`Row ${index + 2}: For MCQ, correct answer must be A, B, C, or D`)
                              }
                              
                              question.options = options
                            }
                            
                            console.log(`Row ${index + 2} parsed:`, {
                              text: text.substring(0, 50),
                              type: questionType,
                              correct_answer: correctAnswer,
                              options: question.options,
                              assignment_name: assignmentName
                            })
                            
                            return question
                          })
                          
                          if (questions.length === 0) {
                            throw new Error('No valid questions found in CSV')
                          }
                          
                          handleBulkImport(questions)
                        } else if (file.name.endsWith('.json')) {
                          const questions = JSON.parse(content)
                          if (!Array.isArray(questions) && typeof questions !== 'object') {
                            throw new Error('Invalid JSON format')
                          }
                          handleBulkImport(Array.isArray(questions) ? questions : [questions])
                        } else {
                          throw new Error('Only CSV and JSON files are supported')
                        }
                      } catch (error: any) {
                        bulkImportMutation.reset()
                        alert(`Import Error: ${error.message}`)
                      }
                    }
                    reader.onerror = () => {
                      alert('Error reading file')
                    }
                    reader.readAsText(file)
                  }
                }}
                onDragOver={(e) => e.preventDefault()}
              >
                <Upload className="mx-auto h-12 w-12 mb-4" style={{ color: '#00ADB5' }} />
                <p className="text-lg font-medium mb-2" style={{ color: '#EEEEEE' }}>Drop CSV or JSON file here</p>
                <p className="text-sm mb-2" style={{ color: '#EEEEEE', opacity: 0.7 }}>or</p>
                <input
                  type="file"
                  accept=".csv,.json"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) {
                      const event = new DragEvent('drop')
                      Object.defineProperty(event, 'dataTransfer', {
                        value: { files: [file] }
                      })
                      e.target.parentElement?.dispatchEvent(event)
                    }
                  }}
                  className="hidden"
                  id="file-upload"
                />
                <label htmlFor="file-upload">
                  <Button type="button" variant="outline" className="border-0" style={{ backgroundColor: '#00ADB5', color: '#EEEEEE' }} onClick={() => document.getElementById('file-upload')?.click()}>
                    Choose File
                  </Button>
                </label>
                
                <div className="mt-6 p-4 rounded-lg text-left" style={{ backgroundColor: '#393E46' }}>
                  <p className="font-semibold mb-2" style={{ color: '#00ADB5' }}>CSV Format Requirements:</p>
                  <div className="space-y-2 text-sm" style={{ color: '#EEEEEE' }}>
                    <p><span className="font-medium">Header Row:</span> Question,Type,OptionA,OptionB,OptionC,OptionD,Correct,Points,Tags,AssignmentName</p>
                    <div className="space-y-1">
                      <p><span className="font-medium">• Question:</span> The question text (required)</p>
                      <p><span className="font-medium">• Type:</span> MCQ, TRUE_FALSE, or SHORT_ANSWER (required)</p>
                      <p><span className="font-medium">• OptionA-D:</span> Answer options (required for MCQ, leave empty for others)</p>
                      <p><span className="font-medium">• Correct:</span> For MCQ use letter A/B/C/D</p>
                      <p><span className="font-medium">• Points:</span> Number of points (required, e.g., 1, 2, 5)</p>
                      <p><span className="font-medium">• Tags:</span> Semicolon-separated tags (e.g., math;algebra;basics)</p>
                      <p><span className="font-medium">• AssignmentName:</span> Format: "Subject - Grade - Section" (e.g., Mathematics - Grade 1 - A)</p>
                    </div>
                    <div className="mt-3 pt-3" style={{ borderTop: '1px solid #222831' }}>
                      <p className="font-medium mb-1">Example Rows:</p>
                      <code className="text-xs block" style={{ color: '#00ADB5' }}>What is 2+2?,MCQ,3,4,5,6,B,1,math;addition,Mathematics - Grade 1 - A</code>
                      <code className="text-xs block mt-1" style={{ color: '#00ADB5' }}>Earth is flat.,TRUE_FALSE,,,,,,,false,1,science;earth,EVS - Grade 1 - A</code>
                      <code className="text-xs block mt-1" style={{ color: '#00ADB5' }}>Name a color.,SHORT_ANSWER,,,,,red,2,colors;basics,English - Grade 1 - A</code>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="mt-4 p-3 rounded" style={{ backgroundColor: '#393E46' }}>
                <p className="text-sm font-medium mb-1" style={{ color: '#EEEEEE' }}>Important Notes:</p>
                <ul className="text-xs space-y-1" style={{ color: '#EEEEEE', opacity: 0.8 }}>
                  <li>• For MCQ: Use letters A, B, C, or D in the Correct column (system will convert to option text)</li>
                  <li>• For TRUE_FALSE: Use "True" or "False" in the Correct column</li>
                  <li>• For SHORT_ANSWER: Write the expected answer text in the Correct column</li>
                  <li>• Questions will only be imported if AssignmentName matches your existing assignments</li>
                  <li>• Empty columns should still have commas (e.g., ,,, for unused options)</li>
                </ul>
              </div>
            </DialogContent>
          </Dialog>
          
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={() => { setEditingQuestion(null); }} className="border-0" style={{ backgroundColor: '#00ADB5', color: '#EEEEEE' }}>
                <Plus className="mr-2 h-4 w-4" />
                Add Question
              </Button>
            </DialogTrigger>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto border-0" style={{ backgroundColor: '#222831' }}>
            <DialogHeader>
              <DialogTitle style={{ color: '#EEEEEE' }}>
                {editingQuestion ? 'Edit Question' : 'Create New Question'}
              </DialogTitle>
            </DialogHeader>
            <QuestionForm 
              editingQuestion={editingQuestion}
              onSubmit={handleSubmit}
            />
          </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Filters */}
      <Card className="border-0" style={{ backgroundColor: '#393E46' }}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2" style={{ color: '#EEEEEE' }}>
            <BookOpen className="h-5 w-5" style={{ color: '#00ADB5' }} />
            Questions ({filteredQuestions.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-3 h-4 w-4" style={{ color: '#00ADB5' }} />
              <Input
                placeholder="Search questions or tags..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 border-0"
                style={{ backgroundColor: '#222831', color: '#EEEEEE' }}
              />
            </div>
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-full sm:w-48 border-0" style={{ backgroundColor: '#222831', color: '#EEEEEE' }}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent style={{ backgroundColor: '#393E46', color: '#EEEEEE' }}>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="MCQ">Multiple Choice</SelectItem>
                <SelectItem value="TRUE_FALSE">True/False</SelectItem>
                <SelectItem value="SHORT_ANSWER">Short Answer</SelectItem>
              </SelectContent>
            </Select>
            <Select value={assignmentFilter} onValueChange={setAssignmentFilter}>
              <SelectTrigger className="w-full sm:w-48 border-0" style={{ backgroundColor: '#222831', color: '#EEEEEE' }}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent style={{ backgroundColor: '#393E46', color: '#EEEEEE' }}>
                <SelectItem value="all">All Assignments</SelectItem>
                {assignments.map((assignment: any) => (
                  <SelectItem key={assignment.id} value={assignment.id}>
                    {assignment.subject_name} - {assignment.section?.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {filteredQuestions.length === 0 ? (
            <div className="text-center py-12">
              <BookOpen className="mx-auto h-12 w-12 mb-4" style={{ color: '#00ADB5' }} />
              <h3 className="text-lg font-medium mb-2" style={{ color: '#EEEEEE' }}>No questions found</h3>
              <p className="mb-4" style={{ color: '#EEEEEE', opacity: 0.7 }}>
                {questions.length === 0 
                  ? "Create your first question to get started"
                  : "Try adjusting your search or filters"
                }
              </p>
              {questions.length === 0 && (
                <Button onClick={() => setDialogOpen(true)} className="border-0" style={{ backgroundColor: '#00ADB5', color: '#EEEEEE' }}>
                  <Plus className="mr-2 h-4 w-4" />
                  Create Question
                </Button>
              )}
            </div>
          ) : (
            <div>
              {/* Desktop Table */}
              <div className="hidden md:block">
                <div style={{ backgroundColor: '#222831', borderRadius: '8px' }}>
                  <Table>
                    <TableHeader>
                      <TableRow className="border-0">
                        <TableHead style={{ color: '#EEEEEE' }}>Question</TableHead>
                        <TableHead style={{ color: '#EEEEEE' }}>Type</TableHead>
                        <TableHead style={{ color: '#EEEEEE' }}>Points</TableHead>
                        <TableHead style={{ color: '#EEEEEE' }}>Tags</TableHead>
                        <TableHead style={{ color: '#EEEEEE' }}>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredQuestions.map((question: any) => (
                        <TableRow key={question.id} className="border-0" style={{ borderBottom: '1px solid #393E46' }}>
                          <TableCell className="max-w-md">
                            <p className="font-medium line-clamp-2" style={{ color: '#EEEEEE' }}>{question.text}</p>
                            {question.type === 'MCQ' && question.options && (
                              <p className="text-sm mt-1" style={{ color: '#EEEEEE', opacity: 0.7 }}>
                                {Array.isArray(question.options) 
                                  ? `${question.options.length} options`
                                  : 'Multiple choice'
                                }
                              </p>
                            )}
                            {question.type === 'TRUE_FALSE' && (
                              <p className="text-sm mt-1" style={{ color: '#EEEEEE', opacity: 0.7 }}>True or False</p>
                            )}
                            {question.type === 'SHORT_ANSWER' && (
                              <p className="text-sm mt-1" style={{ color: '#EEEEEE', opacity: 0.7 }}>Short answer required</p>
                            )}
                          </TableCell>
                          <TableCell>
                            <Badge className="border-0" style={{ backgroundColor: '#00ADB5', color: '#EEEEEE' }}>
                              {question.type === 'MCQ' ? 'Multiple Choice' : 
                               question.type === 'TRUE_FALSE' ? 'True/False' : 'Short Answer'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge className="border-0" style={{ backgroundColor: '#393E46', color: '#EEEEEE' }}>{question.points} pts</Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1">
                              {question.tags?.slice(0, 2).map(tag => (
                                <Badge key={tag} className="text-xs border-0" style={{ backgroundColor: '#393E46', color: '#EEEEEE' }}>
                                  {tag}
                                </Badge>
                              ))}
                              {question.tags && question.tags.length > 2 && (
                                <Badge className="text-xs border-0" style={{ backgroundColor: '#393E46', color: '#EEEEEE' }}>
                                  +{question.tags.length - 2}
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-2">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleAIAssistance(question)}
                                style={{ color: '#00ADB5' }}
                              >
                                <Sparkles className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleEdit(question)}
                                style={{ color: '#00ADB5' }}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDelete(question.id)}
                                style={{ color: '#00ADB5' }}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>

              {/* Mobile Cards */}
              <div className="md:hidden space-y-4">
                {filteredQuestions.map((question: any) => (
                  <Card key={question.id} className="border-0" style={{ backgroundColor: '#222831' }}>
                    <CardContent className="p-4">
                      <div className="space-y-3">
                        <div className="flex items-start justify-between">
                          <p className="font-medium text-sm" style={{ color: '#EEEEEE' }}>{question.text}</p>
                          <div className="flex gap-1 ml-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleAIAssistance(question)}
                              style={{ color: '#00ADB5' }}
                            >
                              <Sparkles className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEdit(question)}
                              style={{ color: '#00ADB5' }}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDelete(question.id)}
                              style={{ color: '#00ADB5' }}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge className="border-0" style={{ backgroundColor: '#00ADB5', color: '#EEEEEE' }}>
                            {question.type === 'MCQ' ? 'MCQ' : 
                             question.type === 'TRUE_FALSE' ? 'T/F' : 'Short'}
                          </Badge>
                          <Badge className="border-0" style={{ backgroundColor: '#393E46', color: '#EEEEEE' }}>{question.points} pts</Badge>
                        </div>
                        {question.tags && question.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {question.tags.slice(0, 3).map(tag => (
                              <Badge key={tag} className="text-xs border-0" style={{ backgroundColor: '#393E46', color: '#EEEEEE' }}>
                                {tag}
                              </Badge>
                            ))}
                            {question.tags.length > 3 && (
                              <Badge className="text-xs border-0" style={{ backgroundColor: '#393E46', color: '#EEEEEE' }}>
                                +{question.tags.length - 3}
                              </Badge>
                            )}
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* AI Assistance Dialog removed for build compatibility */}
    </div>
  );
}