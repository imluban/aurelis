import type { Metadata } from "next";
import InformationPage from "@/components/information-page";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description: "Read the AURELIS demo storefront terms and conditions.",
};

export default function TermsPage() {
  return (
    <InformationPage
      eyebrow="The essentials"
      title="Clear expectations. Better experiences."
      intro="These proposed terms explain the intended use of the AURELIS storefront. They are starter demo content and are not a substitute for a reviewed agreement for the operating business."
      notice="DRAFT FOR DEMO USE — review with appropriate local legal guidance and replace all sample business, delivery, payment, and consumer-policy details before launch."
      sections={[
        {
          title: "Using the website",
          paragraphs: [
            "Please use the website lawfully and provide accurate information when contacting the store or placing an order. You must not interfere with the website, attempt unauthorized access, or misuse another person's information.",
          ],
        },
        {
          title: "Products, prices, and availability",
          paragraphs: [
            "Product descriptions, images, prices, and stock information are presented for shopping guidance and may be updated. An order should only be treated as accepted after the store provides an order confirmation through its live ordering process. If a listing contains a material error or an item becomes unavailable, the store should contact the customer before proceeding.",
          ],
        },
        {
          title: "Orders and payment",
          paragraphs: [
            "The current project checkout is a preview: it does not place an order or collect payment. Once live ordering is enabled, the available payment methods, any applicable charges, and order-confirmation process should be displayed before the customer commits to purchase.",
          ],
        },
        {
          title: "Delivery, returns, and refunds",
          paragraphs: [
            "Delivery estimates, charges, return eligibility, and refund handling are described on the relevant store policy pages. Those pages should be finalized and made consistent with the actual courier arrangements and applicable consumer requirements before launch.",
          ],
        },
        {
          title: "Intellectual property and website content",
          paragraphs: [
            "Unless otherwise stated, the AURELIS name, logo, written content, and original design elements are intended for use by the store. Product names, photographs, and third-party marks may belong to their respective owners. Do not reproduce or use protected content without permission.",
          ],
        },
        {
          title: "Changes and contact",
          paragraphs: [
            "The store may update website content and these terms as its services develop. Material changes should be reflected on this page with an updated date. Questions about these terms can be sent to aurelis.main@gmail.com.",
          ],
        },
      ]}
    />
  );
}
