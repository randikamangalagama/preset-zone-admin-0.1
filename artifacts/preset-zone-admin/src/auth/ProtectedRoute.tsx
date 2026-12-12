import type { ReactNode } from "react";
import { Redirect } from "wouter";
import { useAuth } from "./AuthProvider";

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading, isAdmin } = useAuth();
  if (loading) return (
    <div role="status" className="min-h-screen flex items-center justify-center bg-slate-900 text-slate-300">
      Checking administrator access…
    </div>
  );
  if (!user || !isAdmin) return <Redirect to="/login" replace />;
  return <>{children}</>;
}

export default ProtectedRoute;
