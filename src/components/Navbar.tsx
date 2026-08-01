import { Sun, Moon, LogOut, Cloud, CloudOff, BookOpen } from 'lucide-react';

interface NavbarProps {
  user: { email: string } | null;
  onLogout: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
  dbStatus: { mongodbConnected: boolean; mode: string };
  isDemo: boolean;
}

export default function Navbar({ user, onLogout, isDark, onToggleTheme, dbStatus, isDemo }: NavbarProps) {
  return (
    <header className="sticky top-0 z-50 h-14 w-full bg-white/80 dark:bg-gray-950/80 backdrop-blur-md border-b border-gray-100 dark:border-gray-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-full flex items-center justify-between gap-4">
        {/* Brand */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="w-7 h-7 bg-indigo-600 rounded-lg flex items-center justify-center shadow-sm">
            <BookOpen className="w-3.5 h-3.5 text-white" />
          </div>
          <span className="font-bold text-[15px] text-gray-900 dark:text-white tracking-tight">WorkLedger</span>
        </div>

        {/* Right controls */}
        <div className="flex items-center gap-2">
          {/* DB Status pill */}
          {user && (
            <div className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${isDemo
                ? 'bg-amber-50 dark:bg-amber-950/20 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-900/40'
                : dbStatus.mongodbConnected
                  ? 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/40'
                  : 'bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 border-gray-200 dark:border-gray-700'
              }`}>
              {isDemo
                ? <><CloudOff className="w-3 h-3" />Demo</>
                : dbStatus.mongodbConnected
                  ? <><Cloud className="w-3 h-3" />Cloud</>
                  : <><CloudOff className="w-3 h-3" />Local</>
              }
            </div>
          )}

          {/* Theme toggle */}
          <button
            onClick={onToggleTheme}
            className="p-1.5 rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* User info + logout */}
          {user && (
            <div className="flex items-center gap-2 pl-2 border-l border-gray-200 dark:border-gray-700">
              <span className="hidden sm:block text-xs font-semibold text-gray-600 dark:text-gray-300 max-w-[100px] truncate">
                {user.email.split('@')[0]}
              </span>
              <button
                onClick={onLogout}
                id="logout-btn"
                className="p-1.5 rounded-lg text-gray-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-all"
                title="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
