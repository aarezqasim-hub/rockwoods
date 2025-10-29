import type { NextApiResponse } from 'next'
import { createClient } from '@supabase/supabase-js'
import { withAuth, AuthenticatedRequest } from '@/src/lib/auth-middleware'
import { prisma } from '@/src/lib/prisma'

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } }
)

async function handler(req: AuthenticatedRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  if (req.user.profile.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Admin access required' })
  }

  try {

    const { emails } = req.body

    if (!Array.isArray(emails) || emails.length === 0) {
      return res.status(400).json({ error: 'Invalid emails array' })
    }

    const uniqueEmails = Array.from(new Set(emails.map(e => e.toLowerCase().trim())))
    const { data: allUsers } = await supabaseAdmin.auth.admin.listUsers()
    const existingEmailsMap = new Map(allUsers.users.map(u => [u.email?.toLowerCase(), u] as const))

    const results = {
      success: [] as string[],
      existing: [] as string[],
      failed: [] as { email: string; error: string }[]
    }

    await Promise.all(
      uniqueEmails.map(async (email) => {
        try {
          const existingUser = existingEmailsMap.get(email)

          if (existingUser) {
            results.existing.push(email)
          } else {
            await supabaseAdmin.auth.admin.inviteUserByEmail(email, {
              data: { role: 'STUDENT' },
              redirectTo: `${process.env.NEXT_PUBLIC_APP_URL || 'https://rockwoods.vercel.app'}/auth/set-password`
            })
            results.success.push(email)
          }
        } catch (error: any) {
          results.failed.push({ email, error: error.message })
        }
      })
    )

    res.status(200).json(results)
  } catch (error: any) {
    console.error('Bulk invite error:', error)
    res.status(500).json({ error: error.message })
  }
}

export default withAuth(handler)
