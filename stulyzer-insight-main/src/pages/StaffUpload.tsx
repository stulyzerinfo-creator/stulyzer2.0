import React, { useState, useCallback } from 'react';
import * as XLSX from 'xlsx';
import Navbar from '@/components/Navbar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Upload, FileSpreadsheet, Download, CheckCircle, AlertCircle,
  Table, Shield, Loader2, KeyRound, BarChart3,
} from 'lucide-react';
import {
  parseExcelRow, generateStudentEmail, generateStudentPassword,
  generateCredentialsCsv, downloadCsv, validateExcelHeaders,
  findDuplicateRegNumbers, REQUIRED_COLUMNS, SAMPLE_DATA,
} from '@/utils/studentUtils';
import { generateBatchSecretCodes } from '@/utils/secretCodeUtils';
import { predictStudent } from '@/ml/predictor';
import { isFirebaseConfigured, db, firebaseConfig } from '@/firebase/config';
import type { StudentData } from '@/types/student';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

const StaffUpload: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [collegeName, setCollegeName] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [status, setStatus] = useState<'idle' | 'processing' | 'done' | 'error'>('idle');
  const [credentials, setCredentials] = useState<{ name: string; registerNumber: string; email: string; password: string; secretCode: string }[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [processedCount, setProcessedCount] = useState(0);
  const [processedStudents, setProcessedStudents] = useState<StudentData[]>([]);

  const handleDownloadSample = () => {
    const ws = XLSX.utils.json_to_sheet(SAMPLE_DATA);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Students');
    const data = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'stulyzer_sample_format.xlsx';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleUpload = useCallback(async () => {
    if (!file) return;
    if (!collegeName.trim()) {
      setErrors(['College Name is required for password generation.']);
      setStatus('error');
      return;
    }

    setProcessing(true);
    setStatus('processing');
    setErrors([]);

    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data);
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows: any[] = XLSX.utils.sheet_to_json(sheet);

      if (rows.length === 0) {
        throw new Error('Excel file is empty. No data rows found.');
      }

      const headers = Object.keys(rows[0]);
      const { valid, missing } = validateExcelHeaders(headers);
      if (!valid) {
        throw new Error(`Missing required columns: ${missing.join(', ')}`);
      }

      const dupes = findDuplicateRegNumbers(rows);
      if (dupes.length > 0) {
        throw new Error(`Duplicate RegisterNumber(s) detected: ${dupes.join(', ')}`);
      }

      const fieldErrors: string[] = [];
      rows.forEach((row, idx) => {
        if (!row.Name || !String(row.Name).trim()) fieldErrors.push(`Row ${idx + 2}: Name is empty`);
        if (!row.RegisterNumber || !String(row.RegisterNumber).trim()) fieldErrors.push(`Row ${idx + 2}: RegisterNumber is empty`);
      });
      if (fieldErrors.length > 0) {
        throw new Error(`Validation errors:\n${fieldErrors.slice(0, 10).join('\n')}${fieldErrors.length > 10 ? `\n...and ${fieldErrors.length - 10} more` : ''}`);
      }

      const totalRows = rows.length;
      setProgress({ current: 0, total: totalRows });

      // Generate unique secret codes for all students
      const secretCodes = generateBatchSecretCodes(totalRows);

      const processed: StudentData[] = [];
      const creds: typeof credentials = [];
      const password = generateStudentPassword(collegeName.trim());

      for (let i = 0; i < totalRows; i++) {
        const studentData = parseExcelRow(rows[i]);
        const email = generateStudentEmail(studentData.registerNumber);
        const prediction = await predictStudent(studentData as StudentData);
        const secretCode = secretCodes[i];

        const fullStudent: StudentData = {
          ...studentData,
          email,
          prediction,
          secretCode,
          secretCodeUsed: false,
          status: 'inactive',
          assignedStaffId: user?.uid,
          remarks: '',
          createdBy: user?.uid,
          createdAt: new Date().toISOString(),
        };

        // Firebase storage
        if (isFirebaseConfigured()) {
          try {
            const { doc, setDoc } = await import('firebase/firestore');
            // Store student record with secret code (no auth account yet — student will create their own)
            const studentDocId = `${studentData.registerNumber}_${Date.now()}`;
            await setDoc(doc(db, 'students', studentDocId), fullStudent);
          } catch (err: any) {
            console.warn(`Could not store record for ${email}:`, err.message);
          }
        }

        processed.push(fullStudent);
        creds.push({ name: studentData.name, registerNumber: studentData.registerNumber, email, password, secretCode });
        setProgress({ current: i + 1, total: totalRows });
      }

      setCredentials(creds);
      setProcessedStudents(processed);
      setProcessedCount(processed.length);
      setStatus('done');
    } catch (err: any) {
      setStatus('error');
      setErrors(err.message.split('\n'));
    } finally {
      setProcessing(false);
    }
  }, [file, collegeName, user]);

  const handleDownloadCredentials = () => {
    const csv = generateCredentialsCsv(credentials.map(c => ({
      name: c.name,
      registerNumber: c.registerNumber,
      email: c.email,
      password: c.password,
    })));
    downloadCsv(csv, 'student_credentials.csv');
  };

  const handleDownloadSecretCodes = () => {
    const ws = XLSX.utils.json_to_sheet(
      credentials.map(c => ({
        'Register Number': c.registerNumber,
        'Student Name': c.name,
        'Secret Code': c.secretCode,
      }))
    );
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Secret Codes');
    const data = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'student_secret_codes.xlsx';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAnalyze = () => {
    // Store processed students in sessionStorage for the dashboard
    sessionStorage.setItem('stulyzer_processed_students', JSON.stringify(processedStudents));
    navigate('/staff');
  };

  const resetUpload = () => {
    setStatus('idle');
    setFile(null);
    setCredentials([]);
    setErrors([]);
    setProcessedCount(0);
    setProcessedStudents([]);
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="container mx-auto max-w-4xl px-4 py-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Upload Student Data</h1>
          <p className="text-sm text-muted-foreground">Import student records, generate secret codes & run AI predictions</p>
        </div>

        {/* Required Format Section */}
        <Card className="glow-card">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Table className="h-5 w-5 text-primary" />
              Required Excel Format
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-1.5">
              {REQUIRED_COLUMNS.map(col => (
                <Badge key={col} variant="secondary" className="font-mono text-xs">{col}</Badge>
              ))}
            </div>

            <div className="overflow-x-auto no-scrollbar rounded-lg border border-border">
              <table className="w-full min-w-[720px] text-xs">
                <thead>
                  <tr className="bg-muted/50">
                    {REQUIRED_COLUMNS.map(col => (
                      <th key={col} className="whitespace-nowrap px-3 py-2 text-left font-medium text-muted-foreground">{col}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {SAMPLE_DATA.map((row, i) => (
                    <tr key={i} className="border-t border-border/50">
                      {REQUIRED_COLUMNS.map(col => (
                        <td key={col} className="whitespace-nowrap px-3 py-1.5 font-mono">{(row as any)[col]}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-start gap-2 rounded-lg bg-destructive/10 p-3">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
              <p className="text-xs text-destructive">
                Column names must match exactly as shown above. Incorrect format will result in upload failure.
              </p>
            </div>

            <Button variant="outline" size="sm" onClick={handleDownloadSample} className="gap-2">
              <Download className="h-4 w-4" />
              Download Sample Excel File
            </Button>
          </CardContent>
        </Card>

        {/* Upload Section */}
        <Card className="glow-card">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Upload className="h-5 w-5 text-primary" />
              Upload & Process
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">
                Enter College Name <span className="text-destructive">*</span>
                <span className="ml-1 text-xs text-muted-foreground">(Used for Password Generation)</span>
              </label>
              <Input
                placeholder="e.g. RRASE"
                value={collegeName}
                onChange={e => setCollegeName(e.target.value)}
                disabled={processing}
                className="w-full max-w-sm"
              />
              {collegeName.trim() && (
                <p className="text-xs text-muted-foreground">
                  Generated password preview: <span className="font-mono font-medium text-primary">{collegeName.trim()}@123</span>
                </p>
              )}
            </div>

            {status === 'idle' && (
              <div className="space-y-3">
                <label className="flex cursor-pointer flex-col items-center gap-3 rounded-xl border-2 border-dashed border-border p-8 transition-colors hover:border-primary hover:bg-primary/5">
                  <FileSpreadsheet className="h-10 w-10 text-muted-foreground" />
                  <div className="text-center">
                    <p className="font-medium">{file ? file.name : 'Drop Excel file or click to browse'}</p>
                    <p className="text-sm text-muted-foreground">Supports .xlsx, .xls, and .csv files</p>
                  </div>
                  <input
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    onChange={e => setFile(e.target.files?.[0] || null)}
                    className="hidden"
                  />
                </label>

                {file && (
                  <Button
                    onClick={handleUpload}
                    disabled={!collegeName.trim()}
                    className="w-full gap-2"
                  >
                    <Upload className="h-4 w-4" />
                    Upload & Process Students
                  </Button>
                )}
              </div>
            )}

            {/* Processing */}
            {status === 'processing' && (
              <div className="space-y-3 py-4">
                <div className="flex items-center gap-3">
                  <Loader2 className="h-5 w-5 animate-spin text-primary" />
                  <span className="text-sm">Processing students & generating secret codes...</span>
                  <span className="ml-auto font-mono text-sm text-primary">{progress.current}/{progress.total}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary transition-all duration-300"
                    style={{ width: `${progress.total ? (progress.current / progress.total) * 100 : 0}%` }}
                  />
                </div>
                <p className="text-xs text-muted-foreground">Generating secret codes, running ML predictions, storing data...</p>
              </div>
            )}

            {/* Done */}
            {status === 'done' && (
              <div className="space-y-4 py-2">
                <div className="flex items-center gap-2 rounded-lg bg-primary/10 p-4">
                  <CheckCircle className="h-5 w-5 text-primary" />
                  <div>
                    <p className="font-medium text-primary">{processedCount} students processed successfully!</p>
                    <p className="text-xs text-muted-foreground">Secret codes generated. Predictions computed. Data stored.</p>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <Button onClick={handleDownloadSecretCodes} className="gap-2" variant="default">
                    <KeyRound className="h-4 w-4" />
                    Download Secret Codes
                  </Button>
                  <Button onClick={handleDownloadCredentials} className="gap-2" variant="outline">
                    <Download className="h-4 w-4" />
                    Download Credentials CSV
                  </Button>
                </div>

                <Button onClick={handleAnalyze} className="w-full gap-2 bg-primary/90 hover:bg-primary">
                  <BarChart3 className="h-4 w-4" />
                  Analyze Students
                </Button>

                <Button variant="outline" onClick={resetUpload} className="w-full">
                  Upload Another File
                </Button>
              </div>
            )}

            {/* Error */}
            {status === 'error' && (
              <div className="space-y-3 py-2">
                <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 space-y-1">
                  <div className="flex items-center gap-2 text-destructive font-medium">
                    <AlertCircle className="h-5 w-5" />
                    Upload Failed
                  </div>
                  {errors.map((err, i) => (
                    <p key={i} className="text-sm text-destructive/90 pl-7">{err}</p>
                  ))}
                </div>
                <Button variant="outline" onClick={resetUpload} className="w-full">
                  Try Again
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Security Info */}
        <Card className="border-primary/20 bg-primary/5">
          <CardContent className="flex items-start gap-3 pt-5">
            <Shield className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
            <div className="text-sm text-muted-foreground space-y-1">
              <p className="font-medium text-foreground">Security & Access Control</p>
              <p>Each student receives a unique secret code (STU + 6 digits). Students use this code to create their account and activate read-only access to their own data.</p>
              <p>Secret codes are one-time use and cannot be reused after registration.</p>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default StaffUpload;
