"use client";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { uid } from "@/lib/utils";
interface Toast { id: string; msg: string; kind: "ok" | "err"; }
const Ctx = createContext<(msg: string, kind?: "ok" | "err") => void>(() => {});
export const useToast = () => useContext(Ctx);
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((msg: string, kind: "ok" | "err" = "ok") => {
    const id = uid(); setToasts((t) => [...t, { id, msg, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500);
  }, []);
  return (
    <Ctx.Provider value={push}>
      {children}
      <div className="fixed bottom-5 left-1/2 z-[100] flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 flex-col gap-2" style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}>
        {toasts.map((t) => (
          <div key={t.id} className="flex items-center gap-2 rounded-xl bg-dark px-4 py-3 text-sm font-medium text-white shadow-lg">
            {t.kind === "ok" ? <CheckCircle2 className="size-5 shrink-0 text-[#4ade80]" /> : <XCircle className="size-5 shrink-0 text-red-400" />}
            {t.msg}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
