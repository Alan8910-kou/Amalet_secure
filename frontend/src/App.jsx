import React, { useEffect, useRef, useState, useCallback } from "react";
import { Routes, Route } from "react-router-dom";

// --- Composants globaux ---
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import "leaflet/dist/leaflet.css";

// --- Pages ---
import SplashScreen from "./components/SplashScreen";
import Home from "./pages/Home";
import Dashboard from "./pages/Dashboard";
import Transactions from "./pages/Transactions";
import LoginForm from "./components/LoginForm";

// --- Composants spécifiques ---
import AuthSetup from "./components/AuthSetup";
import FraudDashboard from "./components/FraudDashboard";

// --- Layouts ---
import PublicLayout from "./layouts/PublicLayout";
import PrivateLayout from "./layouts/PrivateLayout";

// --- Constantes API ---
const WS_URL = import.meta.env.VITE_WS_URL || "ws://127.0.0.1:8000/ws";

function App() {
  const [isConnected, setIsConnected] = useState(false);
  const [isAlert, setIsAlert] = useState(false);
  const [transactions, setTransactions] = useState([]);
  const [stats, setStats] = useState([]);
  const [logs, setLogs] = useState([]);
  const [showFraud, setShowFraud] = useState(false);
  const [fraudCount, setFraudCount] = useState(0);

  // ✅ Splash screen
  const [showSplash, setShowSplash] = useState(true);

  const messageBufferRef = useRef([]);
  const socketRef = useRef(null);

  const addLog = useCallback((msg, type = "info") => {
    setLogs((prev) =>
      [`[${new Date().toLocaleTimeString()}] ${type.toUpperCase()}: ${msg}`, ...prev].slice(0, 5)
    );
  }, []);

  useEffect(() => {
    const connect = () => {
      if (socketRef.current?.readyState === WebSocket.OPEN) return;

      const socket = new WebSocket("ws://127.0.0.1:8000/ws/notifications");
      socketRef.current = socket;

      socket.onopen = () => {
        setIsConnected(true);
        addLog("Flux IA connecté", "success");
        socket.send("PING");
      };

      socket.onmessage = (e) => {
        try {
          const msg = JSON.parse(e.data);
          if (msg.type === "NEW_TX") {
            messageBufferRef.current.push(msg.data);
            if (msg.data.score >= 90) {
              setIsAlert(true);
              setTimeout(() => setIsAlert(false), 2000);
            }
          }
          if (msg.type === "CLEAR_DATA") {
            setTransactions([]);
          }
        } catch (err) {
          console.log("Message texte brut:", e.data);
        }
      };

      socket.onclose = () => {
        setIsConnected(false);
        addLog("Connexion WebSocket fermée, tentative de reconnexion...", "warning");
        setTimeout(connect, 5000);
      };
    };

    connect();

    const uiInterval = setInterval(() => {
      if (messageBufferRef.current.length > 0) {
        setTransactions((prev) =>
          [...messageBufferRef.current, ...prev].slice(0, 50)
        );
        messageBufferRef.current = [];
      }
    }, 1000);

    return () => {
      if (socketRef.current) socketRef.current.close();
      clearInterval(uiInterval);
    };
  }, [addLog]);

  return (
    <>
      {showSplash ? (
        <SplashScreen onFinish={() => setShowSplash(false)} />
      ) : (
        <Routes>
          {/* ✅ Home s’affiche toujours après SplashScreen */}
          <Route path="/" element={<PublicLayout><Home /></PublicLayout>} />
          
          <Route path="/login" element={<PublicLayout><LoginForm /></PublicLayout>} />
          
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <PrivateLayout>
                  <Dashboard
                    stats={stats}
                    transactions={transactions}
                    isConnected={isConnected}
                    isAlert={isAlert}
                    logs={logs}
                    showFraud={showFraud}
                    setShowFraud={setShowFraud}
                    fraudCount={fraudCount}
                  />
                </PrivateLayout>
              </ProtectedRoute>
            }
          />
          
          <Route
            path="/transactions"
            element={
              <ProtectedRoute>
                <PrivateLayout>
                  <Transactions />
                </PrivateLayout>
              </ProtectedRoute>
            }
          />
          
          <Route
            path="/auth-setup"
            element={
              <ProtectedRoute>
                <PrivateLayout>
                  <AuthSetup />
                </PrivateLayout>
              </ProtectedRoute>
            }
          />
          
          <Route
            path="/fraud-dashboard"
            element={
              <ProtectedRoute>
                <PrivateLayout>
                  <FraudDashboard />
                </PrivateLayout>
              </ProtectedRoute>
            }
          />
        </Routes>
      )}
    </>
  );
}

export default App;
