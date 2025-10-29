import { useState } from 'react';
import { useRouter } from 'next/router';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import { Label } from '@/src/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/src/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/src/components/ui/tabs';
import { Alert, AlertDescription } from '@/src/components/ui/alert';
import { signIn } from '@/src/lib/auth-utils';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/src/hooks/use-auth';
import { useEffect } from 'react';

export default function Auth() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Redirect if already authenticated
  useEffect(() => {
    if (!loading && user) {
      router.push('/');
    }
  }, [user, loading, router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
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
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-400 via-purple-500 to-pink-500 p-4">
      <div className="w-full max-w-md">
        <div className="flex items-center justify-center mb-8">
          <div className="flex flex-col items-center space-y-4 text-center">
            <div className="p-4 rounded-full bg-white/20 backdrop-blur-sm">
              <img src="/logo.svg" alt="Rock Woods" className="h-20 w-20" />
            </div>
            <div>
              <h1 className="text-4xl font-bold text-white drop-shadow-lg">Rock Woods</h1>
              <p className="text-lg text-white/90 font-medium">🌟 Learning Made Fun! 🌟</p>
            </div>
          </div>
        </div>

        <Card className="border-0 shadow-2xl backdrop-blur-sm bg-white/95 rounded-3xl overflow-hidden">
          <CardHeader className="space-y-1 bg-gradient-to-r from-yellow-400 to-orange-400 text-white">
            <CardTitle className="text-3xl text-center font-bold">Welcome Back! 🎉</CardTitle>
            <CardDescription className="text-center text-white/90 text-lg">
              Ready to learn something amazing today?
            </CardDescription>
          </CardHeader>
          <CardContent className="p-8">
            {error && (
              <Alert variant="destructive" className="mb-6 border-red-200 bg-red-50">
                <AlertDescription className="text-red-800">{error}</AlertDescription>
              </Alert>
            )}

            <form onSubmit={handleSignIn} className="space-y-6">
              <div className="space-y-3">
                <Label htmlFor="signin-email" className="text-lg font-semibold text-gray-700 flex items-center gap-2">
                  📧 Email Address
                </Label>
                <Input
                  id="signin-email"
                  name="email"
                  type="email"
                  placeholder="your.email@school.com"
                  required
                  className="h-12 text-lg rounded-xl border-2 border-blue-200 focus:border-blue-400 focus:ring-4 focus:ring-blue-100 transition-all duration-200"
                />
              </div>
              <div className="space-y-3">
                <Label htmlFor="signin-password" className="text-lg font-semibold text-gray-700 flex items-center gap-2">
                  🔒 Password
                </Label>
                <Input
                  id="signin-password"
                  name="password"
                  type="password"
                  placeholder="Enter your secret password"
                  required
                  className="h-12 text-lg rounded-xl border-2 border-blue-200 focus:border-blue-400 focus:ring-4 focus:ring-blue-100 transition-all duration-200"
                />
              </div>
              <Button
                type="submit"
                className="w-full h-14 text-xl font-bold bg-gradient-to-r from-green-400 to-blue-500 hover:from-green-500 hover:to-blue-600 rounded-xl transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] shadow-lg"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-3 h-6 w-6 animate-spin" />
                    Getting ready... 🚀
                  </>
                ) : (
                  'Let\'s Go! 🎆'
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}