import { useState } from 'react'
import { useRouter } from 'next/router'
import { supabase } from '@/src/integrations/supabase/client'
import { Button } from '@/src/components/ui/button'
import { Input } from '@/src/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/src/components/ui/card'
import { Alert, AlertDescription } from '@/src/components/ui/alert'
import { Loader2, CheckCircle, XCircle } from 'lucide-react'

export default function SetPasswordPage() {
  const router = useRouter()
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (loading) return
    
    setError('')
    
    if (password.length < 8) {
      setError('Password must be at least 8 characters')
      return
    }
    
    if (password !== confirmPassword) {
      setError('Passwords do not match')
      return
    }

    setLoading(true)

    try {
      const { error: updateError } = await supabase.auth.updateUser({ password })
      
      if (updateError) throw updateError

      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token

      if (token) {
        await fetch('/api/auth/complete-signup', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          }
        })
      }

      setSuccess(true)
      setTimeout(() => router.push('/'), 2000)
    } catch (err: any) {
      setError(err.message || 'Failed to set password')
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4" style={{ backgroundColor: '#222831' }}>
        <Card className="w-full max-w-md border-0" style={{ backgroundColor: '#393E46' }}>
          <CardContent className="pt-6">
            <div className="text-center space-y-4">
              <CheckCircle className="w-16 h-16 mx-auto" style={{ color: '#00ADB5' }} />
              <h2 className="text-2xl font-bold" style={{ color: '#EEEEEE' }}>Password Set Successfully!</h2>
              <p style={{ color: '#EEEEEE', opacity: 0.7 }}>Redirecting to dashboard...</p>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ backgroundColor: '#222831' }}>
      <Card className="w-full max-w-md border-0" style={{ backgroundColor: '#393E46' }}>
        <CardHeader>
          <CardTitle style={{ color: '#EEEEEE' }}>Set Your Password</CardTitle>
          <CardDescription style={{ color: '#EEEEEE', opacity: 0.7 }}>Create a secure password for your account</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-2 block" style={{ color: '#EEEEEE' }}>Password</label>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password (min 8 characters)"
                disabled={loading}
                required
                className="border-0"
                style={{ backgroundColor: '#222831', color: '#EEEEEE' }}
              />
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block" style={{ color: '#EEEEEE' }}>Confirm Password</label>
              <Input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm password"
                disabled={loading}
                required
                className="border-0"
                style={{ backgroundColor: '#222831', color: '#EEEEEE' }}
              />
            </div>

            {error && (
              <Alert className="border-0" style={{ backgroundColor: '#222831' }}>
                <XCircle className="h-4 w-4" style={{ color: '#00ADB5' }} />
                <AlertDescription style={{ color: '#EEEEEE' }}>{error}</AlertDescription>
              </Alert>
            )}

            <Button type="submit" className="w-full border-0" disabled={loading} style={{ backgroundColor: '#00ADB5', color: '#EEEEEE' }}>
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Setting Password...
                </>
              ) : (
                'Set Password & Continue'
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
