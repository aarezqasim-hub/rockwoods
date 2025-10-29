import { prisma } from './prisma'
import type { UserRole } from '@prisma/client'

// Profile operations
export const profileOps = {
  create: (data: {
    user_id: string
    first_name: string
    last_name: string
    role: UserRole
  }) => prisma.profile.create({ data }),

  findByUserId: (user_id: string) =>
    prisma.profile.findUnique({ where: { user_id } }),

  updateRole: (user_id: string, role: UserRole) =>
    prisma.profile.update({ where: { user_id }, data: { role } }),

  updateProfile: (user_id: string, data: { first_name?: string; last_name?: string; [key: string]: any }) =>
    prisma.profile.update({ where: { user_id }, data })
}

// Class operations
export const classOps = {
  create: (data: { name: string; subjects: string[] }) =>
    prisma.class.create({ data }),

  findAll: () => prisma.class.findMany({ include: { sections: true } }),

  findById: (id: string) =>
    prisma.class.findUnique({ where: { id }, include: { sections: true } })
}

// Section operations
export const sectionOps = {
  create: async (data: { name: string; grade: string; class_id: string }) => {
    // Verify class exists
    const classExists = await prisma.class.findUnique({ where: { id: data.class_id } })
    if (!classExists) {
      throw new Error(`Class with id ${data.class_id} does not exist`)
    }

    return prisma.section.create({ data, include: { class: true } })
  },

  findAll: () =>
    prisma.section.findMany({ include: { class: true } }),

  findByClass: (class_id: string) =>
    prisma.section.findMany({ where: { class_id } })
}

// Assignment operations
export const assignmentOps = {
  create: (data: { class_id: string; section_id: string; subject_name: string; teacher_id: string }) =>
    prisma.assignment.create({ data, include: { class: true, section: true, teacher: true } }),

  findAll: () =>
    prisma.assignment.findMany({ include: { class: true, section: true, teacher: true } }),

  findByTeacher: (teacher_id: string) =>
    prisma.assignment.findMany({ where: { teacher_id }, include: { class: true, section: true } })
}

// Enrollment operations
export const enrollmentOps = {
  create: (data: { section_id: string; student_id: string }) =>
    prisma.enrollment.create({ data, include: { section: true, student: true } }),

  findAll: async () => {
    try {
      const result = await prisma.enrollment.findMany({
        include: {
          section: {
            include: {
              class: true
            }
          },
          student: true
        }
      });
      return result;
    } catch (error) {
      console.error('enrollmentOps.findAll failed:', error);
      throw error;
    }
  },

  findBySection: (section_id: string) =>
    prisma.enrollment.findMany({ where: { section_id }, include: { student: true } }),

  findByStudent: (student_id: string) =>
    prisma.enrollment.findFirst({
      where: { student_id },
      include: {
        section: {
          include: {
            class: true,
            assignments: {
              include: {
                teacher: {
                  select: {
                    first_name: true,
                    last_name: true
                  }
                }
              }
            }
          }
        }
      }
    })
}

// Question operations
export const questionOps = {
  create: (data: {
    text: string
    type: 'MCQ' | 'SHORT_ANSWER' | 'TRUE_FALSE'
    options?: string[]
    correct_answer: string
    points: number
    tags: string[]
    subject?: string
    assignment_id: string
    created_by: string
  }) => prisma.question.create({ 
    data: { 
      ...data,
      options: data.options || null,
      subject: data.subject || 'General',
      difficulty: 'MEDIUM'
    } 
  }),



  findByCreator: (created_by: string) =>
    prisma.question.findMany({ where: { created_by } }),

  findByAssignment: (assignment_id: string) =>
    prisma.question.findMany({ where: { assignment_id } }),



  findByTags: (tags: string[]) =>
    prisma.question.findMany({ where: { tags: { hasSome: tags } } })
}

// Test operations
export const testOps = {
  create: (data: {
    title: string
    description?: string
    duration: number
    assignment_id: string
    created_by: string
  }) => prisma.test.create({ data }),

  addQuestions: (test_id: string, questions: { question_id: string; points: number; order_index: number }[]) =>
    prisma.testQuestion.createMany({ data: questions.map(q => ({ test_id, ...q })) }),

  publish: (id: string) =>
    prisma.test.update({ where: { id }, data: { status: 'PUBLISHED' } }),

  findByAssignment: (assignment_id: string) =>
    prisma.test.findMany({ where: { assignment_id }, include: { questions: { include: { question: true } } } })
}

