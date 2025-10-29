import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { Card, CardContent, CardHeader, CardTitle } from '@/src/components/ui/card';
import { Button } from '@/src/components/ui/button';
import { Badge } from '@/src/components/ui/badge';
import { Progress } from '@/src/components/ui/progress';
import { Alert, AlertDescription } from '@/src/components/ui/alert';
import { useAuth } from '@/src/hooks/use-auth';
import { useToast } from '@/src/components/ui/use-toast';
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
      // In a real implementation, you'd fetch results from an API
      // For now, we'll get the score from URL params and create mock data
      const urlParams = new URLSearchParams(window.location.search);
      const score = parseInt(urlParams.get('score') || '0');

      // Mock results data - in real app, this would come from API
      const mockResults: TestResults = {
        testId: testId as string,
        testTitle: 'Mathematics Quiz',
        totalScore: score,
        maxScore: 100,
        timeSpent: 1800, // 30 minutes
        submittedAt: new Date().toISOString(),
        questionResults: [
          {
            questionId: 'q1',
            questionText: 'What is 2 + 2?',
            studentAnswer: 'C',
            correctAnswer: 'C',
            isCorrect: true,
            points: 10,
            explanation: '2 + 2 = 4, which corresponds to option C.'
          },
          {
            questionId: 'q2',
            questionText: 'What is the capital of France?',
            studentAnswer: 'A',
            correctAnswer: 'B',
            isCorrect: false,
            points: 0,
            explanation: 'The capital of France is Paris, which is option B.'
          }
        ],
        summary: {
          totalQuestions: 2,
          correctAnswers: score >= 50 ? 1 : 0,
          incorrectAnswers: score >= 50 ? 1 : 2,
          needsGrading: 0
        }
      };

      setResults(mockResults);
    } catch (error) {
      toast({
        title: 'Error loading results',
        description: 'Please try again',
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
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="text-muted-foreground">Loading results...</p>
        </div>
      </div>
    );
  }

  if (!results) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <AlertTriangle className="h-12 w-12 text-muted-foreground mx-auto" />
          <h2 className="text-xl font-semibold">Results Not Found</h2>
          <p className="text-muted-foreground">Unable to load test results.</p>
          <Button onClick={() => router.push('/student/tests')}>
            Back to Tests
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center mb-4">
            <Trophy className={`h-16 w-16 ${getScoreColor(results.totalScore)}`} />
          </div>
          <h1 className="text-3xl font-bold mb-2">Test Completed!</h1>
          <p className="text-muted-foreground">{results.testTitle}</p>
        </div>

        {/* Score Overview */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Trophy className="h-5 w-5" />
              Your Score
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center space-y-4">
              <div className="text-6xl font-bold">
                <span className={getScoreColor(results.totalScore)}>
                  {results.totalScore}%
                </span>
              </div>
              <Badge variant={getScoreBadgeVariant(results.totalScore)} className="text-lg px-4 py-2">
                {results.totalScore >= 80 ? 'Excellent!' :
                 results.totalScore >= 60 ? 'Good Job!' : 'Keep Trying!'}
              </Badge>
              <div className="grid grid-cols-2 gap-4 mt-6">
                <div className="text-center">
                  <div className="text-2xl font-bold text-primary">{results.summary.correctAnswers}</div>
                  <div className="text-sm text-muted-foreground">Correct</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-red-600">{results.summary.incorrectAnswers}</div>
                  <div className="text-sm text-muted-foreground">Incorrect</div>
                </div>
              </div>
              <div className="flex items-center justify-center gap-4 text-sm text-muted-foreground">
                <div className="flex items-center gap-1">
                  <Clock className="h-4 w-4" />
                  <span>Time: {formatTime(results.timeSpent)}</span>
                </div>
                <div className="flex items-center gap-1">
                  <CheckCircle className="h-4 w-4" />
                  <span>Submitted: {new Date(results.submittedAt).toLocaleString()}</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Performance Breakdown */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Performance Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span>Overall Performance</span>
                  <span>{results.totalScore}%</span>
                </div>
                <Progress value={results.totalScore} className="h-3" />
              </div>
              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <div className="text-2xl font-bold text-green-600">
                    {Math.round((results.summary.correctAnswers / results.summary.totalQuestions) * 100)}%
                  </div>
                  <div className="text-sm text-muted-foreground">Accuracy</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-blue-600">
                    {results.summary.totalQuestions}
                  </div>
                  <div className="text-sm text-muted-foreground">Total Questions</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-purple-600">
                    {Math.round(results.timeSpent / results.summary.totalQuestions)}s
                  </div>
                  <div className="text-sm text-muted-foreground">Avg per Question</div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Question Review */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Question Review</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {results.questionResults.map((question, index) => (
                <div key={question.questionId} className="border rounded-lg p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Badge variant="outline">Question {index + 1}</Badge>
                        <Badge
                          variant={question.isCorrect ? "default" : "destructive"}
                          className="flex items-center gap-1"
                        >
                          {question.isCorrect ? (
                            <CheckCircle className="h-3 w-3" />
                          ) : (
                            <XCircle className="h-3 w-3" />
                          )}
                          {question.isCorrect ? 'Correct' : 'Incorrect'}
                        </Badge>
                        <span className="text-sm text-muted-foreground">
                          {question.points} points
                        </span>
                      </div>
                      <p className="font-medium mb-2">{question.questionText}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground mb-1">Your Answer</p>
                      <p className={`text-sm p-2 rounded ${
                        question.isCorrect
                          ? 'bg-green-50 text-green-800 border border-green-200'
                          : 'bg-red-50 text-red-800 border border-red-200'
                      }`}>
                        {question.studentAnswer || 'No answer provided'}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground mb-1">Correct Answer</p>
                      <p className="text-sm p-2 bg-green-50 text-green-800 border border-green-200 rounded">
                        {question.correctAnswer}
                      </p>
                    </div>
                  </div>

                  {question.explanation && (
                    <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded">
                      <p className="text-sm font-medium text-blue-800 mb-1">Explanation</p>
                      <p className="text-sm text-blue-700">{question.explanation}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button asChild>
            <Link href="/student/tests">
              <Home className="h-4 w-4 mr-2" />
              Back to Tests
            </Link>
          </Button>
          <Button variant="outline">
            <Share2 className="h-4 w-4 mr-2" />
            Share Results
          </Button>
          <Button variant="outline">
            <RotateCcw className="h-4 w-4 mr-2" />
            Retake Test
          </Button>
        </div>
      </div>
    </div>
  );
}