import { db, auth } from '@/firebase/config';
import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  orderBy, 
  limit, 
  Timestamp,
  serverTimestamp,
  writeBatch,
  arrayUnion,
  arrayRemove
} from 'firebase/firestore';
import type { StudentData, UserProfile } from '@/types/student';

// Collections
const USERS_COLLECTION = 'users';
const STUDENTS_COLLECTION = 'students';
const ANALYTICS_COLLECTION = 'analytics';
const UPLOADS_COLLECTION = 'uploads';

// User Management
export const createUserProfile = async (uid: string, userData: Partial<UserProfile>): Promise<void> => {
  const userRef = doc(db, USERS_COLLECTION, uid);
  await setDoc(userRef, {
    ...userData,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  }, { merge: true });
};

export const getUserProfile = async (uid: string): Promise<UserProfile | null> => {
  const userRef = doc(db, USERS_COLLECTION, uid);
  const userSnap = await getDoc(userRef);
  
  if (!userSnap.exists()) return null;
  
  const data = userSnap.data();
  return {
    uid,
    email: data.email || '',
    role: data.role || 'student',
    displayName: data.displayName || data.email,
    collegeName: data.collegeName,
    staffName: data.staffName,
    linkedStudentId: data.linkedStudentId,
  };
};

export const updateUserProfile = async (uid: string, updates: Partial<UserProfile>): Promise<void> => {
  const userRef = doc(db, USERS_COLLECTION, uid);
  await updateDoc(userRef, {
    ...updates,
    updatedAt: serverTimestamp()
  });
};

