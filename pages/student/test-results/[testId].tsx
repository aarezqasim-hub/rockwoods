import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { Card, CardContent, CardHeader, CardTitle } from '@/src/components/ui/card';
import { Button } from '@/src/components/ui/button';
import { Badge } from '@/src/components/ui/badge';
import { Progress } from '@/src/components/ui/progress';
import { Alert, AlertDescription } from '@/src/components/ui/alert';
import { useAuth } from '@/src/hooks/use-auth';
import { useToast } from '@/src/components/ui/use-toast';
import { apiClient } from '@/src/lib/api-client';
import {
  Trophy,
  Clock,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Home,
  RotateCcw,
  Share2
} from 'lucide-react';
import Link from 'next/link';

interface QuestionResult {
  questionId: string;
  questionText: string;
  questionType: string;
  options?: string[];
  studentAnswer: string;
  correctAnswer: string;
  isCorrect: boolean | null;
  points: number;
  explanation?: string;
}

interface TestResults {
  testId: string;
  testTitle: string;
  totalScore: number;
  maxScore: number;
  timeSpent: number;
  submittedAt: string;
  questionResults: QuestionResult[];
  summary: {
    totalQuestions: number;
    correctAnswers: number;
    incorrectAnswers: number;
    needsGrading: number;
  };
}

