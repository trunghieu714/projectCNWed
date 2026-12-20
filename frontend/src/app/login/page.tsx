"use client";

import { Activity } from "lucide-react";
import { AuthForm } from "../../components/auth/AuthForm";

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-ui-bg text-ui-text">
      <header className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-4 sm:px-8">
        <div className="inline-flex min-h-11 items-center gap-2.5 font-bold tracking-tight">
          <span className="rounded-xl bg-ui-accent p-2 text-white"><Activity className="h-5 w-5" aria-hidden="true" /></span>
          MotionAI Coach
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 pb-8 pt-2 sm:px-8 sm:pb-14 sm:pt-6">
        <div className="mx-auto grid max-w-xl overflow-hidden rounded-3xl border border-ui-divider bg-ui-card shadow-pop lg:min-h-[50rem] lg:max-w-none lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <div className="relative isolate hidden min-h-[34rem] flex-col justify-end bg-slate-950 bg-[url('/images/auth-training.webp')] bg-cover bg-center p-8 text-white lg:flex">
            <div className="absolute inset-0 -z-10 bg-gradient-to-t from-slate-950 via-slate-950/10 to-transparent" />
            <p className="max-w-xs text-3xl font-bold leading-tight tracking-tight">Cùng tập, cùng tiến bộ</p>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-slate-200">Chia sẻ buổi tập trên Bảng tin và nộp video để nhận điểm từ AI.</p>
          </div>
          <div className="flex min-w-0 flex-col px-5 py-7 sm:px-10 sm:py-10">
            <AuthForm />
          </div>
        </div>
      </div>
    </div>
  );
}
