import { ReactNode, Suspense } from "react";
import { BottomNav } from "./BottomNav";

interface AppShellProps {
  children: ReactNode;
  /** Content to show while loading */
  fallback?: ReactNode;
  /** Hide bottom nav */
  hideNav?: boolean;
}

/**
 * App shell that renders instantly with navigation
 * Content loads inside without blocking shell render
 */
export function AppShell({ children, fallback, hideNav = false }: AppShellProps) {
  return (
    <div className="min-h-screen bg-background pb-20">
      <Suspense fallback={fallback || <div className="animate-pulse p-4" />}>
        {children}
      </Suspense>
      {!hideNav && <BottomNav />}
    </div>
  );
}
