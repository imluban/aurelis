import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, PackageSearch } from "lucide-react";
import InformationPage from "@/components/information-page";

export const metadata: Metadata = {
  title: "Track an Order",
  description:
    "Find out how AURELIS order tracking will work and how to get help with a delivery.",
};

export default function TrackOrderPage() {
  return (
    <>
      <InformationPage
        eyebrow="Order assistance"
        title="Your order, in view."
        intro="We're preparing a connected order-tracking experience for AURELIS. For now, this page explains how to get a verified update without showing invented tracking results."
        notice="LIVE TRACKING IS NOT CONNECTED YET. The current project preview does not save completed customer orders or retrieve live Steadfast tracking events. This page will be connected when order placement and courier tracking are implemented."
        sections={[
          {
            title: "What you'll need",
            bullets: [
              "Your AURELIS order number or confirmation reference.",
              "The phone number used when placing the order.",
              "If the parcel has been dispatched, the courier consignment or tracking ID shared by the store.",
            ],
          },
          {
            title: "Need an update now?",
            paragraphs: [
              "Email the support team with your order reference and checkout phone number. A team member can verify the order manually once order records and dispatch operations are active.",
            ],
          },
          {
            title: "What will appear here later",
            paragraphs: [
              "The planned tracking experience can show order confirmation, processing, courier handover, in-transit updates, delivery attempts, and final delivery status when those events are available from the order system and courier.",
            ],
          },
        ]}
      />
      <section className="bg-[#f1e8d8]">
        <div className="container-main flex flex-col gap-6 py-10 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#470d20] text-[#f1e8d8]">
              <PackageSearch size={20} />
            </div>
            <div>
              <p className="font-serif text-xl text-[#470d20]">
                Need help with a delivery?
              </p>
              <p className="mt-1 text-xs text-[#806b6c]">
                Contact the AURELIS support team.
              </p>
            </div>
          </div>
          <Link
            href="mailto:aurelis.main@gmail.com?subject=Order%20tracking%20request"
            className="inline-flex items-center gap-2 self-start rounded-full bg-[#470d20] px-6 py-3 text-xs tracking-[0.08em] text-[#f1e8d8] transition-colors hover:bg-[#64152f] sm:self-auto"
          >
            REQUEST AN UPDATE <ArrowUpRight size={14} />
          </Link>
        </div>
      </section>
    </>
  );
}
