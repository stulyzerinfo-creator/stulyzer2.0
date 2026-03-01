import type { StudentData } from '@/types/student';
import { calculateSubjectAverage, calculateActivityScore, calculateActivityCredits, calculateAttendanceBonus, calculateEffectiveAttendance } from '@/ml/predictor';

// ──────── 1. Badge System ────────
export interface Badge {
  id: string;
  label: string;
  emoji: string;
  description: string;
  earned: boolean;
}

export function computeBadges(student: StudentData): Badge[] {
  const subAvg = calculateSubjectAverage(student.subjects);
  const allAbove80 = Object.values(student.subjects).every(v => v > 80);
  const risk = student.prediction?.riskScore ?? 50;
  const credits = calculateActivityCredits(student.activities);
  const bonus = calculateAttendanceBonus(credits);

  return [
    { id: 'attendance-star', label: 'Attendance Star', emoji: '🟢', description: 'Attendance above 90%', earned: student.attendance > 90 },
    { id: 'academic-performer', label: 'Academic Performer', emoji: '🏅', description: 'All subjects above 80', earned: allAbove80 },
    { id: 'comeback-achiever', label: 'Comeback Achiever', emoji: '🔥', description: 'Risk score improved', earned: risk < 35 },
    { id: 'perfect-attendance', label: 'Perfect Attendance', emoji: '💯', description: 'Attendance 100%', earned: student.attendance >= 100 },
    { id: 'activity-champion', label: 'Activity Champion', emoji: '🏆', description: 'Total activities ≥ 10', earned: credits >= 10 },
    { id: 'cocurricular-bonus', label: 'Co-Curricular Bonus', emoji: '🎖️', description: `+${bonus.toFixed(1)}% attendance bonus`, earned: bonus > 0 },
  ];
}

// ──────── 2. Improvement Tracker ────────
export interface ImprovementStatus {
  type: 'improved' | 'declined' | 'stable';
  message: string;
  percentage: number;
}

export function getImprovementStatus(currentRisk: number, previousRisk?: number): ImprovementStatus {
  if (previousRisk === undefined) return { type: 'stable', message: 'First semester — keep performing well!', percentage: 0 };
  const diff = previousRisk - currentRisk;
  if (diff > 5) return { type: 'improved', message: `📈 You improved your performance by ${Math.round(diff)}% this semester!`, percentage: Math.round(diff) };
  if (diff < -5) return { type: 'declined', message: `⚠️ Performance declining by ${Math.abs(Math.round(diff))}%. Take action now.`, percentage: Math.abs(Math.round(diff)) };
  return { type: 'stable', message: '➡️ Performance is stable. Keep pushing forward!', percentage: 0 };
}

// ──────── 3. Goal Setting ────────
export interface Goal {
  id: string;
  label: string;
  target: number;
  current: number;
  unit: string;
}

export function getDefaultGoals(student: StudentData): Goal[] {
  const subAvg = calculateSubjectAverage(student.subjects);
  return [
    { id: 'attendance', label: 'Target Attendance', target: 90, current: student.attendance, unit: '%' },
    { id: 'grade', label: 'Target Subject Average', target: 80, current: Math.round(subAvg), unit: '/100' },
    { id: 'activities', label: 'Activity Participation', target: 10, current: Object.values(student.activities).reduce((a, b) => a + b, 0), unit: 'events' },
  ];
}

// ──────── 4. Study Planner ────────
export interface StudySuggestion {
  subject: string;
  marks: number;
  suggestion: string;
}

export function getStudySuggestions(subjects: StudentData['subjects']): StudySuggestion[] {
  const entries = Object.entries(subjects) as [string, number][];
  const weak = entries.filter(([, v]) => v < 70).sort((a, b) => a[1] - b[1]);
  const labels: Record<string, string> = { sub1: 'Subject 1', sub2: 'Subject 2', sub3: 'Subject 3', sub4: 'Subject 4', sub5: 'Subject 5' };
  return weak.map(([key, val]) => ({
    subject: labels[key] || key,
    marks: val,
    suggestion: val < 40
      ? `Spend 2 hours daily on ${labels[key]}. Focus on fundamentals and previous papers.`
      : val < 60
        ? `Spend 1.5 hours daily on ${labels[key]}. Practice problems and revise concepts.`
        : `Spend 1 hour daily on ${labels[key]} for consistent improvement.`,
  }));
}

