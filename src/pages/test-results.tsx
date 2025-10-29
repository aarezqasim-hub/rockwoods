import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { Button } from '@/src/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/src/components/ui/card';
import { Badge } from '@/src/components/ui/badge';
import { Progress } from '@/src/components/ui/progress';
import { CheckCircle, XCircle, Trophy, Home, RotateCcw } from 'lucide-react';
import { useAuth } from '@/src/hooks/use-auth';

interface TestResult {
  testId: string;
  score: number;
  maxScore: number;
  percentage: number;
  title: string;
  answers: any[];
}

export default function TestResults() {
  const router = useRouter();
  const { testId, score, maxScore, percentage } = router.query;
  const { profile } = useAuth();
  const [result, setResult] = useState<TestResult | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (testId && score && maxScore && percentage) {
      // Mock result data - would fetch from API
      const mockResult: TestResult = {
        testId: testId as string,
        score: parseInt(score as string),
        maxScore: parseInt(maxScore as string),
        percentage: parseInt(percentage as string),
        title: "Mathematics Quiz",
        answers: [
          {
            question: "What is 2 + 2?",
            yourAnswer: "C (4)",
            correctAnswer: "C (4)",
            isCorrect: true,
            points: 1
          },
          {
            question: "What is the capital of France?",
            yourAnswer: "B (Paris)",
            correctAnswer: "B (Paris)",
            isCorrect: true,
            points: 1
          }
        ]
      };

      setResult(mockResult);
      setLoading(false);
    }
  }, [testId, score, maxScore, percentage]);

  const getGradeColor = (percentage: number) => {
    if (percentage >= 90) return 'text-green-600';
    if (percentage >= 80) return 'text-blue-600';
    if (percentage >= 70) return 'text-yellow-600';
    if (percentage >= 60) return 'text-orange-600';
    return 'text-red-600';
  };

  const getGradeLetter = (percentage: number) => {
    if (percentage >= 90) return 'A';
    if (percentage >= 80) return 'B';
    if (percentage >= 70) return 'C';
    if (percentage >= 60) return 'D';
    return 'F';
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p>Loading results...</p>
        </div>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <XCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold mb-2">Results Not Found</h2>
          <p className="text-muted-foreground mb-4">Unable to load test results.</p>
          <Button onClick={() => router.push('/')}>
            <Home className="mr-2 h-4 w-4" />
            Go Home
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center mb-4">
            <Trophy className={`h-16 w-16 ${getGradeColor(result.percentage)}`} />
          </div>
          <h1 className="text-3xl font-bold mb-2">Test Completed!</h1>
          <p className="text-muted-foreground">{result.title}</p>
        </div>

        {/* Score Overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader className="text-center">
              <CardTitle className="text-4xl font-bold text-primary">
                {result.score}/{result.maxScore}
              </CardTitle>
              <p className="text-muted-foreground">Points Scored</p>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader className="text-center">
              <CardTitle className={`text-4xl font-bold ${getGradeColor(result.percentage)}`}>
                {result.percentage}%
              </CardTitle>
              <p className="text-muted-foreground">Percentage</p>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader className="text-center">
              <CardTitle className={`text-4xl font-bold ${getGradeColor(result.percentage)}`}>
                {getGradeLetter(result.percentage)}
              </CardTitle>
              <p className="text-muted-foreground">Grade</p>
            </CardHeader>
          </Card>
        </div>

        {/* Progress Bar */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Performance Overview</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between text-sm">
                <span>Score Progress</span>
                <span>{result.percentage}%</span>
              </div>
              <Progress value={result.percentage} className="h-3" />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>0%</span>
                <span>50%</span>
                <span>100%</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Detailed Results */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Question Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {result.answers.map((answer, index) => (
                <div key={index} className="border rounded-lg p-4">
                  <div className="flex items-start justify-between mb-2">
                    <h4 className="font-medium">{answer.question}</h4>
                    <div className="flex items-center gap-2">
                      {answer.isCorrect ? (
                        <CheckCircle className="h-5 w-5 text-green-500" />
                      ) : (
                        <XCircle className="h-5 w-5 text-red-500" />
                      )}
                      <Badge variant={answer.isCorrect ? "default" : "destructive"}>
                        {answer.points} pts
                      </Badge>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="font-medium text-muted-foreground">Your Answer:</span>
                      <p className={answer.isCorrect ? "text-green-600" : "text-red-600"}>
                        {answer.yourAnswer}
                      </p>
                    </div>
                    <div>
                      <span className="font-medium text-muted-foreground">Correct Answer:</span>
                      <p className="text-green-600">{answer.correctAnswer}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button onClick={() => router.push('/')} className="flex items-center gap-2">
            <Home className="h-4 w-4" />
            Go to Dashboard
          </Button>

          <Button variant="outline" onClick={() => router.back()} className="flex items-center gap-2">
            <RotateCcw className="h-4 w-4" />
            Take Another Test
          </Button>
        </div>
      </div>
    </div>
  );
}