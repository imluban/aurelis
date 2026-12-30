// src/app/admin/codes/page.tsx

"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Copy,
  Gift,
  LoaderCircle,
  Plus,
  RefreshCw,
  TicketPercent,
  ToggleLeft,
  ToggleRight,
} from "lucide-react";

type StorefrontCode = {
  id: string;
  code: string;
  code_type: "promo" | "gift";
  discount_type: "percent" | "fixed";
  discount_value: number | string;
  balance_paisa: number | string;
  customer_email: string | null;
  minimum_subtotal_paisa: number | string;
  starts_at: string | null;
  expires_at: string | null;
  max_redemptions: number | null;
  redemption_count: number;
  is_active: boolean;
  created_at: string;
};

type CodeType = "promo" | "gift";

const initialForm = {
  code: "",
  code_type: "promo" as CodeType,
  discount_type: "percent" as "percent" | "fixed",
  discount_value: "",
  balance_taka: "",
  customer_email: "",
  minimum_subtotal_taka: "",
  starts_at: "",
  expires_at: "",
  max_redemptions: "",
};

function moneyFromPaisa(value: number | string) {
  const amount = Number(value || 0) / 100;

  return `৳${amount.toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDate(value: string | null) {
  if (!value) return "No expiry";

  return new Date(value).toLocaleDateString("en-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getCodeStatus(code: StorefrontCode) {
  if (!code.is_active) return "Inactive";

  const now = Date.now();

  if (code.starts_at && new Date(code.starts_at).getTime() > now) {
    return "Scheduled";
  }

  if (code.expires_at && new Date(code.expires_at).getTime() <= now) {
    return "Expired";
  }

  if (
    code.max_redemptions !== null &&
    code.redemption_count >= code.max_redemptions
  ) {
    return "Limit reached";
  }

  return "Active";
}

function getCodeValue(code: StorefrontCode) {
  if (code.code_type === "gift") {
    return moneyFromPaisa(code.balance_paisa);
  }

  if (code.discount_type === "percent") {
    return `${Number(code.discount_value)}% off`;
  }

  return `${moneyFromPaisa(code.discount_value)} off`;
}

export default function AdminCodesPage() {
  const [codes, setCodes] = useState<StorefrontCode[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [copiedCode, setCopiedCode] = useState("");
  const [form, setForm] = useState(initialForm);

  const loadCodes = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/admin/codes", {
        method: "GET",
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Could not load codes.");
      }

      setCodes(result.codes ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load codes.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    queueMicrotask(() => {
      if (!cancelled) {
        void loadCodes();
      }
    });

    return () => {
      cancelled = true;
    };
  }, [loadCodes]);

  function updateForm(field: keyof typeof initialForm, value: string) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  async function handleCreateCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setSaving(true);
    setError("");
    setSuccess("");

    const payload = {
      code: form.code,
      code_type: form.code_type,
      discount_type: form.discount_type,
      discount_value: form.discount_value,
      balance_taka: form.balance_taka,
      customer_email: form.customer_email,
      minimum_subtotal_paisa: Math.round(
        Number(form.minimum_subtotal_taka || 0) * 100,
      ),
      starts_at: form.starts_at ? new Date(form.starts_at).toISOString() : null,
      expires_at: form.expires_at
        ? new Date(form.expires_at).toISOString()
        : null,
      max_redemptions: form.max_redemptions || null,
    };

    try {
      const response = await fetch("/api/admin/codes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Could not create this code.");
      }

      setForm(initialForm);
      setShowForm(false);
      setSuccess(`${result.code.code} has been created.`);
      await loadCodes();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not create this code.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleCode(code: StorefrontCode) {
    setUpdatingId(code.id);
    setError("");
    setSuccess("");

    try {
      const response = await fetch("/api/admin/codes", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: code.id,
          is_active: !code.is_active,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Could not update this code.");
      }

      setCodes((current) =>
        current.map((item) => (item.id === code.id ? result.code : item)),
      );

      setSuccess(
        `${code.code} is now ${!code.is_active ? "active" : "inactive"}.`,
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not update this code.",
      );
    } finally {
      setUpdatingId(null);
    }
  }

  async function copyCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);

      window.setTimeout(() => {
        setCopiedCode((current) => (current === code ? "" : current));
      }, 1800);
    } catch {
      setError("Could not copy the code to your clipboard.");
    }
  }

  const activeCount = codes.filter(
    (code) => getCodeStatus(code) === "Active",
  ).length;

  const promoCount = codes.filter((code) => code.code_type === "promo").length;

  const giftCount = codes.filter((code) => code.code_type === "gift").length;

  return (
    <main className="min-h-screen bg-[#f8f4ed] text-[#350817]">
      <header className="border-b border-[#470d20]/10 bg-[#350817] text-[#f1e8d8]">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between px-6 py-5 lg:px-10">
          <Link href="/admin" className="font-serif text-3xl tracking-[0.15em]">
            AURELIS
          </Link>

          <Link
            href="/admin"
            className="flex items-center gap-2 rounded-xl border border-[#b9a58a]/30 px-4 py-2.5 font-mono text-[10px] tracking-wider text-[#f1e8d8] transition-colors hover:bg-[#64152f]"
          >
            <ArrowLeft size={14} />
            DASHBOARD
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-[1440px] px-6 py-12 lg:px-10 lg:py-16">
        <div className="mb-10">
          <p className="font-mono text-[10px] tracking-[0.25em] text-[#9b806b]">
            AURELIS / STORE MANAGEMENT
          </p>

          <div className="mt-4 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <h1 className="font-serif text-5xl sm:text-6xl">
                Codes & rewards<span className="italic">.</span>
              </h1>

              <p className="mt-3 max-w-xl text-sm leading-6 text-[#350817]/65">
                Manage promotional discounts and gift balances for your
                customers.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setShowForm((current) => !current);
                setError("");
                setSuccess("");
              }}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#470d20] px-6 py-3.5 font-mono text-[10px] tracking-[0.15em] text-[#f1e8d8] transition-colors hover:bg-[#64152f]"
            >
              <Plus size={15} />
              {showForm ? "CLOSE FORM" : "CREATE A CODE"}
            </button>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-red-900/15 bg-red-50 px-5 py-4 text-sm text-red-900"
          >
            {error}
          </div>
        )}

        {success && (
          <div
            role="status"
            className="mb-6 rounded-xl border border-[#470d20]/15 bg-white/70 px-5 py-4 text-sm text-[#470d20]"
          >
            {success}
          </div>
        )}

        <section className="mb-10 grid gap-4 sm:grid-cols-3">
          {[
            {
              label: "Total codes",
              value: codes.length,
              icon: TicketPercent,
            },
            {
              label: "Active codes",
              value: activeCount,
              icon: Check,
            },
            {
              label: "Promo / gift",
              value: `${promoCount} / ${giftCount}`,
              icon: Gift,
            },
          ].map((stat) => {
            const Icon = stat.icon;

            return (
              <div
                key={stat.label}
                className="rounded-2xl border border-[#470d20]/10 bg-white/65 p-6 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <p className="font-mono text-[10px] tracking-[0.15em] text-[#9b806b]">
                    {stat.label.toUpperCase()}
                  </p>

                  <Icon
                    size={18}
                    strokeWidth={1.4}
                    className="text-[#470d20]"
                  />
                </div>

                <p className="mt-5 font-serif text-4xl">{stat.value}</p>
              </div>
            );
          })}
        </section>

        {showForm && (
          <section className="mb-10 rounded-2xl border border-[#470d20]/15 bg-white/75 p-6 shadow-sm sm:p-8">
            <div className="mb-7">
              <p className="font-mono text-[10px] tracking-[0.2em] text-[#9b806b]">
                NEW STOREFRONT CODE
              </p>

              <h2 className="mt-2 font-serif text-3xl">Create a code</h2>
            </div>

            <form onSubmit={handleCreateCode} className="space-y-7">
              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label
                    htmlFor="code"
                    className="mb-2 block font-mono text-[10px] tracking-wider text-[#350817]/65"
                  >
                    CODE
                  </label>

                  <input
                    id="code"
                    type="text"
                    required
                    minLength={3}
                    maxLength={40}
                    value={form.code}
                    onChange={(event) =>
                      updateForm("code", event.target.value.toUpperCase())
                    }
                    placeholder="E.G. WELCOME15"
                    className="w-full rounded-xl border border-[#470d20]/15 bg-[#f8f4ed] px-4 py-3.5 font-mono text-sm uppercase tracking-wider text-[#350817] outline-none transition focus:border-[#64152f]"
                  />

                  <p className="mt-2 text-xs text-[#350817]/50">
                    Letters, numbers, hyphens and underscores.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="code_type"
                    className="mb-2 block font-mono text-[10px] tracking-wider text-[#350817]/65"
                  >
                    CODE TYPE
                  </label>

                  <select
                    id="code_type"
                    value={form.code_type}
                    onChange={(event) => {
                      updateForm("code_type", event.target.value as CodeType);
                    }}
                    className="w-full rounded-xl border border-[#470d20]/15 bg-[#f8f4ed] px-4 py-3.5 text-sm text-[#350817] outline-none transition focus:border-[#64152f]"
                  >
                    <option value="promo">Promotional discount</option>
                    <option value="gift">Gift code</option>
                  </select>
                </div>
              </div>

              {form.code_type === "promo" ? (
                <div className="grid gap-5 md:grid-cols-2">
                  <div>
                    <label
                      htmlFor="discount_type"
                      className="mb-2 block font-mono text-[10px] tracking-wider text-[#350817]/65"
                    >
                      DISCOUNT TYPE
                    </label>

                    <select
                      id="discount_type"
                      value={form.discount_type}
                      onChange={(event) =>
                        updateForm(
                          "discount_type",
                          event.target.value as "percent" | "fixed",
                        )
                      }
                      className="w-full rounded-xl border border-[#470d20]/15 bg-[#f8f4ed] px-4 py-3.5 text-sm text-[#350817] outline-none transition focus:border-[#64152f]"
                    >
                      <option value="percent">Percentage discount</option>
                      <option value="fixed">Fixed amount discount</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="discount_value"
                      className="mb-2 block font-mono text-[10px] tracking-wider text-[#350817]/65"
                    >
                      {form.discount_type === "percent"
                        ? "DISCOUNT PERCENTAGE"
                        : "DISCOUNT AMOUNT (BDT)"}
                    </label>

                    <input
                      id="discount_value"
                      type="number"
                      required
                      min={form.discount_type === "percent" ? "1" : "0.01"}
                      max={form.discount_type === "percent" ? "100" : undefined}
                      step={form.discount_type === "percent" ? "1" : "0.01"}
                      value={form.discount_value}
                      onChange={(event) =>
                        updateForm("discount_value", event.target.value)
                      }
                      placeholder={
                        form.discount_type === "percent" ? "15" : "200"
                      }
                      className="w-full rounded-xl border border-[#470d20]/15 bg-[#f8f4ed] px-4 py-3.5 text-sm text-[#350817] outline-none transition focus:border-[#64152f]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="minimum_subtotal_taka"
                      className="mb-2 block font-mono text-[10px] tracking-wider text-[#350817]/65"
                    >
                      MINIMUM SUBTOTAL (BDT)
                    </label>

                    <input
                      id="minimum_subtotal_taka"
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.minimum_subtotal_taka}
                      onChange={(event) =>
                        updateForm("minimum_subtotal_taka", event.target.value)
                      }
                      placeholder="No minimum"
                      className="w-full rounded-xl border border-[#470d20]/15 bg-[#f8f4ed] px-4 py-3.5 text-sm text-[#350817] outline-none transition focus:border-[#64152f]"
                    />
                  </div>
                </div>
              ) : (
                <div className="max-w-md">
                  <label
                    htmlFor="balance_taka"
                    className="mb-2 block font-mono text-[10px] tracking-wider text-[#350817]/65"
                  >
                    GIFT BALANCE (BDT)
                  </label>

                  <input
                    id="balance_taka"
                    type="number"
                    required
                    min="0.01"
                    step="0.01"
                    value={form.balance_taka}
                    onChange={(event) =>
                      updateForm("balance_taka", event.target.value)
                    }
                    placeholder="1000"
                    className="w-full rounded-xl border border-[#470d20]/15 bg-[#f8f4ed] px-4 py-3.5 text-sm text-[#350817] outline-none transition focus:border-[#64152f]"
                  />

                  <p className="mt-2 text-xs leading-5 text-[#350817]/50">
                    Gift codes retain any unused balance after an order.
                  </p>
                </div>
              )}

              <div className="border-t border-[#470d20]/10 pt-6">
                <p className="mb-5 font-mono text-[10px] tracking-[0.2em] text-[#9b806b]">
                  ELIGIBILITY & AVAILABILITY
                </p>

                <div className="grid gap-5 md:grid-cols-2">
                  <div>
                    <label
                      htmlFor="customer_email"
                      className="mb-2 block font-mono text-[10px] tracking-wider text-[#350817]/65"
                    >
                      CUSTOMER EMAIL (OPTIONAL)
                    </label>

                    <input
                      id="customer_email"
                      type="email"
                      value={form.customer_email}
                      onChange={(event) =>
                        updateForm("customer_email", event.target.value)
                      }
                      placeholder="customer@example.com"
                      className="w-full rounded-xl border border-[#470d20]/15 bg-[#f8f4ed] px-4 py-3.5 text-sm text-[#350817] outline-none transition focus:border-[#64152f]"
                    />

                    <p className="mt-2 text-xs text-[#350817]/50">
                      Restrict this code to one customer email.
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="max_redemptions"
                      className="mb-2 block font-mono text-[10px] tracking-wider text-[#350817]/65"
                    >
                      MAXIMUM REDEMPTIONS
                    </label>

                    <input
                      id="max_redemptions"
                      type="number"
                      min="1"
                      step="1"
                      value={form.max_redemptions}
                      onChange={(event) =>
                        updateForm("max_redemptions", event.target.value)
                      }
                      placeholder="Unlimited"
                      className="w-full rounded-xl border border-[#470d20]/15 bg-[#f8f4ed] px-4 py-3.5 text-sm text-[#350817] outline-none transition focus:border-[#64152f]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="starts_at"
                      className="mb-2 block font-mono text-[10px] tracking-wider text-[#350817]/65"
                    >
                      STARTS AT (OPTIONAL)
                    </label>

                    <input
                      id="starts_at"
                      type="datetime-local"
                      value={form.starts_at}
                      onChange={(event) =>
                        updateForm("starts_at", event.target.value)
                      }
                      className="w-full rounded-xl border border-[#470d20]/15 bg-[#f8f4ed] px-4 py-3.5 text-sm text-[#350817] outline-none transition focus:border-[#64152f]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="expires_at"
                      className="mb-2 block font-mono text-[10px] tracking-wider text-[#350817]/65"
                    >
                      EXPIRES AT (OPTIONAL)
                    </label>

                    <input
                      id="expires_at"
                      type="datetime-local"
                      value={form.expires_at}
                      onChange={(event) =>
                        updateForm("expires_at", event.target.value)
                      }
                      className="w-full rounded-xl border border-[#470d20]/15 bg-[#f8f4ed] px-4 py-3.5 text-sm text-[#350817] outline-none transition focus:border-[#64152f]"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-[#470d20]/10 pt-6 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setForm(initialForm);
                  }}
                  disabled={saving}
                  className="rounded-xl border border-[#470d20]/20 px-6 py-3.5 font-mono text-[10px] tracking-wider text-[#470d20] transition-colors hover:bg-[#f1e8d8] disabled:opacity-50"
                >
                  CANCEL
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#470d20] px-7 py-3.5 font-mono text-[10px] tracking-[0.15em] text-[#f1e8d8] transition-colors hover:bg-[#64152f] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? (
                    <>
                      <LoaderCircle size={14} className="animate-spin" />
                      CREATING...
                    </>
                  ) : (
                    <>
                      <Plus size={14} />
                      CREATE CODE
                    </>
                  )}
                </button>
              </div>
            </form>
          </section>
        )}

        <section>
          <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="font-mono text-[10px] tracking-[0.2em] text-[#9b806b]">
                YOUR STORE
              </p>

              <h2 className="mt-2 font-serif text-3xl">All codes</h2>
            </div>

            <button
              type="button"
              onClick={loadCodes}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-[#470d20]/15 px-4 py-2.5 font-mono text-[10px] tracking-wider text-[#470d20] transition-colors hover:bg-white disabled:opacity-50 sm:self-auto"
            >
              <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
              REFRESH
            </button>
          </div>

          {loading ? (
            <div className="flex min-h-52 items-center justify-center rounded-2xl border border-[#470d20]/10 bg-white/60">
              <div className="flex items-center gap-3 text-sm text-[#350817]/60">
                <LoaderCircle size={18} className="animate-spin" />
                Loading codes...
              </div>
            </div>
          ) : codes.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#470d20]/20 bg-white/45 px-6 py-16 text-center">
              <TicketPercent
                size={30}
                strokeWidth={1.2}
                className="mx-auto text-[#9b806b]"
              />

              <h3 className="mt-5 font-serif text-2xl">No codes yet</h3>

              <p className="mt-2 text-sm text-[#350817]/60">
                Create your first promotional or gift code to get started.
              </p>

              <button
                type="button"
                onClick={() => setShowForm(true)}
                className="mt-6 rounded-xl bg-[#470d20] px-6 py-3 font-mono text-[10px] tracking-wider text-[#f1e8d8] transition-colors hover:bg-[#64152f]"
              >
                CREATE YOUR FIRST CODE
              </button>
            </div>
          ) : (
            <div className="grid gap-4">
              {codes.map((code) => {
                const status = getCodeStatus(code);
                const isGift = code.code_type === "gift";
                const isUpdating = updatingId === code.id;

                return (
                  <article
                    key={code.id}
                    className="rounded-2xl border border-[#470d20]/10 bg-white/70 p-5 shadow-sm transition-colors hover:border-[#470d20]/20 sm:p-6"
                  >
                    <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-[#470d20]/[0.07] px-3 py-1.5 font-mono text-[9px] tracking-wider text-[#470d20]">
                            {isGift ? "GIFT CODE" : "PROMO CODE"}
                          </span>

                          <span
                            className={`rounded-full px-3 py-1.5 font-mono text-[9px] tracking-wider ${
                              status === "Active"
                                ? "bg-[#e7eee6] text-[#315b3c]"
                                : status === "Scheduled"
                                  ? "bg-[#eee9dc] text-[#80652e]"
                                  : "bg-[#eee8e7] text-[#80504b]"
                            }`}
                          >
                            {status.toUpperCase()}
                          </span>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center gap-3">
                          <h3 className="break-all font-mono text-xl font-semibold tracking-wider text-[#350817]">
                            {code.code}
                          </h3>

                          <button
                            type="button"
                            onClick={() => copyCode(code.code)}
                            aria-label={`Copy ${code.code}`}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#470d20]/10 px-2.5 py-2 text-[10px] text-[#470d20] transition-colors hover:bg-[#f1e8d8]"
                          >
                            {copiedCode === code.code ? (
                              <>
                                <Check size={12} />
                                COPIED
                              </>
                            ) : (
                              <>
                                <Copy size={12} />
                                COPY
                              </>
                            )}
                          </button>
                        </div>

                        <p className="mt-2 font-serif text-2xl text-[#64152f]">
                          {getCodeValue(code)}
                        </p>

                        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-xs text-[#350817]/60">
                          <span>
                            Used:{" "}
                            <strong className="font-medium text-[#350817]">
                              {code.redemption_count}
                              {code.max_redemptions !== null
                                ? ` / ${code.max_redemptions}`
                                : ""}
                            </strong>
                          </span>

                          {!isGift &&
                            Number(code.minimum_subtotal_paisa) > 0 && (
                              <span>
                                Minimum order:{" "}
                                <strong className="font-medium text-[#350817]">
                                  {moneyFromPaisa(code.minimum_subtotal_paisa)}
                                </strong>
                              </span>
                            )}

                          <span>
                            Expires:{" "}
                            <strong className="font-medium text-[#350817]">
                              {formatDate(code.expires_at)}
                            </strong>
                          </span>
                        </div>

                        {code.customer_email && (
                          <p className="mt-2 break-all text-xs text-[#350817]/55">
                            Restricted to {code.customer_email}
                          </p>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center justify-between gap-5 border-t border-[#470d20]/10 pt-4 lg:flex-col lg:items-end lg:border-t-0 lg:pt-0">
                        <div className="text-left lg:text-right">
                          <p className="font-mono text-[9px] tracking-wider text-[#9b806b]">
                            {isGift ? "REMAINING BALANCE" : "CODE CREATED"}
                          </p>

                          <p className="mt-1 text-sm font-medium text-[#350817]">
                            {isGift
                              ? moneyFromPaisa(code.balance_paisa)
                              : formatDate(code.created_at)}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleCode(code)}
                          disabled={isUpdating}
                          className="inline-flex items-center gap-2 rounded-xl border border-[#470d20]/15 px-4 py-2.5 font-mono text-[9px] tracking-wider text-[#470d20] transition-colors hover:bg-[#f1e8d8] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {isUpdating ? (
                            <LoaderCircle size={15} className="animate-spin" />
                          ) : code.is_active ? (
                            <ToggleRight size={17} />
                          ) : (
                            <ToggleLeft size={17} />
                          )}

                          {code.is_active ? "DEACTIVATE" : "ACTIVATE"}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <footer className="mt-16 border-t border-[#470d20]/10 pt-6">
          <p className="font-mono text-[9px] tracking-[0.15em] text-[#350817]/50">
            AURELIS ADMINISTRATION · CODES & REWARDS
          </p>
        </footer>
      </div>
    </main>
  );
}
