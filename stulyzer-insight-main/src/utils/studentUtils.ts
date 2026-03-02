import { Capacitor } from '@capacitor/core';
import type { StudentData } from '@/types/student';

export function generateStudentEmail(registerNumber: string): string {
  return `${registerNumber.trim()}@stulyzer.app`;
}

export function generateStudentPassword(collegeName: string = 'College'): string {
  return `${collegeName}@123`;
}

export function parseExcelRow(row: unknown): Omit<StudentData, 'prediction'> {
  const r = (row ?? {}) as Record<string, unknown>;
  return {
    name: String(r['Name'] || '').trim(),
    registerNumber: String(r['RegisterNumber'] || '').trim(),
    department: String(r['Department'] || '').trim(),
    year: Number(r['Year']) || 1,
    semester: Number(r['Semester']) || 1,
    subjects: {
      sub1: Number(r['Sub1']) || 0,
      sub2: Number(r['Sub2']) || 0,
      sub3: Number(r['Sub3']) || 0,
      sub4: Number(r['Sub4']) || 0,
      sub5: Number(r['Sub5']) || 0,
    },
    attendance: Number(r['Attendance']) || 0,
    activities: {
      symposium: Number(r['Symposium']) || 0,
      cultural: Number(r['Cultural']) || 0,
      sports: Number(r['Sports']) || 0,
      workshop: Number(r['Workshop']) || 0,
      achievements: Number(r['Achievements']) || 0,
    },
  };
}

export function generateCredentialsCsv(students: { name: string; registerNumber: string; email: string; password: string }[]): string {
  const header = 'Name,RegisterNumber,GeneratedEmail,GeneratedPassword';
  const rows = students.map(s => `${s.name},${s.registerNumber},${s.email},${s.password}`);
  return [header, ...rows].join('\n');
}

async function blobToBase64(blob: Blob): Promise<string> {
  return await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read file data'));
    reader.onload = () => {
      const res = String(reader.result || '');
      const commaIdx = res.indexOf(',');
      resolve(commaIdx >= 0 ? res.slice(commaIdx + 1) : res);
    };
    reader.readAsDataURL(blob);
  });
}

