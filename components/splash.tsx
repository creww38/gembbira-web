/**
 * GEMBBIRA v3.4 — splash screen saat aplikasi dibuka.
 * Menutupi layar selama sesi diperiksa (minimal ~0,9 detik) lalu menghilang
 * dengan fade. Dipasang di root layout sehingga muncul di semua halaman.
 */
"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Sprout } from "lucide-react";
import { useAuth } from "@/lib/auth";

export function SplashGate({ children }: { children: ReactNode }) {
  const { loading } = useAuth();
  const [show, setShow] = useState(true);
  const [fade, setFade] = useState(false);
  const startedAt = useRef(Date.now());

  useEffect(() => {
    if (loading) return;
    const wait = Math.max(0, 900 - (Date.now() - startedAt.current));
    const t1 = window.setTimeout(() => setFade(true), wait);
    const t2 = window.setTimeout(() => setShow(false), wait + 500);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [loading]);

  return (
    <>
      {show && (
        <div
          aria-hidden
          className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-forest text-white transition-opacity duration-500 ${
            fade ? "pointer-events-none opacity-0" : "opacity-100"
          }`}
        >
          <span className="flex size-20 items-center justify-center rounded-3xl bg-white/15">
            <Sprout className="size-11" />
          </span>
          <p className="mt-5 text-2xl font-bold tracking-wide">GEMBBIRA</p>
          <p className="mt-1 text-sm text-white/80">Grow Better, Build Smarter</p>
          <div className="mt-8 h-1.5 w-40 overflow-hidden rounded-full bg-white/25">
            <div className="splash-bar h-full rounded-full bg-white" />
          </div>
        </div>
      )}
      {children}
    </>
  );
}
