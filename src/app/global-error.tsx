"use client";

import { useEffect } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("AURELIS root application error:", error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          background: "#f8f4ed",
          color: "#470d20",
          fontFamily: "Arial, sans-serif",
        }}
      >
        <main
          style={{
            boxSizing: "border-box",
            display: "flex",
            minHeight: "100vh",
            alignItems: "center",
            justifyContent: "center",
            padding: "120px 24px 64px",
            textAlign: "center",
          }}
        >
          <div style={{ width: "100%", maxWidth: "620px" }}>
            <div
              style={{
                display: "inline-flex",
                width: "64px",
                height: "64px",
                alignItems: "center",
                justifyContent: "center",
                border: "1px solid rgba(71, 13, 32, 0.15)",
                borderRadius: "50%",
                background: "#f1e8d8",
              }}
            >
              <AlertCircle size={27} strokeWidth={1.4} />
            </div>

            <p
              style={{
                marginTop: "32px",
                fontSize: "10px",
                letterSpacing: "0.25em",
                color: "#79534f",
              }}
            >
              AURELIS / SYSTEM INTERRUPTION
            </p>

            <h1
              style={{
                marginTop: "28px",
                fontFamily: "Georgia, serif",
                fontSize: "clamp(36px, 7vw, 54px)",
                fontWeight: 400,
                lineHeight: 1.1,
              }}
            >
              We&apos;ll find our way{" "}
              <span style={{ fontStyle: "italic", color: "#79534f" }}>
                back.
              </span>
            </h1>

            <p
              style={{
                maxWidth: "430px",
                margin: "20px auto 0",
                color: "#62534d",
                fontSize: "14px",
                lineHeight: 1.9,
              }}
            >
              An unexpected system error interrupted this page. Please try
              again. We appreciate your patience.
            </p>

            {error.digest && (
              <p
                style={{
                  marginTop: "20px",
                  color: "#79534f",
                  fontSize: "10px",
                  letterSpacing: "0.12em",
                }}
              >
                REFERENCE: {error.digest}
              </p>
            )}

            <button
              type="button"
              onClick={() => reset()}
              style={{
                display: "inline-flex",
                minHeight: "48px",
                alignItems: "center",
                justifyContent: "center",
                gap: "12px",
                marginTop: "32px",
                padding: "0 28px",
                border: 0,
                borderRadius: "999px",
                background: "#470d20",
                color: "#f8f4ed",
                fontSize: "10px",
                fontWeight: 600,
                letterSpacing: "0.14em",
                cursor: "pointer",
              }}
            >
              <RefreshCw size={14} />
              TRY AGAIN
            </button>

            <p
              style={{
                marginTop: "48px",
                fontFamily: "Georgia, serif",
                fontSize: "18px",
                fontStyle: "italic",
                color: "#8b705e",
              }}
            >
              Beyond Ordinary, Within Reach.
            </p>
          </div>
        </main>
      </body>
    </html>
  );
}
