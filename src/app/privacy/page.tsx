import type { Metadata } from "next";
import InformationPage from "@/components/information-page";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "Learn how the AURELIS storefront preview handles information and privacy.",
};

export default function PrivacyPage() {
  return (
    <InformationPage
      eyebrow="Your privacy"
      title="Your trust matters."
      intro="This starter privacy notice describes the current AURELIS storefront preview in plain language. It must be reviewed and updated to match the final production setup before the store launches."
      notice="DRAFT FOR DEMO USE — not legal advice. The final policy must identify the actual business operator, systems, processors, retention periods, and applicable legal obligations."
      sections={[
        {
          title: "Information you provide",
          paragraphs: [
            "When you use a live store, information may include your name, phone number, email address, delivery address, order details, and messages sent to customer support. The current checkout in this project is a preview and does not complete order placement or payment processing.",
          ],
        },
        {
          title: "Cart and device storage",
          paragraphs: [
            "The current storefront saves cart contents in your browser's local storage so your selections can remain available as you move around the site. This information is stored on your device and can be cleared through your browser settings.",
          ],
        },
        {
          title: "How information may be used",
          bullets: [
            "To respond to enquiries and provide customer support.",
            "To prepare, confirm, deliver, and support orders when the live ordering system is enabled.",
            "To maintain site security, prevent misuse, and improve the shopping experience.",
          ],
        },
        {
          title: "Service providers and sharing",
          paragraphs: [
            "A production store may rely on service providers for hosting, database storage, courier delivery, and payment processing. Information should only be shared with providers when needed for a disclosed business purpose or where required by law. The final policy should name or describe the providers actually used.",
          ],
        },
        {
          title: "Security and retention",
          paragraphs: [
            "Reasonable technical and organizational safeguards should be used to protect customer information. Personal information should be kept only as long as needed for the purpose it was collected, legal requirements, and legitimate business records. No online service can promise absolute security.",
          ],
        },
        {
          title: "Your choices and contact",
          paragraphs: [
            "For a privacy question or a request about information you have shared with AURELIS, email aurelis.main@gmail.com. The final production policy should explain the applicable access, correction, deletion, and complaint processes.",
          ],
        },
      ]}
    />
  );
}
