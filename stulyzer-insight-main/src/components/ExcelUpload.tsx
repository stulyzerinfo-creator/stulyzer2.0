import React, { useState, useCallback } from 'react';
import * as XLSX from 'xlsx';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Upload, FileSpreadsheet, Download, CheckCircle, AlertCircle } from 'lucide-react';
import { parseExcelRow, generateStudentEmail, generateStudentPassword, generateCredentialsCsv, downloadCsv } from '@/utils/studentUtils';
import { predictStudent } from '@/ml/predictor';
import { isFirebaseConfigured, auth, db, firebaseConfig } from '@/firebase/config';
import type { StudentData } from '@/types/student';

interface ExcelUploadProps {
  onStudentsProcessed: (students: StudentData[]) => void;
}

const ExcelUpload: React.FC<ExcelUploadProps> = ({ onStudentsProcessed }) => {
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [status, setStatus] = useState<'idle' | 'processing' | 'done' | 'error'>('idle');
  const [credentials, setCredentials] = useState<{ name: string; registerNumber: string; email: string; password: string }[]>([]);
  const [errorMsg, setErrorMsg] = useState('');

  const handleFile = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setProcessing(true);
    setStatus('processing');
    setErrorMsg('');

    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data);
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows: any[] = XLSX.utils.sheet_to_json(sheet);

      const totalRows = rows.length;
      setProgress({ current: 0, total: totalRows });

      const processedStudents: StudentData[] = [];
      const creds: { name: string; registerNumber: string; email: string; password: string }[] = [];

      for (let i = 0; i < totalRows; i++) {
        const studentData = parseExcelRow(rows[i]);
        const email = generateStudentEmail(studentData.registerNumber);
        const password = generateStudentPassword('College');
        const prediction = await predictStudent(studentData as StudentData);

        const fullStudent: StudentData = {
          ...studentData,
          email,
          prediction,
          createdAt: new Date().toISOString(),
        };

        // If Firebase is configured, create account and store data
        if (isFirebaseConfigured()) {
          try {
            const { initializeApp, deleteApp } = await import('firebase/app');
            const { getAuth, createUserWithEmailAndPassword } = await import('firebase/auth');
            const { doc, setDoc } = await import('firebase/firestore');

            const tempApp = initializeApp(firebaseConfig, `temp-${Date.now()}-${i}`);
            const tempAuth = getAuth(tempApp);
            const cred = await createUserWithEmailAndPassword(tempAuth, email, password);
            
            fullStudent.uid = cred.user.uid;
            
            await setDoc(doc(db, 'users', cred.user.uid), {
              email, role: 'student', displayName: studentData.name, createdAt: new Date().toISOString(),
            });
            await setDoc(doc(db, 'students', cred.user.uid), fullStudent);
            await deleteApp(tempApp);
          } catch (err: any) {
            console.warn(`Could not create Firebase account for ${email}:`, err.message);
          }
        }

        processedStudents.push(fullStudent);
        creds.push({ name: studentData.name, registerNumber: studentData.registerNumber, email, password });
        setProgress({ current: i + 1, total: totalRows });
      }

      setCredentials(creds);
      setStatus('done');
      onStudentsProcessed(processedStudents);
    } catch (err: any) {
      setStatus('error');
      setErrorMsg(err.message || 'Failed to process file');
    } finally {
      setProcessing(false);
    }
  }, [onStudentsProcessed]);

  const handleDownloadCredentials = () => {
    const csv = generateCredentialsCsv(credentials);
    downloadCsv(csv, 'student_credentials.csv');
  };

  return (
    <Card className="glow-card transition-all duration-300">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <FileSpreadsheet className="h-5 w-5 text-primary" />
          Upload Student Data
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {status === 'idle' && (
          <label className="flex cursor-pointer flex-col items-center gap-3 rounded-xl border-2 border-dashed border-border p-8 transition-colors hover:border-primary hover:bg-primary/5">
            <Upload className="h-10 w-10 text-muted-foreground" />
            <div className="text-center">
              <p className="font-medium">Drop Excel file or click to browse</p>
              <p className="text-sm text-muted-foreground">Supports .xlsx and .xls files</p>
            </div>
            <input type="file" accept=".xlsx,.xls" onChange={handleFile} className="hidden" />
          </label>
        )}

        {status === 'processing' && (
          <div className="space-y-3 py-4">
            <div className="flex items-center justify-between text-sm">
              <span>Processing students...</span>
              <span className="font-mono text-primary">{progress.current}/{progress.total}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full gradient-primary transition-all duration-300"
                style={{ width: `${(progress.current / progress.total) * 100}%` }}
              />
            </div>
          </div>
        )}

        {status === 'done' && (
          <div className="space-y-3 py-2">
            <div className="flex items-center gap-2 text-risk-low">
              <CheckCircle className="h-5 w-5" />
              <span className="font-medium">{credentials.length} students processed successfully!</span>
            </div>
            <Button onClick={handleDownloadCredentials} className="w-full gap-2">
              <Download className="h-4 w-4" />
              Download Credentials CSV
            </Button>
            <Button variant="outline" onClick={() => { setStatus('idle'); setCredentials([]); }} className="w-full">
              Upload Another File
            </Button>
          </div>
        )}

        {status === 'error' && (
          <div className="space-y-3 py-2">
            <div className="flex items-center gap-2 text-destructive">
              <AlertCircle className="h-5 w-5" />
              <span>{errorMsg}</span>
            </div>
            <Button variant="outline" onClick={() => setStatus('idle')} className="w-full">
              Try Again
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default ExcelUpload;
