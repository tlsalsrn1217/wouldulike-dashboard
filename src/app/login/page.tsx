"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock } from "lucide-react";

function LoginForm() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") || "/";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    setLoading(false);
    if (res.ok) {
      router.replace(next);
      router.refresh();
    } else {
      const d = await res.json().catch(() => ({}));
      setError(d.error || "로그인에 실패했습니다.");
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-5">
      <form
        onSubmit={submit}
        className="w-full max-w-sm rounded-2xl bg-white p-7 shadow-card"
      >
        <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-toss text-white">
          <Lock className="h-6 w-6" strokeWidth={2.2} />
        </span>
        <h1 className="text-xl font-bold text-grey-900">우주라이크 지표 대시보드</h1>
        <p className="mt-1 text-sm text-grey-500">접근하려면 비밀번호를 입력하세요.</p>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="비밀번호"
          autoFocus
          className="mt-5 w-full rounded-xl border border-grey-200 bg-grey-50 px-4 py-3 text-grey-900 outline-none focus:border-toss focus:bg-white"
        />
        {error && <p className="mt-2 text-sm text-negative">{error}</p>}
        <button
          type="submit"
          disabled={loading || !password}
          className="mt-4 w-full rounded-xl bg-toss py-3 font-semibold text-white transition hover:bg-toss-dark disabled:opacity-50"
        >
          {loading ? "확인 중…" : "로그인"}
        </button>
      </form>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
