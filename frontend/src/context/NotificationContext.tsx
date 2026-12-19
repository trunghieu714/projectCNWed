"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { call, errorMessage } from "../services/api";
import type { NotificationItem } from "../types/spec";

type NotificationState = { notifications: NotificationItem[]; badge: number };
type NotificationContextValue = {
  data: NotificationState | null;
  error: string | null;
  updating: boolean;
  refresh: () => Promise<void>;
  markRead: (id?: number) => Promise<void>;
};

const NotificationContext = createContext<NotificationContextValue | null>(null);

export function NotificationProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<NotificationState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);
  const updatingRef = useRef(false);
  const requestVersion = useRef(0);

  const refresh = useCallback(async () => {
    if (updatingRef.current) return;
    const version = ++requestVersion.current;
    try {
      const next = await call<NotificationState>("get_notification", { index: 0, count: 50 });
      if (requestVersion.current !== version) return;
      setData(next);
      setError(null);
    } catch (failure) {
      if (requestVersion.current === version) setError(errorMessage(failure));
    }
  }, []);

  useEffect(() => {
    void refresh();
    const poll = window.setInterval(() => {
      if (document.visibilityState === "visible") void refresh();
    }, 15000);
    window.addEventListener("focus", refresh);
    window.addEventListener("online", refresh);
    return () => {
      requestVersion.current++;
      window.clearInterval(poll);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("online", refresh);
    };
  }, [refresh]);

  const markRead = async (id?: number) => {
    if (!data || updatingRef.current) return;
    if (id === undefined ? data.badge === 0 : !data.notifications.some((item) => item.id === id && !item.read)) return;
    const version = ++requestVersion.current;
    updatingRef.current = true;
    setUpdating(true);
    setError(null);
    setData({
      badge: id === undefined ? 0 : Math.max(0, data.badge - 1),
      notifications: data.notifications.map((item) =>
        id === undefined || item.id === id ? { ...item, read: true } : item),
    });

    try {
      const result = await call<{ badge: number }>("set_read_notification",
        id === undefined ? { all: 1 } : { notification_id: id });
      if (version === requestVersion.current) {
        setData((current) => current && { ...current, badge: result.badge });
      }
    } catch (failure) {
      if (version === requestVersion.current) {
        setData(data);
        setError(errorMessage(failure));
      }
    } finally {
      updatingRef.current = false;
      setUpdating(false);
    }
  };

  return <NotificationContext.Provider value={{ data, error, updating, refresh, markRead }}>
    {children}
  </NotificationContext.Provider>;
}

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (!context) throw new Error("NotificationProvider is required");
  return context;
}
