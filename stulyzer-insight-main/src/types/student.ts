export interface StudentData {
  uid?: string;
  name: string;
  registerNumber: string;
  department: string;
  year: number;
  semester: number;
  email?: string;
  subjects: {
    sub1: number;
    sub2: number;
    sub3: number;
    sub4: number;
    sub5: number;
  };
  attendance: number;
  activities: {
    symposium: number;
    cultural: number;
    sports: number;
    workshop: number;
    achievements: number;
  };
  prediction?: PredictionResult;
  secretCode?: string;
  secretCodeUsed?: boolean;
  assignedStaffId?: string;
  remarks?: string;
  status?: 'active' | 'inactive';
  createdBy?: string;
  createdAt?: string;
}

export interface PredictionResult {
  predictedGrade: string;
  confidence: number;
  riskScore: number;
  riskLevel: 'Low' | 'Medium' | 'High';
  performanceIndex: number;
  recommendation: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  role: 'staff' | 'student';
  displayName?: string;
  collegeName?: string;
  staffName?: string;
  linkedStudentId?: string;
}
