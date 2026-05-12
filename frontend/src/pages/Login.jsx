import React, { useState } from 'react';
import { Shield, Lock, User, LogIn, KeyRound, AlertCircle, CheckCircle } from 'lucide-react';
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess(false);
    try {
      const ok = await login(email, password, mfaCode);
      if (ok) setSuccess(true);
      else setError("Identifiants ou code MFA incorrects.");
    } catch {
      setError("Erreur lors de la connexion.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-amalet-dark flex items-center justify-center p-6 font-sans selection:bg-amalet-blue selection:text-white">
      <div className="max-w-md w-full bg-amalet-surface border border-slate-800/50 p-10 rounded-[2.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.5)] space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
        
        {/* LOGO & TITRE */}
        <div className="flex flex-col items-center">
          <div className="bg-amalet-blue/10 p-5 rounded-3xl border border-amalet-blue/20 mb-6 shadow-inner animate-pulse">
            <Shield className="text-amalet-blue drop-shadow-[0_0_8px_rgba(37,99,235,0.5)]" size={52} />
          </div>
          <h1 className="text-2xl md:text-3xl font-black text-amalet-text tracking-tighter uppercase italic">
            Amalet <span className="text-amalet-blue">Secure</span>
          </h1>
          <p className="text-amalet-muted text-xs md:text-sm uppercase tracking-[0.3em] font-bold mt-3">
            MFA Protocol Active
          </p>
        </div>

        {/* FORMULAIRE */}
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* EMAIL */}
          <div className="space-y-2">
            <label htmlFor="email" className="text-xs font-black text-amalet-muted uppercase ml-2 tracking-widest">Email Administrateur</label>
            <div className="relative group">
              <User className="absolute left-4 top-4 text-amalet-muted group-focus-within:text-amalet-blue transition-colors" size={20} />
              <input 
                id="email"
                type="email"
                placeholder="admin@amalet.ai"
                required 
                className="w-full bg-amalet-dark/50 border border-slate-800 p-4 pl-12 rounded-2xl text-sm outline-none focus:border-amalet-blue focus:ring-4 focus:ring-amalet-blue/10 text-amalet-text transition-all placeholder:text-amalet-muted" 
                value={email} 
                onChange={(e) => setEmail(e.target.value)} 
              />
            </div>
          </div>

          {/* MOT DE PASSE */}
          <div className="space-y-2">
            <label htmlFor="password" className="text-xs font-black text-amalet-muted uppercase ml-2 tracking-widest">Mot de Passe</label>
            <div className="relative group">
              <Lock className="absolute left-4 top-4 text-amalet-muted group-focus-within:text-amalet-blue transition-colors" size={20} />
              <input 
                id="password"
                type="password" 
                placeholder="••••••••••••"
                required 
                className="w-full bg-amalet-dark/50 border border-slate-800 p-4 pl-12 rounded-2xl text-sm outline-none focus:border-amalet-blue focus:ring-4 focus:ring-amalet-blue/10 text-amalet-text transition-all placeholder:text-amalet-muted" 
                value={password} 
                onChange={(e) => setPassword(e.target.value)} 
              />
            </div>
          </div>

          {/* MFA */}
          <div className="space-y-2">
            <label htmlFor="mfa" className="text-xs font-black text-amalet-blue/70 uppercase ml-2 tracking-widest">Code de Sécurité (6 chiffres)</label>
            <div className="relative group">
              <KeyRound className="absolute left-4 top-4 text-amalet-muted group-focus-within:text-amalet-blue transition-colors" size={20} />
              <input 
                id="mfa"
                type="text" 
                placeholder="000000"
                maxLength="6"
                className="w-full bg-amalet-dark/30 border border-amalet-blue/30 p-4 pl-12 rounded-2xl text-sm font-mono tracking-[0.5em] outline-none focus:border-amalet-blue focus:ring-4 focus:ring-amalet-blue/10 text-amalet-blue transition-all placeholder:text-amalet-muted" 
                value={mfaCode} 
                onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, ""))} 
              />
            </div>
          </div>

          {/* FEEDBACK */}
          {error && <p className="text-amalet-danger text-xs mt-2 animate-shake">{error}</p>}
          {success && <p className="text-amalet-success text-xs mt-2 flex items-center gap-1"><CheckCircle size={14}/> Authentifié avec succès</p>}

          {/* BOUTON */}
          <button 
            type="submit" 
            disabled={loading}
            className={`w-full ${loading ? 'bg-amalet-surface text-amalet-muted' : 'bg-amalet-blue hover:bg-amalet-cyan text-amalet-text'} p-5 rounded-2xl font-black text-xs md:text-sm flex items-center justify-center gap-3 transition-all shadow-lg shadow-blue-900/20 uppercase tracking-[0.2em] active:scale-[0.98] mt-4`}
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin"></div>
            ) : (
              <>
                <LogIn size={18} /> Authentifier
              </>
            )}
          </button>
        </form>

        <div className="pt-4 flex items-center justify-center gap-2 opacity-40 text-center">
          <AlertCircle size={12} className="text-amalet-muted"/>
          <p className="text-[8px] uppercase font-bold text-amalet-muted tracking-tighter">
            Accès sécurisé par jeton TOTP temporel
          </p>
        </div>
      </div>
    </div>
  );
}
