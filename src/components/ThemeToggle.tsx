import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { motion } from 'motion/react';
import type { ThemeMode } from '../utils/theme';

interface ThemeToggleProps {
  theme: ThemeMode;
  onToggle: () => void;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ theme, onToggle }) => {
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      data-testid="theme-toggle-button"
      onClick={onToggle}
      className="relative inline-flex h-10 w-[72px] shrink-0 items-center rounded-full p-1 cursor-pointer transition-colors duration-300 border border-[var(--btn-border)] bg-[var(--subtle-pill-bg)] hover:border-[var(--btn-border-hover)] shadow-[var(--btn-shadow)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E1262F]/60"
    >
      {/* Background icons */}
      <span className="relative z-0 flex w-full items-center justify-between px-1.5 pointer-events-none">
        <Sun
          className={`h-3.5 w-3.5 transition-colors duration-200 ${
            !isDark ? 'text-amber-500' : 'text-slate-400/70'
          }`}
          aria-hidden="true"
        />
        <Moon
          className={`h-3.5 w-3.5 transition-colors duration-200 ${
            isDark ? 'text-indigo-200' : 'text-slate-400'
          }`}
          aria-hidden="true"
        />
      </span>

      {/* Animated sliding glass thumb */}
      <motion.span
        layout
        transition={{ type: 'spring', stiffness: 460, damping: 32 }}
        className={`absolute top-1 z-10 flex h-8 w-8 items-center justify-center rounded-full shadow-sm transition-colors duration-200 ${
          isDark
            ? 'left-[35px] bg-slate-900/95 border border-white/20 text-indigo-200'
            : 'left-1 bg-white border border-slate-200/90 text-amber-500'
        }`}
      >
        <motion.span
          key={theme}
          initial={{ rotate: isDark ? -30 : 30, scale: 0.75, opacity: 0.4 }}
          animate={{ rotate: 0, scale: 1, opacity: 1 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="flex items-center justify-center"
        >
          {isDark ? (
            <Moon className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Sun className="h-4 w-4" aria-hidden="true" />
          )}
        </motion.span>
      </motion.span>
    </button>
  );
};
