import { StatsCard } from "@/src/components/dashboard/StatsCard";
import { 
  Users, 
  BookOpen, 
  GraduationCap,
  FileText,
  UserCheck
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/src/components/ui/card";
import { Skeleton } from "@/src/components/ui/skeleton";
import { useAdminDashboard } from "@/src/hooks/use-admin-dashboard";

export function AdminDashboard() {
  const { data: dashboardData, isLoading, error } = useAdminDashboard();

  if (isLoading) {
    return (
      <div style={{ backgroundColor: '#222831', minHeight: '100vh', padding: '24px' }}>
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <div className="h-8 w-64 rounded mb-2" style={{ backgroundColor: '#393E46' }}></div>
              <div className="h-4 w-96 rounded" style={{ backgroundColor: '#393E46' }}></div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-32 w-full rounded" style={{ backgroundColor: '#393E46' }}></div>
          ))}
        </div>

        <Card className="border-0" style={{ backgroundColor: '#393E46' }}>
          <CardHeader>
            <div className="h-6 w-48 rounded" style={{ backgroundColor: '#222831' }}></div>
          </CardHeader>
          <CardContent className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-16 w-full rounded" style={{ backgroundColor: '#222831' }}></div>
            ))}
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error || !dashboardData) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">Failed to load dashboard data</p>
      </div>
    );
  }

  const { stats, userDistribution } = dashboardData;
  
  const statsCards = [
    {
      title: "Total Users",
      value: stats.totalUsers,
      subtitle: `${stats.recentEnrollments} new this week`,
      icon: Users
    },
    {
      title: "Classes",
      value: stats.totalClasses,
      subtitle: "Active classes",
      icon: BookOpen
    },
    {
      title: "Sections",
      value: stats.totalSections,
      subtitle: "Across all classes",
      icon: GraduationCap
    },
    {
      title: "Assignments",
      value: stats.totalAssignments,
      subtitle: "Teacher assignments",
      icon: FileText
    },
    {
      title: "Enrollments",
      value: stats.totalEnrollments,
      subtitle: "Student enrollments",
      icon: UserCheck
    }
  ];

  const userStats = [
    { 
      role: "Students", 
      count: userDistribution.students, 
      percentage: ((userDistribution.students / stats.totalUsers) * 100).toFixed(1)
    },
    { 
      role: "Teachers", 
      count: userDistribution.teachers, 
      percentage: ((userDistribution.teachers / stats.totalUsers) * 100).toFixed(1)
    },
    { 
      role: "Admins", 
      count: userDistribution.admins, 
      percentage: ((userDistribution.admins / stats.totalUsers) * 100).toFixed(1)
    }
  ];

  return (
    <div style={{ backgroundColor: '#222831', minHeight: '100vh', padding: '24px' }}>
      {/* Header Section */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold" style={{ color: '#EEEEEE' }}>
              Admin Dashboard
            </h1>
            <p className="mt-1" style={{ color: '#EEEEEE', opacity: 0.7 }}>
              System overview and administrative controls.
            </p>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
        {statsCards.map((stat) => (
          <StatsCard 
            key={stat.title}
            title={stat.title}
            value={stat.value}
            description={stat.subtitle}
            icon={<stat.icon className="h-4 w-4" />}
          />
        ))}
      </div>

      {/* User Distribution */}
      <Card className="border-0" style={{ backgroundColor: '#393E46' }}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2" style={{ color: '#EEEEEE' }}>
            <Users className="h-5 w-5" style={{ color: '#00ADB5' }} />
            User Distribution
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {userStats.map((stat, index) => (
            <div key={index} className="flex items-center justify-between p-3 rounded-lg" style={{ backgroundColor: '#222831' }}>
              <div className="space-y-1">
                <p className="font-medium" style={{ color: '#EEEEEE' }}>{stat.role}</p>
                <p className="text-sm" style={{ color: '#EEEEEE', opacity: 0.7 }}>{stat.percentage}% of total users</p>
              </div>
              <div className="text-right">
                <p className="font-bold text-lg" style={{ color: '#00ADB5' }}>{stat.count}</p>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}