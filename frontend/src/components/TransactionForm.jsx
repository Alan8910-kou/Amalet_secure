import React, { useState } from "react";

export default function TransactionForm({ onSubmit }) {
  const [formData, setFormData] = useState({
    numero: "",
    montant: "",
    client_id: "",
    pays: "",
    client_avg_spend: 0.0,
    client_recent_days: 999,
    nb_transactions_rapides: 0,
    device_known: true,
    ip: "",
    device: ""
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === "checkbox" ? checked : value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    if (!formData.numero || !formData.montant || !formData.client_id) {
      setError("Veuillez remplir les champs obligatoires.");
      setLoading(false);
      return;
    }

    try {
      await onSubmit({
        ...formData,
        montant: parseFloat(formData.montant)
      });
      setSuccess("Transaction analysée avec succès !");
      setFormData({
        numero: "",
        montant: "",
        client_id: "",
        pays: "",
        client_avg_spend: 0.0,
        client_recent_days: 999,
        nb_transactions_rapides: 0,
        device_known: true,
        ip: "",
        device: ""
      });
    } catch (err) {
      setError("Échec de l'analyse. Veuillez réessayer.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-amalet-surface p-6 rounded-xl shadow-lg">
      <h2 className="text-xl font-black text-amalet-text mb-4 uppercase italic">
        Analyse de transaction
      </h2>

      <form onSubmit={handleSubmit} className="space-y-6">
        
        {/* Section 1 : Informations principales */}
        <div className="space-y-3">
          <label className="block text-sm font-bold text-amalet-text">Numéro carte/transaction *</label>
          <input name="numero" value={formData.numero} onChange={handleChange} required
            className="w-full p-2 rounded border border-slate-700 bg-amalet-dark text-amalet-text" />

          <label className="block text-sm font-bold text-amalet-text">Montant *</label>
          <input name="montant" type="number" step="0.01" value={formData.montant} onChange={handleChange} required
            className="w-full p-2 rounded border border-slate-700 bg-amalet-dark text-amalet-text" />

          <label className="block text-sm font-bold text-amalet-text">Client ID *</label>
          <input name="client_id" value={formData.client_id} onChange={handleChange} required
            className="w-full p-2 rounded border border-slate-700 bg-amalet-dark text-amalet-text" />

          <label className="block text-sm font-bold text-amalet-text">Pays</label>
          <input name="pays" value={formData.pays} onChange={handleChange}
            className="w-full p-2 rounded border border-slate-700 bg-amalet-dark text-amalet-text" />
        </div>

        {/* Section 2 : Profil client */}
        <div className="space-y-3">
          <label className="block text-sm font-bold text-amalet-text">Dépense moyenne client</label>
          <input name="client_avg_spend" type="number" step="0.01" value={formData.client_avg_spend} onChange={handleChange}
            className="w-full p-2 rounded border border-slate-700 bg-amalet-dark text-amalet-text" />

          <label className="block text-sm font-bold text-amalet-text">Jours récents client</label>
          <input name="client_recent_days" type="number" value={formData.client_recent_days} onChange={handleChange}
            className="w-full p-2 rounded border border-slate-700 bg-amalet-dark text-amalet-text" />

          <label className="block text-sm font-bold text-amalet-text">Nb transactions rapides</label>
          <input name="nb_transactions_rapides" type="number" value={formData.nb_transactions_rapides} onChange={handleChange}
            className="w-full p-2 rounded border border-slate-700 bg-amalet-dark text-amalet-text" />
        </div>

        {/* Section 3 : Appareil & réseau */}
        <div className="space-y-3">
          <label className="flex items-center gap-2 text-sm font-bold text-amalet-text">
            <input name="device_known" type="checkbox" checked={formData.device_known} onChange={handleChange} />
            Device connu
          </label>

          <label className="block text-sm font-bold text-amalet-text">Adresse IP</label>
          <input name="ip" value={formData.ip} onChange={handleChange}
            className="w-full p-2 rounded border border-slate-700 bg-amalet-dark text-amalet-text" />

          <label className="block text-sm font-bold text-amalet-text">Appareil</label>
          <input name="device" value={formData.device} onChange={handleChange}
            className="w-full p-2 rounded border border-slate-700 bg-amalet-dark text-amalet-text" />
        </div>

        {/* Messages */}
        {error && <p className="text-amalet-danger text-sm font-bold">{error}</p>}
        {success && <p className="text-amalet-success text-sm font-bold">{success}</p>}

        {/* Bouton */}
        <button type="submit" disabled={loading}
          className="w-full px-6 py-3 rounded-xl font-bold uppercase text-sm shadow-lg bg-amalet-blue hover:bg-amalet-cyan text-amalet-text">
          {loading ? "Analyse..." : "Analyser"}
        </button>
      </form>
    </div>
  );
}
