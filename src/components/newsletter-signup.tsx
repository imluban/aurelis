"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight, CheckCircle2, LoaderCircle } from "lucide-react";

type FormStatus = "idle" | "loading" | "success" | "error";

export default function NewsletterSignup() {
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<FormStatus>("idle");
  const [message, setMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!consent || status === "loading") return;

    setStatus("loading");
    setMessage("");

    try {
      const formData = new FormData(event.currentTarget);

      const response = await fetch("/api/newsletter", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          website: formData.get("website"),
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Something went wrong. Please try again.",
        );
      }

      setStatus("success");
      setMessage(result.message);
      setEmail("");
      setConsent(false);
    } catch (error) {
      setStatus("error");
      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again.",
      );
    }
  }

  return (
    <section className="relative isolate overflow-hidden bg-[#f1e8d8] px-5 py-24 text-center sm:px-8 sm:py-32 lg:py-36">
      {/* Cream background image */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-20 bg-cover bg-center bg-no-repeat"
        style={{
          backgroundImage: "url('/images/brand/closing-brand-bg.webp')",
        }}
      />

      {/* Soft cream overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[#f1e8d8]/65"
      />

      <div className="relative z-10 mx-auto max-w-[680px]">
        <p className="font-mono text-[9px] tracking-[0.2em] text-[#79534f]">
          A NOTE FROM AURELIS
        </p>

        <h2 className="mt-6 font-serif text-5xl leading-[1.04] tracking-[-0.05em] text-[#470d20] sm:text-6xl lg:text-7xl">
          Stay a little
          <span className="block italic text-[#79534f]">closer.</span>
        </h2>

        <p className="mx-auto mt-7 max-w-[440px] text-sm leading-7 text-[#62534d]">
          Discover new arrivals, thoughtful finds, and occasional notes from our
          world. A little inspiration, delivered.
        </p>

        <form
          onSubmit={handleSubmit}
          className="mx-auto mt-10 max-w-[580px] text-left"
        >
          {/* Honeypot field */}
          <div
            aria-hidden="true"
            className="absolute -left-[9999px] h-px w-px overflow-hidden"
          >
            <label htmlFor="newsletter-website">Leave this field empty</label>
            <input
              id="newsletter-website"
              name="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
            />
          </div>

          <label htmlFor="newsletter-email" className="sr-only">
            Your email address
          </label>

          {/* Email input and subscribe button */}
          <div className="flex flex-col items-stretch justify-center gap-3 sm:flex-row">
            <input
              id="newsletter-email"
              type="email"
              name="email"
              autoComplete="email"
              placeholder="Your email address"
              required
              maxLength={254}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              disabled={status === "loading" || status === "success"}
              className="min-h-[50px] min-w-0 flex-1 rounded-full border border-[#470d20]/25 bg-[#f8f4ed]/80 px-7 py-3.5 font-mono text-[9px] tracking-[0.13em] text-[#470d20] outline-none transition-all duration-300 placeholder:text-[#79534f]/65 focus:border-[#470d20] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#470d20] disabled:opacity-60"
            />

            <button
              type="submit"
              disabled={
                status === "loading" || status === "success" || !consent
              }
              className="group inline-flex min-h-[50px] shrink-0 items-center justify-center gap-4 rounded-full bg-[#470d20] px-7 py-3.5 font-mono text-[9px] font-medium tracking-[0.13em] uppercase text-[#f8f4ed] shadow-sm transition-all duration-300 hover:bg-[#64152f] hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#470d20] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {status === "loading" ? (
                <>
                  SUBSCRIBING
                  <LoaderCircle size={15} className="animate-spin" />
                </>
              ) : status === "success" ? (
                <>
                  SUBSCRIBED
                  <CheckCircle2 size={15} />
                </>
              ) : (
                <>
                  SUBSCRIBE
                  <ArrowRight
                    size={15}
                    className="transition-transform group-hover:translate-x-1"
                  />
                </>
              )}
            </button>
          </div>

          {/* Consent */}
          <label className="mt-5 flex cursor-pointer items-start gap-3 px-2 text-left">
            <input
              type="checkbox"
              checked={consent}
              onChange={(event) => setConsent(event.target.checked)}
              disabled={status === "loading" || status === "success"}
              className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-[#470d20]"
            />

            <span className="text-[11px] leading-5 text-[#62534d]">
              I agree to receive occasional emails from AURELIS. I can
              unsubscribe at any time.
            </span>
          </label>

          {message && (
            <p
              role="status"
              aria-live="polite"
              className={`mt-5 text-center text-xs ${
                status === "success" ? "text-[#470d20]" : "text-red-800"
              }`}
            >
              {message}
            </p>
          )}
        </form>
      </div>
    </section>
  );
}
