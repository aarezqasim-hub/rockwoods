import type { NextApiRequest, NextApiResponse } from 'next'
import { attemptOps } from '@/src/lib/db-operations'
import { prisma } from '@/src/lib/prisma'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === 'POST') {
    try {
      let parsedBody = req.body;

      // Handle JSON parsing for different content types
      if (typeof req.body === 'string') {
        try {
          parsedBody = JSON.parse(req.body);
        } catch (parseError) {
          return res.status(400).json({
            error: 'Invalid JSON in request body'
          });
        }
      }

      const { test_id, student_id } = parsedBody;

      // Validate required fields
      if (!test_id || !student_id) {
        return res.status(400).json({
          error: 'Missing required fields: test_id and student_id are required',
          received: { test_id, student_id }
        })
      }

      // Check if test exists
      const test = await prisma.test.findUnique({
        where: { id: test_id }
      })

      if (!test) {
        return res.status(404).json({
          error: 'Test not found'
        })
      }

      // Check if student profile exists
      const student = await prisma.profile.findUnique({
        where: { user_id: student_id }
      })

      if (!student) {
        return res.status(404).json({
          error: 'Student profile not found'
        })
      }

      // Check if student is enrolled in the section for this test
      const enrollment = await prisma.enrollment.findFirst({
        where: {
          student_id: student_id,
          section: {
            assignments: {
              some: {
                id: test.assignment_id
              }
            }
          }
        }
      })

      if (!enrollment) {
        return res.status(403).json({
          error: 'Student is not enrolled in this class'
        })
      }

      // Check if student already has an attempt for this test
      const existingAttempt = await prisma.testAttempt.findFirst({
        where: {
          test_id: test_id,
          student_id: student_id
        }
      })

      if (existingAttempt) {
        return res.status(409).json({
          error: 'Student already has an attempt for this test',
          attempt: existingAttempt
        })
      }

      // Create the attempt
      const attempt = await attemptOps.create(parsedBody)
      res.status(201).json(attempt)

    } catch (error: any) {
      console.error('Error creating test attempt:', error)

      // Handle Prisma errors specifically
      if (error.code === 'P2002') {
        return res.status(409).json({
          error: 'Student already has an attempt for this test'
        })
      }

      if (error.code === 'P2003') {
        return res.status(400).json({
          error: 'Invalid test_id or student_id'
        })
      }

      res.status(500).json({
        error: 'Failed to create test attempt',
        details: error.message
      })
    }
  } else {
    res.setHeader('Allow', ['POST'])
    res.status(405).end(`Method ${req.method} Not Allowed`)
  }
}