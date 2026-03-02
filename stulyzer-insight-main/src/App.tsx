import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import Auth from "@/pages/Auth";
import React from "react";
import { Capacitor } from "@capacitor/core";

const queryClient = new QueryClient();

const StaffDashboard = React.lazy(() => import('@/pages/StaffDashboard'));
const StaffUpload = React.lazy(() => import('@/pages/StaffUpload'));
const StudentDashboard = React.lazy(() => import('@/pages/StudentDashboard'));
const About = React.lazy(() => import('@/pages/About'));
const NotFound = React.lazy(() => import('@/pages/NotFound'));

const PageLoader: React.FC = () => (
  <div className="min-h-screen bg-background flex items-center justify-center px-4 py-20">
    <p className="text-muted-foreground">Loading...</p>
  </div>
);

const App = () => {
  React.useEffect(() => {
    if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'android') return;

    let remove: (() => void) | undefined;

    const setup = async () => {
      try {
        const { App: CapApp } = await import('@capacitor/app');
        const handler = () => {
          if (window.history.length > 1) {
            window.history.back();
            return;
          }
          void CapApp.exitApp();
        };
        const sub = await CapApp.addListener('backButton', handler);
        remove = () => sub.remove();
      } catch {
        // ignore
      }
    };

    void setup();
    return () => {
      remove?.();
    };
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <TooltipProvider>
            <Toaster />
            <Sonner />
            <BrowserRouter>
              <React.Suspense fallback={<PageLoader />}>
                <Routes>
                  <Route path="/" element={<Navigate to="/auth" replace />} />
                  <Route path="/auth" element={<Auth />} />
                  <Route path="/staff" element={<ProtectedRoute allowedRole="staff"><StaffDashboard /></ProtectedRoute>} />
                  <Route path="/staff/upload" element={<ProtectedRoute allowedRole="staff"><StaffUpload /></ProtectedRoute>} />
                  <Route path="/student" element={<ProtectedRoute allowedRole="student"><StudentDashboard /></ProtectedRoute>} />
                  <Route path="/about" element={<ProtectedRoute><About /></ProtectedRoute>} />
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </React.Suspense>
            </BrowserRouter>
          </TooltipProvider>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
};

export default App;
