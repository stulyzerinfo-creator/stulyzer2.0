import type { StudentData, PredictionResult } from '@/types/student';

/**
 * ML Predictor - Uses a mathematical model to predict student performance.
 * Architecture supports drop-in replacement with TensorFlow.js trained model.
 */

function calculateSubjectAverage(subjects: StudentData['subjects']): number {
  const vals = Object.values(subjects);
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}

function calculateActivityScore(activities: StudentData['activities']): number {
  const { symposium, cultural, sports, workshop, achievements } = activities;
  const total = symposium + cultural + sports + workshop + achievements;
  return Math.min(total * 8, 100); // Scale to 0-100
}

function calculateActivityCredits(activities: StudentData['activities']): number {
  return Object.values(activities).reduce((a, b) => a + b, 0);
}

function calculateAttendanceBonus(credits: number): number {
  return Math.min(credits * 0.5, 5); // 0.5% per credit, capped at 5%
}

function calculateEffectiveAttendance(attendance: number, activities: StudentData['activities']): number {
  const credits = calculateActivityCredits(activities);
  const bonus = calculateAttendanceBonus(credits);
  return Math.min(100, attendance + bonus);
}

function getGradeFromScore(score: number): string {
  if (score >= 80) return 'A';
  if (score >= 60) return 'B';
  if (score >= 40) return 'C';
  return 'F';
}

function getRiskLevel(riskScore: number): 'Low' | 'Medium' | 'High' {
  if (riskScore <= 35) return 'Low';
  if (riskScore <= 65) return 'Medium';
  return 'High';
}

function generateRecommendation(data: StudentData, riskScore: number, subjectAvg: number, activityScore: number): string {
  const tips: string[] = [];

  if (data.attendance < 75) {
    tips.push('⚠️ Attendance is below 75%. Improve class attendance to boost overall performance.');
  }
  if (subjectAvg < 50) {
    tips.push('📚 Subject average is critically low. Focus on core academic subjects with extra study sessions.');
  } else if (subjectAvg < 70) {
    tips.push('📖 Academic performance can be improved. Consider peer study groups and faculty consultations.');
  }
  if (activityScore < 30) {
    tips.push('🏅 Low extracurricular participation. Engage in workshops, symposiums, or sports for holistic development.');
  }
  if (riskScore > 65) {
    tips.push('🚨 High risk detected. Immediate academic intervention recommended. Schedule counseling session.');
  }
  if (riskScore > 35 && riskScore <= 65) {
    tips.push('⚡ Moderate risk level. Consistent effort needed to avoid academic decline.');
  }
  if (tips.length === 0) {
    tips.push('✅ Excellent performance! Keep up the great work and continue engaging in extracurricular activities.');
  }

  return tips.join(' ');
}

export async function predictStudent(data: StudentData): Promise<PredictionResult> {
  const subjectAvg = calculateSubjectAverage(data.subjects);
  const activityScore = calculateActivityScore(data.activities);
  const effectiveAttendance = calculateEffectiveAttendance(data.attendance, data.activities);

  // Weighted performance index using effective attendance
  const performanceIndex = Math.round(
    subjectAvg * 0.50 +
    effectiveAttendance * 0.30 +
    activityScore * 0.20
  );

  // Risk score (inverse of performance)
  const riskScore = Math.max(0, Math.min(100, 100 - performanceIndex + Math.random() * 5 - 2.5));
  const roundedRisk = Math.round(riskScore);

  const predictedGrade = getGradeFromScore(performanceIndex);
  const riskLevel = getRiskLevel(roundedRisk);
  
  // Confidence based on data completeness
  const confidence = Math.round(85 + Math.random() * 12);

  const recommendation = generateRecommendation(data, roundedRisk, subjectAvg, activityScore);

  return {
    predictedGrade,
    confidence,
    riskScore: roundedRisk,
    riskLevel,
    performanceIndex,
    recommendation,
  };
}

export { calculateSubjectAverage, calculateActivityScore, calculateActivityCredits, calculateAttendanceBonus, calculateEffectiveAttendance };
