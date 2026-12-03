import type { Metadata } from "next";
import InformationPage from "@/components/information-page";

export const metadata: Metadata = {
  title: "Delivery Information",
  description:
    "Review AURELIS demo delivery areas, estimated timelines, and shipping charges in Bangladesh.",
};

export default function ShippingPage() {
  return (
    <InformationPage
      eyebrow="Delivery information"
      title="A little closer, wherever you are."
      intro="A clear overview of how delivery is expected to work for AURELIS orders within Bangladesh. Your final delivery charge and estimated arrival window should always be confirmed at checkout."
      notice="DEMO POLICY: The fees and timelines below are sample planning values, not live courier quotations or a confirmed service commitment. Replace them with your final Steadfast rates and operating schedule before accepting orders."
      sections={[
        {
          title: "Estimated delivery windows",
          paragraphs: [
            "For planning purposes, the demo store uses the following estimates after an order is confirmed and handed to the courier:",
          ],
          bullets: [
            "Inside Dhaka: approximately 2–3 business days.",
            "Outside Dhaka: approximately 3–5 business days.",
            "Remote or hard-to-reach areas: allow additional time depending on courier coverage.",
          ],
        },
        {
          title: "Illustrative delivery charges",
          bullets: [
            "Inside Dhaka: ৳80 per order.",
            "Outside Dhaka: ৳130 per order.",
            "Any special handling, oversized-item, or remote-area charge should be shown clearly before checkout is completed.",
          ],
          paragraphs: [
            "These sample amounts are placeholders for the storefront experience. The actual amount must be calculated from the selected delivery destination and the courier agreement.",
          ],
        },
        {
          title: "Order processing",
          paragraphs: [
            "Orders should be checked for product availability and delivery details before dispatch. Business days exclude public holidays and courier service interruptions.",
            "A delivery estimate is not a guaranteed arrival date. Weather, strikes, address issues, recipient availability, and courier capacity can affect transit time.",
          ],
        },
        {
          title: "Receiving your parcel",
          bullets: [
            "Provide a reachable phone number and a complete delivery address, including area and district.",
            "Please check the outer packaging when the courier hands over the parcel.",
            "If a parcel arrives damaged or an item is missing, contact AURELIS promptly and keep the packaging until the issue is reviewed.",
          ],
        },
      ]}
    />
  );
}
