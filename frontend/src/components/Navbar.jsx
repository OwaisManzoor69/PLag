import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Shield, Moon, Sun, LogOut, User as UserIcon, LayoutGrid } from 'lucide-react';

export default function Navbar() {
  const navigate = useNavigate();
  const [isDark, setIsDark] = useState(true);
  const [user, setUser] = useState(null);
  const [viewMode, setViewMode] = useState('student');

  useEffect(() => {
    // Synchronize state with root class
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDark]);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (e) {
        setUser(null);
      }
    }
    const mode = localStorage.getItem('view_mode') || 'student';
    setViewMode(mode);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user');
    localStorage.removeItem('view_mode');
    navigate('/login');
  };

  const toggleViewMode = () => {
    const nextMode = viewMode === 'admin' ? 'student' : 'admin';
    localStorage.setItem('view_mode', nextMode);
    setViewMode(nextMode);
    // Refresh to update dashboard views
    window.location.href = '/';
  };

  return (
    <nav className="glass sticky top-0 z-50 px-6 py-4 flex items-center justify-between backdrop-blur-md border-b border-slate-200/50 dark:border-slate-800/50 no-print">
      <Link to="/" className="flex items-center gap-2 text-2xl font-bold tracking-tight bg-gradient-to-r from-brand-400 to-indigo-500 bg-clip-text text-transparent">
        <Shield className="w-7 h-7 text-brand-500 fill-brand-500/10" />
        <span>FYDP Report Portal</span>
      </Link>

      <div className="flex items-center gap-4">
        {user && (
          <div className="flex items-center gap-3">
            {user.is_staff && (
              <button
                onClick={toggleViewMode}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-brand-500/10 hover:bg-brand-500/20 text-brand-500 border border-brand-500/20 transition-all cursor-pointer"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>{viewMode === 'admin' ? 'Student View' : 'Admin Panel'}</span>
              </button>
            )}

            <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-dark-900 border border-slate-200/40 dark:border-slate-800/80">
              <UserIcon className="w-3.5 h-3.5 text-slate-400" />
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-350 max-w-[120px] truncate">
                {user.name || user.username}
              </span>
            </div>

            <button
              onClick={handleLogout}
              className="p-2 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}

        <button 
          onClick={() => setIsDark(!isDark)}
          className="p-2 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          aria-label="Toggle dark mode"
        >
          {isDark ? <Sun className="w-4 h-4 text-amber-500" /> : <Moon className="w-4 h-4 text-slate-600" />}
        </button>
      </div>
    </nav>
  );
}

