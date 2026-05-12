import React, { useEffect } from "react";

export default function SplashScreen({ onFinish }) {
  useEffect(() => {
    // ✅ Le fond est déjà affiché, on lance l'audio après un petit délai
    const audio = new Audio("/image/viralaudio.mp3"); // fichier dans public/image/
    audio.volume = 0.3;
    audio.muted = true; // démarrage silencieux

    // Attendre 300ms pour laisser le fond se charger avant le son
    setTimeout(() => {
      audio.play().then(() => {
        setTimeout(() => {
          audio.muted = false;
        }, 100);
      }).catch((err) => {
        console.warn("Autoplay bloqué :", err);
      });
    }, 300);

    const timer = setTimeout(() => {
      onFinish();
    }, 6000);

    return () => clearTimeout(timer);
  }, [onFinish]);

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center text-center relative overflow-hidden"
      style={{
        backgroundImage: "url('/image/logo.png')", // ✅ fond d’écran affiché en premier
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      <div className="absolute inset-0 bg-slate-950/80"></div>
      <div className="absolute inset-0 animate-pulse bg-gradient-to-r from-blue-900/20 via-transparent to-blue-900/20"></div>

      <div className="relative z-10 animate-fadeIn">
        {/* Logo */}
        <img src="/image/logo.png" alt="Logo Amalet" className="mx-auto mb-6 w-24 h-24" />

        <h1 className="text-4xl md:text-5xl font-black text-white tracking-tighter uppercase italic mb-4 drop-shadow-lg animate-zoomIn">
          BIENVENUE SUR <span className="text-blue-600">AMALET SECURE IA V4</span>
        </h1>
        <p className="text-slate-300 text-lg md:text-xl font-bold animate-slideUp">
          Votre sécurité, notre priorité absolue
        </p>
      </div>
    </div>
  );
}
