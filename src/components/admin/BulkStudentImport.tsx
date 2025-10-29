import { useState } from 'react'
import { Button } from '@/src/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/src/components/ui/card'
import { Alert, AlertDescription } from '@/src/components/ui/alert'
import { Upload, CheckCircle, XCircle, AlertCircle, Loader2 } from 'lucide-react'
import { useToast } from '@/src/components/ui/use-toast'

export default function BulkStudentImport() {
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState<any>(null)
  const { toast } = useToast()

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (selectedFile && selectedFile.type === 'text/csv') {
      setFile(selectedFile)
      setResults(null)
    }
  }

  const parseCSV = (text: string): string[] => {
    const lines = text.split('\n').filter(line => line.trim())
    const emails: string[] = []
    
    lines.forEach((line, index) => {
      if (index === 0 && line.toLowerCase().includes('email')) return
      
      const email = line.trim().split(',')[0].trim()
      if (email && email.includes('@')) {
        emails.push(email)
      }
    })
    
    return emails
  }

  const handleUpload = async () => {
    if (!file || loading) return

    setLoading(true)
    setResults(null)
    
    try {
      const text = await file.text()
      const emails = parseCSV(text)

      if (emails.length === 0) {
        toast({ title: 'No valid emails found', variant: 'destructive' })
        return
      }

      const { supabase } = await import('@/src/integrations/supabase/client')
      const session = await supabase.auth.getSession()
      const token = session.data.session?.access_token

      if (!token) {
        toast({ title: 'Not authenticated', variant: 'destructive' })
        return
      }

      const response = await fetch('/api/admin/bulk-invite-students', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ emails })
      })

      if (!response.ok) {
        throw new Error('Failed to process invitations')
      }

      const data = await response.json()
      setResults(data)
      setFile(null)
      
      if (data.success.length > 0) {
        toast({ title: `${data.success.length} invitation(s) sent successfully` })
      }
    } catch (error: any) {
      toast({ title: 'Upload failed', description: error.message, variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Bulk Student Import</CardTitle>
        <CardDescription>
          Upload a CSV file with student emails. New students will receive invitation emails.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-4">
          <input
            type="file"
            accept=".csv"
            onChange={handleFileChange}
            disabled={loading}
            className="flex-1 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-primary-foreground hover:file:bg-primary/90 disabled:opacity-50"
          />
          <Button 
            onClick={handleUpload} 
            disabled={!file || loading}
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <Upload className="w-4 h-4 mr-2" />
                Upload
              </>
            )}
          </Button>
        </div>

        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <strong>CSV Format:</strong> One email per line or comma-separated. Header row optional.
            <br />
            Students will receive an invitation email to set their password.
          </AlertDescription>
        </Alert>

        {results && (
          <div className="space-y-3 mt-4">
            {results.success.length > 0 && (
              <Alert className="border-green-500 bg-green-50">
                <CheckCircle className="h-4 w-4 text-green-600" />
                <AlertDescription>
                  <strong className="text-green-900">{results.success.length} invitation(s) sent successfully</strong>
                  <div className="mt-2 text-sm text-green-800 max-h-32 overflow-y-auto">
                    {results.success.join(', ')}
                  </div>
                </AlertDescription>
              </Alert>
            )}

            {results.existing.length > 0 && (
              <Alert className="border-yellow-500 bg-yellow-50">
                <AlertCircle className="h-4 w-4 text-yellow-600" />
                <AlertDescription>
                  <strong className="text-yellow-900">{results.existing.length} already registered</strong>
                  <div className="mt-2 text-sm text-yellow-800 max-h-32 overflow-y-auto">
                    {results.existing.join(', ')}
                  </div>
                </AlertDescription>
              </Alert>
            )}

            {results.failed.length > 0 && (
              <Alert className="border-red-500 bg-red-50">
                <XCircle className="h-4 w-4 text-red-600" />
                <AlertDescription>
                  <strong className="text-red-900">{results.failed.length} failed</strong>
                  <div className="mt-2 text-sm text-red-800 space-y-1 max-h-32 overflow-y-auto">
                    {results.failed.map((f: any, i: number) => (
                      <div key={i}>{f.email}: {f.error}</div>
                    ))}
                  </div>
                </AlertDescription>
              </Alert>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
