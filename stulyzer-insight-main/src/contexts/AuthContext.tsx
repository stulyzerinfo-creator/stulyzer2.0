import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { isFirebaseConfigured, auth, db } from '@/firebase/config';
import type { UserProfile } from '@/types/student';

interface AuthContextType {
  user: UserProfile | null;
  loading: boolean;
  demoMode: boolean;
  login: (email: string, password: string, role: 'staff' | 'student') => Promise<void>;
  signupStaff: (email: string, password: string, staffName: string, collegeName: string, staffCode: string) => Promise<void>;
  signupStudent: (name: string, email: string, password: string, secretCode: string) => Promise<void>;
  logout: () => Promise<void>;
  tryDemo: (role: 'staff' | 'student') => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

const STAFF_SECRET_CODE = "STULY2024";

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [demoMode, setDemoMode] = useState(false);

  useEffect(() => {
    const demoUser = localStorage.getItem('stulyzer_demo_user');
    if (demoUser) {
      setUser(JSON.parse(demoUser));
      setDemoMode(true);
      setLoading(false);
      return;
    }

    if (!isFirebaseConfigured()) {
      setLoading(false);
      return;
    }

    let unsub: (() => void) | null = null;
    let cancelled = false;

    const setup = async () => {
      try {
        const { onAuthStateChanged } = await import('firebase/auth');
        const { doc, getDoc } = await import('firebase/firestore');

        if (cancelled) return;
        unsub = onAuthStateChanged(auth, async (firebaseUser: unknown) => {
          const fu = firebaseUser as { uid: string; email?: string | null } | null;
          if (fu?.uid) {
            try {
              const userDoc = await getDoc(doc(db, 'users', fu.uid));
              const data = userDoc.exists() ? userDoc.data() : {};
              setUser({
                uid: fu.uid,
                email: fu.email || '',
                role: data.role || 'student',
                displayName: data.displayName || fu.email,
                collegeName: data.collegeName,
                staffName: data.staffName,
                linkedStudentId: data.linkedStudentId,
              });
            } catch {
              setUser({
                uid: fu.uid,
                email: fu.email || '',
                role: 'student',
              });
            }
          } else {
            setUser(null);
          }
          setLoading(false);
        });
      } catch {
        setLoading(false);
      }
    };

    void setup();

    return () => {
      cancelled = true;
      unsub?.();
    };
  }, []);

  const login = useCallback(async (email: string, password: string, role: 'staff' | 'student') => {
    if (!isFirebaseConfigured()) {
      throw new Error('Firebase is not configured. Use Demo Mode instead.');
    }
    const { signInWithEmailAndPassword } = await import('firebase/auth');
    const { doc, getDoc } = await import('firebase/firestore');
    const cred = await signInWithEmailAndPassword(auth, email, password);
    
    // Verify role matches
    const userDoc = await getDoc(doc(db, 'users', cred.user.uid));
    if (userDoc.exists()) {
      const data = userDoc.data();
      if (data.role !== role) {
        const { signOut } = await import('firebase/auth');
        await signOut(auth);
        throw new Error(`This account is registered as ${data.role}. Please select the correct role.`);
      }
    }
  }, []);

  const signupStaff = useCallback(async (email: string, password: string, staffName: string, collegeName: string, staffCode: string) => {
    if (!isFirebaseConfigured()) {
      throw new Error('Firebase is not configured. Use Demo Mode instead.');
    }
    if (staffCode !== STAFF_SECRET_CODE) {
      throw new Error('Invalid staff secret code.');
    }
    const { createUserWithEmailAndPassword } = await import('firebase/auth');
    const { doc, setDoc } = await import('firebase/firestore');
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await setDoc(doc(db, 'users', cred.user.uid), {
      email,
      role: 'staff',
      displayName: staffName,
      staffName,
      collegeName,
      createdAt: new Date().toISOString(),
    });
  }, []);

  const signupStudent = useCallback(async (name: string, email: string, password: string, secretCode: string) => {
    if (!isFirebaseConfigured()) {
      throw new Error('Firebase is not configured. Use Demo Mode instead.');
    }
    const { collection, query, where, getDocs, doc, updateDoc, setDoc } = await import('firebase/firestore');
    
    // Find student record with this secret code
    const q = query(collection(db, 'students'), where('secretCode', '==', secretCode));
    const snapshot = await getDocs(q);
    
    if (snapshot.empty) {
      throw new Error('Invalid secret code. Please check the code provided by your staff.');
    }
    
    const studentDoc = snapshot.docs[0];
    const studentData = studentDoc.data();
    
    if (studentData.secretCodeUsed) {
      throw new Error('This secret code has already been used. Contact your staff if you need assistance.');
    }
    
    const { createUserWithEmailAndPassword } = await import('firebase/auth');
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    
    // Update student record: link to auth user, mark code as used
    await updateDoc(doc(db, 'students', studentDoc.id), {
      secretCodeUsed: true,
      uid: cred.user.uid,
      email,
      status: 'active',
    });
    
    // Create user profile
    await setDoc(doc(db, 'users', cred.user.uid), {
      email,
      role: 'student',
      displayName: name,
      linkedStudentId: studentDoc.id,
      createdAt: new Date().toISOString(),
    });
  }, []);

  const logout = useCallback(async () => {
    if (demoMode) {
      localStorage.removeItem('stulyzer_demo_user');
      setUser(null);
      setDemoMode(false);
      return;
    }
    const { signOut } = await import('firebase/auth');
    await signOut(auth);
    setUser(null);
  }, [demoMode]);

  const tryDemo = useCallback((role: 'staff' | 'student') => {
    const demoUser: UserProfile = {
      uid: `demo-${role}`,
      email: role === 'staff' ? 'staff@stulyzer.com' : 'amithkumar1045@stulyzer.com',
      role,
      displayName: role === 'staff' ? 'Dr. Demo Staff' : 'Amith Kumar',
      collegeName: role === 'staff' ? 'RRASE' : undefined,
      staffName: role === 'staff' ? 'Dr. Demo Staff' : undefined,
    };
    localStorage.setItem('stulyzer_demo_user', JSON.stringify(demoUser));
    setUser(demoUser);
    setDemoMode(true);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, demoMode, login, signupStaff, signupStudent, logout, tryDemo }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
