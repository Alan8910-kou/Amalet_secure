// src/components/LoginForm.jsx
import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom"; // ✅ ajout

function LoginForm() {
  const { login } = useAuth(); // login = loginUser du contexte
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate(); // ✅ ajout

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      // ✅ utilise directement la fonction du contexte
      const success = await login(email, password);

      if (success) {
        navigate("/dashboard"); // ✅ redirection après succès
      } else {
        setError("Échec de la connexion. Vérifiez vos identifiants.");
      }
    } catch (err) {
      setError("Erreur réseau. Impossible de contacter le serveur.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto p-6 bg-amalet-dark rounded-xl shadow-lg">
      <form onSubmit={handleSubmit}>
        <h2 className="text-xl font-bold text-amalet-text mb-4">Connexion Admin</h2>

        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          className="w-full px-4 py-2 mb-3 rounded-lg bg-amalet-dark text-amalet-text border border-slate-700 focus:outline-none focus:border-amalet-blue"
        />

        <input
          type="password"
          placeholder="Mot de passe"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          className="w-full px-4 py-2 mb-3 rounded-lg bg-amalet-dark text-amalet-text border border-slate-700 focus:outline-none focus:border-amalet-blue"
        />

        {error && <p className="text-amalet-danger text-sm font-bold mb-3">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full px-6 py-3 rounded-xl font-bold uppercase text-sm shadow-lg bg-amalet-blue hover:bg-amalet-cyan text-amalet-text"
        >
          {loading ? "Connexion..." : "Se connecter"}
        </button>
      </form>
    </div>
  );
}

export default LoginForm;
