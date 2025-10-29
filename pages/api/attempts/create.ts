import type { NextApiRequest, NextApiResponse } from 'next';
import { prisma } from '@/src/lib/prisma';
import { attemptOps } from '@/src/lib/db-operations';
import { withAuth, AuthenticatedRequest } from '@/src/lib/auth-middleware';

async function handler(req: AuthenticatedRequest, res: NextApiResponse) {
  if (req.method === 'POST') {
    try {
      const { testId, student_id } = req.body;
      if (!testId || !student_id) return res.status(400).json({ error: 'Missing testId or student_id' });

      // Verify user can only create attempts for themselves
      if (req.user.id !== student_id) {
        return res.status(403).json({ error: 'Can only create attempts for yourself' });
      }

      // Use database transaction to prevent race conditions
      const result = await prisma.$transaction(async (tx) => {
        // Fetch test with assignment/section
        const test = await tx.test.findUnique({
          where: { id: testId },
          include: {
            assignment: {
              include: {
                section: true
              }
            }
          }
        });

        if (!test) throw new Error('Test not found');
        if (test.status !== 'PUBLISHED') throw new Error('Test not published');

        // Check enrollment: Student must be enrolled in the section
        const enrollment = await tx.enrollment.findFirst({
          where: {
            section_id: test.assignment.section_id,
            student_id
          }
        });
        if (!enrollment) throw new Error('Not enrolled in this section');

        // Check time window
        const now = new Date();
        if (test.window_start && now < test.window_start) throw new Error('Test window not started');
        if (test.window_end && now > test.window_end) throw new Error('Test window ended');
      
        // Check for existing attempt (any status) - prevent multiple attempts
        const existingAttempt = await tx.testAttempt.findFirst({
          where: {
            test_id: testId,
            student_id
          }
        });
      
        if (existingAttempt) {
          if (existingAttempt.status === 'IN_PROGRESS') {
            return existingAttempt;
          } else {
            throw new Error('Test already completed');
          }
        }

        // Create new attempt
        return await tx.testAttempt.create({
          data: {
            test_id: testId,
            student_id,
            status: 'IN_PROGRESS'
          }
        });
      });

      res.status(201).json({ attemptId: result.id });
    } catch (error: any) {
      console.error('Create attempt error:', error);
      res.status(400).json({ error: error.message || 'Failed to create attempt' });
    }
  } else {
    res.setHeader('Allow', ['POST']);
    res.status(405).end(`Method ${req.method} Not Allowed`);
  }
}

export default withAuth(handler)