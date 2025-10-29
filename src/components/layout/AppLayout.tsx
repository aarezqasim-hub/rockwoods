import { ReactNode, useState } from 'react';
import { useAuth } from '@/src/hooks/use-auth';
import { Button } from '@/src/components/ui/button';
import { Avatar, AvatarFallback } from '@/src/components/ui/avatar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/src/components/ui/dropdown-menu';
import { Sheet, SheetContent, SheetTrigger } from '@/src/components/ui/sheet';
import { 
  GraduationCap, 
  Menu, 
  BookOpen, 
  FileText, 
  Settings,
  LogOut,
  BarChart3,
  PlusCircle,
  Building,
  UserPlus,
  Calendar
} from 'lucide-react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { cn } from '@/src/lib/utils';

interface AppLayoutProps {
  children: ReactNode;
}

export default function AppLayout({ children }: AppLayoutProps) {
  const { user, profile, signOut } = useAuth();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const getInitials = () => {
    if (profile?.first_name && profile?.last_name) {
      return `${profile.first_name[0]}${profile.last_name[0]}`.toUpperCase();
    }
    return user?.email?.[0]?.toUpperCase() || 'U';
  };

  const getNavigationItems = () => {
    const role = profile?.role;
    
    const baseItems = [
      { 
        href: '/', 
        label: 'Dashboard', 
        icon: BarChart3,
        active: router.pathname === '/'
      }
    ];

    if (role === 'STUDENT') {
      return [
        ...baseItems,
        {
          href: '/student/tests',
          label: 'My Tests',
          icon: FileText,
          active: router.pathname.startsWith('/student/tests') || router.pathname.startsWith('/student/test')
        }
      ];
    }

    if (role === 'TEACHER') {
      return [
        ...baseItems,
        { 
          href: '/teacher/questions', 
          label: 'Question Bank', 
          icon: BookOpen,
          active: router.pathname.startsWith('/teacher/questions')
        },
        { 
          href: '/teacher/create-test', 
          label: 'Create Test', 
          icon: PlusCircle,
          active: router.pathname.startsWith('/teacher/create-test')
        },

      ];
    }

    if (role === 'ADMIN') {
      return [
        ...baseItems,
        { 
          href: '/admin/classes', 
          label: 'Classes', 
          icon: GraduationCap,
          active: router.pathname.startsWith('/admin/classes')
        },
        { 
          href: '/admin/sections', 
          label: 'Sections', 
          icon: Building,
          active: router.pathname.startsWith('/admin/sections')
        },
        { 
          href: '/admin/assignments', 
          label: 'Assignments', 
          icon: Calendar,
          active: router.pathname.startsWith('/admin/assignments')
        },
        { 
          href: '/admin/enrollment', 
          label: 'Enrollment', 
          icon: UserPlus,
          active: router.pathname.startsWith('/admin/enrollment')
        },

      ];
    }

    return baseItems;
  };

  const Sidebar = ({ mobile = false }: { mobile?: boolean }) => (
    <div className={cn(
      "flex flex-col h-full",
      mobile ? "w-full" : "w-64"
    )}>
      <div className="flex items-center space-x-3 p-6 border-b" style={{ borderColor: '#222831' }}>
        <div>
          <img src="/logo.svg" alt="Rock Woods" className="h-12 w-12" />
        </div>
        <div>
          <h1 className="text-lg font-bold" style={{ color: '#EEEEEE' }}>Rock Woods</h1>
          <p className="text-xs" style={{ color: '#00ADB5' }}>{profile?.role}</p>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-2">
        {getNavigationItems().map((item: any) => (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => mobile && setSidebarOpen(false)}
            className={cn(
              "flex items-center space-x-3 p-3 rounded-lg transition-all duration-200",
              item.active ? "" : "hover:bg-opacity-10"
            )}
            style={{
              backgroundColor: item.active ? '#00ADB5' : 'transparent',
              color: item.active ? '#EEEEEE' : '#EEEEEE'
            }}
            onMouseEnter={(e) => {
              if (!item.active) {
                e.currentTarget.style.backgroundColor = 'rgba(0, 173, 181, 0.1)';
              }
            }}
            onMouseLeave={(e) => {
              if (!item.active) {
                e.currentTarget.style.backgroundColor = 'transparent';
              }
            }}
          >
            <item.icon className="h-5 w-5" />
            <span className="font-medium">{item.label}</span>
          </Link>
        ))}
      </nav>
    </div>
  );

  return (
    <div className="flex h-screen" style={{ backgroundColor: '#222831' }}>
      {/* Desktop Sidebar */}
      <div className="hidden lg:flex lg:flex-col lg:w-64 border-r" style={{ backgroundColor: '#393E46', borderColor: '#222831' }}>
        <Sidebar />
      </div>

      {/* Mobile Sidebar */}
      <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
        <SheetContent side="left" className="p-0 w-64">
          <Sidebar mobile />
        </SheetContent>
      </Sheet>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="border-b p-4" style={{ backgroundColor: '#393E46', borderColor: '#222831' }}>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Sheet>
                <SheetTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="lg:hidden"
                    onClick={() => setSidebarOpen(true)}
                  >
                    <Menu className="h-5 w-5" />
                  </Button>
                </SheetTrigger>
              </Sheet>
              
              <div className="hidden lg:block">
                <h2 className="text-xl font-semibold" style={{ color: '#EEEEEE' }}>
                  Welcome back, {profile?.first_name || 'User'}
                </h2>
                <p className="text-sm" style={{ color: '#EEEEEE', opacity: 0.7 }}>
                  {new Date().toLocaleDateString('en-US', { 
                    weekday: 'long', 
                    year: 'numeric', 
                    month: 'long', 
                    day: 'numeric' 
                  })}
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="bg-primary text-primary-foreground">
                        {getInitials()}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56" align="end" forceMount>
                  <div className="flex items-center justify-start gap-2 p-2">
                    <div className="flex flex-col space-y-1 leading-none">
                      <p className="font-medium">{profile?.first_name} {profile?.last_name}</p>
                      <p className="w-[200px] truncate text-sm text-muted-foreground">
                        {user?.email}
                      </p>
                    </div>
                  </div>

                  <DropdownMenuItem onClick={() => signOut()}>
                    <LogOut className="mr-2 h-4 w-4" />
                    Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 overflow-auto p-6" style={{ backgroundColor: '#222831' }}>
          {children}
        </main>
      </div>
    </div>
  );
}