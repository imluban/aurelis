import type { Metadata } from "next";
import InformationPage from "@/components/information-page";

export const metadata: Metadata = {
  title: "Returns & Refunds",
  description:
    "Read the AURELIS demo returns, exchange, and refund guidelines.",
};

export default function ReturnsPage() {
  return (
    <InformationPage
      eyebrow="Returns & refunds"
      title="A fair way forward."
      intro="If something isn't right with your order, let us know. This demo policy outlines a straightforward returns process for the AURELIS storefront."
      notice="DEMO POLICY: The 7-day request window and eligibility rules below are proposed starter terms. Confirm them against your product categories, courier process, and applicable Bangladesh consumer requirements before launch."
      sections={[
        {
          title: "Request a return",
          paragraphs: [
            "Demo proposal: contact AURELIS within 7 calendar days of receiving your order to request a return or exchange. Share your order number, the item name, and a brief explanation of the issue.",
          ],
        },
        {
          title: "Condition of returned items",
          bullets: [
            "Items should be unused, unwashed, undamaged, and returned with original tags, accessories, and packaging where applicable.",
            "Items damaged, incorrect, or incomplete when delivered should be reported as soon as reasonably possible, with clear photos if available.",
            "For hygiene and safety reasons, certain personal-care items may not be eligible for change-of-mind returns once opened. Any exclusions must be clearly disclosed on the relevant product page.",
          ],
        },
        {
          title: "Review and resolution",
          paragraphs: [
            "After your request is reviewed, the team will confirm the next steps. Depending on the situation and stock availability, the proposed resolution may be an exchange, replacement, store credit, or refund.",
          ],
        },
        {
          title: "Refund timing and delivery costs",
          paragraphs: [
            "Any approved refund should be returned through an agreed payment method. The final processing time depends on the payment provider or bank. Responsibility for return delivery charges should be confirmed with the customer before the return is sent; where the store supplied an incorrect or damaged item, the store should arrange a fair resolution.",
          ],
        },
        {
          title: "Start a request",
          paragraphs: [
            "Email aurelis.main@gmail.com with the subject “Return request” and include your order number. Do not send card numbers, PINs, or account passwords.",
          ],
        },
      ]}
    />
  );
}
