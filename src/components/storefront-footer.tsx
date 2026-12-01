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
      { label: "Delivery information", href: "/shipping" },
      { label: "Returns & refunds", href: "/returns" },
    ],
  },
  {
    title: "Information",
    links: [
      { label: "Privacy policy", href: "/privacy" },
      { label: "Terms & conditions", href: "/terms" },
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

      <div className="container-main relative py-16 sm:py-20 lg:py-24">
        <div className="grid gap-14 border-b border-white/15 pb-14 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
          {/* Brand */}
          <div>
            <Link
              href="/"
              aria-label="AURELIS home"
              className="inline-flex transition-opacity duration-300 hover:opacity-75"
            >
              <Image
                src="/aurelis-logo-cream.png"
                alt="AURELIS"
                width={240}
                height={80}
                className="h-auto w-[170px] -translate-x-[2px] object-contain object-left"
                priority={false}
              />
            </Link>

            <p className="mt-4 font-mono text-[9px] tracking-[0.2em] text-[#d2bea5]">
              BEYOND ORDINARY, WITHIN REACH.
            </p>

            <p className="relative top-[20px] mt-7 min-h-[84px] max-w-xs text-sm leading-[22px] text-[#c9b9aa]">
              A world of considered choices. Discover pieces that bring
              character to your style, your space, and your everyday.
            </p>

            <a
              href="mailto:aurelis.main@gmail.com"
              aria-label="Email AURELIS"
              className="mt-7 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 transition-all duration-300 hover:border-[#d2bea5] hover:bg-[#d2bea5] hover:text-[#250711]"
            >
              <Mail size={16} strokeWidth={1.5} />
            </a>
          </div>

          {/* Navigation groups */}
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

        {/* Bottom bar */}
        <div className="flex flex-col justify-between gap-7 pt-8 sm:flex-row sm:items-center">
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
              <span className={footerMetaClass}>MADE BY</span>

              <a
                href="https://instagram.com/laxonhq"
                aria-label="LAXON"
                className="relative ml-3 inline-flex translate-x-[-6.5px] -translate-y-[0.3px] items-center transition-opacity duration-300 hover:opacity-70"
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
    </footer>
  );
}
