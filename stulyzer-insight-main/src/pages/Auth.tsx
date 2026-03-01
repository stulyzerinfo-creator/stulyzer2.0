import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { isFirebaseConfigured } from '@/firebase/config';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Zap, LogIn, UserPlus, GraduationCap, Briefcase, Eye, EyeOff, ArrowLeft, KeyRound, Building2, User } from 'lucide-react';
import heroBg from '@/assets/hero-bg.jpg';

type AuthStep = 'role-select' | 'auth-form';

type PasswordFieldProps = {
  id: string;
  value: string;
  onChange: (v: string) => void;
  showPassword: boolean;
  onToggleShowPassword: () => void;
  placeholder?: string;
};

const PasswordField: React.FC<PasswordFieldProps> = ({
  id,
  value,
  onChange,
  showPassword,
  onToggleShowPassword,
  placeholder = '••••••••',
}) => (
  <div className="relative">
    <Input
      id={id}
      type={showPassword ? 'text' : 'password'}
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      required
      minLength={6}
    />
    <button
      type="button"
      onClick={onToggleShowPassword}
      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
    >
      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
    </button>
  </div>
);

const Auth: React.FC = () => {
  const { login, signupStaff, signupStudent, tryDemo, user } = useAuth();
  const navigate = useNavigate();

  // Role & step
  const [selectedRole, setSelectedRole] = useState<'staff' | 'student' | null>(null);
  const [step, setStep] = useState<AuthStep>('role-select');

  // Common fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  // Staff signup fields
  const [staffName, setStaffName] = useState('');
  const [collegeName, setCollegeName] = useState('');
  const [staffCode, setStaffCode] = useState('');

  // Student signup fields
  const [studentName, setStudentName] = useState('');
  const [secretCode, setSecretCode] = useState('');

  React.useEffect(() => {
    if (user) navigate(user.role === 'staff' ? '/staff' : '/student', { replace: true });
  }, [user, navigate]);

  const handleRoleSelect = (role: 'staff' | 'student') => {
    setSelectedRole(role);
    setStep('auth-form');
    setError('');
    setSuccess('');
  };

  const goBackToRoleSelect = () => {
    setStep('role-select');
    setSelectedRole(null);
    setError('');
    setSuccess('');
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password, selectedRole!);
    } catch (err: any) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleStaffSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      await signupStaff(email, password, staffName, collegeName, staffCode);
      setSuccess('Staff account created successfully! You can now log in.');
    } catch (err: any) {
      setError(err.message || 'Signup failed');
    } finally {
      setLoading(false);
    }
  };

  const handleStudentSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      await signupStudent(studentName, email, password, secretCode);
      setSuccess('Student account created successfully! You can now log in.');
    } catch (err: any) {
      setError(err.message || 'Signup failed');
    } finally {
      setLoading(false);
    }
  };

  const firebaseReady = isFirebaseConfigured();

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4">
      <div className="absolute inset-0">
        <img src={heroBg} alt="" className="h-full w-full object-cover opacity-30" />
        <div className="absolute inset-0 bg-gradient-to-br from-background via-background/95 to-background/80" />
      </div>

      <div className="relative z-10 w-full max-w-md animate-fade-in">
        {/* Brand */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl gradient-primary animate-pulse-glow">
            <Zap className="h-7 w-7 text-primary-foreground" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight">
            STUL<span className="text-gradient">YZER</span>
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">AI Academic Risk Intelligence</p>
        </div>

        <Card className="glow-card border-border/50 bg-card/80 backdrop-blur-xl">
          <CardHeader className="pb-4">
            <CardTitle className="text-center text-lg">
              {step === 'role-select' ? 'Choose Your Role' : selectedRole === 'staff' ? '👨‍🏫 Staff Portal' : '🎓 Student Portal'}
            </CardTitle>
            <CardDescription className="text-center">
              {step === 'role-select'
                ? 'Select your role to continue'
                : firebaseReady
                  ? `Sign in or create your ${selectedRole} account`
                  : 'Try Demo Mode or configure Firebase'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {/* Demo Mode */}
            {!firebaseReady && (
              <div className="mb-4 space-y-3">
                <div className="rounded-lg border border-primary/20 bg-primary/5 p-3 text-center text-sm">
                  <p className="font-medium text-primary">Firebase not configured</p>
                  <p className="text-muted-foreground">Use Demo Mode to explore all features</p>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <Button onClick={() => tryDemo('staff')} className="w-full gap-2">
                    <Briefcase className="h-4 w-4" /> Staff Demo
                  </Button>
                  <Button onClick={() => tryDemo('student')} variant="outline" className="w-full gap-2">
                    <GraduationCap className="h-4 w-4" /> Student Demo
                  </Button>
                </div>
                <div className="relative">
                  <div className="absolute inset-0 flex items-center"><span className="w-full border-t" /></div>
                  <div className="relative flex justify-center text-xs uppercase"><span className="bg-card px-2 text-muted-foreground">or sign in with Firebase</span></div>
                </div>
              </div>
            )}

            {/* Step 1: Role Selection */}
            {step === 'role-select' && (
              <div className="space-y-3">
                <Button
                  onClick={() => handleRoleSelect('staff')}
                  variant="outline"
                  className="w-full h-auto py-4 flex items-center gap-4 justify-start hover:border-primary hover:bg-primary/5 transition-all"
                >
                  <div className="rounded-lg bg-primary/10 p-3">
                    <Briefcase className="h-6 w-6 text-primary" />
                  </div>
                  <div className="text-left">
                    <p className="font-semibold text-base">Continue as Staff</p>
                    <p className="text-xs text-muted-foreground font-normal">Upload data, manage students, view analytics</p>
                  </div>
                </Button>

                <Button
                  onClick={() => handleRoleSelect('student')}
                  variant="outline"
                  className="w-full h-auto py-4 flex items-center gap-4 justify-start hover:border-primary hover:bg-primary/5 transition-all"
                >
                  <div className="rounded-lg bg-primary/10 p-3">
                    <GraduationCap className="h-6 w-6 text-primary" />
                  </div>
                  <div className="text-left">
                    <p className="font-semibold text-base">Continue as Student</p>
                    <p className="text-xs text-muted-foreground font-normal">View your performance, grades & analytics</p>
                  </div>
                </Button>
              </div>
            )}

            {/* Step 2: Auth Forms */}
            {step === 'auth-form' && selectedRole && (
              <>
                <Button variant="ghost" size="sm" onClick={goBackToRoleSelect} className="mb-4 gap-1 -ml-2 text-muted-foreground">
                  <ArrowLeft className="h-4 w-4" /> Change Role
                </Button>

                <Tabs defaultValue="login">
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="login" className="gap-1"><LogIn className="h-3.5 w-3.5" /> Login</TabsTrigger>
                    <TabsTrigger value="signup" className="gap-1"><UserPlus className="h-3.5 w-3.5" /> Sign Up</TabsTrigger>
                  </TabsList>

                  {/* LOGIN TAB — same for both roles */}
                  <TabsContent value="login">
                    <form onSubmit={handleLogin} className="mt-4 space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="login-email">Email</Label>
                        <Input id="login-email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="login-pass">Password</Label>
                        <PasswordField
                          id="login-pass"
                          value={password}
                          onChange={setPassword}
                          showPassword={showPassword}
                          onToggleShowPassword={() => setShowPassword(!showPassword)}
                        />
                      </div>
                      {error && <p className="text-sm text-destructive">{error}</p>}
                      {success && <p className="text-sm text-primary">{success}</p>}
                      <Button type="submit" className="w-full gap-2" disabled={loading}>
                        <LogIn className="h-4 w-4" />
                        {loading ? 'Signing in...' : `Sign In as ${selectedRole === 'staff' ? 'Staff' : 'Student'}`}
                      </Button>
                    </form>
                  </TabsContent>

                  {/* SIGNUP TAB — different per role */}
                  <TabsContent value="signup">
                    {selectedRole === 'staff' ? (
                      <form onSubmit={handleStaffSignup} className="mt-4 space-y-4">
                        <div className="space-y-2">
                          <Label htmlFor="staff-name"><User className="inline h-3.5 w-3.5 mr-1" />Staff Name</Label>
                          <Input id="staff-name" value={staffName} onChange={e => setStaffName(e.target.value)} placeholder="Dr. John Doe" required />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="college-name"><Building2 className="inline h-3.5 w-3.5 mr-1" />College Name</Label>
                          <Input id="college-name" value={collegeName} onChange={e => setCollegeName(e.target.value)} placeholder="e.g. RRASE" required />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="staff-email">Email</Label>
                          <Input id="staff-email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="staff@college.edu" required />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="staff-pass">Password</Label>
                          <PasswordField
                            id="staff-pass"
                            value={password}
                            onChange={setPassword}
                            placeholder="Min 6 characters"
                            showPassword={showPassword}
                            onToggleShowPassword={() => setShowPassword(!showPassword)}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="staff-secret"><KeyRound className="inline h-3.5 w-3.5 mr-1" />Staff Secret Code</Label>
                          <Input id="staff-secret" type="password" value={staffCode} onChange={e => setStaffCode(e.target.value)} placeholder="Enter master code" required />
                        </div>
                        <p className="text-xs text-muted-foreground">Only authorized staff with the secret code can register.</p>
                        {error && <p className="text-sm text-destructive">{error}</p>}
                        {success && <p className="text-sm text-primary">{success}</p>}
                        <Button type="submit" className="w-full gap-2" disabled={loading}>
                          <UserPlus className="h-4 w-4" />
                          {loading ? 'Creating account...' : 'Create Staff Account'}
                        </Button>
                      </form>
                    ) : (
                      <form onSubmit={handleStudentSignup} className="mt-4 space-y-4">
                        <div className="space-y-2">
                          <Label htmlFor="student-name"><User className="inline h-3.5 w-3.5 mr-1" />Full Name</Label>
                          <Input id="student-name" value={studentName} onChange={e => setStudentName(e.target.value)} placeholder="Your full name" required />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="student-email">Personal Email</Label>
                          <Input id="student-email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@email.com" required />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="student-pass">Password</Label>
                          <PasswordField
                            id="student-pass"
                            value={password}
                            onChange={setPassword}
                            placeholder="Min 6 characters"
                            showPassword={showPassword}
                            onToggleShowPassword={() => setShowPassword(!showPassword)}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="student-secret"><KeyRound className="inline h-3.5 w-3.5 mr-1" />Student Secret Code</Label>
                          <Input id="student-secret" type="text" value={secretCode} onChange={e => setSecretCode(e.target.value.toUpperCase())} placeholder="e.g. STU123456" required />
                        </div>
                        <p className="text-xs text-muted-foreground">Enter the secret code provided by your staff to activate your account.</p>
                        {error && <p className="text-sm text-destructive">{error}</p>}
                        {success && <p className="text-sm text-primary">{success}</p>}
                        <Button type="submit" className="w-full gap-2" disabled={loading}>
                          <UserPlus className="h-4 w-4" />
                          {loading ? 'Creating account...' : 'Create Student Account'}
                        </Button>
                      </form>
                    )}
                  </TabsContent>
                </Tabs>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Auth;
