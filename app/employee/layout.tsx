'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useEffect } from 'react';
import { CalendarDays, Clock, Waves, User, ReceiptText, Briefcase, WifiOff } from 'lucide-react';
import { UploadProvider, UploadTray } from '@/components/content/uploads';

const navItems = [
  { href: '/employee', label: 'Dashboard', icon: CalendarDays },
  { href: '/employee/schedule', label: 'Schedule', icon: CalendarDays },
  { href: '/employee/jobs', label: 'Jobs', icon: Briefcase },
  { href: '/employee/timesheets', label: 'Timesheets', icon: Clock },
  { href: '/employee/profile', label: 'Profile', icon: User },
];


export default function EmployeeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    // Register Service Worker
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(console.error);
    }

    // Track online/offline status
    function handleOnline() { setIsOffline(false); }
    function handleOffline() { setIsOffline(true); }

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Initial check
    if (!navigator.onLine) {
      setIsOffline(true);
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Don't show layout on login or onboarding pages
  if (pathname === '/employee/login' || pathname === '/employee/onboarding') {
    return <>{children}</>;
  }

  return (
    <div className="flex flex-col min-h-screen bg-background max-w-lg mx-auto">
      {/* Top bar */}
      <header className="flex flex-col sticky top-0 z-40">
        {/* Offline Banner */}
        {isOffline && (
          <div className="bg-red-500 text-white text-xs font-bold py-1.5 px-4 flex items-center justify-center gap-2">
            <WifiOff className="h-3.5 w-3.5" />
            You&apos;re offline. Changes will sync when reconnected.
          </div>
        )}
      </header>

      {/* Main content */}
      <main className="flex-1 overflow-auto px-4 py-4" style={{ paddingBottom: 'max(5rem, calc(4rem + env(safe-area-inset-bottom, 0px)))' }}>
        <UploadProvider>
          {children}
          {/* Lets the end of the page scroll out from under the list of uploads. */}
          <div aria-hidden className="hidden h-14 [body:has([aria-label=Uploads])_&]:block" />
          <UploadTray className="md:bottom-[calc(4rem+env(safe-area-inset-bottom))]" />
        </UploadProvider>
      </main>

      {/* Bottom nav */}
      <nav className="fixed inset-x-0 bottom-0 max-w-lg mx-auto border-t border-border bg-card z-40 safe-bottom">
        <div className="flex justify-around py-1">
          {navItems.map((item) => {
            const isActive = item.href === '/employee'
              ? pathname === '/employee'
              : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center gap-1 py-2 px-3 rounded-lg min-h-[48px] min-w-[48px] justify-center transition-colors ${
                  isActive ? 'text-primary' : 'text-muted-foreground'
                }`}
              >
                <item.icon className="h-5 w-5" />
                <span className="text-[10px] font-medium">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
