import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Mail } from "lucide-react";

const footerGroups = [
  {
    title: "Explore",
    links: [
      { label: "Shop all", href: "/shop" },
      { label: "Collections", href: "/collections" },
      { label: "Our story", href: "/about" },
    ],
  },
  {
    title: "Assistance",
    links: [
      { label: "Contact us", href: "/contact" },
      { label: "Track an order", href: "/track-order" },
      { label: "Write a review", href: "/review" },
      { label: "Delivery information", href: "/shipping" },
      { label: "Returns & refunds", href: "/returns" },
    ],
  },
];

const footerMetaClass =
  "font-mono text-[9px] leading-none tracking-[0.12em] !text-[#f1e8d8]";

export default function StorefrontFooter() {
  return (
    <footer className="relative overflow-hidden bg-[#250711] text-[#f1e8d8]">
      <div className="pointer-events-none absolute -top-40 right-0 h-96 w-96 rounded-full bg-[#64152f]/20 blur-[100px]" />
      <div className="pointer-events-none absolute -bottom-48 left-[-8rem] h-96 w-96 rounded-full bg-[#64152f]/10 blur-[100px]" />

      <div className="container-main relative pb-6 pt-16 sm:pb-8 sm:pt-16 lg:pb-10 lg:pt-20">
        <div className="grid gap-14 pb-6 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr]">
          {/* Brand */}
          <div>
            <Link
              href="/"
              aria-label="AURELIS home"
              className="relative left-[-4.5px] inline-flex transition-opacity duration-300 hover:opacity-75"
            >
              <Image
                src="/aurelis-logo-cream.png"
                alt="AURELIS"
                width={240}
                height={80}
                priority
                className="h-auto w-[170px] object-contain object-left"
              />
            </Link>

            <p className="mt-4 font-mono text-[9px] tracking-[0.2em] text-[#d2bea5]">
              BEYOND ORDINARY, WITHIN REACH.
            </p>

            <p className="relative top-[20px] mt-7 min-h-[84px] max-w-xs text-sm leading-[22px] text-[#c9b9aa]">
              A world of considered choices. Discover pieces that bring
              character to your style, your space, and your everyday.
            </p>

            <div className="mt-7 flex items-center gap-4">
              <a
                href="https://instagram.com/aurelis_bd"
                aria-label="Instagram"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 transition-all duration-300 hover:border-[#d2bea5] hover:bg-[#d2bea5] hover:text-[#250711]"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect width="20" height="20" x="2" y="2" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="18" cy="6" r="0.5" fill="currentColor" />
                </svg>
              </a>

              <a
                href="https://www.facebook.com/profile.php?id=61596671577251"
                aria-label="Facebook"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 transition-all duration-300 hover:border-[#d2bea5] hover:bg-[#d2bea5] hover:text-[#250711]"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path d="M13.5 21v-8h2.7l.4-3h-3.1V8.1c0-.9.3-1.5 1.6-1.5h1.7V3.9c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3V10H7.3v3h2.8v8h3.4Z" />
                </svg>
              </a>

              <a
                href="mailto:aurelis.main@gmail.com"
                aria-label="Email AURELIS"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 transition-all duration-300 hover:border-[#d2bea5] hover:bg-[#d2bea5] hover:text-[#250711]"
              >
                <Mail size={16} strokeWidth={1.5} />
              </a>
            </div>
          </div>

          {/* Navigation groups + mobile vertical wordmark */}
          <div className="grid grid-cols-[minmax(0,1fr)_110px] gap-2 sm:contents">
            <div className="flex flex-col gap-14 sm:contents">
              {footerGroups.map((group) => (
                <div key={group.title}>
                  <h3 className="mb-6 font-mono text-[10px] uppercase tracking-[0.17em] text-[#d2bea5]">
                    {group.title}
                  </h3>

                  <div className="flex flex-col items-start gap-4">
                    {group.links.map((link) => (
                      <Link
                        key={link.href}
                        href={link.href}
                        className="group flex items-center gap-2 text-sm text-[#e3d9cc]/80 transition-colors duration-300 hover:text-white"
                      >
                        {link.label}
                        <ArrowUpRight
                          size={12}
                          className="opacity-0 transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:opacity-100"
                        />
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Mobile vertical AURELIS wordmark */}
            <div className="relative -mr-20 -mt-12 min-h-[400px] overflow-visible sm:hidden">
              <Image
                src="/aurelis-big-logo.png"
                alt=""
                aria-hidden="true"
                width={1600}
                height={500}
                priority
                className="absolute left-1/2 top-[45%] !h-auto !w-[570px] !max-w-none -translate-x-1/2 -translate-y-1/2 rotate-[270deg] object-contain opacity-[0.35]"
              />

              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-0 w-25 bg-gradient-to-l from-[#250711] to-transparent"
              />
            </div>
          </div>
        </div>

        {/* Desktop oversized AURELIS wordmark */}
        <div className="relative mx-auto -mt-12 hidden w-full max-w-[1500px] aspect-[5.3/1] sm:block">
          <Image
            src="/aurelis-big-logo.png"
            alt=""
            aria-hidden="true"
            width={1600}
            height={500}
            priority
            className="absolute inset-0 h-full w-full scale-[1.05] -translate-y-5 object-contain object-center opacity-[0.30]"
            style={{
              maskImage:
                "linear-gradient(to bottom, black 0%, black 55%, rgba(0,0,0,0.7) 72%, transparent 100%)",
              WebkitMaskImage:
                "linear-gradient(to bottom, black 0%, black 55%, rgba(0,0,0,0.7) 72%, transparent 100%)",
            }}
          />
        </div>

        {/* Bottom bar */}
        <div className="relative z-10 mt-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-x-4 -top-5 -bottom-3 bg-[#250711]/30 backdrop-blur-xl [mask-image:linear-gradient(to_right,transparent_0%,black_2%,black_98%,transparent_100%),linear-gradient(to_bottom,transparent_0%,black_20%,black_65%,transparent_100%)] [mask-composite:intersect]"
          />

          <div className="relative z-10 border-t border-white/15 pt-8">
            <div className="flex flex-col justify-between gap-7 sm:flex-row sm:items-center">
              <p className="font-mono text-[9px] tracking-[0.12em] text-[#b9a58a]">
                © 2026 AURELIS. ALL RIGHTS RESERVED.
              </p>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
                <Link
                  href="/privacy"
                  className={`${footerMetaClass} transition-colors hover:!text-white`}
                >
                  PRIVACY
                </Link>

                <Link
                  href="/terms"
                  className={`${footerMetaClass} transition-colors hover:!text-white`}
                >
                  TERMS
                </Link>

                <div className="flex items-center">
                  <span className={footerMetaClass}>BUILT BY</span>

                  <a
                    href="https://instagram.com/laxonco"
                    aria-label="LAXON"
                    className="relative ml-3 inline-flex translate-x-[-6.5px] -translate-y-[0.6px] items-center transition-opacity duration-300 hover:opacity-70"
                  >
                    <Image
                      src="/laxon-logo.png"
                      alt="LAXON"
                      width={110}
                      height={40}
                      className="h-auto w-[42.7px] object-contain"
                    />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
