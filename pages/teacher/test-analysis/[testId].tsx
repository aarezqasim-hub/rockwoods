import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { Card, CardContent, CardHeader, CardTitle } from '@/src/components/ui/card';
import { Button } from '@/src/components/ui/button';
import { Badge } from '@/src/components/ui/badge';
import { Progress } from '@/src/components/ui/progress';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/src/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/src/components/ui/dialog';
import { useAuth } from '@/src/hooks/use-auth';
import { useToast } from '@/src/components/ui/use-toast';
import {
  BarChart3,
  Users,
  Clock,
  TrendingUp,
  Award,
  AlertCircle,
  CheckCircle,
  ArrowLeft
} from 'lucide-react';
import Link from 'next/link';

interface StudentResult {
  id: string;
  studentName: string;
  score: number;
  timeSpent: number;
  submittedAt: string;
  status: 'GRADED' | 'SUBMITTED' | 'IN_PROGRESS';
}

interface TestAnalytics {
  testId: string;
  testTitle: string;
  testDescription?: string;
  totalAttempts: number;
  averageScore: number;
  completionRate: number;
  averageTime: number;
  scoreDistribution: {
    range: string;
    count: number;
    percentage: number;
  }[];
  studentResults: StudentResult[];
}

export default function TestAnalysis() {
  const router = useRouter();
  const { testId } = router.query;
  const { user, session } = useAuth();
  const { toast } = useToast();

  const [analytics, setAnalytics] = useState<TestAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedAttempt, setSelectedAttempt] = useState<string | null>(null);
  const [attemptDetails, setAttemptDetails] = useState<any>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  useEffect(() => {
    if (testId && user?.id && session?.access_token) {
      fetchAnalytics();
    }
  }, [testId, user, session]);

  const fetchAnalytics = async () => {
    if (!user?.id || !testId || !session?.access_token) return;

    try {
      const token = session?.access_token
      const response = await fetch(`/api/teacher/test-analytics/${testId}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })

      if (!response.ok) {
        throw new Error('Failed to fetch analytics')
      }

      const analytics = await response.json()
      setAnalytics(analytics);
    } catch (error) {
      toast({
        title: 'Error loading analytics',
        description: 'Please try again',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchDetails = async () => {
    if (!selectedAttempt || !session?.access_token) return;

    setDetailsLoading(true);
    try {
      const response = await fetch(`/api/teacher/test-attempt/${selectedAttempt}`, {
        headers: {
          Authorization: `Bearer ${session.access_token}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch attempt details');
      }

      const data = await response.json();
      setAttemptDetails(data);
    } catch (error) {
      console.error('Error fetching attempt details:', error);
      toast({
        title: 'Error',
        description: 'Failed to load attempt details',
        variant: 'destructive'
      });
    } finally {
      setDetailsLoading(false);
    }
  };

  useEffect(() => {
    if (selectedAttempt) {
      fetchDetails();
    } else {
      setAttemptDetails(null);
    }
  }, [selectedAttempt, session?.access_token]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="text-muted-foreground">Loading analytics...</p>
        </div>
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <AlertCircle className="h-12 w-12 text-muted-foreground mx-auto" />
          <h2 className="text-xl font-semibold">Analytics Not Found</h2>
          <p className="text-muted-foreground">Unable to load test analytics.</p>
          <Button onClick={() => router.back()}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Go Back
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        {/* Header */}
        <div className="mb-8">
          <Button variant="outline" size="sm" onClick={() => router.back()} className="mb-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Dashboard
          </Button>
          <h1 className="text-3xl font-bold">Test Analytics</h1>
          <p className="text-muted-foreground">{analytics.testTitle}</p>
          {analytics.testDescription && (
            <p className="text-sm text-muted-foreground mt-1">{analytics.testDescription}</p>
          )}
        </div>

        {/* Overview Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Attempts</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{analytics.totalAttempts}</div>
              <p className="text-xs text-muted-foreground">
                {analytics.completionRate}% completion rate
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Average Score</CardTitle>
              <Award className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{analytics.averageScore}%</div>
              <p className="text-xs text-muted-foreground">
                Class performance
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Average Time</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatTime(analytics.averageTime)}</div>
              <p className="text-xs text-muted-foreground">
                Time spent per student
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Score Distribution */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Score Distribution
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {analytics.scoreDistribution.map((range, index) => (
                <div key={index} className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex justify-between text-sm mb-1">
                      <span>{range.range}</span>
                      <span>{range.count} students ({range.percentage}%)</span>
                    </div>
                    <Progress value={range.percentage} className="h-2" />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Student Results Table */}
        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Student Results ({analytics.studentResults.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student Name</TableHead>
                  <TableHead>Score</TableHead>
                  <TableHead>Time Spent</TableHead>
                  <TableHead>Submitted</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {analytics.studentResults.map((result) => (
                  <TableRow key={result.id}>
                    <TableCell className="font-medium">
                      <Button
                        variant="link"
                        onClick={() => setSelectedAttempt(result.id)}
                        className="p-0 h-auto"
                      >
                        {result.studentName}
                      </Button>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span className={`font-bold ${getScoreColor(result.score)}`}>
                          {result.score}%
                        </span>
                        <Progress value={result.score} className="w-16 h-2" />
                      </div>
                    </TableCell>
                    <TableCell>{formatTime(result.timeSpent)}</TableCell>
                    <TableCell>
                      {new Date(result.submittedAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <Badge variant={
                        result.status === 'GRADED' ? 'default' :
                        result.status === 'SUBMITTED' ? 'secondary' : 'outline'
                      }>
                        {result.status === 'GRADED' ? 'Graded' :
                         result.status === 'SUBMITTED' ? 'Submitted' : 'In Progress'}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Dialog open={selectedAttempt !== null} onOpenChange={(open) => setSelectedAttempt(open ? selectedAttempt! : null)}>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
            {selectedAttempt && (
              <DialogHeader>
                <DialogTitle>Performance Details</DialogTitle>
              </DialogHeader>
            )}
            {detailsLoading ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              </div>
            ) : attemptDetails ? (
              <div className="space-y-6 p-4">
                {/* Summary Header */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                  <div className="flex flex-col">
                    <span className="text-sm text-muted-foreground">Student</span>
                    <span className="font-medium">{attemptDetails.student.name}</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-sm text-muted-foreground">Test</span>
                    <span className="font-medium">{attemptDetails.test.title}</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-sm text-muted-foreground">Total Score</span>
                    <span className="font-medium">
                      {analytics?.studentResults.find(r => r.id === selectedAttempt)?.score || 0}%
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-sm text-muted-foreground">Time Spent</span>
                    <span className="font-medium">{formatTime(attemptDetails.attempt.timeSpent)}</span>
                  </div>
                </div>

                {/* Question Details */}
                <div>
                  <h3 className="text-lg font-semibold mb-4 border-b pb-2">Question Details</h3>
                  {attemptDetails.questionDetails.map((qd: any, index: number) => (
                    <Card key={index} className="mb-4">
                      <CardContent className="pt-4">
                        <div className="mb-3">
                          <p className="font-medium text-base">{qd.question.text}</p>
                        </div>
                        {qd.question.options && (
                          <div className="mb-4">
                            {qd.answer?.answer && (
                              <div className="mb-2">
                                <span className="text-sm text-muted-foreground">Student Answer: </span>
                                <span className="font-medium">{qd.answer.answer}</span>
                              </div>
                            )}
                            <ul className="space-y-1">
                              {qd.question.options.map((option: string, optIndex: number) => (
                                <li
                                  key={optIndex}
                                  className={`py-1 px-2 rounded-md ${
                                    qd.answer?.answer === option
                                      ? 'bg-blue-50 border border-blue-200 text-blue-800 font-medium'
                                      : 'text-foreground'
                                  }`}
                                >
                                  • {option} {qd.answer?.answer === option ? '(Selected)' : ''}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                        
                        {!qd.question.options && qd.answer?.answer && (
                          <div className="mb-4">
                            <p className="text-sm text-muted-foreground">
                              Student Answer: <span className="font-medium">{qd.answer.answer}</span>
                            </p>
                          </div>
                        )}
                        <div className="flex justify-between items-center pt-2 border-t">
                          <Badge
                            variant={
                              !qd.answer?.chosen ? 'secondary'
                              : qd.answer?.is_correct ? 'default'
                              : 'destructive'
                            }
                          >
                            {!qd.answer?.chosen ? 'Unanswered'
                              : qd.answer?.is_correct ? 'Correct'
                              : 'Incorrect'}
                          </Badge>
                          <div className="text-sm font-medium">
                            {qd.answer?.earned_points || 0} / {qd.question.points} points
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            ) : (
              <div className="p-8 text-center">
                <p className="text-muted-foreground">No details available</p>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}