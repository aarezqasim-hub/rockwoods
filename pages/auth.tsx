import { useState } from 'react';
import { useRouter } from 'next/router';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import { Label } from '@/src/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/src/components/ui/card';
import { Alert, AlertDescription } from '@/src/components/ui/alert';
import { signIn } from '@/src/lib/auth-utils';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/src/hooks/use-auth';
import { useEffect } from 'react';

export default function AuthPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && user) {
      router.push('/');
    }
  }, [user, loading, router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: '#222831' }}>
        <Loader2 className="h-12 w-12 animate-spin" style={{ color: '#00ADB5' }} />
      </div>
    );
  }

  const handleSignIn = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;

    const { error } = await signIn(email, password);
    
    if (error) {
      setError(error.message);
    } else {
      router.push('/');
    }
    
    setIsLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: '#222831' }}>
      <div className="w-full max-w-md p-6">
        <div className="flex items-center justify-center mb-12">
          <div className="flex items-center space-x-4">
            <img src="/logo.svg" alt="Rock Woods" className="h-12 w-12" />
            <div>
              <h1 className="text-3xl font-bold" style={{ color: '#EEEEEE' }}>Rock Woods</h1>
              <p className="text-sm" style={{ color: '#00ADB5' }}>Smart Learning Platform</p>
            </div>
          </div>
        </div>

        <Card className="border-0 shadow-lg" style={{ backgroundColor: '#393E46' }}>
          <CardHeader className="pb-6">
            <CardTitle className="text-2xl text-center font-semibold" style={{ color: '#EEEEEE' }}>Welcome Back</CardTitle>
            <CardDescription className="text-center" style={{ color: '#EEEEEE', opacity: 0.8 }}>
              Sign in to your account
            </CardDescription>
          </CardHeader>
          <CardContent className="px-8 pb-8">
            {error && (
              <Alert variant="destructive" className="mb-6" style={{ backgroundColor: '#ff4444', borderColor: '#ff6666' }}>
                <AlertDescription style={{ color: '#EEEEEE' }}>{error}</AlertDescription>
              </Alert>
            )}

            <form onSubmit={handleSignIn} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="signin-email" className="text-sm font-medium" style={{ color: '#EEEEEE' }}>
                  Email
                </Label>
                <Input
                  id="signin-email"
                  name="email"
                  type="email"
                  placeholder="Enter your email"
                  required
                  className="h-11 border-0 focus:ring-2 transition-all duration-200"
                  style={{ 
                    backgroundColor: '#222831', 
                    color: '#EEEEEE',
                    '--tw-ring-color': '#00ADB5'
                  } as any}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="signin-password" className="text-sm font-medium" style={{ color: '#EEEEEE' }}>
                  Password
                </Label>
                <Input
                  id="signin-password"
                  name="password"
                  type="password"
                  placeholder="Enter your password"
                  required
                  className="h-11 border-0 focus:ring-2 transition-all duration-200"
                  style={{ 
                    backgroundColor: '#222831', 
                    color: '#EEEEEE',
                    '--tw-ring-color': '#00ADB5'
                  } as any}
                />
              </div>
              <Button
                type="submit"
                className="w-full h-11 font-medium border-0 transition-all duration-200 hover:opacity-90"
                style={{ backgroundColor: '#00ADB5', color: '#EEEEEE' }}
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  'Sign In'
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}