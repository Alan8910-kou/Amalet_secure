// frontend/src/api/auth.js
import api from "./client";

// Étape 1 : login avec email + password
export async function loginRequest(email, password) {
  const res = await api.post("/auth/login", {
    email,      // ✅ champ attendu par le backend
    password,   // ✅ champ attendu par le backend
  });

  if (res.data?.access_token) {
    localStorage.setItem("token", res.data.access_token);
  }

  return res.data;
}

// Étape 2 : vérification MFA
export async function verifyMfa(code) {
  const res = await api.post("/auth/verify", { code });
  if (res.data?.access_token) {
    localStorage.setItem("token", res.data.access_token);
  }
  return res.data;
}

// Étape 3 : setup MFA
export async function setupMfa() {
  const res = await api.get("/auth/setup", { responseType: "blob" });
  return URL.createObjectURL(res.data);
}