export async function downloadBlob(blob: Blob, filename: string): Promise<void> {
  // Native (Capacitor Android/iOS): save to filesystem
  if (Capacitor.isNativePlatform()) {
    try {
      const { Filesystem, Directory } = await import('@capacitor/filesystem');
      await Filesystem.requestPermissions();

      const base64 = await blobToBase64(blob);

      // Android: attempt to write into public Downloads folder
      // iOS: Directory.ExternalStorage is not supported; it will fall back to Documents.
      const isAndroid = Capacitor.getPlatform() === 'android';
      const directory = isAndroid ? Directory.ExternalStorage : Directory.Documents;
      const path = isAndroid ? `Download/${filename}` : filename;

      await Filesystem.writeFile({
        path,
        data: base64,
        directory,
        recursive: true,
      });
      return;
    } catch {
      // If the plugin isn't installed or write fails, fall back to web download.
    }
  }

  // Web: download via anchor
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const REQUIRED_COLUMNS = [
  'Name', 'RegisterNumber', 'Department', 'Year', 'Semester',
  'Sub1', 'Sub2', 'Sub3', 'Sub4', 'Sub5', 'Attendance',
  'Symposium', 'Cultural', 'Sports', 'Workshop', 'Achievements',
] as const;

export const SAMPLE_DATA = [
  { Name: 'John Doe', RegisterNumber: '21CSE1045', Department: 'CSE', Year: 4, Semester: 7, Sub1: 85, Sub2: 72, Sub3: 91, Sub4: 68, Sub5: 78, Attendance: 82, Symposium: 2, Cultural: 1, Sports: 0, Workshop: 3, Achievements: 1 },
  { Name: 'Jane Smith', RegisterNumber: '21ECE2032', Department: 'ECE', Year: 4, Semester: 7, Sub1: 45, Sub2: 58, Sub3: 52, Sub4: 41, Sub5: 65, Attendance: 68, Symposium: 0, Cultural: 1, Sports: 1, Workshop: 0, Achievements: 0 },
];

export function validateExcelHeaders(headers: string[]): { valid: boolean; missing: string[] } {
  const missing = REQUIRED_COLUMNS.filter(col => !headers.includes(col));
  return { valid: missing.length === 0, missing };
}

export function findDuplicateRegNumbers(rows: unknown[]): string[] {
  const seen = new Set<string>();
  const dupes: string[] = [];
  for (const row of rows) {
    const r = (row ?? {}) as Record<string, unknown>;
    const reg = String(r['RegisterNumber'] || '').trim();
    if (seen.has(reg)) dupes.push(reg);
    else seen.add(reg);
  }
  return dupes;
}

export async function generateSampleExcel(): Promise<Uint8Array> {
  const XLSX = await import('xlsx');
  const ws = XLSX.utils.json_to_sheet(SAMPLE_DATA);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Students');
  return XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
}

export function downloadCsv(csv: string, filename: string) {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  void downloadBlob(blob, filename);
}

// Mock data for demo mode
export const MOCK_STUDENTS: StudentData[] = [
  {
    uid: 'demo-s1', name: 'Amith Kumar', registerNumber: 'CS2021001045', department: 'CSE', year: 4, semester: 7,
    email: 'CS2021001045@stulyzer.app',
    subjects: { sub1: 85, sub2: 72, sub3: 91, sub4: 68, sub5: 78 },
    attendance: 82,
    activities: { symposium: 2, cultural: 1, sports: 0, workshop: 3, achievements: 1 },
    prediction: { predictedGrade: 'A', confidence: 89, riskScore: 22, riskLevel: 'Low', performanceIndex: 79, recommendation: '✅ Excellent performance! Keep up the great work and continue engaging in extracurricular activities.' },
  },
  {
    uid: 'demo-s2', name: 'Priya Sharma', registerNumber: 'CS2021001032', department: 'CSE', year: 4, semester: 7,
    email: 'CS2021001032@stulyzer.app',
    subjects: { sub1: 45, sub2: 38, sub3: 52, sub4: 41, sub5: 35 },
    attendance: 58,
    activities: { symposium: 0, cultural: 1, sports: 0, workshop: 0, achievements: 0 },
    prediction: { predictedGrade: 'C', confidence: 91, riskScore: 72, riskLevel: 'High', performanceIndex: 42, recommendation: '🚨 High risk detected. Immediate academic intervention recommended. ⚠️ Attendance below 75%. 📚 Subject average is critically low.' },
  },
  {
    uid: 'demo-s3', name: 'Rahul Verma', registerNumber: 'EC2021002018', department: 'ECE', year: 4, semester: 7,
    email: 'EC2021002018@stulyzer.app',
    subjects: { sub1: 72, sub2: 65, sub3: 78, sub4: 58, sub5: 70 },
    attendance: 74,
    activities: { symposium: 1, cultural: 2, sports: 1, workshop: 1, achievements: 0 },
    prediction: { predictedGrade: 'B', confidence: 87, riskScore: 45, riskLevel: 'Medium', performanceIndex: 65, recommendation: '⚡ Moderate risk. ⚠️ Attendance near threshold. 📖 Consider study groups.' },
  },
  {
    uid: 'demo-s4', name: 'Sneha Raj', registerNumber: 'ME2021003055', department: 'MECH', year: 4, semester: 7,
    email: 'ME2021003055@stulyzer.app',
    subjects: { sub1: 92, sub2: 88, sub3: 95, sub4: 85, sub5: 90 },
    attendance: 95,
    activities: { symposium: 3, cultural: 2, sports: 2, workshop: 4, achievements: 3 },
    prediction: { predictedGrade: 'A', confidence: 96, riskScore: 8, riskLevel: 'Low', performanceIndex: 93, recommendation: '✅ Outstanding performance! Consider mentoring peers.' },
  },
  {
    uid: 'demo-s5', name: 'Karthik Nair', registerNumber: 'CS2021001078', department: 'CSE', year: 4, semester: 7,
    email: 'CS2021001078@stulyzer.app',
    subjects: { sub1: 55, sub2: 62, sub3: 48, sub4: 70, sub5: 58 },
    attendance: 68,
    activities: { symposium: 0, cultural: 0, sports: 1, workshop: 1, achievements: 0 },
    prediction: { predictedGrade: 'C', confidence: 84, riskScore: 58, riskLevel: 'Medium', performanceIndex: 53, recommendation: '⚡ Moderate risk level. ⚠️ Attendance below 75%. 🏅 Increase extracurricular participation.' },
  },
  {
    uid: 'demo-s6', name: 'Divya Lakshmi', registerNumber: 'EC2021002041', department: 'ECE', year: 4, semester: 7,
    email: 'EC2021002041@stulyzer.app',
    subjects: { sub1: 30, sub2: 25, sub3: 35, sub4: 28, sub5: 22 },
    attendance: 45,
    activities: { symposium: 0, cultural: 0, sports: 0, workshop: 0, achievements: 0 },
    prediction: { predictedGrade: 'F', confidence: 93, riskScore: 91, riskLevel: 'High', performanceIndex: 28, recommendation: '🚨 Critical risk! Immediate intervention needed. All metrics below threshold.' },
  },
  {
    uid: 'demo-s7', name: 'Arun Prasad', registerNumber: 'ME2021003022', department: 'MECH', year: 4, semester: 7,
    email: 'ME2021003022@stulyzer.app',
    subjects: { sub1: 78, sub2: 82, sub3: 75, sub4: 80, sub5: 77 },
    attendance: 88,
    activities: { symposium: 2, cultural: 1, sports: 3, workshop: 2, achievements: 2 },
    prediction: { predictedGrade: 'A', confidence: 90, riskScore: 18, riskLevel: 'Low', performanceIndex: 82, recommendation: '✅ Great performance! Well-rounded profile with good extracurriculars.' },
  },
  {
    uid: 'demo-s8', name: 'Meena Kumari', registerNumber: 'CS2021001091', department: 'CSE', year: 4, semester: 7,
    email: 'CS2021001091@stulyzer.app',
    subjects: { sub1: 60, sub2: 55, sub3: 65, sub4: 50, sub5: 62 },
    attendance: 72,
    activities: { symposium: 1, cultural: 1, sports: 0, workshop: 2, achievements: 1 },
    prediction: { predictedGrade: 'B', confidence: 86, riskScore: 42, riskLevel: 'Medium', performanceIndex: 60, recommendation: '⚡ Moderate risk. Focus on improving weak subjects and attendance.' },
  },
];
