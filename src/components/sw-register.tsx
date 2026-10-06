"use client";

import { useEffect } from "react";

export function SwRegister() {
  useEffect(() => {
    // Hanya di production: SW di dev bikin cache basi yang membingungkan.
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Gagal daftar SW bukan fatal — aplikasi tetap jalan.
      });
    }
  }, []);
  return null;
}
