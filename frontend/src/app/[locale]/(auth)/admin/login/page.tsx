
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, LockKeyhole, Mail, Store } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { loginAdmin } from "@/services/auth.service";

export default function AdminLoginPage() {
  const router = useRouter();
  const { setUser } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const data = await loginAdmin(email.trim(), password);
      setUser(data.user);
      router.replace("/en/admin/products");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f8f7f4] px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#344536] text-white shadow-lg">
            <Store size={27} />
          </div>

          <h1 className="text-3xl font-bold tracking-[0.18em] text-[#25251f]">
            MIZAN
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Store Administration
          </p>
        </div>

        <div className="rounded-3xl border border-[#e8e5dd] bg-white p-7 shadow-sm sm:p-9">
          <div className="mb-7">
            <h2 className="text-2xl font-semibold text-[#25251f]">
              Welcome Back
            </h2>
            <p className="mt-2 text-sm text-gray-500">
              Sign in to access your admin dashboard.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-medium text-gray-700"
              >
                Email Address
              </label>

              <div className="relative">
                <Mail
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                />

                <input
                  id="email"
                  type="email"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="admin@example.com"
                  className="w-full rounded-xl border border-[#e8e5dd] bg-[#fcfcfa] py-3 pl-11 pr-4 text-sm outline-none transition focus:border-[#344536] focus:ring-2 focus:ring-[#344536]/10"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-2 block text-sm font-medium text-gray-700"
              >
                Password
              </label>

              <div className="relative">
                <LockKeyhole
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                />

                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-[#e8e5dd] bg-[#fcfcfa] py-3 pl-11 pr-12 text-sm outline-none transition focus:border-[#344536] focus:ring-2 focus:ring-[#344536]/10"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 transition hover:text-[#344536]"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center rounded-xl bg-[#344536] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-[#29392b] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>

          <p className="mt-7 text-center text-xs text-gray-400">
            Authorized administrators only
          </p>
        </div>

        <p className="mt-6 text-center text-xs text-gray-400">
          © 2026 MIZAN Store. All rights reserved.
        </p>
      </div>
    </main>
  );
}
