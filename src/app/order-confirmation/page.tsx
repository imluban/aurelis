
import Link from "next/link";
import { Suspense } from "react";
import { CheckCircle2, ArrowRight, ShoppingBag } from "lucide-react";
import { createAdminClient } from "@/lib/supabase/admin";

type ConfirmationPageProps = {
  searchParams: Promise<{
    order?: string;
    payment?: string;
  }>;
};

type OrderSummary = {
  order_number: string;
  subtotal_paisa: number;
  discount_paisa: number | null;
  delivery_fee_paisa: number;
  total_paisa: number;
  payment_status: string;
  payment_method: string | null;
};

function formatMoney(paisa: number) {
  return `৳${(paisa / 100).toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function ConfirmationFallback() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f8f4ed] px-5 pt-32 pb-12 text-[#470d20]">
      <div className="text-center">
        <ShoppingBag
          size={32}
          strokeWidth={1}
          className="mx-auto mb-5 text-[#80645b]"
        />
        <p className="font-mono text-[10px] tracking-[0.2em] text-[#80645b]">
          PREPARING YOUR CONFIRMATION
        </p>
      </div>
    </main>
  );
}

async function OrderConfirmationContent({
  searchParams,
}: ConfirmationPageProps) {
  const params = await searchParams;
  const orderNumber = params.order;

  if (!orderNumber) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f8f4ed] px-5 pt-32 pb-12 text-[#470d20]">
        <div className="w-full max-w-md rounded-2xl border border-[#470d20]/10 bg-white/80 px-7 py-12 text-center shadow-[0_15px_50px_rgba(71,13,32,0.06)] sm:px-10">
          <ShoppingBag
            size={36}
            strokeWidth={1}
            className="mx-auto mb-6 text-[#80645b]"
          />

          <h1 className="font-serif text-4xl">
            No order reference found.
          </h1>

          <p className="mt-4 text-sm leading-7 text-[#80645b]">
            Please visit the shop to continue browsing.
          </p>

          <Link
            href="/shop"
            className="mt-8 inline-flex items-center justify-center gap-3 rounded-full bg-[#470d20] px-8 py-4 font-mono text-[10px] font-semibold tracking-[0.15em] text-[#f8f4ed] transition-all duration-300 hover:bg-[#64152f] hover:shadow-lg hover:shadow-[#470d20]/15"
          >
            EXPLORE THE SHOP <ArrowRight size={15} />
          </Link>
        </div>
      </main>
    );
  }

  let orderSummary: OrderSummary | null = null;

  try {
    const supabase = createAdminClient();

    const { data, error } = await supabase
      .from("orders")
      .select(
        "order_number, subtotal_paisa, discount_paisa, delivery_fee_paisa, total_paisa, payment_status, payment_method",
      )
      .eq("order_number", orderNumber)
      .maybeSingle();

    if (error) {
      console.error("Order confirmation lookup failed:", error.message);
    } else if (data) {
      orderSummary = data as OrderSummary;
    }
  } catch (error) {
    console.error("Order confirmation error:", error);
  }

  // Determine the payment type from the saved order, not the URL.
  const paymentMethod = (orderSummary?.payment_method ?? "").toLowerCase();

  const isCod = [
    "cod",
    "cash_on_delivery",
    "cash on delivery",
  ].includes(paymentMethod);

  const subtotal = Number(orderSummary?.subtotal_paisa ?? 0);
  const discount = Number(orderSummary?.discount_paisa ?? 0);
  const deliveryFee = Number(orderSummary?.delivery_fee_paisa ?? 0);
  const total = Number(orderSummary?.total_paisa ?? 0);

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f8f4ed] px-5 pt-32 pb-12 text-[#470d20] sm:px-6">
      <section className="w-full max-w-xl rounded-2xl border border-[#470d20]/10 bg-white/80 px-6 py-10 text-center shadow-[0_15px_60px_rgba(71,13,32,0.07)] sm:px-12 sm:py-12">
        <div className="mx-auto mb-7 flex size-16 items-center justify-center rounded-full bg-[#f1e8d8]">
          <CheckCircle2
            size={34}
            strokeWidth={1.3}
            className="text-[#64152f]"
          />
        </div>

        <p className="mb-3 font-mono text-[10px] tracking-[0.25em] text-[#80645b]">
          AURELIS · ORDER RECEIVED
        </p>

        <h1 className="font-serif text-4xl leading-tight sm:text-5xl">
          Thank you for choosing us.
        </h1>

        <p className="mx-auto mt-5 max-w-sm text-sm leading-7 text-[#80645b]">
          Your order has been successfully submitted. Keep your order reference
          safe for future correspondence.
        </p>

        <div className="mt-9 rounded-xl border border-[#470d20]/10 bg-[#f1e8d8] px-5 py-6">
          <p className="font-mono text-[9px] font-medium tracking-[0.2em] text-[#80645b]">
            YOUR ORDER NUMBER
          </p>

          <p className="mt-3 break-all font-serif text-2xl text-[#470d20] sm:text-3xl">
            {orderNumber}
          </p>
        </div>

        {orderSummary && (
          <div className="mt-6 rounded-xl border border-[#470d20]/10 bg-white p-5 text-left sm:p-6">
            <div className="mb-5 flex items-center justify-between gap-3">
              <h2 className="font-serif text-xl text-[#470d20]">
                Order summary
              </h2>

              {discount > 0 && (
                <span className="rounded-full bg-[#f1e8d8] px-3 py-1.5 font-mono text-[9px] font-bold tracking-wider text-[#64152f]">
                  30% REWARD APPLIED
                </span>
              )}
            </div>

            <div className="space-y-4 text-sm">
              <div className="flex items-center justify-between gap-4 text-[#80645b]">
                <span>Product subtotal</span>
                <span className="font-medium text-[#470d20]">
                  {formatMoney(subtotal)}
                </span>
              </div>

              {discount > 0 && (
                <div className="flex items-center justify-between gap-4">
                  <span className="text-[#64152f]">
                    Review reward discount
                  </span>
                  <span className="font-semibold text-[#64152f]">
                    −{formatMoney(discount)}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between gap-4 text-[#80645b]">
                <span>Delivery fee</span>
                <span className="font-medium text-[#470d20]">
                  {deliveryFee > 0
                    ? formatMoney(deliveryFee)
                    : "To be confirmed"}
                </span>
              </div>

              <div className="border-t border-[#470d20]/10 pt-4">
                <div className="flex items-center justify-between gap-4">
                  <span className="font-serif text-lg font-semibold text-[#470d20]">
                    Order total
                  </span>
                  <span className="font-serif text-xl font-semibold text-[#470d20]">
                    {formatMoney(total)}
                  </span>
                </div>
              </div>
            </div>

            {deliveryFee === 0 && (
              <p className="mt-4 text-xs leading-6 text-[#80645b]">
                Delivery charges will be confirmed separately.
              </p>
            )}
          </div>
        )}

        <div className="mt-8 rounded-xl bg-[#f8f4ed] p-5 text-left sm:p-6">
          <h2 className="font-serif text-xl text-[#470d20]">
            What happens next?
          </h2>

          <p className="mt-3 text-sm leading-7 text-[#80645b]">
            {isCod
              ? "Your order is recorded with Cash on Delivery selected. Our team will review it and confirm the delivery details."
              : paymentMethod
                ? "Your order is recorded. Our team will review your payment method and confirm the next steps."
                : "Your order has been received. Our team will review it and confirm the payment and delivery details."}
          </p>

          <p className="mt-3 text-sm leading-7 text-[#80645b]">
            After your order is delivered, you can use your order number and
            checkout email on the review page to submit product reviews.
          </p>
        </div>

        <div className="mt-9 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/shop"
            style={{
              backgroundColor: "#350817",
              color: "#f1e8d8",
            }}
            className="!text-[#f1e8d8] flex flex-1 items-center justify-center gap-2 rounded-full border border-[#350817] px-5 py-4 font-mono text-[10px] font-bold tracking-[0.1em] transition-colors duration-200 hover:!bg-[#64152f] hover:!text-white"
          >
            <span style={{ color: "#f1e8d8" }}>CONTINUE SHOPPING</span>
            <ArrowRight size={14} color="#f1e8d8" />
          </Link>

          <Link
            href="/review"
            className="flex flex-1 items-center justify-center rounded-full border border-[#470d20]/30 bg-transparent px-5 py-4 font-mono text-[10px] font-semibold tracking-[0.1em] text-[#470d20] transition-all duration-300 hover:border-[#470d20] hover:bg-[#f1e8d8]"
          >
            REVIEW A PRODUCT
          </Link>
        </div>
      </section>
    </main>
  );
}

export default function OrderConfirmationPage({
  searchParams,
}: ConfirmationPageProps) {
  return (
    <Suspense fallback={<ConfirmationFallback />}>
      <OrderConfirmationContent searchParams={searchParams} />
    </Suspense>
  );
}
