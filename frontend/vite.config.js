import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import compression from "vite-plugin-compression";

export default defineConfig({
  plugins: [
    react(),
    compression(), // Compression gzip/brotli pour optimiser les bundles
  ],
  resolve: {
    alias: {
      "@": "/src", // Alias pour importer plus proprement (ex: "@/components/Navbar")
    },
  },
  server: {
    port: 3000,
    proxy: {
      // Proxy pour les appels API REST
      "/api": {
        target: process.env.VITE_API_URL || "http://127.0.0.1:8000",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ""),
      },
      // Proxy direct pour les transactions
      "/transactions": {
        target: "http://127.0.0.1:8000",
        changeOrigin: true,
      },
      // Proxy pour lancer la simulation
      "/simulate": {
        target: "http://127.0.0.1:8000",
        changeOrigin: true,
      },
      // Proxy pour le WebSocket
      "/ws": {
        target: "ws://127.0.0.1:8000",
        ws: true,
      },
    },
  },
  build: {
    target: "esnext",
    minify: "esbuild",
    sourcemap: false,
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks: {
          charts: ["chart.js"], // cohérent avec ton FraudDashboard/StatsChart
          maps: ["leaflet", "react-leaflet"], // cohérent avec ton Dashboard
        },
      },
    },
  },
});
