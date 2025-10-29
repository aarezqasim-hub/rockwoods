import { StatsCard } from "@/src/components/dashboard/StatsCard";
import {
  Users,
  FileText,
  BarChart3,
  BookOpen,
  Plus,
  Clock,
  AlertCircle,
  Eye,
  Edit,
  Trash2,
  TrendingUp,
  CheckCircle,
  XCircle
} from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/src/components/ui/card";
import { Badge } from "@/src/components/ui/badge";
import { Progress } from "@/src/components/ui/progress";
import { Skeleton } from "@/src/components/ui/skeleton";
import { useAuth } from '@/src/hooks/use-auth';
import { useToast } from '@/src/components/ui/use-toast';
import { useTeacherDashboard } from '@/src/hooks/use-teacher-dashboard';
import Link from "next/link";
import { formatDistanceToNow } from 'date-fns';

export function TeacherDashboard() {
  const { user } = useAuth();
  const { toast } = useToast();

  const {
    data: dashboardData,
    isLoading,
    error,
    isError
  } = useTeacherDashboard();

  // Show error toast if there's an error
  if (isError && error) {
    toast({
      title: 'Error loading dashboard',
      description: 'Please refresh the page to try again',
      variant: 'destructive'
    });
  }

  // Extract data from the query result
  const tests = dashboardData?.tests || [];
  const stats = dashboardData?.stats || {
    activeTests: 0,
    pendingGrades: 0
  };

  const statsDisplay = [
    {
      title: "Pending Grades",
      value: stats.pendingGrades,
      subtitle: "Awaiting review",
      icon: AlertCircle,
      variant: "warning" as const
    },
    {
      title: "Active Tests",
      value: stats.activeTests,
      subtitle: "Published tests",
      icon: FileText,
      variant: "primary" as const
    }
  ];

  if (isLoading) {
    return (
      <div className="space-y-8" style={{ backgroundColor: '#222831', minHeight: '100vh', padding: '24px' }}>
        {/* Header Skeleton */}
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <div className="h-8 w-64 rounded" style={{ backgroundColor: '#393E46' }}></div>
            <div className="h-4 w-96 rounded" style={{ backgroundColor: '#393E46' }}></div>
          </div>
          <div className="flex gap-3">
            <div className="h-9 w-32 rounded" style={{ backgroundColor: '#393E46' }}></div>
            <div className="h-9 w-32 rounded" style={{ backgroundColor: '#393E46' }}></div>
          </div>
        </div>

        {/* Stats Grid Skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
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

        {/* Assignments Section Skeleton */}
        <Card className="border-0" style={{ backgroundColor: '#393E46' }}>
          <CardHeader>
            <div className="h-6 w-48 rounded" style={{ backgroundColor: '#222831' }}></div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="p-4 border rounded-lg" style={{ backgroundColor: '#222831', borderColor: '#393E46' }}>
                  <div className="h-5 w-32 mb-2 rounded" style={{ backgroundColor: '#00ADB5' }}></div>
                  <div className="h-4 w-40 mb-3 rounded" style={{ backgroundColor: '#393E46' }}></div>
                  <div className="h-6 w-16 rounded" style={{ backgroundColor: '#00ADB5' }}></div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Main Content Grid Skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Tests Overview Skeleton */}
          <Card className="border-0" style={{ backgroundColor: '#393E46' }}>
            <CardHeader>
              <div className="h-6 w-32 rounded" style={{ backgroundColor: '#222831' }}></div>
            </CardHeader>
            <CardContent className="space-y-4">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="p-4 border rounded-lg" style={{ backgroundColor: '#222831', borderColor: '#393E46' }}>
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1 space-y-2">
                      <div className="h-5 w-48 rounded" style={{ backgroundColor: '#00ADB5' }}></div>
                      <div className="h-4 w-64 rounded" style={{ backgroundColor: '#393E46' }}></div>
                    </div>
                    <div className="h-6 w-20 rounded" style={{ backgroundColor: '#00ADB5' }}></div>
                  </div>
                  <div className="grid grid-cols-3 gap-4 mb-3">
                    <div className="text-center space-y-1">
                      <div className="h-6 w-8 mx-auto rounded" style={{ backgroundColor: '#00ADB5' }}></div>
                      <div className="h-3 w-20 mx-auto rounded" style={{ backgroundColor: '#393E46' }}></div>
                    </div>
                    <div className="text-center space-y-1">
                      <div className="h-6 w-8 mx-auto rounded" style={{ backgroundColor: '#00ADB5' }}></div>
                      <div className="h-3 w-20 mx-auto rounded" style={{ backgroundColor: '#393E46' }}></div>
                    </div>
                    <div className="text-center space-y-1">
                      <div className="h-6 w-8 mx-auto rounded" style={{ backgroundColor: '#00ADB5' }}></div>
                      <div className="h-3 w-20 mx-auto rounded" style={{ backgroundColor: '#393E46' }}></div>
                    </div>
                  </div>
                  <div className="h-2 w-full mb-3 rounded" style={{ backgroundColor: '#393E46' }}></div>
                  <div className="flex items-center justify-between">
                    <div className="h-3 w-32 rounded" style={{ backgroundColor: '#393E46' }}></div>
                    <div className="flex gap-2">
                      <div className="h-8 w-16 rounded" style={{ backgroundColor: '#00ADB5' }}></div>
                      <div className="h-8 w-16 rounded" style={{ backgroundColor: '#00ADB5' }}></div>
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Test Management Skeleton */}
          <Card className="border-0" style={{ backgroundColor: '#393E46' }}>
            <CardHeader>
              <div className="h-6 w-40 rounded" style={{ backgroundColor: '#222831' }}></div>
            </CardHeader>
            <CardContent className="space-y-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="flex items-center justify-between p-3 rounded-lg" style={{ backgroundColor: '#222831' }}>
                  <div className="flex items-center gap-3">
                    <div className="h-4 w-4 rounded" style={{ backgroundColor: '#00ADB5' }}></div>
                    <div className="space-y-1">
                      <div className="h-4 w-32 rounded" style={{ backgroundColor: '#00ADB5' }}></div>
                      <div className="h-3 w-48 rounded" style={{ backgroundColor: '#393E46' }}></div>
                    </div>
                  </div>
                  <div className="h-8 w-20 rounded" style={{ backgroundColor: '#00ADB5' }}></div>
                </div>
              ))}

              {/* Recent Activity Skeleton */}
              <div className="mt-6 space-y-3">
                <div className="h-5 w-40 rounded" style={{ backgroundColor: '#222831' }}></div>
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="flex items-center justify-between p-2 rounded" style={{ backgroundColor: '#222831' }}>
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-2 rounded-full" style={{ backgroundColor: '#00ADB5' }}></div>
                      <div className="h-4 w-32 rounded" style={{ backgroundColor: '#00ADB5' }}></div>
                      <div className="h-3 w-40 rounded" style={{ backgroundColor: '#393E46' }}></div>
                    </div>
                    <div className="h-5 w-12 rounded" style={{ backgroundColor: '#00ADB5' }}></div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div style={{ backgroundColor: '#222831', minHeight: '100vh', padding: '24px' }}>
      {/* Header Section */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold" style={{ color: '#EEEEEE' }}>
              Teacher Dashboard
            </h1>
            <p className="mt-1" style={{ color: '#EEEEEE', opacity: 0.7 }}>
              Manage your classes, tests, and student progress.
            </p>
          </div>
          <div className="flex gap-3">
            <Button variant="outline" size="sm" asChild className="border-0" style={{ backgroundColor: '#393E46', color: '#EEEEEE' }}>
              <Link href="/teacher/questions">
                <BookOpen className="mr-2 h-4 w-4" />
                Question Bank
              </Link>
            </Button>
            <Button variant="default" size="sm" asChild className="border-0" style={{ backgroundColor: '#00ADB5', color: '#EEEEEE' }}>
              <Link href="/teacher/create-test">
                <Plus className="mr-2 h-4 w-4" />
                Create Test
              </Link>
            </Button>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        {statsDisplay.map((stat: any) => (
          <StatsCard key={stat.title} 
            title={stat.title}
            value={stat.value}
            description={stat.subtitle}
            icon={<stat.icon className="h-4 w-4" />}
          />
        ))}
      </div>



      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Tests Overview */}
        <Card className="border-0" style={{ backgroundColor: '#393E46' }}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2" style={{ color: '#EEEEEE' }}>
              <FileText className="h-5 w-5" style={{ color: '#00ADB5' }} />
              My Tests ({tests.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {tests.length === 0 ? (
              <p className="text-center py-8" style={{ color: '#EEEEEE', opacity: 0.7 }}>
                No tests created yet. Create your first test!
              </p>
            ) : (
              tests.slice(0, 5).map((test: any) => {

                return (
                  <div key={test.id} className="p-4 border-0 rounded-lg transition-colors" style={{ backgroundColor: '#222831' }}>
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <h3 className="font-medium" style={{ color: '#EEEEEE' }}>{test.title}</h3>
                        <p className="text-sm" style={{ color: '#EEEEEE', opacity: 0.7 }}>
                          {test.subject} • {test.section} • {test.grade} • {test.duration} min
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge className="border-0" style={{ backgroundColor: '#00ADB5', color: '#EEEEEE' }}>
                          {test.status}
                        </Badge>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 mb-3">
                      <div className="text-center">
                        <p className="text-2xl font-bold" style={{ color: '#00ADB5' }}>{test.totalAttempts}</p>
                        <p className="text-xs" style={{ color: '#EEEEEE', opacity: 0.7 }}>Total Attempts</p>
                      </div>
                      <div className="text-center">
                        <p className="text-2xl font-bold" style={{ color: '#00ADB5' }}>{test.duration}min</p>
                        <p className="text-xs" style={{ color: '#EEEEEE', opacity: 0.7 }}>Duration</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <p className="text-xs" style={{ color: '#EEEEEE', opacity: 0.7 }}>
                        Created {formatDistanceToNow(new Date(test.created_at), { addSuffix: true })}
                      </p>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" asChild className="border-0" style={{ backgroundColor: '#00ADB5', color: '#EEEEEE' }}>
                          <Link href={`/teacher/test-analysis/${test.id}`}>
                            <Eye className="h-4 w-4 mr-1" />
                            Analyze
                          </Link>
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
            {tests.length > 5 && (
              <div className="text-center pt-4">
                <Button variant="outline" size="sm">
                  View All Tests ({tests.length})
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Test Management & Analytics */}
        <Card className="border-0" style={{ backgroundColor: '#393E46' }}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2" style={{ color: '#EEEEEE' }}>
              <BarChart3 className="h-5 w-5" style={{ color: '#00ADB5' }} />
              Test Management
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-3 rounded-lg" style={{ backgroundColor: '#222831' }}>
              <div className="flex items-center gap-3">
                <Plus className="h-4 w-4" style={{ color: '#00ADB5' }} />
                <div>
                  <p className="font-medium" style={{ color: '#EEEEEE' }}>Create New Test</p>
                  <p className="text-sm" style={{ color: '#EEEEEE', opacity: 0.7 }}>Build tests for your assignments</p>
                </div>
              </div>
              <Button size="sm" variant="outline" asChild className="border-0" style={{ backgroundColor: '#00ADB5', color: '#EEEEEE' }}>
                <Link href="/teacher/create-test">Create</Link>
              </Button>
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg" style={{ backgroundColor: '#222831' }}>
              <div className="flex items-center gap-3">
                <BookOpen className="h-4 w-4" style={{ color: '#00ADB5' }} />
                <div>
                  <p className="font-medium" style={{ color: '#EEEEEE' }}>Question Bank</p>
                  <p className="text-sm" style={{ color: '#EEEEEE', opacity: 0.7 }}>Manage your questions</p>
                </div>
              </div>
              <Button size="sm" variant="outline" asChild className="border-0" style={{ backgroundColor: '#00ADB5', color: '#EEEEEE' }}>
                <Link href="/teacher/questions">Manage</Link>
              </Button>
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg" style={{ backgroundColor: '#222831' }}>
              <div className="flex items-center gap-3">
                <CheckCircle className="h-4 w-4" style={{ color: '#00ADB5' }} />
                <div>
                  <p className="font-medium" style={{ color: '#EEEEEE' }}>Pending Grading</p>
                  <p className="text-sm" style={{ color: '#EEEEEE', opacity: 0.7 }}>Review short answer submissions</p>
                </div>
              </div>
              <Button size="sm" variant="outline" asChild className="border-0" style={{ backgroundColor: '#00ADB5', color: '#EEEEEE' }}>
                <Link href="/teacher/pending-grading">
                  <CheckCircle className="h-4 w-4 mr-1" />
                  Grade
                </Link>
              </Button>
            </div>

            {/* Quick Stats */}
            <div className="mt-6">
              <h4 className="font-medium mb-3" style={{ color: '#EEEEEE' }}>Quick Stats</h4>
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-3 rounded" style={{ backgroundColor: '#222831' }}>
                  <p className="text-lg font-bold" style={{ color: '#00ADB5' }}>{tests.length}</p>
                  <p className="text-xs" style={{ color: '#EEEEEE', opacity: 0.7 }}>Total Tests</p>
                </div>
                <div className="text-center p-3 rounded" style={{ backgroundColor: '#222831' }}>
                  <p className="text-lg font-bold" style={{ color: '#00ADB5' }}>{stats.pendingGrades}</p>
                  <p className="text-xs" style={{ color: '#EEEEEE', opacity: 0.7 }}>Pending</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}