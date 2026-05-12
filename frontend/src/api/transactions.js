import api from "./client";

export async function createTransaction(data) {
  const res = await api.post("/transactions", data);
  return res.data;
}

export async function clearTransactions() {
  const res = await api.delete("/admin/transactions/clear");
  return res.data;
}

export async function exportTransactions(format = "excel") {
  const res = await api.get(`/admin/export/${format}`, { responseType: "blob" });
  return res.data;
}
