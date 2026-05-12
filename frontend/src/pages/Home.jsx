import React from "react";
import { Link } from "react-router-dom";
import { Shield } from "lucide-react";

export default function Home() {
  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center text-center p-6 relative"
      style={{
        backgroundImage: "url('/images/security-bg.jpg')", // Mets ton image dans public/assets/
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      {/* Overlay sombre pour lisibilité */}
      <div className="absolute inset-0 bg-slate-950/80"></div>

      {/* Contenu */}
      <div className="relative z-10 max-w-2xl mx-auto">
        {/* Logo */}
        <div className="bg-blue-600/10 p-6 rounded-3xl border border-blue-600/20 mb-6 shadow-inner inline-block">
          <Shield className="text-blue-600 drop-shadow-[0_0_8px_rgba(37,99,235,0.5)]" size={64} />
        </div>

        {/* Titre + slogan */}
        <h1 className="text-4xl md:text-5xl font-black text-white tracking-tighter uppercase italic mb-4">
          Amalet <span className="text-blue-600">Secure</span>
        </h1>
        <p className="text-slate-300 text-lg md:text-xl font-bold mb-8">
          Votre sécurité, notre priorité absolue
        </p>

        {/* Boutons */}
        <div className="flex gap-4 justify-center">
          <Link
            to="/login"
            className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-3 rounded-xl font-bold uppercase text-sm shadow-lg shadow-blue-900/40"
          >
            Connexion
          </Link>
          <Link
            to="/dashboard"
            className="bg-slate-800 hover:bg-slate-700 text-slate-300 px-6 py-3 rounded-xl font-bold uppercase text-sm border border-slate-700"
          >
            Accéder au Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
