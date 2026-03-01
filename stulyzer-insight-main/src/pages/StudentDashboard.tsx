import React, { useState } from 'react';
import Navbar from '@/components/Navbar';
import RiskMeter from '@/components/RiskMeter';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Slider } from '@/components/ui/slider';
import { useAuth } from '@/contexts/AuthContext';
import { MOCK_STUDENTS } from '@/utils/studentUtils';
import { User, BookOpen, Activity, Brain, TrendingUp, Target, Lightbulb, Award, BarChart3, Sparkles, GraduationCap, Zap } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import type { StudentData } from '@/types/student';
import { isFirebaseConfigured, db } from '@/firebase/config';
import { doc, getDoc, collection, getDocs, query, where, limit as limitQuery } from 'firebase/firestore';
import {
  computeBadges,
  getImprovementStatus,
  getDefaultGoals,
  getStudySuggestions,
  getMotivationalMessage,
  getSemesterComparison,
  getClassPercentile,
  getParticipationEncouragement,
  simulatePerformance,
  getAcademicTips,
} from '@/utils/encouragementUtils';
import { calculateSubjectAverage, calculateActivityScore, calculateActivityCredits, calculateAttendanceBonus, calculateEffectiveAttendance } from '@/ml/predictor';

const StudentDashboard: React.FC = () => {
  const { user, demoMode } = useAuth();

  const [student, setStudent] = useState<StudentData | null>(demoMode ? MOCK_STUDENTS[0] : null);
  const [loadingStudent, setLoadingStudent] = useState<boolean>(!demoMode);

  React.useEffect(() => {
    let cancelled = false;

    const load = async () => {
      if (demoMode) {
        setStudent(MOCK_STUDENTS[0]);
        setLoadingStudent(false);
        return;
      }

      if (!user) {
        setStudent(null);
        setLoadingStudent(false);
        return;
      }

      if (!isFirebaseConfigured()) {
        setStudent(null);
        setLoadingStudent(false);
        return;
      }

      setLoadingStudent(true);

      try {
        // 1) Preferred: use linkedStudentId stored in users/{uid}
        if (user.linkedStudentId) {
          const snap = await getDoc(doc(db, 'students', user.linkedStudentId));
          if (snap.exists()) {
            const data = snap.data() as Omit<StudentData, 'uid'>;
            if (!cancelled) setStudent({ uid: snap.id, ...data } as StudentData);
            return;
          }
        }

        // 2) Fallback: query students by uid (set during signupStudent)
        const q1 = query(collection(db, 'students'), where('uid', '==', user.uid), limitQuery(1));
        const s1 = await getDocs(q1);
        if (!s1.empty) {
          const d = s1.docs[0];
          if (!cancelled) setStudent({ uid: d.id, ...(d.data() as Omit<StudentData, 'uid'>) } as StudentData);
          return;
        }

        // 3) Fallback: query by email (if present)
        if (user.email) {
          const q2 = query(collection(db, 'students'), where('email', '==', user.email), limitQuery(1));
          const s2 = await getDocs(q2);
          if (!s2.empty) {
            const d = s2.docs[0];
            if (!cancelled) setStudent({ uid: d.id, ...(d.data() as Omit<StudentData, 'uid'>) } as StudentData);
            return;
          }
        }

        if (!cancelled) setStudent(null);
      } catch {
        if (!cancelled) setStudent(null);
      } finally {
        if (!cancelled) setLoadingStudent(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [demoMode, user]);

  // Simulation state
  const [simAttendance, setSimAttendance] = useState<number>(82);
  const [simSubjectAvg, setSimSubjectAvg] = useState<number>(79);

  // Initialize sim sliders from student data
  React.useEffect(() => {
    if (student) {
      setSimAttendance(student.attendance);
      setSimSubjectAvg(Math.round(calculateSubjectAverage(student.subjects)));
    }
  }, [student]);

  if (loadingStudent) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="flex items-center justify-center px-4 py-20">
          <p className="text-muted-foreground">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  if (!student) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="flex items-center justify-center px-4 py-20">
          <p className="text-muted-foreground">No student data found. Contact your staff to set up your account.</p>
        </div>
      </div>
    );
  }

  const subjectAvg = Math.round(calculateSubjectAverage(student.subjects));
  const subjectData = Object.entries(student.subjects).map(([key, val], i) => ({ name: `Sub ${i + 1}`, marks: val }));
  const activityTotal = Object.values(student.activities).reduce((a, b) => a + b, 0);
  const activityScore = calculateActivityScore(student.activities);
  const activityCredits = calculateActivityCredits(student.activities);
  const attendanceBonus = calculateAttendanceBonus(activityCredits);
  const effectiveAttendance = calculateEffectiveAttendance(student.attendance, student.activities);
  const p = student.prediction!;

  const attendanceBand = (att: number) => {
    if (att < 60) return { label: 'Critical', cls: 'text-destructive', hint: 'Immediate action recommended' };
    if (att < 75) return { label: 'Below Requirement', cls: 'text-[hsl(var(--risk-high))]', hint: 'Target 75%+ to avoid shortage' };
    if (att < 85) return { label: 'Good', cls: 'text-[hsl(var(--risk-medium))]', hint: 'Maintain and improve consistency' };
    return { label: 'Excellent', cls: 'text-[hsl(var(--risk-low))]', hint: 'Great consistency — keep it up' };
  };

  const attStatus = attendanceBand(Number(student.attendance) || 0);
  const effStatus = attendanceBand(Number(effectiveAttendance) || 0);

  // Encouragement data
  const badges = computeBadges(student);
  const earnedBadges = badges.filter(b => b.earned);
  const improvement = getImprovementStatus(p.riskScore, p.riskScore + 15);
  const goals = getDefaultGoals(student);
  const studySuggestions = getStudySuggestions(student.subjects);
  const motivation = getMotivationalMessage(p.riskLevel);
  const semesterComp = getSemesterComparison(student);
  const percentile = getClassPercentile(student, MOCK_STUDENTS);
  const participationMsg = getParticipationEncouragement(student.activities);
  const simResult = simulatePerformance(simSubjectAvg, simAttendance, activityScore, activityCredits);
  const academicTips = getAcademicTips(student);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="container mx-auto px-4 py-6 space-y-6">
        <h1 className="text-2xl font-bold">My Dashboard</h1>

        {/* ── Motivational Banner ── */}
        <Card className={`glow-card border-l-4 ${p.riskLevel === 'Low' ? 'border-l-[hsl(var(--risk-low))]' : p.riskLevel === 'Medium' ? 'border-l-[hsl(var(--risk-medium))]' : 'border-l-[hsl(var(--risk-high))]'}`}>
          <CardContent className="flex items-center gap-4 py-4">
            <span className="text-3xl">{motivation.emoji}</span>
            <p className="text-sm font-medium leading-relaxed">{motivation.message}</p>
          </CardContent>
        </Card>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Profile */}
          <Card className="glow-card">
            <CardHeader><CardTitle className="flex items-center gap-2 text-lg"><User className="h-5 w-5 text-primary" /> Profile</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {[
                ['Name', student.name],
                ['Register No', student.registerNumber],
                ['Department', student.department],
                ['Year', String(student.year)],
                ['Semester', String(student.semester)],
              ].map(([label, val]) => (
                <div key={label} className="flex min-w-0 items-start justify-between gap-3 text-sm">
                  <span className="text-muted-foreground shrink-0">{label}</span>
                  <span className="min-w-0 font-medium text-right truncate">{val}</span>
                </div>
              ))}
              {/* Class Percentile */}
              <div className="mt-4 rounded-lg border border-primary/20 bg-primary/5 p-3 text-center">
                <p className="text-xs text-muted-foreground mb-1">Class Standing</p>
                <p className="text-xl font-bold text-primary">Top {100 - percentile}%</p>
              </div>
            </CardContent>
          </Card>

          {/* AI Prediction */}
          <Card className="lg:col-span-2 glow-card">
            <CardHeader><CardTitle className="flex items-center gap-2 text-lg"><Brain className="h-5 w-5 text-primary" /> AI Performance Analysis</CardTitle></CardHeader>
            <CardContent>
              <div className="grid gap-6 md:grid-cols-2">
                <div className="flex flex-col items-center gap-4">
                  <RiskMeter score={p.riskScore} size={180} />
                  <div className="flex flex-wrap justify-center gap-2">
                    <Badge className="gradient-primary text-primary-foreground border-0">Grade: {p.predictedGrade}</Badge>
                    <Badge variant="outline">Confidence: {p.confidence}%</Badge>
                    <Badge variant="outline">Index: {p.performanceIndex}</Badge>
                  </div>
                </div>
                <div className="space-y-4">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground mb-1">Risk Level</p>
                    <Badge className={`${p.riskLevel === 'Low' ? 'bg-[hsl(var(--risk-low)/0.2)] text-[hsl(var(--risk-low))]' : p.riskLevel === 'Medium' ? 'bg-[hsl(var(--risk-medium)/0.2)] text-[hsl(var(--risk-medium))]' : 'bg-[hsl(var(--risk-high)/0.2)] text-[hsl(var(--risk-high))]'} border-0 text-sm`}>
                      {p.riskLevel} Risk
                    </Badge>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground mb-1">Recommendation</p>
                    <p className="text-sm leading-relaxed rounded-lg bg-muted/50 p-3">{p.recommendation}</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* ── Attendance Analyzer ── */}
        <Card className="glow-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <BarChart3 className="h-5 w-5 text-primary" /> Attendance Analyzer
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-lg bg-muted/50 p-3">
                <p className="text-xs text-muted-foreground">Raw Attendance</p>
                <p className={`mt-1 font-mono text-2xl font-bold ${attStatus.cls}`}>{student.attendance}%</p>
                <p className="mt-1 text-xs text-muted-foreground">{attStatus.label} • {attStatus.hint}</p>
              </div>
              <div className="rounded-lg bg-muted/50 p-3">
                <p className="text-xs text-muted-foreground">Effective Attendance</p>
                <p className={`mt-1 font-mono text-2xl font-bold ${effStatus.cls}`}>{effectiveAttendance.toFixed(1)}%</p>
                <p className="mt-1 text-xs text-muted-foreground">Includes activity bonus</p>
              </div>
              <div className="rounded-lg bg-primary/5 p-3 border border-primary/20">
                <p className="text-xs text-muted-foreground">Goal</p>
                <p className="mt-1 font-mono text-2xl font-bold text-primary">75%+</p>
                <p className="mt-1 text-xs text-muted-foreground">Minimum to avoid shortage</p>
              </div>
            </div>

            <div className="rounded-lg border border-border bg-card/50 p-3">
              <p className="text-sm font-medium">Quick Actions</p>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                <div className="rounded-lg bg-muted/50 p-3">
                  <p className="text-xs text-muted-foreground">If attendance is below 75%</p>
                  <p className="text-sm">Plan to attend the next 10 sessions without absence to recover faster.</p>
                </div>
                <div className="rounded-lg bg-muted/50 p-3">
                  <p className="text-xs text-muted-foreground">Boost effective attendance</p>
                  <p className="text-sm">Participate in workshops/symposiums to increase activity credits.</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* ── Achievement Badges ── */}
        <Card className="glow-card">
          <CardHeader><CardTitle className="flex items-center gap-2 text-lg"><Award className="h-5 w-5 text-primary" /> Achievement Badges</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
              {badges.map(badge => (
                <div
                  key={badge.id}
                  className={`flex flex-col items-center gap-2 rounded-xl p-4 text-center transition-all ${
                    badge.earned
                      ? 'bg-primary/10 border border-primary/30 shadow-sm'
                      : 'bg-muted/30 border border-border opacity-50'
                  }`}
                >
                  <span className="text-2xl">{badge.emoji}</span>
                  <p className="text-xs font-semibold">{badge.label}</p>
                  <p className="text-[10px] text-muted-foreground">{badge.description}</p>
                  {badge.earned && <Badge className="gradient-primary text-primary-foreground border-0 text-[10px] px-2 py-0">Earned!</Badge>}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* ── Improvement Tracker + Semester Comparison ── */}
        <div className="grid gap-6 md:grid-cols-2">
          <Card className="glow-card">
            <CardHeader><CardTitle className="flex items-center gap-2 text-lg"><TrendingUp className="h-5 w-5 text-primary" /> Improvement Tracker</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className={`rounded-lg p-4 text-center ${improvement.type === 'improved' ? 'bg-[hsl(var(--risk-low)/0.1)] border border-[hsl(var(--risk-low)/0.3)]' : improvement.type === 'declined' ? 'bg-[hsl(var(--risk-high)/0.1)] border border-[hsl(var(--risk-high)/0.3)]' : 'bg-muted/50 border border-border'}`}>
                <p className="text-lg font-bold">{improvement.type === 'improved' ? '📈' : improvement.type === 'declined' ? '📉' : '➡️'}</p>
                <p className="text-sm font-medium mt-1">{improvement.message}</p>
              </div>
            </CardContent>
          </Card>

          <Card className="glow-card">
            <CardHeader><CardTitle className="flex items-center gap-2 text-lg"><BarChart3 className="h-5 w-5 text-primary" /> Semester Comparison</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="flex min-w-0 items-center justify-between gap-3 text-sm">
                <span className="text-muted-foreground shrink-0">Previous Semester</span>
                <span className="min-w-0 font-mono font-bold truncate">{semesterComp.previousAvg}%</span>
              </div>
              <div className="flex min-w-0 items-center justify-between gap-3 text-sm">
                <span className="text-muted-foreground shrink-0">Current Semester</span>
                <span className="min-w-0 font-mono font-bold truncate">{semesterComp.currentAvg}%</span>
              </div>
              <div className={`rounded-lg p-3 text-sm font-medium text-center ${semesterComp.change >= 0 ? 'bg-[hsl(var(--risk-low)/0.1)] text-[hsl(var(--risk-low))]' : 'bg-[hsl(var(--risk-high)/0.1)] text-[hsl(var(--risk-high))]'}`}>
                {semesterComp.change >= 0 ? '📈' : '📉'} {semesterComp.message}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* ── Goal Setting ── */}
        <Card className="glow-card">
          <CardHeader><CardTitle className="flex items-center gap-2 text-lg"><Target className="h-5 w-5 text-primary" /> My Goals</CardTitle></CardHeader>
          <CardContent className="space-y-5">
            {goals.map(goal => {
              const pct = Math.min(Math.round((goal.current / goal.target) * 100), 100);
              return (
                <div key={goal.id} className="space-y-2">
                  <div className="flex min-w-0 items-start justify-between gap-3 text-sm">
                    <span className="min-w-0 font-medium truncate">{goal.label}</span>
                    <span className="shrink-0 text-muted-foreground">{goal.current} / {goal.target} {goal.unit}</span>
                  </div>
                  <Progress value={pct} className="h-3" />
                  <p className="text-xs text-muted-foreground text-right">{pct}% achieved</p>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Academic Details */}
          <Card className="glow-card">
            <CardHeader><CardTitle className="flex items-center gap-2 text-lg"><BookOpen className="h-5 w-5 text-primary" /> Academic Details</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={subjectData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <YAxis domain={[0, 100]} stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8 }} />
                  <Bar dataKey="marks" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
              <div className="flex min-w-0 items-center justify-between gap-3 rounded-lg bg-muted/50 p-3 text-sm">
                <span className="text-muted-foreground shrink-0">Subject Average</span>
                <span className="min-w-0 font-mono font-bold truncate">{subjectAvg}/100</span>
              </div>
              <div className="flex min-w-0 items-center justify-between gap-3 rounded-lg bg-muted/50 p-3 text-sm">
                <span className="text-muted-foreground shrink-0">Raw Attendance</span>
                <span className={`min-w-0 font-mono font-bold truncate ${student.attendance < 75 ? 'text-[hsl(var(--risk-high))]' : 'text-[hsl(var(--risk-low))]'}`}>{student.attendance}%</span>
              </div>
              {attendanceBonus > 0 && (
                <div className="rounded-lg border border-primary/30 bg-primary/5 p-3 space-y-2">
                  <div className="flex min-w-0 items-center justify-between gap-3 text-sm">
                    <span className="min-w-0 text-muted-foreground flex items-center gap-1 truncate">🎖️ Activity Bonus</span>
                    <span className="shrink-0 font-mono font-bold text-primary">+{attendanceBonus.toFixed(1)}%</span>
                  </div>
                  <div className="flex min-w-0 items-center justify-between gap-3 text-sm font-medium">
                    <span className="min-w-0 text-primary truncate">Effective Attendance</span>
                    <span className={`shrink-0 font-mono font-bold ${effectiveAttendance < 75 ? 'text-[hsl(var(--risk-high))]' : 'text-[hsl(var(--risk-low))]'}`}>{effectiveAttendance.toFixed(1)}%</span>
                  </div>
                  <p className="text-[10px] text-muted-foreground">Co-curricular credits ({activityCredits}) converted at 0.5% per credit</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Activity Details */}
          <Card className="glow-card">
            <CardHeader><CardTitle className="flex items-center gap-2 text-lg"><Activity className="h-5 w-5 text-primary" /> Activity Details</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {[
                ['Symposium', student.activities.symposium],
                ['Cultural', student.activities.cultural],
                ['Sports', student.activities.sports],
                ['Workshop', student.activities.workshop],
                ['Achievements', student.activities.achievements],
              ].map(([label, val]) => (
                <div key={label as string} className="flex min-w-0 items-center justify-between gap-3 rounded-lg bg-muted/50 p-3 text-sm">
                  <span className="min-w-0 text-muted-foreground truncate">{label}</span>
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-20 max-w-[30vw] rounded-full bg-primary/20">
                      <div className="h-2 rounded-full gradient-primary" style={{ width: `${Math.min((val as number) * 20, 80)}px` }} />
                    </div>
                    <span className="w-6 shrink-0 text-right font-mono font-bold">{val as number}</span>
                  </div>
                </div>
              ))}
              <div className="flex justify-between rounded-lg border border-primary/20 bg-primary/5 p-3 text-sm">
                <span className="font-medium text-primary">Total Participation</span>
                <span className="font-mono font-bold text-primary">{activityTotal}</span>
              </div>
              <p className="text-xs text-muted-foreground rounded-lg bg-muted/30 p-2">{participationMsg}</p>
            </CardContent>
          </Card>
        </div>

        {/* ── Study Planner ── */}
        {studySuggestions.length > 0 && (
          <Card className="glow-card">
            <CardHeader><CardTitle className="flex items-center gap-2 text-lg"><Lightbulb className="h-5 w-5 text-primary" /> Study Planner</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {studySuggestions.map(s => (
                <div key={s.subject} className="flex items-start gap-3 rounded-lg bg-muted/50 p-3">
                  <Badge variant="outline" className="shrink-0 mt-0.5">{s.subject}: {s.marks}</Badge>
                  <p className="text-sm">{s.suggestion}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* ── Performance Simulation ── */}
        <Card className="glow-card">
          <CardHeader><CardTitle className="flex items-center gap-2 text-lg"><Sparkles className="h-5 w-5 text-primary" /> Performance Simulator</CardTitle></CardHeader>
          <CardContent className="space-y-6">
            <p className="text-sm text-muted-foreground">Adjust the sliders to see how changes affect your predicted performance.</p>
            <div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-5">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="font-medium">Attendance</span>
                    <span className="font-mono text-primary">{simAttendance}%</span>
                  </div>
                  <Slider value={[simAttendance]} onValueChange={v => setSimAttendance(v[0])} min={0} max={100} step={1} />
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="font-medium">Subject Average</span>
                    <span className="font-mono text-primary">{simSubjectAvg}</span>
                  </div>
                  <Slider value={[simSubjectAvg]} onValueChange={v => setSimSubjectAvg(v[0])} min={0} max={100} step={1} />
                </div>
              </div>
              <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-primary/20 bg-primary/5 p-6">
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Simulated Result</p>
                <p className="text-4xl font-bold text-primary">{simResult.predictedGrade}</p>
                <div className="flex gap-2">
                  <Badge variant="outline">Risk: {simResult.riskScore}</Badge>
                  <Badge className={`border-0 ${simResult.riskLevel === 'Low' ? 'bg-[hsl(var(--risk-low)/0.2)] text-[hsl(var(--risk-low))]' : simResult.riskLevel === 'Medium' ? 'bg-[hsl(var(--risk-medium)/0.2)] text-[hsl(var(--risk-medium))]' : 'bg-[hsl(var(--risk-high)/0.2)] text-[hsl(var(--risk-high))]'}`}>
                    {simResult.riskLevel}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">Performance Index: {simResult.performanceIndex}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* ── AI Academic Tips ── */}
        <Card className="glow-card">
          <CardHeader><CardTitle className="flex items-center gap-2 text-lg"><GraduationCap className="h-5 w-5 text-primary" /> AI Academic Tips</CardTitle></CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-2">
              {academicTips.map((tip, i) => (
                <div key={i} className="rounded-lg bg-muted/50 p-3 text-sm leading-relaxed">
                  {tip}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default StudentDashboard;
