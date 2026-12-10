"use client";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { ApiError, getMe, notifyStudentLogin } from "./api";
import { missingVars } from "./config";
import { getAccessToken, getSupabaseBrowser, signOut as supabaseSignOut } from "./supabase";
import { THEME_IDS } from "./quests";
import type { Profile } from "./types";

/** Sekali per sesi browser: notifikasi login siswa ke super admin. */
const LOGIN_NOTIFIED_KEY = "gembbira-login-notified";

interface AuthState {
  user: Profile | null;
  token: string | null;
  loading: boolean;
  configError: string[];
  apiError: string | null;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
}

const Ctx = createContext<AuthState>({
  user: null,
  token: null,
  loading: true,
  configError: [],
  apiError: null,
  refresh: async () => {},
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Profile | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [configError, setConfigError] = useState<string[]>([]);
  const [apiError, setApiError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const missing = missingVars();
    if (missing.length) {
      setConfigError(missing);
      setLoading(false);
      return;
    }
    setConfigError([]);
    setLoading(true);
    setApiError(null);
    try {
      const sb = getSupabaseBrowser();
      if (!sb) {
        setUser(null);
        setToken(null);
        return;
      }
      const { data } = await sb.auth.getSession();
      const session = data.session;
      if (!session) {
        setUser(null);
        setToken(null);
        return;
      }
      setToken(session.access_token);
      try {
        const profile = await getMe(session.access_token);
        setUser(profile);
      } catch (e) {
        if (e instanceof ApiError && e.status === 404) {
          setApiError("Profil belum dibuat — hubungi admin");
          setUser(null);
        } else if (e instanceof ApiError && e.status === 401) {
          setApiError("Sesi tidak valid. Silakan keluar lalu masuk kembali.");
          setUser(null);
        } else {
          // Gangguan sesaat (mis. Supabase lambat): jangan keluarkan pengguna
          // — biarkan profil lama tetap dipakai, tampilkan pesan saja.
          setApiError(e instanceof Error ? e.message : "Gagal memuat profil dari Supabase.");
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Terapkan tema pilihan pengguna (data-theme di <html>); default 'hutan'.
    const theme = user?.theme && THEME_IDS.includes(user.theme) ? user.theme : "hutan";
    document.documentElement.dataset.theme = theme;
  }, [user]);

  useEffect(() => {
    void refresh();
    const sb = getSupabaseBrowser();
    if (!sb) return;
    const { data: sub } = sb.auth.onAuthStateChange((event, session) => {
      if (!session) {
        setUser(null);
        setToken(null);
      } else {
        setToken(session.access_token);
        void getMe(session.access_token)
          .then((profile) => {
            setUser(profile);
            // Login siswa yang sesungguhnya (bukan lanjutkan sesi / refresh
            // token): beri tahu semua super admin, sekali per sesi browser.
            if (event === "SIGNED_IN" && profile.role === "petugas") {
              try {
                if (!sessionStorage.getItem(LOGIN_NOTIFIED_KEY)) {
                  sessionStorage.setItem(LOGIN_NOTIFIED_KEY, "1");
                  void notifyStudentLogin().catch(() => {
                    /* notifikasi login opsional — gagal diam-diam */
                  });
                }
              } catch {
                /* sessionStorage tidak tersedia — lewati */
              }
            }
          })
          .catch((e: unknown) => {
            if (e instanceof ApiError && e.status === 404) {
              setApiError("Profil belum dibuat — hubungi admin");
              setUser(null);
            } else if (e instanceof ApiError && e.status === 401) {
              setApiError("Sesi tidak valid. Silakan keluar lalu masuk kembali.");
              setUser(null);
            } else {
              // Gangguan sesaat: jangan keluarkan pengguna.
              setApiError(e instanceof Error ? e.message : "Gagal memuat profil.");
            }
          });
      }
    });
    return () => sub.subscription.unsubscribe();
  }, [refresh]);

  const signOut = useCallback(async () => {
    await supabaseSignOut();
    // Supabase menyimpan sesinya sendiri; kami tidak menulis kunci sesi apa pun.
    try {
      sessionStorage.removeItem(LOGIN_NOTIFIED_KEY);
    } catch {
      /* abaikan */
    }
    setUser(null);
    setToken(null);
    setApiError(null);
  }, []);

  return (
    <Ctx.Provider value={{ user, token, loading, configError, apiError, refresh, signOut }}>
      {children}
    </Ctx.Provider>
  );
}

export function useAuth(): AuthState {
  return useContext(Ctx);
}

/** Alias untuk halaman — mengembalikan profil pengguna saat ini (atau null). */
export function useCurrentUser(): Profile | null {
  return useContext(Ctx).user;
}

export { getAccessToken };
