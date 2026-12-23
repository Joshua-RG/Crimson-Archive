"use client";

import { AlertCircle, CheckCircle2, X } from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { HudFrame } from "@/components/hud";
import { ApiError, fetchAuthStatus, lockAdminSession, unlockAdminSession } from "@/lib/api-client";

export type NoticeTone = "success" | "error";

interface NoticeItem {
  id: number;
  message: string;
  tone: NoticeTone;
}

interface AuthLockContextValue {
  isAdmin: boolean;
  isLoading: boolean;
  isUnlockModalOpen: boolean;
  openUnlockModal: () => void;
  closeUnlockModal: () => void;
  unlock: (passphrase: string) => Promise<void>;
  lock: () => Promise<void>;
  notify: (message: string, tone?: NoticeTone) => void;
}

const AuthLockContext = createContext<AuthLockContextValue | null>(null);

export function AuthLockProvider({ children }: { children: ReactNode }) {
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isUnlockModalOpen, setIsUnlockModalOpen] = useState(false);
  const [notices, setNotices] = useState<NoticeItem[]>([]);
  const noticeIdRef = useRef(0);

  const dismissNotice = useCallback((id: number) => {
    setNotices((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const notify = useCallback(
    (message: string, tone: NoticeTone = "success") => {
      noticeIdRef.current += 1;
      const id = noticeIdRef.current;
      setNotices((prev) => [...prev.slice(-2), { id, message, tone }]);
      window.setTimeout(() => dismissNotice(id), 3800);
    },
    [dismissNotice],
  );

  useEffect(() => {
    let active = true;
    fetchAuthStatus()
      .then((res) => {
        if (active) {
          setIsAdmin(res.is_admin);
        }
      })
      .catch(() => {
        if (active) {
          setIsAdmin(false);
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const openUnlockModal = useCallback(() => setIsUnlockModalOpen(true), []);
  const closeUnlockModal = useCallback(() => setIsUnlockModalOpen(false), []);

  const unlock = useCallback(
    async (passphrase: string) => {
      const res = await unlockAdminSession(passphrase);
      setIsAdmin(res.is_admin);
      setIsUnlockModalOpen(false);
      notify("Modo edición desbloqueado.", "success");
    },
    [notify],
  );

  const lock = useCallback(async () => {
    try {
      await lockAdminSession();
      setIsAdmin(false);
      notify("Modo edición bloqueado.", "success");
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 401) {
        setIsAdmin(false);
        notify("La sesión ya estaba bloqueada.", "success");
        return;
      }
      notify("No se pudo bloquear la sesión.", "error");
    }
  }, [notify]);

  const value = useMemo<AuthLockContextValue>(
    () => ({
      isAdmin,
      isLoading,
      isUnlockModalOpen,
      openUnlockModal,
      closeUnlockModal,
      unlock,
      lock,
      notify,
    }),
    [
      isAdmin,
      isLoading,
      isUnlockModalOpen,
      openUnlockModal,
      closeUnlockModal,
      unlock,
      lock,
      notify,
    ],
  );

  return (
    <AuthLockContext.Provider value={value}>
      {children}
      {notices.length > 0 ? (
        <div
          aria-live="polite"
          className="fixed right-5 bottom-5 z-50 flex w-full max-w-sm flex-col gap-2"
        >
          {notices.map((notice) => (
            <HudFrame key={notice.id} cornerSize="sm" className="p-3.5 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  {notice.tone === "error" ? (
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-crimson" />
                  ) : (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-crimson" />
                  )}
                  <p className="font-mono text-xs leading-relaxed text-ink-primary">
                    {notice.message}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => dismissNotice(notice.id)}
                  aria-label="Cerrar notificación"
                  className="text-ink-muted transition-colors hover:text-crimson cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </HudFrame>
          ))}
        </div>
      ) : null}
    </AuthLockContext.Provider>
  );
}

export function useAuthLock(): AuthLockContextValue {
  const ctx = useContext(AuthLockContext);
  if (!ctx) {
    throw new Error("useAuthLock must be used inside AuthLockProvider.");
  }
  return ctx;
}
