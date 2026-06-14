import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Shield, Moon, Sun } from 'lucide-react';

export default function Navbar() {
  const [isDark, setIsDark] = useState(true);

  useEffect(() => {
    // Synchronize state with root class
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDark]);

  return (
    <nav className="glass sticky top-0 z-50 px-6 py-4 flex items-center justify-between backdrop-blur-md border-b border-slate-200/50 dark:border-slate-800/50 no-print">
      <Link to="/" className="flex items-center gap-2 text-2xl font-bold tracking-tight bg-gradient-to-r from-brand-400 to-indigo-500 bg-clip-text text-transparent">
        <Shield className="w-7 h-7 text-brand-500 fill-brand-500/10" />
        <span>Veritas</span>
      </Link>

      <div className="flex items-center gap-5">
        <Link to="/" className="text-sm font-medium hover:text-brand-500 dark:hover:text-brand-400 transition-colors">
          Dashboard
        </Link>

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
