import React, { createContext, useContext, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem("token") || null);
  const [refreshToken, setRefreshToken] = useState(localStorage.getItem("refresh_token") || null);
  const navigate = useNavigate();

  useEffect(() => {
    if (token) {
      setUser({ token });
    }
  }, [token]);

  // Fonction login
  const loginUser = async (email, password) => {
    try {
      const res = await axios.post("http://127.0.0.1:8000/auth/login", {
        email,
        password,
      });

      if (res?.data?.access_token && res?.data?.refresh_token) {
        localStorage.setItem("token", res.data.access_token);
        localStorage.setItem("refresh_token", res.data.refresh_token);
        setToken(res.data.access_token);
        setRefreshToken(res.data.refresh_token);
        setUser({ token: res.data.access_token });
        navigate("/dashboard");
        return true;
      }

      return false;
    } catch (err) {
      console.error("Erreur login :", err);
      return false;
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("refresh_token");
    setToken(null);
    setRefreshToken(null);
    setUser(null);
    navigate("/login");
  };

  // Intercepteur Axios pour refresh automatique
  useEffect(() => {
    const api = axios.create({
      baseURL: "http://127.0.0.1:8000",
    });

    api.interceptors.request.use(config => {
      const token = localStorage.getItem("token");
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });

    api.interceptors.response.use(
      response => response,
      async error => {
        if (error.response?.status === 401) {
          const refreshToken = localStorage.getItem("refresh_token");
          if (refreshToken) {
            try {
              const res = await axios.post("http://127.0.0.1:8000/auth/refresh", {
                refresh_token: refreshToken,
              });
              localStorage.setItem("token", res.data.access_token);
              setToken(res.data.access_token);
              error.config.headers.Authorization = `Bearer ${res.data.access_token}`;
              return api(error.config); // rejoue la requête
            } catch (err) {
              logout(); // refresh échoué → déconnexion
            }
          }
        }
        return Promise.reject(error);
      }
    );
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, refreshToken, login: loginUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
