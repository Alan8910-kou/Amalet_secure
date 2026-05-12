import React, { useState } from "react";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import TransactionForm from "./TransactionForm";

export default function TransactionAnalysis() {
  const { token } = useAuth();
  const [result, setResult] = useState(null);

  const analyzeTransaction = async (transaction) => {
    try {
      const res = await axios.post("http://127.0.0.1:8000/transactions/", transaction, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setResult(res.data);
    } catch (err) {
      console.error("Erreur analyse:", err);
    }
  };

  return (
    <div className="p-6">
      <TransactionForm onSubmit={analyzeTransaction} />

      {result && (
        <div className="mt-4 p-4 bg-amalet-dark rounded-lg text-amalet-text">
          <h3 className="font-bold">Résultat analyse</h3>
          <p>Statut : {result.statut}</p>
          <p>Score : {result.score}</p>
          {result.reasons && (
            <ul>
              {result.reasons.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
