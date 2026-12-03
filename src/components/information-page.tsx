import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";

type InformationSection = {
  title: string;
  paragraphs?: string[];
  bullets?: string[];
};

type InformationPageProps = {
  eyebrow: string;
  title: string;
  intro: string;
  updated?: string;
  notice?: string;
  sections: InformationSection[];
};

export default function InformationPage({
  eyebrow,
  title,
  intro,
  updated = "Demo information · December 2026",
  notice,
  sections,
}: InformationPageProps) {
  return (
    <main className="min-h-[70vh] bg-[#f8f4ed] text-[#470d20]">
      <section className="relative overflow-hidden bg-[#250711] text-[#f1e8d8]">
        <div className="pointer-events-none absolute -right-24 -top-40 h-[28rem] w-[28rem] rounded-full bg-[#64152f]/35 blur-[110px]" />
        <div className="container-main relative py-20 sm:py-28 lg:py-32">
          <Link
            href="/"
            className="mb-12 inline-flex items-center gap-2 font-mono text-[9px] tracking-[0.16em] text-[#d2bea5] transition-colors hover:text-white"
          >
            <ArrowLeft size={13} /> BACK TO AURELIS
          </Link>
          <p className="mb-6 font-mono text-[10px] tracking-[0.24em] text-[#d2bea5]">
            {eyebrow.toUpperCase()}
          </p>
          <h1 className="max-w-4xl font-serif text-[clamp(3.5rem,8vw,7rem)] leading-[0.92] tracking-[-0.045em]">
            {title}
          </h1>
          <p className="mt-8 max-w-2xl text-sm leading-7 text-[#e3d9cc]/80 sm:text-base">
            {intro}
          </p>
        </div>
      </section>

      <section className="container-main py-16 sm:py-20 lg:py-24">
        <div className="grid gap-12 lg:grid-cols-[0.65fr_1.35fr] lg:gap-24">
          <aside className="lg:sticky lg:top-28 lg:self-start">
            <p className="font-mono text-[9px] tracking-[0.18em] text-[#9a8068]">
              {updated.toUpperCase()}
            </p>
            {notice ? (
              <div className="mt-7 rounded-2xl border border-[#b9a58a]/50 bg-[#f1e8d8] p-5 text-xs leading-6 text-[#6f5360]">
                {notice}
              </div>
            ) : null}
            <Link
              href="/contact"
              className="mt-8 inline-flex items-center gap-2 border-b border-[#470d20]/30 pb-2 text-xs text-[#470d20] transition-colors hover:border-[#470d20]"
            >
              Need help? Contact us <ArrowUpRight size={13} />
            </Link>
          </aside>

          <div className="divide-y divide-[#470d20]/15">
            {sections.map((section, index) => (
              <article
                key={section.title}
                className="py-8 first:pt-0 last:pb-0 sm:py-10"
              >
                <div className="flex gap-5">
                  <span className="pt-1 font-mono text-[10px] tracking-[0.12em] text-[#a58c73]">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0 flex-1">
                    <h2 className="font-serif text-2xl tracking-[-0.02em] sm:text-3xl">
                      {section.title}
                    </h2>
                    {section.paragraphs?.map((paragraph) => (
                      <p
                        key={paragraph}
                        className="mt-4 max-w-3xl text-sm leading-7 text-[#6f5960]"
                      >
                        {paragraph}
                      </p>
                    ))}
                    {section.bullets ? (
                      <ul className="mt-4 space-y-3">
                        {section.bullets.map((bullet) => (
                          <li
                            key={bullet}
                            className="flex gap-3 text-sm leading-7 text-[#6f5960]"
                          >
                            <span className="mt-[11px] h-1 w-1 shrink-0 rounded-full bg-[#9a8068]" />
                            <span>{bullet}</span>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
