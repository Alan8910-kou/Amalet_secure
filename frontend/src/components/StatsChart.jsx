import React, { useEffect, useState, useMemo } from "react";
import { getTrends } from "../api/stats";
import { Activity } from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

// ✅ Agrégation par minute avec fenêtre glissante
function aggregateTransactions(transactions, windowSize = 60) {
  const buckets = {};

  transactions.forEach(tx => {
    const minute = new Date(tx.created_at).toISOString().slice(0, 16); // YYYY-MM-DDTHH:MM
    if (!buckets[minute]) {
      buckets[minute] = { count: 0, total: 0 };
    }
    buckets[minute].count += 1;
    buckets[minute].total += tx.montant;
  });

  let aggregated = Object.entries(buckets).map(([minute, data]) => ({
    time: minute,
    count: data.count,
    total: data.total,
  }));

  // ✅ Fenêtrage glissant : garder seulement les X dernières minutes
  if (aggregated.length > windowSize) {
    aggregated = aggregated.slice(aggregated.length - windowSize);
  }

  return aggregated;
}

export default function StatsChart({ 
  granularity = "hour", 
  limit = 24, 
  transactions = [], 
  windowSize = 60 // ✅ paramètre configurable
}) {
  const [stats, setStats] = useState([]);
  const [loading, setLoading] = useState(true);

  // ✅ Récupération des tendances depuis l’API
  useEffect(() => {
    const fetchData = async () => {
      try {
        const data = await getTrends(granularity, limit);
        setStats(data);
      } catch (err) {
        console.error("Erreur récupération stats :", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [granularity, limit]);

  // ✅ Calcul dynamique des stats à partir des transactions live
  const computedStats = useMemo(() => {
    if (!transactions || transactions.length === 0) {
      return [];
    }
    return aggregateTransactions(transactions, windowSize);
  }, [transactions, windowSize]);

  // ✅ Fusion des données API et des transactions live
  const chartData = stats.length > 0 ? stats : computedStats;

  return (
    <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 h-[260px] w-full shadow-2xl relative overflow-hidden flex justify-center items-center">
      <div className="absolute top-3 left-6 flex items-center gap-2">
        <Activity size={12} className="text-blue-500" />
        <span className="text-[9px] uppercase font-black text-slate-500 tracking-widest">
          Analyse Dynamique
        </span>
      </div>

      {loading ? (
        <div className="h-full flex items-center justify-center text-[10px] text-slate-700 uppercase font-black">
          Chargement...
        </div>
      ) : chartData.length > 0 ? (
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={chartData}
            margin={{ top: 30, right: 20, left: 20, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
            <XAxis
              dataKey="time"
              stroke="#475569"
              fontSize={9}
              axisLine={false}
              tick={{ fontSize: 9 }}
            />
            <YAxis
              yAxisId="left"
              stroke="#475569"
              fontSize={9}
              axisLine={false}
              tickLine={false}
              label={{ value: "Transactions", angle: -90, position: "insideLeft", fontSize: 9 }}
            />
            <YAxis
              yAxisId="right"
              orientation="right"
              stroke="#475569"
              fontSize={9}
              axisLine={false}
              tickLine={false}
              label={{ value: "Montant (XAF)", angle: -90, position: "insideRight", fontSize: 9 }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "#0f172a",
                border: "1px solid #334155",
                borderRadius: "10px",
                fontSize: "10px",
              }}
            />
            <Legend verticalAlign="top" height={20} iconSize={8} />
            <Line
              yAxisId="left"
              type="monotone"
              dataKey="count"
              stroke="#22c55e"
              strokeWidth={2}
              dot={false}
              animationDuration={500}
              name="Transactions"
            />
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="total"
              stroke="#3b82f6"
              strokeWidth={2}
              dot={false}
              animationDuration={500}
              name="Montant total"
            />
          </LineChart>
        </ResponsiveContainer>
      ) : (
        <div className="h-full flex items-center justify-center text-[10px] text-slate-700 uppercase font-black">
          Aucune donnée disponible
        </div>
      )}
    </div>
  );
}
