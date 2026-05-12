// src/layouts/PublicLayout.jsx
import React from "react";

export default function PublicLayout({ children }) {
  return (
    <div className="flex items-center justify-center min-h-screen bg-amalet-dark">
      <div className="max-w-lg w-full p-8 bg-amalet-surface rounded-xl shadow-lg">
        {children}
      </div>
    </div>
  );
}
