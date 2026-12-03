import type { Metadata } from "next";
import Link from "next/link";
import { Mail, ArrowUpRight } from "lucide-react";
import InformationPage from "@/components/information-page";

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Get in touch with the AURELIS team for help with products, delivery, or orders.",
};

export default function ContactPage() {
  return (
    <>
      <InformationPage
        eyebrow="We're here to help"
        title="A conversation starts here."
        intro="Questions about a product, an order, or the AURELIS experience? Reach out and our team will point you in the right direction."
        notice="Contact details shown here are the current demo contact channel. Confirm ownership and support coverage before launching the store."
        sections={[
          {
            title: "Customer support",
            paragraphs: [
              "For product questions, order assistance, delivery updates, or returns, email our support address. Include your order reference if you already have one, but never send payment card details or passwords.",
            ],
          },
          {
            title: "Typical response window",
            paragraphs: [
              "Demo service target: within 1–2 business days. This is an illustrative support target, not a guaranteed response time until the team and support schedule are confirmed.",
            ],
          },
          {
            title: "Before you write",
            bullets: [
              "For an existing order, include the order number and the phone number used at checkout.",
              "For a product enquiry, include the product name or its page link.",
              "For delivery or return questions, mention your district and the date you received the parcel, if applicable.",
            ],
          },
        ]}
      />
      <section className="bg-[#f1e8d8]">
        <div className="container-main flex flex-col gap-5 py-10 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-mono text-[9px] tracking-[0.18em] text-[#9a8068]">
              EMAIL AURELIS
            </p>
            <Link
              href="mailto:aurelis.main@gmail.com"
              className="mt-2 inline-flex items-center gap-3 font-serif text-2xl text-[#470d20] sm:text-3xl"
            >
              <Mail size={20} strokeWidth={1.5} /> aurelis.main@gmail.com
            </Link>
          </div>
          <Link
            href="mailto:aurelis.main@gmail.com"
            className="inline-flex items-center gap-2 self-start rounded-full bg-[#470d20] px-6 py-3 text-xs tracking-[0.08em] text-[#f1e8d8] transition-colors hover:bg-[#64152f] sm:self-auto"
          >
            SEND AN EMAIL <ArrowUpRight size={14} />
          </Link>
        </div>
      </section>
    </>
  );
}
