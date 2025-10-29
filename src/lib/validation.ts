import { z } from 'zod'

// Enum schemas matching Prisma enums
export const UserRoleSchema = z.enum(['STUDENT', 'TEACHER', 'ADMIN'])
export const QuestionTypeSchema = z.enum(['MCQ', 'SHORT_ANSWER', 'TRUE_FALSE'])
export const TestStatusSchema = z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED'])
export const AttemptStatusSchema = z.enum(['IN_PROGRESS', 'SUBMITTED', 'GRADED'])

// Base validation schemas for common patterns
const CuidSchema = z.string().cuid()
const EmailSchema = z.string().email()
const NonEmptyStringSchema = z.string().min(1, 'Field cannot be empty')
const PositiveIntSchema = z.number().int().positive()
const NonNegativeIntSchema = z.number().int().min(0)

// Profile validation schemas
export const CreateProfileSchema = z.object({
  user_id: z.string().min(1, 'User ID is required'),
  first_name: NonEmptyStringSchema.max(100, 'First name too long'),
  last_name: NonEmptyStringSchema.max(100, 'Last name too long'),
  role: UserRoleSchema
})

export const UpdateProfileSchema = z.object({
  first_name: NonEmptyStringSchema.max(100, 'First name too long').optional(),
  last_name: NonEmptyStringSchema.max(100, 'Last name too long').optional(),
  role: UserRoleSchema.optional()
})

export const UpdateProfileRoleSchema = z.object({
  role: UserRoleSchema
})

// Class validation schemas
export const CreateClassSchema = z.object({
  name: NonEmptyStringSchema.max(200, 'Class name too long'),
  subjects: z.array(NonEmptyStringSchema.max(100, 'Subject name too long'))
    .min(1, 'At least one subject is required')
    .max(20, 'Too many subjects')
})

export const UpdateClassSchema = z.object({
  name: NonEmptyStringSchema.max(200, 'Class name too long').optional(),
  subjects: z.array(NonEmptyStringSchema.max(100, 'Subject name too long'))
    .min(1, 'At least one subject is required')
    .max(20, 'Too many subjects')
    .optional()
})

// Section validation schemas
export const CreateSectionSchema = z.object({
  name: NonEmptyStringSchema.max(100, 'Section name too long'),
  grade: NonEmptyStringSchema.max(50, 'Grade too long'),
  class_id: CuidSchema
})

export const UpdateSectionSchema = z.object({
  name: NonEmptyStringSchema.max(100, 'Section name too long').optional(),
  grade: NonEmptyStringSchema.max(50, 'Grade too long').optional(),
  class_id: CuidSchema.optional()
})

// Assignment validation schemas
export const CreateAssignmentSchema = z.object({
  class_id: CuidSchema,
  section_id: CuidSchema,
  subject_name: NonEmptyStringSchema.max(100, 'Subject name too long'),
  teacher_id: z.string().min(1, 'Teacher ID is required')
})

export const UpdateAssignmentSchema = z.object({
  class_id: CuidSchema.optional(),
  section_id: CuidSchema.optional(),
  subject_name: NonEmptyStringSchema.max(100, 'Subject name too long').optional(),
  teacher_id: z.string().min(1, 'Teacher ID is required').optional()
})

// Enrollment validation schemas
export const CreateEnrollmentSchema = z.object({
  section_id: CuidSchema,
  student_id: z.string().min(1, 'Student ID is required')
})

// Question validation schemas - matching db-operations interface
const MCQOptionsSchema = z.array(NonEmptyStringSchema.max(500, 'Option too long'))
  .min(2, 'MCQ must have at least 2 options')
  .max(10, 'Too many options')

const QuestionOptionsSchema = z.union([
  MCQOptionsSchema,
  z.null(),
  z.undefined()
])

export const CreateQuestionSchema = z.object({
  text: NonEmptyStringSchema.max(2000, 'Question text too long'),
  type: QuestionTypeSchema,
  options: QuestionOptionsSchema,
  correct_answer: NonEmptyStringSchema.max(1000, 'Correct answer too long'),
  points: PositiveIntSchema.max(1000, 'Points too high'),
  tags: z.array(NonEmptyStringSchema.max(50, 'Tag too long'))
    .max(20, 'Too many tags')
    .default([]),
  difficulty: z.enum(['EASY', 'MEDIUM', 'HARD']).default('MEDIUM').optional(),
  explanation: z.string().max(2000, 'Explanation too long').optional(),
  assignment_id: CuidSchema,
  created_by: z.string().min(1, 'Creator ID is required')
}).refine((data) => {
  // MCQ questions must have options
  if (data.type === 'MCQ' && (!data.options || !Array.isArray(data.options))) {
    return false
  }
  // Non-MCQ questions should not have options
  if (data.type !== 'MCQ' && data.options) {
    return false
  }
  return true
}, {
  message: 'MCQ questions must have options, other types should not',
  path: ['options']
})

export const UpdateQuestionSchema = z.object({
  text: NonEmptyStringSchema.max(2000, 'Question text too long').optional(),
  type: QuestionTypeSchema.optional(),
  options: QuestionOptionsSchema.optional(),
  correct_answer: NonEmptyStringSchema.max(1000, 'Correct answer too long').optional(),
  points: PositiveIntSchema.max(1000, 'Points too high').optional(),
  tags: z.array(NonEmptyStringSchema.max(50, 'Tag too long'))
    .max(20, 'Too many tags')
    .optional(),
  difficulty: z.enum(['EASY', 'MEDIUM', 'HARD']).optional(),
  explanation: z.string().max(2000, 'Explanation too long').optional()
})



