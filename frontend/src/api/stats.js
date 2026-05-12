import api from "./client";

export async function getTrends() {
  const res = await api.get("/stats/trends?granularity=hour&limit=24");
  return res.data;
}