// Student Management
export const createStudentRecord = async (studentData: Omit<StudentData, 'uid'>): Promise<string> => {
  const studentsRef = collection(db, STUDENTS_COLLECTION);
  const studentRef = doc(studentsRef);
  
  await setDoc(studentRef, {
    ...studentData,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  
  return studentRef.id;
};

export const updateStudentRecord = async (studentId: string, updates: Partial<StudentData>): Promise<void> => {
  const studentRef = doc(db, STUDENTS_COLLECTION, studentId);
  await updateDoc(studentRef, {
    ...updates,
    updatedAt: serverTimestamp()
  });
};

export const getStudentById = async (studentId: string): Promise<StudentData | null> => {
  const studentRef = doc(db, STUDENTS_COLLECTION, studentId);
  const studentSnap = await getDoc(studentRef);
  
  if (!studentSnap.exists()) return null;
  
  return {
    uid: studentSnap.id,
    ...studentSnap.data()
  } as StudentData;
};

export const getStudentsByStaff = async (staffUid: string): Promise<StudentData[]> => {
  const studentsRef = collection(db, STUDENTS_COLLECTION);
  const q = query(studentsRef, where('staffUid', '==', staffUid), orderBy('createdAt', 'desc'));
  const querySnapshot = await getDocs(q);
  
  return querySnapshot.docs.map(doc => ({
    uid: doc.id,
    ...doc.data()
  })) as StudentData[];
};

export const getStudentByRegisterNumber = async (registerNumber: string): Promise<StudentData | null> => {
  const studentsRef = collection(db, STUDENTS_COLLECTION);
  const q = query(studentsRef, where('registerNumber', '==', registerNumber));
  const querySnapshot = await getDocs(q);
  
  if (querySnapshot.empty) return null;
  
  const doc = querySnapshot.docs[0];
  return {
    uid: doc.id,
    ...doc.data()
  } as StudentData;
};

export const getStudentBySecretCode = async (secretCode: string): Promise<StudentData | null> => {
  const studentsRef = collection(db, STUDENTS_COLLECTION);
  const q = query(studentsRef, where('secretCode', '==', secretCode));
  const querySnapshot = await getDocs(q);
  
  if (querySnapshot.empty) return null;
  
  const doc = querySnapshot.docs[0];
  return {
    uid: doc.id,
    ...doc.data()
  } as StudentData;
};

export const bulkCreateStudents = async (students: Omit<StudentData, 'uid'>[]): Promise<string[]> => {
  const batch = writeBatch(db);
  const studentIds: string[] = [];
  
  for (const student of students) {
    const studentRef = doc(collection(db, STUDENTS_COLLECTION));
    batch.set(studentRef, {
      ...student,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    studentIds.push(studentRef.id);
  }
  
  await batch.commit();
  return studentIds;
};

// Analytics and Predictions
export const saveAnalyticsData = async (studentId: string, analyticsData: any): Promise<void> => {
  const analyticsRef = doc(db, ANALYTICS_COLLECTION, studentId);
  await setDoc(analyticsRef, {
    ...analyticsData,
    studentId,
    updatedAt: serverTimestamp()
  }, { merge: true });
};

export const getAnalyticsData = async (studentId: string): Promise<any> => {
  const analyticsRef = doc(db, ANALYTICS_COLLECTION, studentId);
  const analyticsSnap = await getDoc(analyticsRef);
  
  return analyticsSnap.exists() ? analyticsSnap.data() : null;
};

// Upload Management
export const saveUploadRecord = async (uploadData: {
  staffUid: string;
  fileName: string;
  fileSize: number;
  studentCount: number;
  status: 'processing' | 'completed' | 'failed';
  error?: string;
}): Promise<string> => {
  const uploadsRef = collection(db, UPLOADS_COLLECTION);
  const uploadRef = doc(uploadsRef);
  
  await setDoc(uploadRef, {
    ...uploadData,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  
  return uploadRef.id;
};

export const getUploadHistory = async (staffUid: string, limitCount: number = 10): Promise<any[]> => {
  const uploadsRef = collection(db, UPLOADS_COLLECTION);
  const q = query(
    uploadsRef, 
    where('staffUid', '==', staffUid), 
    orderBy('createdAt', 'desc'), 
    limit(limitCount)
  );
  const querySnapshot = await getDocs(q);
  
  return querySnapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  }));
};

// Search and Filter
export const searchStudents = async (staffUid: string, searchTerm: string): Promise<StudentData[]> => {
  const studentsRef = collection(db, STUDENTS_COLLECTION);
  const q = query(
    studentsRef, 
    where('staffUid', '==', staffUid),
    orderBy('name')
  );
  const querySnapshot = await getDocs(q);
  
  const students = querySnapshot.docs.map(doc => ({
    uid: doc.id,
    ...doc.data()
  })) as StudentData[];
  
  // Client-side filtering for search
  const lowerSearchTerm = searchTerm.toLowerCase();
  return students.filter(student => 
    student.name.toLowerCase().includes(lowerSearchTerm) ||
    student.registerNumber.toLowerCase().includes(lowerSearchTerm) ||
    student.department.toLowerCase().includes(lowerSearchTerm)
  );
};

export const getStudentsByRiskLevel = async (staffUid: string, riskLevel: 'Low' | 'Medium' | 'High'): Promise<StudentData[]> => {
  const studentsRef = collection(db, STUDENTS_COLLECTION);
  const q = query(
    studentsRef, 
    where('staffUid', '==', staffUid),
    where('prediction.riskLevel', '==', riskLevel),
    orderBy('prediction.riskScore', 'desc')
  );
  const querySnapshot = await getDocs(q);
  
  return querySnapshot.docs.map(doc => ({
    uid: doc.id,
    ...doc.data()
  })) as StudentData[];
};

// Statistics
export const getStaffStatistics = async (staffUid: string): Promise<{
  totalStudents: number;
  riskDistribution: { Low: number; Medium: number; High: number };
  averagePerformance: number;
  recentUploads: number;
}> => {
  const students = await getStudentsByStaff(staffUid);
  const uploads = await getUploadHistory(staffUid, 5);
  
  const riskDistribution = { Low: 0, Medium: 0, High: 0 };
  let totalPerformance = 0;
  
  students.forEach(student => {
    if (student.prediction) {
      riskDistribution[student.prediction.riskLevel]++;
      totalPerformance += student.prediction.performanceIndex || 0;
    }
  });
  
  return {
    totalStudents: students.length,
    riskDistribution,
    averagePerformance: students.length > 0 ? totalPerformance / students.length : 0,
    recentUploads: uploads.length
  };
};

// Utility functions
export const generateSecretCode = (): string => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = 'STU';
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

export const isFirebaseAvailable = (): boolean => {
  try {
    return !!auth && !!db;
  } catch {
    return false;
  }
};

// Error handling wrapper
export const withErrorHandling = async <T>(
  operation: () => Promise<T>,
  errorMessage: string = 'Database operation failed'
): Promise<T> => {
  try {
    return await operation();
  } catch (error: any) {
    console.error(errorMessage, error);
    throw new Error(error.message || errorMessage);
  }
};
