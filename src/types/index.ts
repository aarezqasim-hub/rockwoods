export type UserRole = "STUDENT" | "TEACHER" | "ADMIN";

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  createdAt: Date;
  updatedAt: Date;
}

export interface Section {
  id: string;
  name: string;
  grade: string;
  createdAt: Date;
}

export interface Subject {
  id: string;
  name: string;
  createdAt: Date;
}

export interface Assignment {
  id: string;
  sectionId: string;
  subjectId: string;
  teacherId: string;
  createdAt: Date;
}

export interface Question {
  id: string;
  text: string;
  type: "MCQ" | "SHORT_ANSWER";
  options?: string[];
  correctAnswer: string;
  points: number;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface Test {
  id: string;
  title: string;
  description?: string;
  duration: number; // in minutes
  assignmentId: string;
  isPublished: boolean;
  createdAt: Date;
  updatedAt: Date;
  questions: Question[];
}

export interface TestAttempt {
  id: string;
  testId: string;
  studentId: string;
  startTime: Date;
  endTime?: Date;
  status: "IN_PROGRESS" | "COMPLETED" | "GRADED";
  totalScore?: number;
  answers: Answer[];
}

export interface Answer {
  id: string;
  attemptId: string;
  questionId: string;
  answer: string;
  isCorrect?: boolean;
  points?: number;
  gradedAt?: Date;
}

export interface LLMArtifact {
  id: string;
  questionId: string;
  actionType: string;
  prompt: string;
  response: string;
  status: "DRAFT" | "APPROVED" | "REJECTED";
  createdAt: Date;
}