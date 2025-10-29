import { Card, CardContent, CardHeader, CardTitle } from '@/src/components/ui/card';
import { Button } from '@/src/components/ui/button';
import { Badge } from '@/src/components/ui/badge';
import { Skeleton } from '@/src/components/ui/skeleton';
import { StatsCard } from '@/src/components/dashboard/StatsCard';
import { useAuth } from '@/src/hooks/use-auth';
import { useStudentDashboard } from '@/src/hooks/use-student-dashboard';
import { useToast } from '@/src/components/ui/use-toast';
import { 
  Clock, 
  BookOpen, 
  Award, 
  TrendingUp, 
  Play,
  CheckCircle,
  AlertCircle
} from 'lucide-react';
import Link from "next/link";
import { formatDistanceToNow } from 'date-fns';
import { useEffect } from 'react';

export default function StudentDashboard() {
  const { user, profile } = useAuth();
  const { toast } = useToast();

  const {
    data: dashboardData,
    isLoading,
    error,
    isError
  } = useStudentDashboard();

  // Show error toast if there's an error
  useEffect(() => {
    if (isError && error) {
      console.error('Dashboard data fetch error:', error);
      toast({
        title: 'Error loading dashboard',
        description: 'Please refresh the page to try again',
        variant: 'destructive'
      });
    }
  }, [isError, error, toast]);


  // Show error state if there's an error
  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4" style={{ backgroundColor: '#222831' }}>
        <div className="text-center">
          <h2 className="text-2xl font-semibold mb-2" style={{ color: '#EEEEEE' }}>Unable to load dashboard</h2>
          <p className="mb-4" style={{ color: '#EEEEEE', opacity: 0.7 }}>
            There was a problem loading your dashboard data. Please try again.
          </p>
          <Button
            onClick={() => window.location.reload()}
            className="border-0"
            style={{ backgroundColor: '#00ADB5', color: '#EEEEEE' }}
          >
            Refresh Page
          </Button>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-6" style={{ backgroundColor: '#222831', minHeight: '100vh', padding: '24px' }}>
        {/* Stats Grid Skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[...Array(2)].map((_, i) => (
            <Card key={i} className="border-0" style={{ backgroundColor: '#393E46' }}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <div className="h-4 w-24 rounded" style={{ backgroundColor: '#222831' }}></div>
                <div className="h-4 w-4 rounded" style={{ backgroundColor: '#222831' }}></div>
              </CardHeader>
              <CardContent>
                <div className="h-8 w-16 mb-2 rounded" style={{ backgroundColor: '#222831' }}></div>
                <div className="h-3 w-32 rounded" style={{ backgroundColor: '#222831' }}></div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Class Info Skeleton */}
        <Card className="border-0" style={{ backgroundColor: '#393E46' }}>
          <CardHeader>
            <div className="h-6 w-40 rounded" style={{ backgroundColor: '#222831' }}></div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="h-16 w-full rounded" style={{ backgroundColor: '#222831' }}></div>
              <div>
                <div className="h-5 w-32 mb-3 rounded" style={{ backgroundColor: '#222831' }}></div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {[...Array(4)].map((_, i) => (
                    <div key={i} className="h-16 w-full rounded" style={{ backgroundColor: '#222831' }}></div>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Available Tests Skeleton */}
        <Card className="border-0" style={{ backgroundColor: '#393E46' }}>
          <CardHeader>
            <div className="h-6 w-40 rounded" style={{ backgroundColor: '#222831' }}></div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="flex items-center justify-between p-4 border-0 rounded-lg" style={{ backgroundColor: '#222831' }}>
                  <div className="flex-1 space-y-2">
                    <div className="h-5 w-48 rounded" style={{ backgroundColor: '#393E46' }}></div>
                    <div className="h-4 w-64 rounded" style={{ backgroundColor: '#393E46' }}></div>
                    <div className="flex items-center space-x-2">
                      <div className="h-5 w-16 rounded" style={{ backgroundColor: '#393E46' }}></div>
                      <div className="h-3 w-32 rounded" style={{ backgroundColor: '#393E46' }}></div>
                    </div>
                  </div>
                  <div className="h-8 w-24 rounded" style={{ backgroundColor: '#393E46' }}></div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6" style={{ backgroundColor: '#222831', minHeight: '100vh', padding: '24px' }}>
      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="border-0" style={{ backgroundColor: '#393E46' }}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium" style={{ color: '#EEEEEE' }}>Available Tests</CardTitle>
            <BookOpen className="h-4 w-4" style={{ color: '#00ADB5' }} />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" style={{ color: '#EEEEEE' }}>{dashboardData?.availableTests?.length || 0}</div>
            <p className="text-xs" style={{ color: '#EEEEEE', opacity: 0.7 }}>Tests available</p>
          </CardContent>
        </Card>
        <Card className="border-0" style={{ backgroundColor: '#393E46' }}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium" style={{ color: '#EEEEEE' }}>Completed</CardTitle>
            <CheckCircle className="h-4 w-4" style={{ color: '#00ADB5' }} />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" style={{ color: '#EEEEEE' }}>{dashboardData?.stats.completedTests || 0}</div>
            <p className="text-xs" style={{ color: '#EEEEEE', opacity: 0.7 }}>Tests finished</p>
          </CardContent>
        </Card>
      </div>

      {/* Class and Subjects Information */}
      <Card className="border-0" style={{ backgroundColor: '#393E46' }}>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2" style={{ color: '#EEEEEE' }}>
            <BookOpen className="h-5 w-5" style={{ color: '#00ADB5' }} />
            <span>My Class & Subjects</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {dashboardData?.enrollmentData ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 rounded-lg" style={{ backgroundColor: '#222831' }}>
                <div>
                  <h3 className="font-semibold text-lg" style={{ color: '#FFFFFF' }}>
                    {dashboardData.enrollmentData.section?.class?.name} - {dashboardData.enrollmentData.section?.name}
                  </h3>
                  <p className="text-sm" style={{ color: '#FFFFFF', opacity: 0.8 }}>
                    Grade {dashboardData.enrollmentData.section?.grade}
                  </p>
                </div>
                <Badge variant="secondary" className="text-sm border-0" style={{ backgroundColor: '#00ADB5', color: '#FFFFFF' }}>
                  Enrolled
                </Badge>
              </div>

              <div>
                <h4 className="font-medium mb-3" style={{ color: '#FFFFFF' }}>Subjects & Teachers</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {dashboardData.enrollmentData.section?.assignments?.map((assignment: any) => (
                    <div
                      key={assignment.id}
                      className="flex items-center justify-between p-3 border-0 rounded-lg transition-colors"
                      style={{ backgroundColor: '#222831' }}
                    >
                      <div className="flex-1">
                        <p className="font-medium text-sm" style={{ color: '#FFFFFF' }}>{assignment.subject_name}</p>
                        <p className="text-xs" style={{ color: '#FFFFFF', opacity: 0.7 }}>
                          {assignment.teacher?.first_name} {assignment.teacher?.last_name}
                        </p>
                      </div>
                      <Badge variant="outline" className="text-xs border-0" style={{ backgroundColor: '#00ADB5', color: '#FFFFFF' }}>
                        Teacher
                      </Badge>
                    </div>
                  )) || []}
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-8">
              <AlertCircle className="h-12 w-12 mx-auto mb-4" style={{ color: '#00ADB5' }} />
              <h3 className="font-medium text-lg mb-2" style={{ color: '#FFFFFF' }}>Not Enrolled Yet</h3>
              <p className="mb-4" style={{ color: '#FFFFFF', opacity: 0.7 }}>
                You haven't been enrolled in any classes yet. Please contact your administrator to get enrolled.
              </p>
              <Badge variant="outline" className="border-0" style={{ backgroundColor: '#00ADB5', color: '#FFFFFF' }}>
                Pending Enrollment
              </Badge>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Available Tests */}
      <Card className="border-0" style={{ backgroundColor: '#393E46' }}>
        <CardHeader>
          <CardTitle className="flex items-center justify-between" style={{ color: '#EEEEEE' }}>
            <div className="flex items-center space-x-2">
              <Play className="h-5 w-5" style={{ color: '#00ADB5' }} />
              <span>Available Tests</span>
            </div>
            <Button variant="outline" size="sm" asChild className="border-0" style={{ backgroundColor: '#00ADB5', color: '#EEEEEE' }}>
              <Link href="/student/tests">View All</Link>
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {dashboardData?.availableTests.length === 0 ? (
            <p className="text-center py-8" style={{ color: '#FFFFFF', opacity: 0.7 }}>
              No tests available at the moment
            </p>
          ) : (
            <div className="space-y-4">
              {dashboardData?.availableTests.map((test: any) => {
                const canTakeTest = test.status === 'NOT_STARTED';
                const isGraded = test.status === 'GRADED';
                const isPendingGrade = test.status === 'SUBMITTED';

                return (
                  <div
                    key={test.id}
                    className="flex items-center justify-between p-4 border-0 rounded-lg transition-colors"
                    style={{ backgroundColor: '#222831' }}
                  >
                    <div className="flex-1">
                      <h3 className="font-medium" style={{ color: '#FFFFFF' }}>{test.title}</h3>
                      <p className="text-sm" style={{ color: '#FFFFFF', opacity: 0.8 }}>
                        {test.subject} • {test.section} • {test.class} • {test.duration} minutes
                      </p>
                      <div className="flex items-center space-x-2 mt-2">
                        <Badge className="border-0" style={{ backgroundColor: '#00ADB5', color: '#FFFFFF' }}>
                          {test.status === 'NOT_STARTED' ? 'Available' :
                           test.status === 'SUBMITTED' ? 'Pending Grade' :
                           test.status === 'GRADED' ? 'Graded' : test.status}
                        </Badge>
                        {test.teacher && (
                          <span className="text-xs" style={{ color: '#FFFFFF', opacity: 0.7 }}>
                            by {test.teacher.first_name} {test.teacher.last_name}
                          </span>
                        )}
                        {isGraded && test.scorePercentage !== null && (
                          <span className="text-xs font-medium" style={{ color: '#00ADB5' }}>
                            Score: {test.scorePercentage}%
                          </span>
                        )}
                      </div>
                    </div>
                    {canTakeTest && (
                      <Button asChild size="sm" className="border-0" style={{ backgroundColor: '#00ADB5', color: '#FFFFFF' }}>
                        <Link href={`/student/test/${test.id}`}>
                          Take Test
                        </Link>
                      </Button>
                    )}
                    {isGraded && (
                      <Button variant="outline" size="sm" asChild className="border-0" style={{ backgroundColor: '#00ADB5', color: '#FFFFFF' }}>
                        <Link href={`/student/test-results/${test.id}`}>
                          View Results
                        </Link>
                      </Button>
                    )}
                    {isPendingGrade && (
                      <Button variant="outline" size="sm" disabled className="border-0" style={{ backgroundColor: '#222831', color: '#FFFFFF', opacity: 0.6 }}>
                        <AlertCircle className="h-4 w-4 mr-2" />
                        Pending Grade
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}