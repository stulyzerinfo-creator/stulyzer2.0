import React, { useState, useMemo, useEffect } from 'react';
import Navbar from '@/components/Navbar';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Users, AlertTriangle, TrendingUp, BarChart3, Search, Trophy, ArrowDown, Upload, Edit, MessageSquare, Save, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { MOCK_STUDENTS } from '@/utils/studentUtils';
import { useAuth } from '@/contexts/AuthContext';
import type { StudentData } from '@/types/student';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { toast } from '@/hooks/use-toast';

const StaffDashboard: React.FC = () => {
  const { demoMode } = useAuth();
  const [students, setStudents] = useState<StudentData[]>([]);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('all');
  const [riskFilter, setRiskFilter] = useState('all');
  const [editingStudent, setEditingStudent] = useState<StudentData | null>(null);
  const [editRemarks, setEditRemarks] = useState('');
  const [editSubjects, setEditSubjects] = useState({ sub1: 0, sub2: 0, sub3: 0, sub4: 0, sub5: 0 });
  const [editAttendance, setEditAttendance] = useState(0);

  // Load students from demo or sessionStorage
  useEffect(() => {
    if (demoMode) {
      setStudents(MOCK_STUDENTS);
      return;
    }
    const stored = sessionStorage.getItem('stulyzer_processed_students');
    if (stored) {
      try {
        setStudents(JSON.parse(stored));
      } catch { /* ignore */ }
    }
  }, [demoMode]);

  const handleClearDashboardData = () => {
    if (demoMode) {
      setSearch('');
      setDeptFilter('all');
      setRiskFilter('all');
      toast({ title: 'Cleared', description: 'Filters cleared (Demo Mode data kept).' });
      return;
    }

    sessionStorage.removeItem('stulyzer_processed_students');
    setStudents([]);
    setSearch('');
    setDeptFilter('all');
    setRiskFilter('all');
    toast({ title: 'Cleared', description: 'Uploaded session data has been cleared.' });
  };

  const departments = useMemo(() => [...new Set(students.map(s => s.department))], [students]);

  const filtered = useMemo(() => {
    return students.filter(s => {
      if (search && !s.name.toLowerCase().includes(search.toLowerCase()) && !s.registerNumber.toLowerCase().includes(search.toLowerCase())) return false;
      if (deptFilter !== 'all' && s.department !== deptFilter) return false;
      if (riskFilter !== 'all' && s.prediction?.riskLevel?.toLowerCase() !== riskFilter) return false;
      return true;
    });
  }, [students, search, deptFilter, riskFilter]);

  const stats = useMemo(() => {
    const total = students.length;
    const highRisk = students.filter(s => s.prediction?.riskLevel === 'High').length;
    const avgRisk = total ? Math.round(students.reduce((a, s) => a + (s.prediction?.riskScore || 0), 0) / total) : 0;
    const avgPerformance = total ? Math.round(students.reduce((a, s) => a + (s.prediction?.performanceIndex || 0), 0) / total) : 0;
    return { total, highRisk, avgRisk, avgPerformance };
  }, [students]);

  const gradeData = useMemo(() => {
    const counts: Record<string, number> = { A: 0, B: 0, C: 0, F: 0 };
    students.forEach(s => { if (s.prediction?.predictedGrade) counts[s.prediction.predictedGrade] = (counts[s.prediction.predictedGrade] || 0) + 1; });
    return Object.entries(counts).map(([grade, count]) => ({ grade, count }));
  }, [students]);

  const riskData = useMemo(() => {
    const counts = { Low: 0, Medium: 0, High: 0 };
    students.forEach(s => { if (s.prediction?.riskLevel) counts[s.prediction.riskLevel]++; });
    return Object.entries(counts).map(([level, value]) => ({ name: level, value }));
  }, [students]);

  const attendanceStats = useMemo(() => {
    const total = students.length;
    const avg = total ? Math.round(students.reduce((a, s) => a + (Number(s.attendance) || 0), 0) / total) : 0;
    const below75 = students.filter(s => (Number(s.attendance) || 0) < 75).length;
    const critical = students.filter(s => (Number(s.attendance) || 0) < 60).length;
    return { total, avg, below75, critical };
  }, [students]);

  const attendanceDistribution = useMemo(() => {
    const bins = [
      { range: '<50%', min: 0, max: 49 },
      { range: '50-64%', min: 50, max: 64 },
      { range: '65-74%', min: 65, max: 74 },
      { range: '75-84%', min: 75, max: 84 },
      { range: '85%+', min: 85, max: 100 },
    ];
    const counts = bins.map(b => ({ range: b.range, count: 0 }));
    students.forEach(s => {
      const att = Number(s.attendance) || 0;
      const idx = bins.findIndex(b => att >= b.min && att <= b.max);
      if (idx >= 0) counts[idx].count += 1;
    });
    return counts;
  }, [students]);

  const lowAttendanceStudents = useMemo(() =>
    [...students]
      .filter(s => (Number(s.attendance) || 0) < 75)
      .sort((a, b) => (Number(a.attendance) || 0) - (Number(b.attendance) || 0))
      .slice(0, 5),
  [students]);

  const RISK_COLORS = ['hsl(142, 71%, 45%)', 'hsl(38, 92%, 50%)', 'hsl(0, 72%, 51%)'];

  const topPerformers = useMemo(() =>
    [...students].sort((a, b) => (b.prediction?.performanceIndex || 0) - (a.prediction?.performanceIndex || 0)).slice(0, 5),
  [students]);

  const highRiskStudents = useMemo(() =>
    [...students].sort((a, b) => (b.prediction?.riskScore || 0) - (a.prediction?.riskScore || 0)).slice(0, 5),
  [students]);

  const riskBadge = (level?: string) => {
    if (level === 'Low') return <Badge className="bg-[hsl(var(--risk-low)/0.2)] text-[hsl(var(--risk-low))] border-0">Low</Badge>;
    if (level === 'Medium') return <Badge className="bg-[hsl(var(--risk-medium)/0.2)] text-[hsl(var(--risk-medium))] border-0">Medium</Badge>;
    return <Badge className="bg-[hsl(var(--risk-high)/0.2)] text-[hsl(var(--risk-high))] border-0">High</Badge>;
  };

  const openEditDialog = (student: StudentData) => {
    setEditingStudent(student);
    setEditRemarks(student.remarks || '');
    setEditSubjects({ ...student.subjects });
    setEditAttendance(student.attendance);
  };

  const handleSaveEdit = () => {
    if (!editingStudent) return;
    setStudents(prev => prev.map(s => {
      if (s.registerNumber === editingStudent.registerNumber) {
        return {
          ...s,
          subjects: { ...editSubjects },
          attendance: editAttendance,
          remarks: editRemarks,
        };
      }
      return s;
    }));
    setEditingStudent(null);
    toast({ title: 'Student Updated', description: `${editingStudent.name}'s record has been updated.` });
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="container mx-auto px-4 py-6 space-y-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-bold">Staff Dashboard</h1>
            <p className="text-sm text-muted-foreground">Academic Risk Intelligence Overview</p>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={handleClearDashboardData} className="gap-2">
              <X className="h-4 w-4" />
              Clear
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            { icon: Users, label: 'Total Students', value: stats.total, color: 'text-primary' },
            { icon: AlertTriangle, label: 'High Risk', value: stats.highRisk, color: 'text-[hsl(var(--risk-high))]' },
            { icon: TrendingUp, label: 'Avg Risk Score', value: stats.avgRisk, color: 'text-[hsl(var(--risk-medium))]' },
            { icon: BarChart3, label: 'Avg Performance', value: stats.avgPerformance, color: 'text-primary' },
          ].map((s, i) => (
            <Card key={i} className="glow-card transition-all duration-300 hover:scale-[1.02]" style={{ animationDelay: `${i * 100}ms` }}>
              <CardContent className="flex items-center gap-3 pt-5">
                <div className={`rounded-lg bg-primary/10 p-2.5 ${s.color}`}>
                  <s.icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-2xl font-bold font-mono">{s.value}</p>
                  <p className="text-xs text-muted-foreground">{s.label}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Upload */}
          <div className="lg:col-span-1">
            <Card className="glow-card transition-all duration-300">
              <CardContent className="flex flex-col items-center gap-3 pt-6 pb-6">
                <Upload className="h-10 w-10 text-primary" />
                <p className="text-sm font-medium">Upload Student Data</p>
                <p className="text-xs text-center text-muted-foreground">Import Excel, generate secret codes & run AI predictions</p>
                <Link to="/staff/upload" className="w-full">
                  <Button className="w-full gap-2">
                    <Upload className="h-4 w-4" />
                    Go to Upload Page
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>

          {/* Charts */}
          <Card className="lg:col-span-2 glow-card">
            <CardHeader><CardTitle className="text-lg">Analytics</CardTitle></CardHeader>
            <CardContent>
              <div className="grid gap-6 md:grid-cols-2">
                <div>
                  <p className="mb-2 text-sm font-medium text-muted-foreground">Grade Distribution</p>
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={gradeData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="grade" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                      <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                      <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, color: 'hsl(var(--foreground))' }} labelStyle={{ color: 'hsl(var(--foreground))' }} itemStyle={{ color: 'hsl(var(--foreground))' }} />
                      <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div>
                  <p className="mb-2 text-sm font-medium text-muted-foreground">Risk Distribution</p>
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart margin={{ top: 10, right: 28, bottom: 10, left: 28 }}>
                      <Pie data={riskData} cx="55%" cy="50%" innerRadius={48} outerRadius={72} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                        {riskData.map((_, i) => <Cell key={i} fill={RISK_COLORS[i]} />)}
                      </Pie>
                      <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, color: 'hsl(var(--foreground))' }} labelStyle={{ color: 'hsl(var(--foreground))' }} itemStyle={{ color: 'hsl(var(--foreground))' }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Rankings */}
        <div className="grid gap-6 md:grid-cols-2">
          <Card className="glow-card">
            <CardHeader><CardTitle className="flex items-center gap-2 text-lg"><Trophy className="h-5 w-5 text-[hsl(var(--risk-low))]" /> Top 5 Performers</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {topPerformers.map((s, i) => (
                <div key={i} className="flex items-center justify-between rounded-lg bg-muted/50 p-3">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-sm font-bold text-primary">#{i + 1}</span>
                    <div>
                      <p className="text-sm font-medium">{s.name}</p>
                      <p className="text-xs text-muted-foreground">{s.department}</p>
                    </div>
                  </div>
                  <span className="font-mono text-sm font-bold text-[hsl(var(--risk-low))]">{s.prediction?.performanceIndex}</span>
                </div>
              ))}
            </CardContent>
          </Card>
          <Card className="glow-card">
            <CardHeader><CardTitle className="flex items-center gap-2 text-lg"><ArrowDown className="h-5 w-5 text-[hsl(var(--risk-high))]" /> Top 5 High-Risk</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {highRiskStudents.map((s, i) => (
                <div key={i} className="flex items-center justify-between rounded-lg bg-muted/50 p-3">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-sm font-bold text-destructive">#{i + 1}</span>
                    <div>
                      <p className="text-sm font-medium">{s.name}</p>
                      <p className="text-xs text-muted-foreground">{s.department}</p>
                    </div>
                  </div>
                  <span className="font-mono text-sm font-bold text-[hsl(var(--risk-high))]">{s.prediction?.riskScore}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Attendance Analyzer */}
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="glow-card lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <BarChart3 className="h-5 w-5 text-primary" /> Attendance Analyzer
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-lg bg-muted/50 p-3">
                  <p className="text-xs text-muted-foreground">Average Attendance</p>
                  <p className="mt-1 font-mono text-2xl font-bold">{attendanceStats.avg}%</p>
                </div>
                <div className="rounded-lg bg-muted/50 p-3">
                  <p className="text-xs text-muted-foreground">Below 75%</p>
                  <p className="mt-1 font-mono text-2xl font-bold text-[hsl(var(--risk-high))]">{attendanceStats.below75}</p>
                </div>
                <div className="rounded-lg bg-muted/50 p-3">
                  <p className="text-xs text-muted-foreground">Critical (&lt;60%)</p>
                  <p className="mt-1 font-mono text-2xl font-bold text-destructive">{attendanceStats.critical}</p>
                </div>
              </div>

              <div>
                <p className="mb-2 text-sm font-medium text-muted-foreground">Attendance Distribution</p>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={attendanceDistribution}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="range" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                    <YAxis allowDecimals={false} stroke="hsl(var(--muted-foreground))" fontSize={12} />
                    <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8 }} />
                    <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card className="glow-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <AlertTriangle className="h-5 w-5 text-[hsl(var(--risk-high))]" /> Low Attendance
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {lowAttendanceStudents.length === 0 ? (
                <p className="text-sm text-muted-foreground">No students below 75% attendance.</p>
              ) : (
                lowAttendanceStudents.map((s, i) => (
                  <div key={i} className="flex min-w-0 items-center justify-between gap-3 rounded-lg bg-muted/50 p-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{s.name}</p>
                      <p className="text-xs text-muted-foreground">{s.registerNumber}</p>
                    </div>
                    <span className="shrink-0 font-mono text-sm font-bold text-destructive">{s.attendance}%</span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        {/* Student Table */}
        <Card className="glow-card">
          <CardHeader>
            <CardTitle className="text-lg">Student Records</CardTitle>
            <div className="grid gap-3 pt-2 sm:flex sm:flex-wrap sm:items-center">
              <div className="relative w-full min-w-0 sm:flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input placeholder="Search by name or register number..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
              </div>
              <Select value={deptFilter} onValueChange={setDeptFilter}>
                <SelectTrigger className="w-full sm:w-[140px]"><SelectValue placeholder="Department" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Depts</SelectItem>
                  {departments.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={riskFilter} onValueChange={setRiskFilter}>
                <SelectTrigger className="w-full sm:w-[130px]"><SelectValue placeholder="Risk Level" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Risks</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] table-fixed text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-muted-foreground">
                    <th className="pb-3 pr-4 font-medium whitespace-nowrap w-[180px]">Name</th>
                    <th className="pb-3 pr-4 font-medium whitespace-nowrap w-[120px]">Reg No</th>
                    <th className="pb-3 pr-4 font-medium whitespace-nowrap w-[80px]">Dept</th>
                    <th className="pb-3 pr-4 font-medium whitespace-nowrap text-right w-[70px]">Avg</th>
                    <th className="pb-3 pr-4 font-medium whitespace-nowrap text-right w-[70px]">Att %</th>
                    <th className="pb-3 pr-4 font-medium whitespace-nowrap text-center w-[70px]">Grade</th>
                    <th className="pb-3 pr-4 font-medium whitespace-nowrap w-[90px]">Risk</th>
                    <th className="pb-3 pr-4 font-medium whitespace-nowrap text-right w-[70px]">Score</th>
                    <th className="pb-3 pr-4 font-medium whitespace-nowrap w-[210px]">Remarks</th>
                    <th className="pb-3 font-medium whitespace-nowrap w-[90px]">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((s, i) => {
                    const avg = Math.round(Object.values(s.subjects).reduce((a, b) => a + b, 0) / 5);
                    return (
                      <tr key={i} className="border-b border-border/50 transition-colors hover:bg-muted/30">
                        <td className="py-3 pr-4 font-medium whitespace-nowrap overflow-hidden text-ellipsis">{s.name}</td>
                        <td className="py-3 pr-4 font-mono text-xs whitespace-nowrap">{s.registerNumber}</td>
                        <td className="py-3 pr-4 whitespace-nowrap">{s.department}</td>
                        <td className="py-3 pr-4 font-mono whitespace-nowrap text-right">{avg}</td>
                        <td className="py-3 pr-4 font-mono whitespace-nowrap text-right">{s.attendance}%</td>
                        <td className="py-3 pr-4 font-mono font-bold whitespace-nowrap text-center">{s.prediction?.predictedGrade}</td>
                        <td className="py-3 pr-4 whitespace-nowrap">{riskBadge(s.prediction?.riskLevel)}</td>
                        <td className="py-3 pr-4 font-mono whitespace-nowrap text-right">{s.prediction?.riskScore}</td>
                        <td className="py-3 pr-4">
                          {s.remarks ? (
                            <span className="text-xs text-muted-foreground max-w-[120px] truncate block" title={s.remarks}>
                              {s.remarks}
                            </span>
                          ) : (
                            <span className="text-xs text-muted-foreground/50">—</span>
                          )}
                        </td>
                        <td className="py-3">
                          <Button variant="ghost" size="sm" onClick={() => openEditDialog(s)} className="gap-1 h-7 px-2">
                            <Edit className="h-3.5 w-3.5" />
                            <span className="hidden sm:inline text-xs">Edit</span>
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {filtered.length === 0 && (
                <p className="py-8 text-center text-muted-foreground">
                  {students.length === 0 ? 'No students yet. Upload an Excel file to get started.' : 'No students match your filters.'}
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Edit Student Dialog */}
        <Dialog open={!!editingStudent} onOpenChange={open => { if (!open) setEditingStudent(null); }}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Edit className="h-5 w-5 text-primary" />
                Edit Student: {editingStudent?.name}
              </DialogTitle>
            </DialogHeader>
            {editingStudent && (
              <div className="space-y-4">
                <div className="rounded-lg bg-muted/50 p-3 text-sm">
                  <p><span className="text-muted-foreground">Register No:</span> <span className="font-mono">{editingStudent.registerNumber}</span></p>
                  <p><span className="text-muted-foreground">Department:</span> {editingStudent.department}</p>
                </div>

                <div className="space-y-3">
                  <p className="text-sm font-medium">Subject Marks</p>
                  <div className="grid grid-cols-5 gap-2">
                    {(['sub1', 'sub2', 'sub3', 'sub4', 'sub5'] as const).map((key, i) => (
                      <div key={key} className="space-y-1">
                        <label className="text-xs text-muted-foreground">Sub {i + 1}</label>
                        <Input
                          type="number"
                          min={0}
                          max={100}
                          value={editSubjects[key]}
                          onChange={e => setEditSubjects(prev => ({ ...prev, [key]: Number(e.target.value) }))}
                          className="h-8 text-center font-mono text-sm"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-sm font-medium">Attendance (%)</label>
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    value={editAttendance}
                    onChange={e => setEditAttendance(Number(e.target.value))}
                    className="max-w-[120px] font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-sm font-medium flex items-center gap-1">
                    <MessageSquare className="h-3.5 w-3.5" /> Staff Remarks
                  </label>
                  <Textarea
                    value={editRemarks}
                    onChange={e => setEditRemarks(e.target.value)}
                    placeholder="Add remarks for this student..."
                    rows={3}
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <Button onClick={handleSaveEdit} className="flex-1 gap-2">
                    <Save className="h-4 w-4" /> Save Changes
                  </Button>
                  <Button variant="outline" onClick={() => setEditingStudent(null)} className="gap-2">
                    <X className="h-4 w-4" /> Cancel
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
};

export default StaffDashboard;
