import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider";
import type { UserRole } from "../types/content";

export function ProtectedRoute({ role }: { role?: UserRole }) {
  const { user, loading } = useAuth();
  if (loading)
    return (
      <p className="wrap section" role="status">
        Verifica della sessione…
      </p>
    );
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to="/" replace />;
  return <Outlet />;
}
