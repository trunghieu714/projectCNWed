"use client";

import { useEffect, useRef } from "react";
import { Activity, X } from "lucide-react";
import { AuthForm } from "./AuthForm";

export function AuthDialog({ message, onClose }: { message?: string; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const opener = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (opener instanceof HTMLElement && opener.isConnected) {
        queueMicrotask(() => {
          if (!dialog.open) opener.focus({ preventScroll: true });
        });
      }
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-label="Đăng nhập hoặc đăng ký"
      className="auth-dialog fixed inset-0 m-auto max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] max-w-xl overflow-y-auto overscroll-contain rounded-3xl border border-ui-divider bg-ui-card text-ui-text shadow-pop"
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div>
        <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-ui-divider bg-ui-card px-5 py-3 sm:px-7">
          <div className="flex items-center gap-2.5 font-bold">
            <span className="rounded-xl bg-ui-accent p-2 text-white"><Activity className="h-5 w-5" aria-hidden="true" /></span>
            MotionAI Coach
          </div>
          <button type="button" aria-label="Đóng bảng tài khoản" onClick={onClose} className="btn-ghost px-2.5">
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </header>
        <div className="px-5 py-6 sm:px-7 sm:py-8">
          <AuthForm heading="h2" message={message} onSuccess={onClose} />
        </div>
      </div>
    </dialog>
  );
}
