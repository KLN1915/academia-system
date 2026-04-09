export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'SUPERADMIN' | 'ADMIN' | 'TEACHER';
  companyId: string | null;
}

export interface Company {
  id: string;
  name: string;
  slug: string;
  email: string;
  isBlocked: boolean;
  subscription?: Subscription;
}

export interface Plan {
  id: string;
  name: string;
  displayName: string;
  maxStudents: number;
  maxExams: number;
  maxScans: number;
  price: number;
}

export interface Subscription {
  id: string;
  plan: Plan;
  startDate: string;
  endDate: string | null;
  scansUsed: number;
  isActive: boolean;
}

export interface Student {
  id: string;
  code: string;
  firstName: string;
  lastName: string;
  grade: string;
  section: string;
  dni?: string;
}

export interface Exam {
  id: string;
  name: string;
  description?: string;
  totalQuestions: number;
  pointsPerQuestion: number;
  negativePoints: number;
  date: string;
  answerKey?: AnswerKeyItem[];
  _count?: { results: number; scans: number };
}

export interface AnswerKeyItem {
  questionNumber: number;
  correctAnswer: string;
}

export interface Result {
  id: string;
  studentId: string;
  examId: string;
  correctCount: number;
  incorrectCount: number;
  blankCount: number;
  score: number;
  maxScore: number;
  student?: Pick<Student, 'firstName' | 'lastName' | 'grade' | 'section' | 'code'>;
  exam?: Pick<Exam, 'name' | 'date' | 'totalQuestions'>;
}

export interface AuthResponse {
  accessToken: string;
  user: User;
}

export interface UsageInfo {
  plan: Plan;
  usage: {
    students: { used: number; max: number };
    exams: { used: number; max: number };
    scans: { used: number; max: number };
  };
  subscription: {
    startDate: string;
    endDate: string | null;
    isActive: boolean;
  };
}
