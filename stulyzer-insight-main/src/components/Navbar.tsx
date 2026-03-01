import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { Sun, Moon, LogOut, LayoutDashboard, Info, Zap, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';

const Navbar: React.FC = () => {
  const { user, logout, demoMode } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/auth');
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <nav className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-xl">
      <div className="container mx-auto flex items-center justify-between gap-3 px-4 py-3">
        <Link to="/" className="flex min-w-0 items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg gradient-primary">
            <Zap className="h-4 w-4 text-primary-foreground" />
          </div>
          <span className="min-w-0 truncate text-xl font-bold tracking-tight">
            STUL<span className="text-gradient">YZER</span>
          </span>
        </Link>

        <div className="flex min-w-0 flex-wrap items-center justify-end gap-1">
          {user && (
            <>
              <Link to={user.role === 'staff' ? '/staff' : '/student'}>
                <Button
                  variant={isActive('/staff') || isActive('/student') ? 'secondary' : 'ghost'}
                  size="sm"
                  className="gap-2"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  <span className="hidden sm:inline">Dashboard</span>
                </Button>
              </Link>
              {user.role === 'staff' && (
                <Link to="/staff/upload">
                  <Button variant={isActive('/staff/upload') ? 'secondary' : 'ghost'} size="sm" className="gap-2">
                    <Upload className="h-4 w-4" />
                    <span className="hidden sm:inline">Upload Data</span>
                  </Button>
                </Link>
              )}
              <Link to="/about">
                <Button variant={isActive('/about') ? 'secondary' : 'ghost'} size="sm" className="gap-2">
                  <Info className="h-4 w-4" />
                  <span className="hidden sm:inline">About</span>
                </Button>
              </Link>
            </>
          )}

          <Button variant="ghost" size="sm" onClick={toggleTheme} className="ml-1 sm:ml-2">
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>

          {user && (
            <div className="ml-1 flex items-center gap-2 sm:ml-2">
              {demoMode && (
                <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">Demo</span>
              )}
              <span className="hidden text-xs text-muted-foreground sm:inline">{user.role}</span>
              <Button variant="ghost" size="sm" onClick={handleLogout} className="gap-1">
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
