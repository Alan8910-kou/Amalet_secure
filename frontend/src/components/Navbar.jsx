import React from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { LogOut } from "lucide-react";

export default function Navbar() {
  const { user, logout } = useAuth();

  return (
    <nav className="bg-amalet-dark border-b border-amalet-surface px-6 py-3 flex justify-between items-center">
      {/* Logo */}
      <Link
        to="/"
        className="text-amalet-blue font-black uppercase italic tracking-tighter"
      >
        Amalet Secure
      </Link>

      {/* Navigation */}
      <div className="flex items-center gap-4">
        {user ? (
          <>
            <Link
              to="/dashboard"
              className="text-amalet-muted hover:text-amalet-blue text-sm font-bold uppercase"
            >
              Dashboard
            </Link>
            <Link
              to="/transactions"
              className="text-amalet-muted hover:text-amalet-blue text-sm font-bold uppercase"
            >
              Transactions
            </Link>
            <Link
              to="/auth-setup"
              className="text-amalet-muted hover:text-amalet-blue text-sm font-bold uppercase"
            >
              MFA Setup
            </Link>

            {/* Bouton logout */}
            <button
              onClick={logout}
              className="p-2 hover:bg-amalet-danger/20 rounded-full text-amalet-muted transition-all"
            >
              <LogOut size={18} />
            </button>
          </>
        ) : (
          <Link
            to="/login"
            className="text-amalet-blue font-bold uppercase text-sm"
          >
            Connexion
          </Link>
        )}
      </div>
    </nav>
  );
}
