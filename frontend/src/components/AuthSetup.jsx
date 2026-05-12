import React, { useEffect, useState } from "react";
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const AuthSetup = () => {
  const [qrCodeUrl, setQrCodeUrl] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;

    const fetchQrCode = async () => {
      try {
        const res = await axios.get(`${API_URL}/auth/setup`, {
          headers: { Authorization: `Bearer ${token}` },
          responseType: "blob",
        });
        const url = URL.createObjectURL(res.data);
        setQrCodeUrl(url);
      } catch (err) {
        console.error("Erreur récupération QR code MFA", err);
      }
    };

    fetchQrCode();
  }, []);

  return (
    <div className="bg-slate-900 p-6 rounded-xl border border-slate-800 shadow-lg text-center">
      <h2 className="text-white text-lg font-bold mb-4">Configurer l’authentification</h2>
      <p className="text-slate-400 text-sm mb-4">
        Scanne ce QR code avec Google Authenticator ou Microsoft Authenticator pour activer la 2FA.
      </p>
      {qrCodeUrl ? (
        <img
          src={qrCodeUrl}
          alt="QR Code OTP"
          className="mx-auto border border-slate-700 rounded-lg shadow-md"
        />
      ) : (
        <p className="text-slate-500">Chargement du QR code...</p>
      )}
    </div>
  );
};

export default AuthSetup;
