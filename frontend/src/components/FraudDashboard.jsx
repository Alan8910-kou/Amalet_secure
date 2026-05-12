import React, { useEffect, useState } from "react";
import Chart from "chart.js/auto";

export default function FraudDashboard() {
  const [alerts, setAlerts] = useState([]);
  const [chartData, setChartData] = useState(null);

  // --- Récupération des données ---
  useEffect(() => {
    // Alertes
    fetch("/api/fraud/alerts")
      .then((res) => {
        if (!res.ok) throw new Error("Erreur API alerts");
        return res.json();
      })
      .then((data) => {
        if (Array.isArray(data)) {
          setAlerts(data);
        } else {
          setAlerts([]);
          console.warn("Format inattendu pour alerts:", data);
        }
      })
      .catch((err) => {
        console.error("Erreur lors du fetch alerts:", err);
        setAlerts([]);
      });

    // Statistiques
    fetch("/api/fraud/stats")
      .then((res) => {
        if (!res.ok) throw new Error("Erreur API stats");
        return res.json();
      })
      .then((data) => {
        if (data && data.labels && data.legit && data.fraud) {
          setChartData({
            labels: data.labels,
            datasets: [
              {
                label: "Transactions légitimes",
                data: data.legit,
                borderColor: "#22c55e",
                backgroundColor: "rgba(34,197,94,0.2)",
              },
              {
                label: "Transactions frauduleuses",
                data: data.fraud,
                borderColor: "#ef4444",
                backgroundColor: "rgba(239,68,68,0.2)",
              },
            ],
          });
        } else {
          console.warn("Format inattendu pour stats:", data);
        }
      })
      .catch((err) => {
        console.error("Erreur lors du fetch stats:", err);
        setChartData(null);
      });
  }, []);

  // --- Initialisation du graphique ---
  useEffect(() => {
    if (chartData) {
      const ctx = document.getElementById("fraudChart");
      if (ctx) {
        new Chart(ctx, {
          type: "line",
          data: chartData,
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: {
                labels: { color: "#fff" },
              },
            },
            scales: {
              x: { ticks: { color: "#fff" } },
              y: { ticks: { color: "#fff" } },
            },
          },
        });
      }
    }
  }, [chartData]);

  // --- Rendu ---
  return (
    <div className="min-h-screen bg-amalet-dark p-6">
      <h1 className="text-3xl font-black text-amalet-text mb-6 uppercase italic">
        Tableau de bord fraude
      </h1>

      {/* Section alertes */}
      <div className="bg-amalet-surface p-6 rounded-xl shadow-lg mb-8">
        <h2 className="text-xl font-bold text-amalet-text mb-4">Alertes récentes</h2>
        {alerts.length === 0 ? (
          <p className="text-amalet-muted">Aucune alerte détectée.</p>
        ) : (
          <ul className="space-y-2">
            {alerts.map((alert, idx) => (
              <li
                key={idx}
                className={`p-3 rounded-lg font-bold ${
                  alert.type === "fraud"
                    ? "bg-amalet-danger/20 text-amalet-danger"
                    : "bg-amalet-success/20 text-amalet-success"
                }`}
              >
                {alert.message}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Section graphique */}
      <div className="bg-amalet-surface p-6 rounded-xl shadow-lg min-h-[300px] flex flex-col items-center justify-center">
        <h2 className="text-xl font-bold text-amalet-text mb-4">Statistiques</h2>
        {chartData ? (
          <div className="w-full flex justify-center">
            <canvas
              id="fraudChart"
              className="mx-auto block"
              style={{ width: "100%", maxWidth: "600px", height: "300px" }}
            ></canvas>
          </div>
        ) : (
          <p className="text-amalet-muted">Chargement des données...</p>
        )}
      </div>
    </div>
  );
}