// Test attempt operations
export const attemptOps = {
  create: (data: { test_id: string; student_id: string }) =>
    prisma.testAttempt.create({ data: { ...data, status: 'IN_PROGRESS' } }),

  submit: async (id: string, answers: { question_id: string; answer: string }[], timeSpent?: number) => {
    const attempt = await prisma.testAttempt.findUnique({ where: { id } });
    if (!attempt) {
      throw new Error(`Attempt with id ${id} not found`);
    }
    const test_id = attempt.test_id;
    const questionIds = answers.map(a => a.question_id);
    const questions = await prisma.question.findMany({
      where: { id: { in: questionIds } },
      select: {
        id: true,
        type: true,
        correct_answer: true,
        options: true
      }
    });
    const questionMap = new Map(questions.map(q => [q.id, q]));
    const testQuestions = await prisma.testQuestion.findMany({
      where: { test_id },
      select: { question_id: true, points: true }
    });
    const tqMap = new Map(testQuestions.map(tq => [tq.question_id, tq]));
    
    let hasShortAnswer = false;
    const processedAnswers = answers.map(a => {
      const q = questionMap.get(a.question_id);
      if (!q) {
        return { ...a, is_correct: null, points: 0, graded_at: null };
      }
      
      const submittedAnswer = (a.answer || '').trim();
      const tq = tqMap.get(a.question_id);
      
      // Auto-grade MCQ and TRUE_FALSE only
      if (q.type === 'MCQ') {
        // Direct letter comparison (A, B, C, D)
        if (submittedAnswer.length === 1 && submittedAnswer >= 'A' && submittedAnswer <= 'Z') {
          const is_correct = submittedAnswer === q.correct_answer;
          const points = is_correct ? (tq ? tq.points : 0) : 0;
          return { ...a, is_correct, points, graded_at: new Date() };
        } else {
          // Invalid answer format
          return { ...a, is_correct: false, points: 0, graded_at: new Date() };
        }
      } else if (q.type === 'TRUE_FALSE') {
        const is_correct = submittedAnswer === q.correct_answer;
        const points = is_correct ? (tq ? tq.points : 0) : 0;
        return { ...a, is_correct, points, graded_at: new Date() };
      } else if (q.type === 'SHORT_ANSWER') {
        hasShortAnswer = true;
        return { ...a, is_correct: null, points: 0, graded_at: null };
      }
      
      return { ...a, is_correct: null, points: 0, graded_at: null };
    });
    
    const autoGradedScore = processedAnswers.reduce((sum, a) => sum + (a.points || 0), 0);
    const status = hasShortAnswer ? 'SUBMITTED' : 'GRADED';
    
    return prisma.testAttempt.update({
      where: { id },
      data: {
        status,
        submitted_at: new Date(),
        total_score: autoGradedScore,
        time_spent: timeSpent,
        answers: {
          createMany: {
            data: processedAnswers
          }
        }
      }
    });
  },

  findByStudent: (student_id: string) =>
    prisma.testAttempt.findMany({
      where: { student_id },
      include: { test: true, answers: { include: { question: true } } }
    }),

  grade: async (id: string, teacherId: string, answerGrades: { question_id: string; points: number; feedback?: string }[]) => {
    const attempt = await prisma.testAttempt.findFirst({
      where: {
        id,
        test: {
          assignment: {
            teacher_id: teacherId
          }
        }
      },
      include: {
        answers: true
      }
    });
    
    if (!attempt) {
      throw new Error('Attempt not found or unauthorized');
    }
    
    for (const grade of answerGrades) {
      await prisma.answer.updateMany({
        where: {
          attempt_id: id,
          question_id: grade.question_id
        },
        data: {
          points: grade.points,
          feedback: grade.feedback,
          graded_at: new Date()
        }
      });
    }
    
    const updatedAnswers = await prisma.answer.findMany({
      where: { attempt_id: id }
    });
    const totalScore = updatedAnswers.reduce((sum, a) => sum + (a.points || 0), 0);
    
    return prisma.testAttempt.update({
      where: { id },
      data: {
        status: 'GRADED',
        total_score: totalScore
      }
    });
  }
}