export default function TestResults() {
  const router = useRouter();
  const { testId } = router.query;
  const { user } = useAuth();
  const { toast } = useToast();

  const [results, setResults] = useState<TestResults | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (testId && user?.id) {
      fetchResults();
    }
  }, [testId, user]);

  const fetchResults = async () => {
    if (!user?.id || !testId) return;

    try {
      const results: TestResults = await apiClient.tests.getResults(testId as string);
      setResults(results);
    } catch (error: any) {
      console.error('Error fetching results:', error);
      toast({
        title: 'Error loading results',
        description: error.message || 'Please try again',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getScoreBadgeVariant = (score: number) => {
    if (score >= 80) return 'default';
    if (score >= 60) return 'secondary';
    return 'destructive';
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: '#222831' }}>
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 mx-auto" style={{ borderColor: '#00ADB5' }}></div>
          <p style={{ color: '#EEEEEE', opacity: 0.7 }}>Loading results...</p>
        </div>
      </div>
    );
  }

  if (!results) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: '#222831' }}>
        <div className="text-center space-y-4">
          <AlertTriangle className="h-12 w-12 mx-auto" style={{ color: '#00ADB5' }} />
          <h2 className="text-xl font-semibold" style={{ color: '#EEEEEE' }}>Results Not Found</h2>
          <p style={{ color: '#EEEEEE', opacity: 0.7 }}>Unable to load test results.</p>
          <Button onClick={() => router.push('/student/tests')} className="border-0" style={{ backgroundColor: '#00ADB5', color: '#EEEEEE' }}>
            Back to Tests
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#222831' }}>
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Header */}
        <div className="mb-8">
          <div className="flex justify-between items-center mb-6">
            <Button asChild className="border-0" style={{ backgroundColor: '#00ADB5', color: '#EEEEEE' }}>
              <Link href="/">
                <Home className="h-4 w-4 mr-2" />
                Back to Dashboard
              </Link>
            </Button>
          </div>
          <div className="text-center">
            <div className="flex items-center justify-center mb-4">
              <Trophy className="h-16 w-16" style={{ color: '#00ADB5' }} />
            </div>
            <h1 className="text-3xl font-bold" style={{ color: '#EEEEEE' }}>Test Completed!</h1>
            <p style={{ color: '#EEEEEE', opacity: 0.7 }}>{results.testTitle}</p>
          </div>
        </div>

        {/* Score Overview */}
        <Card className="mb-8 border-0" style={{ backgroundColor: '#393E46' }}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2" style={{ color: '#EEEEEE' }}>
              <Trophy className="h-5 w-5" style={{ color: '#00ADB5' }} />
              Your Score
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center space-y-4">
              <div className="text-6xl font-bold">
                <span style={{ color: '#00ADB5' }}>
                  {results.totalScore}%
                </span>
              </div>
              <Badge variant={getScoreBadgeVariant(results.totalScore)} className="text-lg px-4 py-2">
                {results.totalScore >= 80 ? 'Excellent!' :
                 results.totalScore >= 60 ? 'Good Job!' : 'Keep Trying!'}
              </Badge>
              <div className="grid grid-cols-2 gap-4 mt-6">
                <div className="text-center">
                  <div className="text-2xl font-bold" style={{ color: '#00ADB5' }}>
                    {results.summary.correctAnswers}
                  </div>
                  <div className="text-sm" style={{ color: '#EEEEEE', opacity: 0.7 }}>Correct</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold" style={{ color: '#00ADB5' }}>
                    {results.summary.incorrectAnswers}
                  </div>
                  <div className="text-sm" style={{ color: '#EEEEEE', opacity: 0.7 }}>Incorrect</div>
                </div>
              </div>
              <div className="flex items-center justify-center gap-4 text-sm" style={{ color: '#EEEEEE', opacity: 0.7 }}>
                <div className="flex items-center gap-1">
                  <Clock className="h-4 w-4" style={{ color: '#00ADB5' }} />
                  <span>Time: {formatTime(results.timeSpent)}</span>
                </div>
                <div className="flex items-center gap-1">
                  <CheckCircle className="h-4 w-4" style={{ color: '#00ADB5' }} />
                  <span>Submitted: {new Date(results.submittedAt).toLocaleString()}</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Performance Breakdown */}
        <Card className="mb-8 border-0" style={{ backgroundColor: '#393E46' }}>
          <CardHeader>
            <CardTitle style={{ color: '#EEEEEE' }}>Performance Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-sm mb-2" style={{ color: '#EEEEEE' }}>
                  <span>Overall Performance</span>
                  <span>{results.totalScore}%</span>
                </div>
                <Progress value={results.totalScore} className="h-3" />
              </div>
              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <div className="text-2xl font-bold" style={{ color: '#00ADB5' }}>
                    {Math.round((results.summary.correctAnswers / results.summary.totalQuestions) * 100)}%
                  </div>
                  <div className="text-sm" style={{ color: '#EEEEEE', opacity: 0.7 }}>Accuracy</div>
                </div>
                <div>
                  <div className="text-2xl font-bold" style={{ color: '#00ADB5' }}>
                    {results.summary.totalQuestions}
                  </div>
                  <div className="text-sm" style={{ color: '#EEEEEE', opacity: 0.7 }}>Total Questions</div>
                </div>
                <div>
                  <div className="text-2xl font-bold" style={{ color: '#00ADB5' }}>
                    {Math.round(results.timeSpent / results.summary.totalQuestions)}s
                  </div>
                  <div className="text-sm" style={{ color: '#EEEEEE', opacity: 0.7 }}>Avg per Question</div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Question Review */}
        <Card className="mb-8 border-0" style={{ backgroundColor: '#393E46' }}>
          <CardHeader>
            <CardTitle style={{ color: '#EEEEEE' }}>Question Review</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {results.questionResults.map((question, index) => (
                <div key={question.questionId} className="border-0 rounded-lg p-4" style={{ backgroundColor: '#222831' }}>
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Badge className="border-0" style={{ backgroundColor: '#00ADB5', color: '#EEEEEE' }}>Question {index + 1}</Badge>
                        <Badge
                          className="flex items-center gap-1 border-0"
                          style={{ backgroundColor: question.isCorrect ? '#00ADB5' : '#393E46', color: '#EEEEEE' }}
                        >
                          {question.isCorrect ? (
                            <CheckCircle className="h-3 w-3" />
                          ) : (
                            <XCircle className="h-3 w-3" />
                          )}
                          {question.isCorrect ? 'Correct' : 'Incorrect'}
                        </Badge>
                        <span className="text-sm" style={{ color: '#EEEEEE', opacity: 0.7 }}>
                          {question.points} points
                        </span>
                      </div>
                      <p className="font-medium mb-2" style={{ color: '#EEEEEE' }}>{question.questionText}</p>
                    </div>
                  </div>

                  {/* Show all options for MCQ questions */}
                  {question.questionType === 'MCQ' && question.options && (
                    <div className="mb-4">
                      <p className="text-sm font-medium mb-2" style={{ color: '#EEEEEE', opacity: 0.8 }}>Answer Choices</p>
                      <div className="space-y-2">
                        {question.options.map((option, optIndex) => {
                          const optionLetter = String.fromCharCode(65 + optIndex); // A, B, C, D
                          const isStudentAnswer = question.studentAnswer?.toUpperCase() === optionLetter;
                          const isCorrectAnswer = question.correctAnswer === option;

                          return (
                            <div
                              key={optIndex}
                              className="p-3 rounded-lg border-0"
                              style={{
                                backgroundColor: isCorrectAnswer ? '#00ADB5' : isStudentAnswer ? '#393E46' : '#393E46',
                                color: '#EEEEEE'
                              }}
                            >
                              <div className="flex items-center gap-3">
                                <div className="w-6 h-6 rounded-full border-2 flex items-center justify-center text-sm font-medium" style={{
                                  borderColor: isCorrectAnswer ? '#EEEEEE' : isStudentAnswer ? '#EEEEEE' : '#EEEEEE',
                                  backgroundColor: isCorrectAnswer ? '#EEEEEE' : isStudentAnswer ? '#EEEEEE' : 'transparent',
                                  color: isCorrectAnswer ? '#00ADB5' : isStudentAnswer ? '#393E46' : '#EEEEEE'
                                }}>
                                  {isCorrectAnswer ? '✓' : optionLetter}
                                </div>
                                <span className="flex-1">{option}</span>
                                {isCorrectAnswer && (
                                  <Badge className="text-xs border-0" style={{ backgroundColor: '#EEEEEE', color: '#00ADB5' }}>Correct</Badge>
                                )}
                                {isStudentAnswer && !isCorrectAnswer && (
                                  <Badge className="text-xs border-0" style={{ backgroundColor: '#EEEEEE', color: '#393E46' }}>Your Choice</Badge>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Show simple answer comparison for non-MCQ */}
                  {question.questionType !== 'MCQ' && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm font-medium mb-1" style={{ color: '#EEEEEE', opacity: 0.8 }}>Your Answer</p>
                        <p className="text-sm p-2 rounded border-0" style={{
                          backgroundColor: question.isCorrect ? '#00ADB5' : '#393E46',
                          color: '#EEEEEE'
                        }}>
                          {question.studentAnswer || 'No answer provided'}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm font-medium mb-1" style={{ color: '#EEEEEE', opacity: 0.8 }}>Correct Answer</p>
                        <p className="text-sm p-2 rounded border-0" style={{ backgroundColor: '#00ADB5', color: '#EEEEEE' }}>
                          {question.correctAnswer}
                        </p>
                      </div>
                    </div>
                  )}

                  {question.explanation && (
                    <div className="mt-3 p-3 rounded border-0" style={{ backgroundColor: '#393E46' }}>
                      <p className="text-sm font-medium mb-1" style={{ color: '#00ADB5' }}>Explanation</p>
                      <p className="text-sm" style={{ color: '#EEEEEE' }}>{question.explanation}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>


      </div>
    </div>
  );
}