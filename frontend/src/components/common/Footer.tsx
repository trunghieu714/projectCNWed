import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-ui-divider bg-ui-card">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-6 text-sm sm:px-6">
        <Link href="/feed" className="font-semibold text-ui-accent hover:underline">MotionAI Coach</Link>
        <span className="text-ui-textMuted">© 2026 MotionAI Coach</span>
      </div>
    </footer>
  );
}
