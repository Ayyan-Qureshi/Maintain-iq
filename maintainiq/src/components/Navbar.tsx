import { useState, useRef, useEffect } from 'react';
import { Shield, RefreshCw, ChevronDown, Menu, X, Sun, Moon, LogOut } from 'lucide-react';
import { useApp } from '../store';

const roles = [
  { value: 'admin' as const, label: 'Admin Dashboard' },
  { value: 'technician' as const, label: 'Technician Workspace' },
  { value: 'public' as const, label: 'Public Asset Page' },
];

export default function Navbar() {
  const {
    role: currentRole,
    setRole: setCurrentRole,
    resetDemoData,
    auth,
    logout,
    theme,
    toggleTheme,
  } = useApp();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const ThemeIcon = theme === 'dark' ? Sun : Moon;

  if (currentRole === 'public') {
    return (
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-center px-4">
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-[var(--color-brand-600,#2563eb)]" />
            <span className="text-base font-semibold text-slate-900 dark:text-white">
              MaintainIQ - Public View
            </span>
          </div>
        </div>
        <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-2">
          <button
            onClick={toggleTheme}
            className="rounded-lg p-2 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors"
          >
            <ThemeIcon className="h-4 w-4" />
          </button>
          <button
            onClick={logout}
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            Switch to Login
          </button>
        </div>
      </nav>
    );
  }

  const currentLabel = roles.find((r) => r.value === currentRole)?.label ?? 'Admin Dashboard';

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-white dark:bg-slate-900 shadow-md border-b border-slate-200 dark:border-slate-700">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4">
        <div className="flex items-center gap-2">
          <Shield className="h-6 w-6 text-[var(--color-brand-600,#2563eb)]" />
          <span className="text-lg font-bold text-slate-900 dark:text-white">MaintainIQ</span>
        </div>

        <div className="relative hidden md:block" ref={dropdownRef}>
          <button
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-sm font-medium text-slate-700 dark:text-slate-300 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {currentLabel}
            <ChevronDown className={`h-4 w-4 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} />
          </button>

          {dropdownOpen && (
            <div className="absolute left-1/2 top-full mt-1 w-56 -translate-x-1/2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 py-1 shadow-lg">
              {roles.map((role) => (
                <button
                  key={role.value}
                  onClick={() => {
                    setCurrentRole(role.value);
                    setDropdownOpen(false);
                  }}
                  className={`w-full px-4 py-2 text-left text-sm transition-colors hover:bg-slate-50 dark:hover:bg-slate-700 ${
                    currentRole === role.value
                      ? 'font-semibold text-[var(--color-brand-600,#2563eb)]'
                      : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {role.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="hidden md:flex items-center gap-2">
          <button
            onClick={toggleTheme}
            className="rounded-lg p-2 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors"
          >
            <ThemeIcon className="h-4 w-4" />
          </button>

          <button
            onClick={resetDemoData}
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-sm font-medium text-slate-700 dark:text-slate-300 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <RefreshCw className="h-4 w-4" />
            Reset Demo Data
          </button>

          <div className="flex items-center gap-2 ml-1 pl-3 border-l border-slate-200 dark:border-slate-700">
            <span className="text-sm text-slate-600 dark:text-slate-400">{auth.displayName}</span>
            <button
              onClick={logout}
              className="rounded-lg p-2 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title="Logout"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>

        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="rounded-lg p-1.5 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3 md:hidden">
          <p className="mb-2 text-xs font-medium uppercase text-slate-400 dark:text-slate-500">
            Switch Role
          </p>
          <div className="flex flex-col gap-1">
            {roles.map((role) => (
              <button
                key={role.value}
                onClick={() => {
                  setCurrentRole(role.value);
                  setMobileOpen(false);
                }}
                className={`rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                  currentRole === role.value
                    ? 'bg-[var(--color-brand-600,#2563eb)]/10 font-semibold text-[var(--color-brand-600,#2563eb)]'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {role.label}
              </button>
            ))}
          </div>

          <div className="mt-3 flex flex-col gap-2">
            <button
              onClick={resetDemoData}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <RefreshCw className="h-4 w-4" />
              Reset Demo Data
            </button>

            <div className="flex items-center gap-2">
              <button
                onClick={toggleTheme}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800 flex-1"
              >
                <ThemeIcon className="h-4 w-4" />
                {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
              </button>

              <button
                onClick={() => {
                  logout();
                  setMobileOpen(false);
                }}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800 flex-1"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </div>

            {auth.displayName && (
              <p className="text-center text-sm text-slate-500 dark:text-slate-400">
                Signed in as {auth.displayName}
              </p>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
