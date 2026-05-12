import React, { useState } from "react";
import TransactionForm from "../components/TransactionForm";
import { clearTransactions } from "../api/transactions";

export default function Transactions() {
  const [message, setMessage] = useState("");

  const handleClear = async () => {
    if (window.confirm("Voulez-vous vraiment purger toutes les transactions ?")) {
      try {
        await clearTransactions();
        setMessage("Transactions purgées avec succès !");
      } catch (err) {
        console.error("Erreur purge transactions", err);
        setMessage("Erreur lors de la purge des transactions.");
      }
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <h1 className="text-2xl font-bold text-blue-500">Transactions</h1>

      {/* Formulaire modularisé */}
      <TransactionForm onSuccess={() => setMessage("Transaction ajoutée !")} />

      {/* Bouton purge */}
      <button
        onClick={handleClear}
        className="bg-red-600 hover:bg-red-500 px-6 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest shadow-lg shadow-red-900/40"
      >
        Purger les transactions
      </button>

      {/* Feedback utilisateur */}
      {message && <p className="text-sm text-slate-300 mt-4">{message}</p>}
    </div>
  );
}
