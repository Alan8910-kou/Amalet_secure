/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        // Palette Amalet
        "amalet-blue": "#2563eb",     // Accent principal (boutons, liens)
        "amalet-cyan": "#38bdf8",     // Accent secondaire (hover, détails lumineux)
        "amalet-dark": "#0f172a",     // Fond global sombre
        "amalet-surface": "#1e293b",  // Sections / cartes
        "amalet-text": "#f1f5f9",     // Texte principal
        "amalet-muted": "#94a3b8",    // Texte secondaire
        "amalet-danger": "#ef4444",   // Rouge (erreurs, fraude)
        "amalet-success": "#22c55e",  // Vert (validation, succès)
      },
    },
  },
  plugins: [],
};
