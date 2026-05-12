import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({ children }) {
  const { user, token } = useAuth();

  // Si pas de token ou pas d'utilisateur → redirection vers /login
  if (!user || !token) {
    return <Navigate to="/login" replace />;
  }

  // Sinon, on affiche la page protégée
  return children;
}
