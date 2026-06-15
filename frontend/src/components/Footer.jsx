import React from 'react';
import { Shield } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200/50 dark:border-slate-900 py-8 px-6 text-center mt-auto no-print bg-slate-50 dark:bg-dark-950">
      <div className="flex flex-col items-center gap-3">
        <div className="flex items-center gap-2 text-lg font-bold bg-gradient-to-r from-brand-400 to-indigo-500 bg-clip-text text-transparent">
          <Shield className="w-5 h-5 text-brand-500 fill-brand-500/10" />
          <span>FYDP Report Portal</span>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md">
          Advanced statistical analytics platform for AI text classification and academic plagiarism detection.
        </p>
        <p className="text-[10px] text-slate-400 dark:text-slate-600 mt-2">
          &copy; {new Date().getFullYear()} FYDP Report Portal. Built for FYP Presentation. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
