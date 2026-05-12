// src/layouts/PrivateLayout.jsx
import React from "react";
import Navbar from "../components/Navbar";

export default function PrivateLayout({ children }) {
  return (
    <div className="min-h-screen bg-amalet-dark">
      <Navbar />
      <main className="p-6">{children}</main>
    </div>
  );
}
