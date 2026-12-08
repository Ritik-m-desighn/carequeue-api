import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export function roleHome(role) {
  return `/${role}`;
}

export default function ProtectedRoute({ allowedRole }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="page-loading">Checking your session…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== allowedRole) return <Navigate to={roleHome(user.role)} replace />;
  return <Outlet />;
}
