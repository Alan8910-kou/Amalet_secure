import React, { useEffect, useState, useRef } from "react";
import StatsChart from "../components/StatsChart";
import FraudDashboard from "../components/FraudDashboard";
import { Activity, Globe, Trash2 } from "lucide-react";
import { MapContainer, TileLayer, CircleMarker, Popup } from "react-leaflet";
import jsPDF from "jspdf";
import "jspdf-autotable"; 

export default function Dashboard({ 
  stats, 
  transactions, 
  isConnected, 
  isAlert, 
  logs, 
  showFraud, 
  setShowFraud, 
  fraudCount 
}) {
  // ✅ État local pour gérer les transactions et alertes en direct
  const [liveTransactions, setLiveTransactions] = useState(transactions || []);
  const [alerts, setAlerts] = useState([]);

  // ✅ Simulation continue
  const [isSimulating, setIsSimulating] = useState(false);
  const simulationRef = useRef(null);

  // ✅ Connexion WebSocket
  useEffect(() => {
    const socket = new WebSocket("ws://localhost:8000/ws");

    socket.onopen = () => {
      console.log("WebSocket connecté");
    };

    socket.onmessage = (event) => {
      const message = JSON.parse(event.data);

      if (message.event === "new_transaction") {
        setLiveTransactions(prev => [...prev, message.data]);
      }

      if (message.event === "alert") {
        setAlerts(prev => [...prev, message.data]);
        console.warn("ALERTE:", message.data.message);
      }
    };

    socket.onclose = () => {
      console.log("WebSocket fermé");
    };

    return () => socket.close();
  }, []);

  // ✅ Statistiques dynamiques basées sur les transactions simulées
  const totalTransactions = liveTransactions.length;

  const totalFraudes = liveTransactions.filter(tx => tx.statut === "FRAUDE").length;

  const scoreMoyen =
    liveTransactions.length > 0
      ? (
          liveTransactions.reduce((sum, tx) => sum + tx.score, 0) /
          liveTransactions.length
        ).toFixed(1)
      : 0;

  const pertesEvitees = liveTransactions
    .filter(tx => tx.statut === "FRAUDE")
    .reduce((sum, tx) => sum + Number(tx.montant), 0);

  const [chartTransactions, setChartTransactions] = useState([]);

  useEffect(() => {
    const interval = setInterval(() => {
    setChartTransactions([...liveTransactions]); 
    }, 5000); // toutes les 5 secondes

    return () => clearInterval(interval);
  }, [liveTransactions]);

   
  // ✅ Génération aléatoire d'une transaction
  function generateRandomTransaction() {
    const rand = Math.random();
    let statut, score;

    if (rand < 0.5) {
      statut = "NORMALE";
      score = Math.floor(Math.random() * 50); // 0–49
    } else if (rand < 0.7) {
      statut = "SUSPECT";
      score = 50 + Math.floor(Math.random() * 30); // 50–79
    } else {
      statut = "FRAUDE";
      score = 80 + Math.floor(Math.random() * 21); // 80–100
    }

    return {
      numero: "TX-" + Math.floor(Math.random() * 100000),
      montant: Math.floor(Math.random() * 100000),
      statut,
      score,
      created_at: new Date().toISOString(),
      pays: "Gabon",
      coords: { lat: 0 + Math.random() * 20, lon: 0 + Math.random() * 20 },
      reasons: statut === "FRAUDE" ? ["Montant élevé", "Pattern suspect"] : [],
    };
  }

  // ✅ Fonction de simulation continue (toggle start/stop)
  function simulate() {
  if (isSimulating) {
    clearInterval(simulationRef.current);
    simulationRef.current = null;
    setIsSimulating(false);
  } else {
    setIsSimulating(true);
    simulationRef.current = setInterval(() => {
      const newTxs = [];
      for (let i = 0; i < 50; i++) {
        newTxs.push(generateRandomTransaction());
      }
      setLiveTransactions(prev => [...prev, ...newTxs]);
    }, 2000); // toutes les 2 secondes
  }
}


  // ✅ Export PDF 
  const downloadPDF = () => {
    const doc = new jsPDF(); 
    doc.setFontSize(18);
    doc.text("Liste des Transactions", 14, 16); 

    doc.autoTable({ 
      head: [["Date", "Numéro", "Montant", "Pays", "Statut", "Score"]], 
      body: liveTransactions.map(tx => [ 
        tx.created_at,
        tx.numero,
        Number(tx.montant).toLocaleString() + " XAF", 
        tx.pays, 
        tx.statut, 
        tx.score + "%" 
      ]),
      startY: 30,
    }); 

    // ✅ Ajout d’un pied de page stylisé
    const pageCount = doc.internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(10);
      doc.text(
        `Amalet Secure v4 - Rapport généré automatiquement`,
        14,
        doc.internal.pageSize.height - 10
      );
    }

    doc.save("transactions.pdf");
  };

  return (
  <div className="p-6">
    {/* ✅ Layout principal du dashboard */}
    <div
      className={`min-h-screen ${
        alerts.length > 0 ? "bg-amalet-danger/30 animate-pulse" : "bg-amalet-dark"
      } text-amalet-text p-4 transition-all duration-700 font-sans`}
    >
      {/* Statistiques globales */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-amalet-surface p-4 rounded-xl shadow border border-slate-800">
          <p className="text-[10px] uppercase font-bold text-amalet-muted">Total Transactions</p>
          <p className="text-lg font-black text-amalet-text">{totalTransactions}</p>
        </div>

        <div className="bg-amalet-surface p-4 rounded-xl shadow border border-slate-800">
          <p className="text-[10px] uppercase font-bold text-amalet-muted">Fraudes Détectées</p>
          <p className="text-lg font-black text-amalet-danger">{totalFraudes}</p>
        </div>

        <div className="bg-amalet-surface p-4 rounded-xl shadow border border-slate-800">
          <p className="text-[10px] uppercase font-bold text-amalet-muted">Score Moyen</p>
          <p className="text-lg font-black text-amalet-blue">{scoreMoyen}%</p>
        </div>

        <div className="bg-amalet-surface p-4 rounded-xl shadow border border-slate-800">
          <p className="text-[10px] uppercase font-bold text-amalet-muted">Pertes Évitée</p>
          <p className="text-lg font-black text-amalet-success">
            {Number(pertesEvitees).toLocaleString()} XAF
          </p>
        </div>
      </div>

      {/* HEADER */}
      <header className="max-w-7xl mx-auto flex justify-between items-center mb-6 border-b border-amalet-surface pb-4">
        <div className="flex items-center gap-2">
          <Activity
            className={isConnected ? "text-amalet-success" : "text-amalet-danger"}
            size={28}
          />
          <h1 className="text-lg font-black uppercase italic tracking-tighter">
            Amalet <span className="text-amalet-blue">Secure v4</span>
          </h1>
        </div>

        {/* ✅ Bouton Simulation */}
        <button
          onClick={simulate}
          className={`px-3 py-1 text-[9px] rounded-lg transition-all font-bold ${
            isSimulating
              ? "bg-amalet-danger text-white hover:bg-amalet-dark"
              : "bg-amalet-green text-white hover:bg-amalet-cyan"
          }`}
        >
          {isSimulating ? "⏹ Arrêter Simulation" : "🚀 Lancer Simulation"}
        </button>

        {/* Bouton Export PDF */}
        <button 
          onClick={downloadPDF} 
          className="px-3 py-1 text-[9px] bg-amalet-blue text-white rounded-lg hover:bg-amalet-cyan transition-all font-bold"
        >
          Télécharger PDF 
        </button>

        {/* Bouton Fraude */}
        <button
          onClick={() => setShowFraud(!showFraud)}
          className="relative px-3 py-1 text-[9px] bg-amalet-blue/20 text-amalet-blue border border-amalet-blue/30 rounded-lg hover:bg-amalet-blue/30 transition-all uppercase font-bold"
        >
          Fraude
          <span
            className={`absolute -top-2 -right-2 px-2 py-0.5 rounded-full text-[9px] font-bold ${
              fraudCount > 0
                ? "bg-amalet-danger text-white"
                : "bg-amalet-blue text-white"
            }`}
          >
            {fraudCount}
          </span>
        </button>
      </header>

     {/* MAIN */}
<main className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6">
  
 {/* Colonne gauche */}
<div className="lg:col-span-2 space-y-6">
  
  {/* ✅ Vue courte (30 minutes) */}
  <div className="space-y-2">
    <h3 className="text-[10px] uppercase font-bold text-amalet-muted tracking-widest">
      Vue 30 minutes
    </h3>
    <StatsChart 
      granularity="minute" 
      limit={60} 
      transactions={chartTransactions} 
      windowSize={30} // affiche les 30 dernières minutes
    />
  </div>

  {/* ✅ Heatmap */}
  <div className="bg-amalet-surface rounded-2xl border border-slate-800 h-[380px] w-full overflow-hidden relative shadow-2xl">
    {/* ✅ Titre overlay */}
    <div className="absolute top-4 left-4 z-[1000] bg-amalet-dark/90 p-2 rounded-lg border border-slate-800 backdrop-blur-md">
      <span className="text-[9px] font-black uppercase text-amalet-blue flex items-center gap-2">
        <Globe size={12} className="animate-spin-slow" />
        Heatmap Risques Géographiques
      </span>
    </div>

    {/* ✅ Carte */}
    <MapContainer
      center={[15, 10]}
      zoom={2}
      style={{ height: "100%", width: "100%" }} // ✅ occupe tout l’espace
      zoomControl={false}
    >
      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />

      {liveTransactions.map((tx, idx) => (
  <CircleMarker
    key={idx}
    center={tx.coords ? [tx.coords.lat, tx.coords.lon] : [0, 0]}
    radius={tx.statut === "FRAUDE" ? 12 : 8}
    fillColor={tx.statut === "FRAUDE" ? "#ef4444" : "#22c55e"}
    color={tx.statut === "FRAUDE" ? "#ef4444" : "#22c55e"}
    weight={tx.statut === "FRAUDE" ? 3 : 1}
    fillOpacity={0.6}
  >
    <Popup autoClose={false} closeOnClick={false}>
      <div className="text-[10px] font-sans text-slate-900 p-1">
        <p className="font-black uppercase border-b mb-1">{tx.statut}</p>
        <p>Pays: <b>{tx.pays}</b></p>
        <p>Risque: <b>{tx.score}%</b></p>
        {tx.statut === "FRAUDE" && (
          <p className="text-red-600 font-bold mt-1">⚠ FRAUDE détectée !</p>
        )}
      </div>
    </Popup>
  </CircleMarker>
))}

    </MapContainer>

    {/* ✅ Overlay global si fraude détectée */}
    {liveTransactions.some(tx => tx.statut === "FRAUDE") && (
      <div className="absolute bottom-4 right-4 bg-red-600 text-white px-4 py-2 rounded-lg shadow-lg text-xs font-bold animate-pulse">
        🚨 Fraude détectée sur la carte !
      </div>
    )}
  </div>
</div>  {/* ✅ fermeture correcte de la colonne gauche */}


  {/* Colonne droite */}
<div className="bg-amalet-surface rounded-2xl border border-slate-800 h-[700px] overflow-hidden flex flex-col shadow-2xl">
  
  {/* ✅ En-tête avec bouton Fraude */}
  <div className="p-4 border-b border-slate-800 flex justify-between items-center bg-amalet-dark/50">
    <h2 className="text-[10px] font-black uppercase text-amalet-muted tracking-widest flex items-center gap-2">
      <div
        className={`w-2 h-2 rounded-full ${
          isConnected
            ? "bg-amalet-success shadow-[0_0_8px_#22c55e]"
            : "bg-amalet-danger animate-pulse"
        }`}
      />
      Flux IA en Direct
    </h2>
    <button
      onClick={() => setShowFraud(!showFraud)} // ✅ toggle affichage
      className="text-amalet-muted hover:text-amalet-danger transition-colors text-xs font-bold"
    >
      FRAUDE
    </button>
  </div>

  {/* ✅ FraudDashboard centré avec données */}
  <div className="w-full flex justify-center items-start p-3">
    {showFraud && <FraudDashboard transactions={liveTransactions} />}
  </div>

  {/* ✅ Liste des transactions avec scrollbar */}
  <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar">
    {liveTransactions.map((tx, i) => (
      <div
        key={i}
        className={`p-3 rounded-xl border flex flex-col gap-2 transition-all hover:border-slate-700 ${
          tx.statut === "FRAUDE"
            ? "bg-amalet-danger/10 border-amalet-danger/20"
            : "bg-amalet-dark/50 border-slate-800"
        }`}
      >
        <div className="flex justify-between items-start">
          <div className="space-y-1">
            <p className="text-[8px] font-mono text-amalet-muted uppercase">
              {tx.created_at} • {tx.numero}
            </p>
            <p className="font-black text-xs text-amalet-text">
              {Number(tx.montant).toLocaleString()} XAF
            </p>
          </div>
          <div className="text-right">
            <div
              className={`text-[8px] font-black px-1.5 py-0.5 rounded uppercase mb-1 inline-block ${
                tx.statut === "FRAUDE"
                  ? "bg-amalet-danger text-white"
                  : "bg-amalet-success/20 text-amalet-success"
              }`}
            >
              {tx.statut}
            </div>
            <p
              className={`text-[9px] font-mono font-bold ${
                tx.score > 80 ? "text-amalet-danger" : "text-amalet-muted"
              }`}
            >
              {tx.score}%
            </p>
          </div>
        </div>

        {tx.reasons && tx.reasons.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-1 pt-2 border-t border-slate-800/40">
            {tx.reasons.map((reason, idx) => (
              <span
                key={idx}
                className="flex items-center gap-1 bg-amalet-dark text-[7px] text-amalet-muted px-1.5 py-0.5 rounded border border-slate-800 italic"
              >
                <div className="w-1 h-1 rounded-full bg-amber-500"></div>
                {reason}
              </span>
            ))}
          </div>
        )}
      </div>
    ))}
  </div>
</div>
</main>


{/* ✅ Affichage des alertes en overlay */}
{alerts.length > 0 && (
  <div className="fixed bottom-4 right-4 bg-red-600 text-white px-4 py-2 rounded-lg shadow-lg text-sm font-bold">
    {alerts[alerts.length - 1].message}
  </div>
)}
</div>
</div>
);
}