// ──────── 5. Motivational Messages ────────
export function getMotivationalMessage(riskLevel: 'Low' | 'Medium' | 'High'): { message: string; emoji: string } {
  const msgs: Record<string, { message: string; emoji: string }> = {
    Low: { message: 'Excellent consistency! Keep maintaining this momentum. You\'re on the path to greatness.', emoji: '🌟' },
    Medium: { message: 'You\'re close to improvement. Small, consistent effort can make a big difference. Keep pushing!', emoji: '💪' },
    High: { message: 'Don\'t worry — every expert was once a beginner. Focus on attendance and key subjects. You can turn this around!', emoji: '🙏' },
  };
  return msgs[riskLevel];
}

// ──────── 6. Semester Comparison (mock previous data) ────────
export interface SemesterComparison {
  previousAvg: number;
  currentAvg: number;
  change: number;
  message: string;
}

export function getSemesterComparison(student: StudentData): SemesterComparison {
  const currentAvg = Math.round(calculateSubjectAverage(student.subjects));
  // Simulated previous semester average (slightly lower for demo)
  const previousAvg = Math.max(20, currentAvg - Math.floor(Math.random() * 12) + 3);
  const change = currentAvg - previousAvg;
  const message = change > 0
    ? `You improved by ${change}% compared to last semester!`
    : change < 0
      ? `Your average dropped by ${Math.abs(change)}% from last semester.`
      : 'Same performance as last semester. Aim higher!';
  return { previousAvg, currentAvg, change, message };
}

// ──────── 7. Class Percentile ────────
export function getClassPercentile(student: StudentData, allStudents: StudentData[]): number {
  if (allStudents.length <= 1) return 100;
  const myAvg = calculateSubjectAverage(student.subjects);
  const below = allStudents.filter(s => calculateSubjectAverage(s.subjects) < myAvg).length;
  return Math.round((below / allStudents.length) * 100);
}

// ──────── 8. Participation Score ────────
export function getParticipationEncouragement(activities: StudentData['activities']): string {
  const total = Object.values(activities).reduce((a, b) => a + b, 0);
  if (total === 0) return 'No activity participation yet. Join a workshop or symposium to boost your profile!';
  if (total < 4) return 'Good start! Participating in more events will strengthen your overall profile.';
  if (total < 8) return 'Active participant! Keep exploring new activities for a well-rounded profile.';
  return 'Outstanding participation! You have a strong extracurricular profile.';
}

// ──────── 9. Performance Simulation ────────
export interface SimulationResult {
  predictedGrade: string;
  riskScore: number;
  riskLevel: 'Low' | 'Medium' | 'High';
  performanceIndex: number;
}

export function simulatePerformance(subjectAvg: number, attendance: number, activityScore: number, activityCredits: number = 0): SimulationResult {
  const bonus = calculateAttendanceBonus(activityCredits);
  const effectiveAttendance = Math.min(100, attendance + bonus);
  const performanceIndex = Math.round(subjectAvg * 0.50 + effectiveAttendance * 0.30 + activityScore * 0.20);
  const riskScore = Math.max(0, Math.min(100, 100 - performanceIndex));
  const predictedGrade = performanceIndex >= 80 ? 'A' : performanceIndex >= 60 ? 'B' : performanceIndex >= 40 ? 'C' : 'F';
  const riskLevel = riskScore <= 35 ? 'Low' : riskScore <= 65 ? 'Medium' : 'High';
  return { predictedGrade, riskScore, riskLevel, performanceIndex };
}

// ──────── 10. AI Academic Tips ────────
export function getAcademicTips(student: StudentData): string[] {
  const tips: string[] = [];
  const subjects = student.subjects;
  const labels: Record<string, string> = { sub1: 'Subject 1', sub2: 'Subject 2', sub3: 'Subject 3', sub4: 'Subject 4', sub5: 'Subject 5' };

  Object.entries(subjects).forEach(([key, val]) => {
    if (val < 50) tips.push(`📘 ${labels[key]}: Revise core concepts weekly and attempt previous year questions.`);
    else if (val < 65) tips.push(`📗 ${labels[key]}: Practice numerical problems and focus on application-based topics.`);
  });

  if (student.attendance < 70) tips.push('📅 Attend all classes for the next 2 weeks to build momentum.');
  if (student.attendance >= 70 && student.attendance < 80) tips.push('📅 Improve attendance consistency — every class counts.');

  const actTotal = Object.values(student.activities).reduce((a, b) => a + b, 0);
  if (actTotal === 0) tips.push('🎯 Join at least one extracurricular activity this month.');
  
  if (tips.length === 0) tips.push('🌟 You\'re performing excellently! Consider mentoring peers or taking on leadership roles.');

  return tips;
}
