"use client";

import { Suspense, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff, LockKeyhole, ArrowRight } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setLoading(true);
    setError("");

    try {
      const supabase = createClient();

      const { data, error: signInError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (signInError || !data.user) {
        throw new Error("Invalid email or password.");
      }

      const { data: admin, error: adminError } = await supabase
        .from("admin_users")
        .select("user_id")
        .eq("user_id", data.user.id)
        .maybeSingle();

      if (adminError || !admin) {
        await supabase.auth.signOut();
        throw new Error(
          "This account is not authorized to access AURELIS Admin.",
        );
      }

      const nextPath = searchParams.get("next");
      const destination =
        nextPath?.startsWith("/admin/") && !nextPath.startsWith("/admin/login")
          ? nextPath
          : "/admin";

      router.replace(destination);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#350817] px-5 py-14 text-[#f1e8d8]">
      {/* Background atmosphere */}
      <div className="pointer-events-none absolute -left-48 -top-48 h-[520px] w-[520px] rounded-full bg-[#e8dece]/60 blur-[110px]" />
      <div className="pointer-events-none absolute -bottom-56 -right-40 h-[600px] w-[600px] rounded-full bg-[#d2bea5]/30 blur-[130px]" />

      <div className="relative z-10 w-full max-w-[460px]">
        {/* Brand */}
        <Link
          href="/"
          className="group mb-10 block text-center"
          aria-label="AURELIS storefront"
        >
          <span className="block font-serif text-[38px] tracking-[0.2em] text-[#f1e8d8] transition-opacity group-hover:opacity-75">
            AURELIS
          </span>
          <span className="mt-1 block font-mono text-[9px] tracking-[0.3em] text-[#d2bea5]">
            BEYOND ORDINARY, WITHIN REACH.
          </span>
        </Link>

        {/* Login card */}
        <section className="rounded-[28px] border border-[#e8dece] bg-[#fffdfa] p-7 shadow-[0_20px_70px_rgba(53,8,23,0.07)] sm:rounded-[32px] sm:p-10">
          <div className="mb-9">
            <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f1e8d8] text-[#470d20]">
              <LockKeyhole size={20} strokeWidth={1.5} />
            </div>

            <p className="font-mono text-[10px] tracking-[0.22em] text-[#987b66]">
              PRIVATE ACCESS
            </p>

            <h1 className="mt-3 font-serif text-[38px] leading-tight tracking-tight text-[#350817]">
              Welcome <span className="italic">back.</span>
            </h1>

            <p className="mt-3 text-sm leading-6 text-[#806f63]">
              Sign in to manage your AURELIS store.
            </p>
          </div>

          {searchParams.get("error") === "unauthorized" && (
            <p
              role="alert"
              className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-5 text-red-800"
            >
              This account is not authorized for admin access.
            </p>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label
                htmlFor="admin-email"
                className="mb-2.5 block font-mono text-[10px] tracking-[0.14em] text-[#806b5b]"
              >
                BUSINESS EMAIL
              </label>

              <input
                id="admin-email"
                type="email"
                autoComplete="username"
                autoFocus
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@aurelis.com"
                className="w-full rounded-xl border border-[#e5d9c9] bg-[#faf7f1] px-4 py-3.5 text-sm text-[#350817] outline-none transition-all placeholder:text-[#b6a99b] hover:border-[#cbb8a3] focus:border-[#64152f] focus:bg-white focus:ring-4 focus:ring-[#470d20]/[0.06]"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="mb-2.5 block font-mono text-[10px] tracking-[0.14em] text-[#806b5b]"
              >
                PASSWORD
              </label>

              <div className="relative">
                <input
                  id="admin-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-[#e5d9c9] bg-[#faf7f1] px-4 py-3.5 pr-12 text-sm text-[#350817] outline-none transition-all placeholder:text-[#b6a99b] hover:border-[#cbb8a3] focus:border-[#64152f] focus:bg-white focus:ring-4 focus:ring-[#470d20]/[0.06]"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-4 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#987b66] transition-colors hover:text-[#470d20]"
                >
                  {showPassword ? (
                    <EyeOff size={17} strokeWidth={1.7} />
                  ) : (
                    <Eye size={17} strokeWidth={1.7} />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-5 text-red-800"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="group flex w-full items-center justify-between rounded-xl bg-[#470d20] px-5 py-4 font-mono text-[10px] tracking-[0.15em] text-[#f8f4ed] shadow-[0_5px_16px_rgba(71,13,32,0.14)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#64152f] hover:shadow-[0_9px_22px_rgba(71,13,32,0.2)] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
            >
              <span>{loading ? "AUTHENTICATING..." : "SIGN IN TO ADMIN"}</span>

              {!loading && (
                <ArrowRight
                  size={17}
                  strokeWidth={1.7}
                  className="transition-transform duration-300 group-hover:translate-x-1"
                />
              )}
            </button>
          </form>

          <div className="mt-8 border-t border-[#eee5d9] pt-6 text-center">
            <p className="font-mono text-[9px] tracking-[0.16em] text-[#a18e7d]">
              <LockKeyhole
                size={11}
                className="mr-1.5 inline-block -translate-y-px"
              />
              AUTHORIZED PERSONNEL ONLY
            </p>
          </div>
        </section>

        {/* Footer */}
        <div className="mt-8 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs text-[#d2bea5] transition-colors hover:text-[#470d20]"
          >
            <ArrowRight size={13} className="rotate-180" />
            Return to storefront
          </Link>

          <p className="mt-5 font-mono text-[9px] tracking-[0.12em] text-[#b9a58a]">
            © {new Date().getFullYear()} AURELIS
          </p>
        </div>
      </div>
    </main>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#f8f4ed] text-[#470d20]">
          <p className="font-mono text-[10px] tracking-[0.2em]">
            LOADING SECURE ACCESS...
          </p>
        </main>
      }
    >
      <AdminLoginForm />
    </Suspense>
  );
}