export const CreateTestSchema = z.object({
  title: NonEmptyStringSchema.max(200, 'Test title too long'),
  description: z.string().max(1000, 'Description too long').optional(),
  duration: PositiveIntSchema.max(600, 'Duration too long (max 10 hours)'), // in minutes
  assignment_ids: z.array(CuidSchema).min(1, 'At least one assignment is required').max(10, 'Too many assignments'),
  status: TestStatusSchema.default('DRAFT'),
  window_start: z.string().datetime().optional(),
  window_end: z.string().datetime().optional(),
  created_by: z.string().min(1, 'Creator ID is required')
}).refine((data) => {
  // If both window_start and window_end are provided, end must be after start
  if (data.window_start && data.window_end) {
    return new Date(data.window_end) > new Date(data.window_start)
  }
  return true
}, {
  message: 'Window end time must be after start time',
  path: ['window_end']
})

export const UpdateTestSchema = z.object({
  title: NonEmptyStringSchema.max(200, 'Test title too long').optional(),
  description: z.string().max(1000, 'Description too long').optional(),
  duration: PositiveIntSchema.max(600, 'Duration too long (max 10 hours)').optional(),
  assignment_id: CuidSchema.optional(),
  status: TestStatusSchema.optional(),
  window_start: z.string().datetime().optional(),
  window_end: z.string().datetime().optional()
})

// Test Question validation schemas
export const CreateTestQuestionSchema = z.object({
  test_id: CuidSchema,
  question_id: CuidSchema,
  points: PositiveIntSchema.max(1000, 'Points too high'),
  order_index: NonNegativeIntSchema
})

export const UpdateTestQuestionSchema = z.object({
  points: PositiveIntSchema.max(1000, 'Points too high').optional(),
  order_index: NonNegativeIntSchema.optional()
})

// Test Attempt validation schemas
export const CreateTestAttemptSchema = z.object({
  test_id: CuidSchema,
  student_id: z.string().min(1, 'Student ID is required'),
  served_order: z.array(CuidSchema).optional()
})

export const UpdateTestAttemptSchema = z.object({
  status: AttemptStatusSchema.optional(),
  total_score: NonNegativeIntSchema.optional(),
  time_spent: NonNegativeIntSchema.optional(),
  served_order: z.array(CuidSchema).optional()
})

// Answer validation schemas
export const CreateAnswerSchema = z.object({
  attempt_id: CuidSchema,
  question_id: CuidSchema,
  answer: z.string().max(2000, 'Answer too long').optional(),
  is_correct: z.boolean().optional(),
  points: NonNegativeIntSchema.max(1000, 'Points too high').default(0),
  feedback: z.string().max(1000, 'Feedback too long').optional()
})

export const UpdateAnswerSchema = z.object({
  answer: z.string().max(2000, 'Answer too long').optional(),
  is_correct: z.boolean().optional(),
  points: NonNegativeIntSchema.max(1000, 'Points too high').optional(),
  feedback: z.string().max(1000, 'Feedback too long').optional()
})

// Test submission validation schemas
export const SubmitTestSchema = z.object({
  answers: z.array(z.object({
    question_id: CuidSchema,
    answer: z.string().max(2000, 'Answer too long').optional()
  })).min(1, 'At least one answer is required'),
  timeSpent: NonNegativeIntSchema.optional()
})

// Query parameter validation schemas
export const PaginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10)
})

export const UserIdParamSchema = z.object({
  userId: z.string().min(1, 'User ID is required')
})

export const TestIdParamSchema = z.object({
  testId: CuidSchema
})

export const QuestionIdParamSchema = z.object({
  questionId: CuidSchema
})

export const AttemptIdParamSchema = z.object({
  attemptId: CuidSchema
})

export const SectionIdParamSchema = z.object({
  sectionId: CuidSchema
})

// Input sanitization helpers
export const sanitizeString = (input: string): string => {
  return input
    .trim()
    .replace(/[<>]/g, '') // Remove potential HTML tags
    .replace(/javascript:/gi, '') // Remove javascript: protocol
    .replace(/on\w+=/gi, '') // Remove event handlers
}

export const sanitizeObject = (obj: Record<string, any>): Record<string, any> => {
  const sanitized: Record<string, any> = {}
  
  for (const [key, value] of Object.entries(obj)) {
    if (typeof value === 'string') {
      sanitized[key] = sanitizeString(value)
    } else if (Array.isArray(value)) {
      sanitized[key] = value.map(item => 
        typeof item === 'string' ? sanitizeString(item) : item
      )
    } else {
      sanitized[key] = value
    }
  }
  
  return sanitized
}

// Type exports for TypeScript
export type CreateProfileInput = z.infer<typeof CreateProfileSchema>
export type UpdateProfileInput = z.infer<typeof UpdateProfileSchema>
export type CreateQuestionInput = z.infer<typeof CreateQuestionSchema>
export type UpdateQuestionInput = z.infer<typeof UpdateQuestionSchema>
export type CreateTestInput = z.infer<typeof CreateTestSchema>
export type UpdateTestInput = z.infer<typeof UpdateTestSchema>
export type CreateEnrollmentInput = z.infer<typeof CreateEnrollmentSchema>
export type SubmitTestInput = z.infer<typeof SubmitTestSchema>