// Teacher operations
export const teacherOps = {
  getTeacherTests: async (teacherId: string) => {
    return prisma.test.findMany({
      where: { created_by: teacherId },
      select: {
        id: true,
        title: true,
        duration: true,
        status: true,
        created_at: true,
        assignment: {
          select: {
            subject_name: true,
            section: {
              select: {
                name: true,
                grade: true
              }
            }
          }
        },
        _count: {
          select: {
            attempts: true
          }
        }
      },
      orderBy: { created_at: 'desc' }
    })
  },

  getPendingGradesCount: async (teacherId: string) => {
    return prisma.testAttempt.count({
      where: {
        status: 'SUBMITTED',
        test: {
          assignment: {
            teacher_id: teacherId
          }
        }
      }
    })
  },

  getTestAnalytics: async (testId: string, teacherId: string) => {
    const test = await prisma.test.findFirst({
      where: {
        id: testId,
        assignment: {
          teacher: {
            user_id: teacherId
          }
        }
      },
      include: {
        assignment: {
          include: {
            teacher: true
          }
        },
        attempts: {
          include: {
            student: {
              select: {
                first_name: true,
                last_name: true
              }
            }
          }
        },
        questions: {
          include: {
            question: true
          }
        }
      }
    })

    if (!test) return null

    const testQuestions = test.questions || [];
    const maxScore = testQuestions.reduce((sum, tq) => sum + tq.points, 0);

    const attempts = test.attempts
    const completedAttempts = attempts.filter(a => a.status === 'SUBMITTED' || a.status === 'GRADED')
    
    return {
      test,
      attempts: attempts.map(a => ({
        ...a,
        scorePercentage: maxScore > 0 ? Math.round((a.total_score / maxScore) * 100) : 0
      })),
      completedAttempts: completedAttempts.map(a => ({
        ...a,
        scorePercentage: maxScore > 0 ? Math.round((a.total_score / maxScore) * 100) : 0
      })),
      maxScore
    }
  }
  ,
  getPendingGrading: async (teacherId: string) => {
    return prisma.testAttempt.findMany({
      where: {
        status: 'SUBMITTED',
        test: {
          assignment: {
            teacher_id: teacherId
          }
        }
      },
      include: {
        student: {
          select: {
            first_name: true,
            last_name: true
          }
        },
        test: {
          select: {
            title: true
          }
        }
      },
      orderBy: {
        submitted_at: 'asc'
      }
    });
  },

  getAttemptDetails: async (attemptId: string, teacherId: string) => {
    const attempt = await prisma.testAttempt.findFirst({
      where: {
        id: attemptId,
        test: {
          assignment: {
            teacher: {
              user_id: teacherId
            }
          }
        }
      },
      select: {
        id: true,
        total_score: true,
        status: true,
        started_at: true,
        submitted_at: true,
        student: {
          select: {
            first_name: true,
            last_name: true
          }
        },
        test: {
          select: {
            title: true,
            questions: {
              include: {
                question: {
                  select: {
                    id: true,
                    text: true,
                    options: true,
                    correct_answer: true
                  }
                }
              },
              orderBy: {
                order_index: 'asc'
              }
            }
          }
        },
        answers: {
          select: {
            question_id: true,
            answer: true,
            is_correct: true,
            points: true
          }
        }
      }
    });

    if (!attempt) return null;

    const testQuestions = attempt.test.questions;
    const answerMap = new Map(
      attempt.answers.map(a => [a.question_id, {
        chosen: a.answer,
        is_correct: a.is_correct,
        earned_points: a.points || 0
      }])
    );

    const questionDetails = testQuestions.map(tq => ({
      question: {
        id: tq.question.id,
        text: tq.question.text,
        options: tq.question.options,
        correct_answer: tq.question.correct_answer,
        points: tq.points
      },
      answer: answerMap.get(tq.question.id) || {
        chosen: null,
        is_correct: null,
        earned_points: 0
      }
    }));

    let timeSpent = null;
    if (attempt.status === 'SUBMITTED' || attempt.status === 'GRADED') {
      if (attempt.started_at && attempt.submitted_at) {
        timeSpent = Math.round((attempt.submitted_at.getTime() - attempt.started_at.getTime()) / 1000);
      }
    }

    return {
      attempt: {
        id: attempt.id,
        total_score: attempt.total_score,
        status: attempt.status,
        started_at: attempt.started_at,
        submitted_at: attempt.submitted_at,
        timeSpent
      },
      student: {
        name: `${attempt.student.first_name} ${attempt.student.last_name}`
      },
      test: {
        title: attempt.test.title
      },
      questionDetails
    };
  }
}