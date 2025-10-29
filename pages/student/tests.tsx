import { Card, CardContent, CardHeader, CardTitle } from '@/src/components/ui/card';
import { Button } from '@/src/components/ui/button';
import { Badge } from '@/src/components/ui/badge';
import { Skeleton } from '@/src/components/ui/skeleton';
import { useAuth } from '@/src/hooks/use-auth';
import { useToast } from '@/src/components/ui/use-toast';
import { useStudentTests, type StudentTest } from '@/src/hooks/use-student-tests';
import AppLayout from '@/src/components/layout/AppLayout';
import {
  Clock,
  BookOpen,
  Play,
  CheckCircle,
  AlertCircle,
  Calendar,
  User
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useEffect } from 'react';
import { formatDistanceToNow, isAfter, isBefore } from 'date-fns';

export default function StudentTests() {
  const { user, profile, loading } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const { data: tests = [], isLoading, error } = useStudentTests();

  useEffect(() => {
    if (!loading && (!profile || profile.role !== 'STUDENT')) {
      router.push('/')
    }
  }, [profile, loading, router])

  if (loading || !profile || profile.role !== 'STUDENT') {
    return (
      <AppLayout>
        <div className="space-y-6">
          <div className="flex justify-between">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-10 w-32" />
          </div>
          <div className="grid gap-4">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        </div>
      </AppLayout>
    )
  }

  // Show error toast if there's an error
  if (error) {
    toast({
      title: 'Error loading tests',
      description: 'Please refresh the page to try again',
      variant: 'destructive'
    });
  }

  const getTestStatus = (test: StudentTest) => {
    const now = new Date();
    const start = test.window_start ? new Date(test.window_start) : null;
    const end = test.window_end ? new Date(test.window_end) : null;

    if (start && isBefore(now, start)) {
      return {
        status: 'scheduled',
        label: 'Scheduled',
        color: 'secondary',
        canTake: false
      };
    }
    if (end && isAfter(now, end)) {
      return {
        status: 'expired',
        label: 'Expired',
        color: 'destructive',
        canTake: false
      };
    }

    if (test.status === 'NOT_STARTED') {
      return {
        status: 'available',
        label: 'Available',
        color: 'default',
        canTake: true
      };
    }

    return {
      status: 'completed',
      label: test.status === 'GRADED' ? 'Completed' : 'In Progress',
      color: test.status === 'GRADED' ? 'default' : 'secondary',
      canTake: false
    };
  };

  const formatTimeRemaining = (endTime?: string) => {
    if (!endTime) return null;
    const end = new Date(endTime);
    const now = new Date();

    if (isAfter(now, end)) return 'Expired';

    const hours = Math.floor((end.getTime() - now.getTime()) / (1000 * 60 * 60));
    const minutes = Math.floor(((end.getTime() - now.getTime()) % (1000 * 60 * 60)) / (1000 * 60));

    if (hours > 0) {
      return `${hours}h ${minutes}m remaining`;
    }
    return `${minutes}m remaining`;
  };

  if (isLoading) {
    return (
      <AppLayout>
        <div className="space-y-6" style={{ backgroundColor: '#222831', minHeight: '100vh', padding: '24px' }}>
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <div className="h-8 w-48 rounded" style={{ backgroundColor: '#393E46' }}></div>
              <div className="h-4 w-64 rounded" style={{ backgroundColor: '#393E46' }}></div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <Card key={i} className="border-0" style={{ backgroundColor: '#393E46' }}>
                <CardHeader>
                  <div className="h-6 w-32 rounded" style={{ backgroundColor: '#222831' }}></div>
                  <div className="h-4 w-48 rounded" style={{ backgroundColor: '#222831' }}></div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center gap-4">
                    <div className="h-4 w-16 rounded" style={{ backgroundColor: '#222831' }}></div>
                    <div className="h-4 w-20 rounded" style={{ backgroundColor: '#222831' }}></div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="h-4 w-4 rounded" style={{ backgroundColor: '#222831' }}></div>
                    <div className="h-4 w-24 rounded" style={{ backgroundColor: '#222831' }}></div>
                  </div>
                  <div className="h-8 w-full rounded" style={{ backgroundColor: '#222831' }}></div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="space-y-6" style={{ backgroundColor: '#222831', minHeight: '100vh', padding: '24px' }}>
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold" style={{ color: '#EEEEEE' }}>My Tests</h1>
            <p style={{ color: '#EEEEEE', opacity: 0.7 }}>Available tests and your progress</p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-sm border-0" style={{ backgroundColor: '#00ADB5', color: '#EEEEEE' }}>
              {tests.length} tests available
            </Badge>
          </div>
        </div>

        {/* Tests Grid */}
        {tests.length === 0 ? (
          <Card className="border-0" style={{ backgroundColor: '#393E46' }}>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <BookOpen className="h-12 w-12 mb-4" style={{ color: '#00ADB5' }} />
              <h3 className="text-lg font-medium mb-2" style={{ color: '#EEEEEE' }}>No tests available</h3>
              <p className="text-center" style={{ color: '#EEEEEE', opacity: 0.7 }}>
                There are no tests available for you at the moment.<br />
                Check back later or contact your teacher.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {tests.map((test) => {
              const testStatus = getTestStatus(test);

              return (
                <Card key={test.id} className="hover:shadow-lg transition-shadow border-0" style={{ backgroundColor: '#393E46' }}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="text-lg line-clamp-2" style={{ color: '#EEEEEE' }}>{test.title}</CardTitle>
                        {test.description && (
                          <p className="text-sm mt-1 line-clamp-2" style={{ color: '#EEEEEE', opacity: 0.7 }}>
                            {test.description}
                          </p>
                        )}
                      </div>
                      <Badge className="border-0" style={{ backgroundColor: '#00ADB5', color: '#EEEEEE' }}>
                        {testStatus.label}
                      </Badge>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-4">
                    {/* Test Info */}
                    <div className="space-y-2">
                      <div className="flex items-center gap-4 text-sm" style={{ color: '#EEEEEE', opacity: 0.8 }}>
                        <div className="flex items-center gap-1">
                          <Clock className="h-4 w-4" style={{ color: '#00ADB5' }} />
                          <span>{test.duration} min</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <BookOpen className="h-4 w-4" style={{ color: '#00ADB5' }} />
                          <span>{test.subject}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 text-sm">
                        <User className="h-4 w-4" style={{ color: '#00ADB5' }} />
                        <span style={{ color: '#EEEEEE', opacity: 0.8 }}>
                          {test.teacher.first_name} {test.teacher.last_name}
                        </span>
                      </div>

                      {test.window_end && (
                        <div className="flex items-center gap-2 text-sm">
                          <Calendar className="h-4 w-4" style={{ color: '#00ADB5' }} />
                          <span style={{ color: '#EEEEEE', opacity: 0.8 }}>
                            {formatTimeRemaining(test.window_end)}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Score Display for Completed Tests */}
                    {test.status === 'GRADED' && test.scorePercentage !== undefined && test.scorePercentage !== null && (
                      <div className="p-3 border-0 rounded-lg" style={{ backgroundColor: '#00ADB5' }}>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <CheckCircle className="h-4 w-4" style={{ color: '#EEEEEE' }} />
                            <span className="text-sm font-medium" style={{ color: '#EEEEEE' }}>Score</span>
                          </div>
                          <span className="text-lg font-bold" style={{ color: '#EEEEEE' }}>{test.scorePercentage}%</span>
                        </div>
                      </div>
                    )}

                    {/* Action Button */}
                    <div className="pt-2">
                      {testStatus.canTake ? (
                        <Button asChild className="w-full border-0" style={{ backgroundColor: '#00ADB5', color: '#EEEEEE' }}>
                          <Link href={`/student/test/${test.id}`}>
                            <Play className="h-4 w-4 mr-2" />
                            Take Test
                          </Link>
                        </Button>
                      ) : test.status === 'GRADED' ? (
                        <Button variant="outline" asChild className="w-full border-0" style={{ backgroundColor: '#222831', color: '#EEEEEE' }}>
                          <Link href={`/student/test-results/${test.id}`}>
                            <CheckCircle className="h-4 w-4 mr-2" />
                            View Results
                          </Link>
                        </Button>
                      ) : test.status === 'SUBMITTED' ? (
                        <Button variant="outline" disabled className="w-full border-0" style={{ backgroundColor: '#222831', color: '#EEEEEE', opacity: 0.6 }}>
                          <AlertCircle className="h-4 w-4 mr-2" />
                          Pending Grade
                        </Button>
                      ) : (
                        <Button variant="outline" disabled className="w-full border-0" style={{ backgroundColor: '#222831', color: '#EEEEEE', opacity: 0.6 }}>
                          <Clock className="h-4 w-4 mr-2" />
                          {testStatus.label}
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </AppLayout>
  );
}