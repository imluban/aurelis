"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  LockKeyhole,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Trash2,
} from "lucide-react";

import { useCart } from "@/components/cart-provider";
import { formatPrice } from "@/lib/products";
import { writeCart } from "@/lib/cart";
import { bangladeshDivisions } from "@/lib/bangladesh";
import {
  isCustomerSelectablePoliceStation,
  steadfastDistricts,
} from "@/lib/steadfast-locations";

const steadfastDistrictAliases: Record<string, string> = {
  Bogra: "Bogura",
  Chittagong: "Chattogram",
  Khagrachori: "Khagrachhari",
  Kustia: "Kushtia",
  Laxmipur: "Lakshmipur",
  Narshindi: "Narsingdi",
  Panchgarh: "Panchagarh",
  Shatkhira: "Satkhira",
};

function getPublicDistrictName(steadfastName: string): string {
  if (steadfastName === "Dhaka City" || steadfastName === "Dhaka Sub-Urban") {
    return "Dhaka";
  }

  return steadfastDistrictAliases[steadfastName] ?? steadfastName;
}

const paymentMethods = [
  {
    id: "cod",
    name: "Cash on Delivery",
    description: "Pay when your order arrives.",
  },
  {
    id: "bkash",
    name: "bKash",
    description: "Mobile financial service. Payment instructions will follow.",
  },
  {
    id: "nagad",
    name: "Nagad",
    description: "Mobile financial service. Payment instructions will follow.",
  },
  {
    id: "bank",
    name: "Bank Transfer",
    description: "Pay directly through your bank. Details will follow.",
  },
];

type CodeType = "review_reward" | "promo" | "gift";

type VerifiedCode = {
  code: string;
  email: string;
  subtotal: number;
  codeType: CodeType;
  discount: number;
  giftBalance: number | null;
  discountPercent: number | null;
};

type CodeVerificationResponse = {
  success: boolean;
  message?: string;
  code?: string;
  codeType?: CodeType;
  discountPaisa?: number;
  discountPercent?: number | null;
  giftBalancePaisa?: number | null;
  giftBalanceRemainingPaisa?: number | null;
};

const inputClassName =
  "w-full min-w-0 rounded-xl border border-[#470d20]/20 bg-white/70 px-3 py-3.5 text-sm outline-none transition placeholder:text-[#80645b]/60 focus:border-[#470d20] focus:bg-white sm:px-4 sm:py-4";

const labelClassName =
  "mb-2 block font-mono text-[9px] tracking-[0.13em] sm:text-[10px] sm:tracking-wider";

function getCodeTypeLabel(codeType: CodeType): string {
  switch (codeType) {
    case "review_reward":
      return "Review reward";
    case "promo":
      return "Promo code";
    case "gift":
      return "Gift card";
  }
}

export default function CheckoutPage() {
  const router = useRouter();
  const { items, updateQuantity, removeItem } = useCart();

  const [deliveryMethod, setDeliveryMethod] = useState("standard");
  const [paymentMethod, setPaymentMethod] = useState("cod");
  const [selectedDistrictId, setSelectedDistrictId] = useState("");
  const [selectedPoliceStationId, setSelectedPoliceStationId] = useState("");

  const [code, setCode] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [verifiedCode, setVerifiedCode] = useState<VerifiedCode | null>(null);
  const [verifyingCode, setVerifyingCode] = useState(false);
  const [codeMessage, setCodeMessage] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const selectedDistrict = steadfastDistricts.find(
    (district) => String(district.id) === selectedDistrictId,
  );

  const selectedPoliceStations =
    selectedDistrict?.policestations.filter(
      isCustomerSelectablePoliceStation,
    ) ?? [];

  const selectedPoliceStation = selectedPoliceStations.find(
    (station) => String(station.id) === selectedPoliceStationId,
  );

  const selectedPublicDistrictName = selectedDistrict
    ? getPublicDistrictName(selectedDistrict.name)
    : "";

  const selectedDivision = bangladeshDivisions.find((division) =>
    division.districts.includes(selectedPublicDistrictName),
  )?.name;

  const subtotal = items.reduce(
    (total, item) => total + item.price * item.quantity,
    0,
  );

  const originalSubtotal = items.reduce(
    (total, item) => total + (item.originalPrice ?? item.price) * item.quantity,
    0,
  );

  const productSavings = Math.max(0, originalSubtotal - subtotal);

  const codeIsApplied =
    verifiedCode !== null &&
    verifiedCode.code === code.trim().toUpperCase() &&
    verifiedCode.email === customerEmail.trim().toLowerCase() &&
    verifiedCode.subtotal === subtotal;

  const appliedCodeDiscount = codeIsApplied
    ? Math.min(subtotal, verifiedCode.discount)
    : 0;

  const giftBalance = codeIsApplied ? verifiedCode.giftBalance : null;

  const estimatedTotal = Math.max(0, subtotal - appliedCodeDiscount);

  async function handleVerifyCode() {
    const normalizedCode = code.trim().toUpperCase();
    const normalizedEmail = customerEmail.trim().toLowerCase();

    setCodeMessage("");
    setVerifiedCode(null);

    if (!normalizedCode) {
      setCodeMessage("Please enter your code.");
      return;
    }

    if (normalizedCode.length > 64) {
      setCodeMessage("Your code is too long.");
      return;
    }

    if (
      !normalizedEmail ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
    ) {
      setCodeMessage("Please enter a valid checkout email first.");
      return;
    }

    if (subtotal <= 0) {
      setCodeMessage("Your shopping bag is empty.");
      return;
    }

    setVerifyingCode(true);

    try {
      const response = await fetch("/api/codes/verify", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          code: normalizedCode,
          customerEmail: normalizedEmail,
          subtotalPaisa: subtotal,
        }),
      });

      const result =
        (await response.json()) as CodeVerificationResponse;

      if (!response.ok || !result.success) {
        setCodeMessage(
          result.message || "Unable to verify this code. Please try again.",
        );
        return;
      }

      if (
        result.codeType !== "review_reward" &&
        result.codeType !== "promo" &&
        result.codeType !== "gift"
      ) {
        setCodeMessage("The verification response was invalid.");
        return;
      }

      const returnedCode = result.code?.trim().toUpperCase();

      if (!returnedCode || returnedCode !== normalizedCode) {
        setCodeMessage("The verification response was invalid.");
        return;
      }

      const discount = Number(result.discountPaisa ?? 0);

      if (!Number.isSafeInteger(discount) || discount < 0) {
        setCodeMessage("The verification response was invalid.");
        return;
      }

      const returnedGiftBalance =
        result.giftBalancePaisa == null
          ? null
          : Number(result.giftBalancePaisa);

      if (
        returnedGiftBalance !== null &&
        (!Number.isSafeInteger(returnedGiftBalance) ||
          returnedGiftBalance < 0)
      ) {
        setCodeMessage("The verification response was invalid.");
        return;
      }

      setVerifiedCode({
        code: normalizedCode,
        email: normalizedEmail,
        subtotal,
        codeType: result.codeType,
        discount,
        giftBalance: returnedGiftBalance,
        discountPercent:
          typeof result.discountPercent === "number"
            ? result.discountPercent
            : null,
      });

      if (result.codeType === "review_reward") {
        setCodeMessage("Your review reward has been applied.");
      } else if (result.codeType === "promo") {
        setCodeMessage("Your promo code has been applied.");
      } else {
        setCodeMessage("Your gift card has been applied.");
      }
    } catch {
      setCodeMessage("Connection error. Please try again.");
    } finally {
      setVerifyingCode(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submitting) return;

    setErrorMessage("");

    if (!selectedDistrictId || !selectedPoliceStationId) {
      setErrorMessage("Please select your district and area / thana.");
      return;
    }

    if (items.length === 0) {
      setErrorMessage("Your shopping bag is empty.");
      return;
    }

    if (code.trim() && !codeIsApplied) {
      setErrorMessage(
        "Please apply and verify your code before placing your order.",
      );
      return;
    }

    const formData = new FormData(event.currentTarget);

    const orderPayload = {
      customerName: String(formData.get("fullName") ?? "").trim(),
      customerPhone: String(formData.get("phone") ?? "").trim(),
      customerEmail: String(formData.get("email") ?? "").trim(),
      districtId: selectedDistrictId,
      policeStationId: selectedPoliceStationId,
      deliveryAddress: String(formData.get("address") ?? "").trim(),
      customerNote: String(formData.get("notes") ?? "").trim(),
      deliveryMethod,
      paymentMethod,
      code: codeIsApplied ? code.trim().toUpperCase() : "",
      items: items.map((item) => ({
        productId: item.productId,
        variantId: item.variantId ?? null,
        quantity: item.quantity,
      })),
    };

    setSubmitting(true);

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(orderPayload),
      });

      const result = await response.json();

      if (!response.ok || !result.success || !result.order?.orderNumber) {
        setErrorMessage(
          result.message || "We couldn't place your order. Please try again.",
        );
        return;
      }

      writeCart([]);

      const orderNumber = encodeURIComponent(result.order.orderNumber);
      const paymentStatus = encodeURIComponent(
        result.order.paymentStatus ?? "pending",
      );

      router.push(
        `/order-confirmation?order=${orderNumber}&payment=${paymentStatus}`,
      );
    } catch {
      setErrorMessage(
        "A connection error occurred. Please check your internet and try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen overflow-x-clip bg-[#f8f4ed] text-[#470d20]">
      {/* Hero */}
      <section className="bg-[#350817] px-5 pb-10 pt-28 text-[#f1e8d8] sm:px-6 sm:pb-16 sm:pt-32">
        <div className="container-main">
          <Link
            href="/shop"
            className="mb-7 inline-flex items-center gap-2 rounded-full font-mono text-[9px] tracking-[0.14em] text-[#d2bea5] transition hover:text-white sm:mb-8 sm:text-[10px]"
          >
            <ArrowLeft size={14} />
            CONTINUE SHOPPING
          </Link>

          <p className="mb-3 font-mono text-[9px] tracking-[0.25em] text-[#d2bea5] sm:text-[10px]">
            THE FINAL STEP
          </p>

          <h1 className="max-w-full font-serif text-[clamp(2.65rem,10vw,4.5rem)] leading-[0.98] tracking-[-0.035em] sm:text-7xl">
            Your order,
            <br />
            <span className="italic text-[#d2bea5]">
              beautifully considered.
            </span>
          </h1>

          <p className="mt-4 max-w-xl text-[13px] leading-6 text-[#f1e8d8]/70 sm:mt-5 sm:text-sm sm:leading-7">
            A few details, and your chosen pieces will be one step closer to
            you.
          </p>
        </div>
      </section>

      {/* Checkout content */}
      <section className="container-main px-4 py-8 sm:px-6 sm:py-16">
        {items.length === 0 ? (
          <div className="mx-auto max-w-xl py-16 text-center">
            <ShoppingBag
              size={34}
              strokeWidth={1}
              className="mx-auto mb-6 text-[#80645b]"
            />

            <h2 className="font-serif text-4xl">Your bag is empty.</h2>

            <p className="mt-4 text-sm leading-7 text-[#80645b]">
              There is nothing here to check out just yet. Discover something
              worth bringing home.
            </p>

            <Link
              href="/shop"
              className="mt-8 inline-flex items-center gap-3 rounded-full bg-[#470d20] px-7 py-4 font-mono text-[9px] tracking-[0.15em] text-[#f1e8d8] transition hover:bg-[#64152f] sm:px-8 sm:text-[10px]"
            >
              EXPLORE THE SHOP
              <ArrowRight size={15} />
            </Link>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="grid min-w-0 items-start gap-9 lg:grid-cols-[1.4fr_0.8fr] lg:gap-12"
          >
            {/* Left column */}
            <div className="min-w-0 space-y-9 sm:space-y-12">
              {/* 01 — Customer details */}
              <section>
                <div className="mb-6 flex items-center gap-3 sm:mb-7 sm:gap-4">
                  <span className="font-mono text-[11px] text-[#b9a58a] sm:text-xs">
                    01
                  </span>
                  <div>
                    <h2 className="font-serif text-[1.65rem] leading-tight sm:text-3xl">
                      Your details
                    </h2>
                    <p className="mt-1 text-[11px] text-[#80645b] sm:text-xs">
                      Who should we deliver your order to?
                    </p>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 sm:gap-5">
                  <div className="min-w-0">
                    <label htmlFor="fullName" className={labelClassName}>
                      FULL NAME *
                    </label>
                    <input
                      id="fullName"
                      name="fullName"
                      type="text"
                      required
                      minLength={2}
                      maxLength={120}
                      autoComplete="name"
                      placeholder="Your full name"
                      className={inputClassName}
                    />
                  </div>

                  <div className="min-w-0">
                    <label htmlFor="phone" className={labelClassName}>
                      PHONE NUMBER *
                    </label>
                    <input
                      id="phone"
                      name="phone"
                      type="tel"
                      required
                      autoComplete="tel"
                      placeholder="01XXXXXXXXX"
                      pattern="01[0-9]{9}"
                      title="Enter a valid 11-digit Bangladesh mobile number starting with 01."
                      className={inputClassName}
                    />
                  </div>

                  <div className="min-w-0 sm:col-span-2">
                    <label htmlFor="email" className={labelClassName}>
                      EMAIL ADDRESS *
                    </label>
                    <input
                      id="email"
                      name="email"
                      type="email"
                      required
                      maxLength={254}
                      autoComplete="email"
                      placeholder="you@example.com"
                      value={customerEmail}
                      onChange={(event) => {
                        setCustomerEmail(event.target.value);
                        setVerifiedCode(null);
                        setCodeMessage("");
                      }}
                      className={inputClassName}
                    />
                    <p className="mt-2 text-[11px] leading-5 text-[#80645b] sm:text-xs">
                      Use an email you can access. It will be needed to verify
                      your order when submitting a product review. If your code
                      is email-restricted, use its registered email address.
                    </p>
                  </div>
                </div>
              </section>

              <div className="border-t border-[#470d20]/15" />

              {/* 02 — Delivery address */}
              <section>
                <div className="mb-6 flex items-center gap-3 sm:mb-7 sm:gap-4">
                  <span className="font-mono text-[11px] text-[#b9a58a] sm:text-xs">
                    02
                  </span>
                  <div>
                    <h2 className="font-serif text-[1.65rem] leading-tight sm:text-3xl">
                      Delivery address
                    </h2>
                    <p className="mt-1 text-[11px] text-[#80645b] sm:text-xs">
                      Where should your order arrive?
                    </p>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 sm:gap-5">
                  <div className="min-w-0">
                    <label htmlFor="district" className={labelClassName}>
                      DISTRICT *
                    </label>

                    <select
                      id="district"
                      name="districtId"
                      required
                      autoComplete="address-level1"
                      value={selectedDistrictId}
                      onChange={(event) => {
                        setSelectedDistrictId(event.target.value);
                        setSelectedPoliceStationId("");
                        setErrorMessage("");
                      }}
                      className={inputClassName}
                    >
                      <option value="">Select your district</option>

                      {bangladeshDivisions.map((division) => {
                        const divisionDistricts = steadfastDistricts
                          .filter((district) =>
                            bangladeshDivisions
                              .find((item) => item.name === division.name)
                              ?.districts.includes(
                                getPublicDistrictName(district.name),
                              ),
                          )
                          .sort((a, b) => a.name.localeCompare(b.name));

                        return (
                          <optgroup key={division.name} label={division.name}>
                            {divisionDistricts.map((district) => (
                              <option key={district.id} value={district.id}>
                                {district.name === "Dhaka City"
                                  ? "Dhaka — City"
                                  : district.name === "Dhaka Sub-Urban"
                                    ? "Dhaka — Sub-Urban"
                                    : getPublicDistrictName(district.name)}
                              </option>
                            ))}
                          </optgroup>
                        );
                      })}
                    </select>

                    {selectedDistrict && (
                      <p className="mt-2 text-[11px] text-[#80645b] sm:text-xs">
                        {selectedDistrict.name} · {selectedDivision} Division
                      </p>
                    )}
                  </div>

                  <div className="min-w-0">
                    <label htmlFor="policeStation" className={labelClassName}>
                      AREA / THANA *
                    </label>
                    <select
                      id="policeStation"
                      name="policeStationId"
                      required
                      disabled={!selectedDistrict}
                      value={selectedPoliceStationId}
                      onChange={(event) => {
                        setSelectedPoliceStationId(event.target.value);
                        setErrorMessage("");
                      }}
                      className={`${inputClassName} disabled:cursor-not-allowed disabled:opacity-60`}
                    >
                      <option value="">
                        {selectedDistrict
                          ? "Select your area / thana"
                          : "Select district first"}
                      </option>
                      {selectedPoliceStations.map((station) => (
                        <option key={station.id} value={station.id}>
                          {station.name}
                        </option>
                      ))}
                    </select>
                    {selectedPoliceStation && (
                      <p className="mt-2 text-[11px] text-[#80645b] sm:text-xs">
                        Steadfast destination ID: {selectedPoliceStation.id}
                      </p>
                    )}
                  </div>

                  <div className="min-w-0 sm:col-span-2">
                    <label htmlFor="address" className={labelClassName}>
                      FULL STREET ADDRESS *
                    </label>
                    <textarea
                      id="address"
                      name="address"
                      required
                      maxLength={1000}
                      rows={3}
                      autoComplete="street-address"
                      placeholder="House, road, building, apartment and other details..."
                      className={`${inputClassName} min-h-24 resize-y`}
                    />
                  </div>

                  <div className="min-w-0 sm:col-span-2">
                    <label htmlFor="notes" className={labelClassName}>
                      DELIVERY NOTES{" "}
                      <span className="text-[#80645b]">(OPTIONAL)</span>
                    </label>
                    <textarea
                      id="notes"
                      name="notes"
                      maxLength={2000}
                      rows={2}
                      placeholder="Landmark, preferred delivery time, etc."
                      className={`${inputClassName} min-h-20 resize-y`}
                    />
                  </div>
                </div>
              </section>

              <div className="border-t border-[#470d20]/15" />

              {/* 03 — Delivery method */}
              <section>
                <div className="mb-6 flex items-center gap-3 sm:mb-7 sm:gap-4">
                  <span className="font-mono text-[11px] text-[#b9a58a] sm:text-xs">
                    03
                  </span>
                  <div>
                    <h2 className="font-serif text-[1.65rem] leading-tight sm:text-3xl">
                      Delivery method
                    </h2>
                    <p className="mt-1 text-[11px] text-[#80645b] sm:text-xs">
                      Choose how you would like to receive your order.
                    </p>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label
                    className={`flex min-w-0 cursor-pointer items-start gap-3 rounded-xl border p-4 transition sm:gap-4 sm:p-5 ${
                      deliveryMethod === "standard"
                        ? "border-[#470d20] bg-white"
                        : "border-[#470d20]/15 bg-white/40"
                    }`}
                  >
                    <input
                      type="radio"
                      name="delivery"
                      value="standard"
                      checked={deliveryMethod === "standard"}
                      onChange={() => setDeliveryMethod("standard")}
                      className="mt-1 shrink-0 accent-[#470d20]"
                    />
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold">
                        Standard delivery
                      </span>
                      <span className="mt-1 block text-xs leading-5 text-[#80645b]">
                        Regular delivery service
                      </span>
                      <span className="mt-3 block font-mono text-[8px] leading-4 tracking-wider text-[#80645b] sm:text-[9px]">
                        FEE CONFIRMED LATER
                      </span>
                    </span>
                  </label>

                  <label
                    className={`flex min-w-0 cursor-pointer items-start gap-3 rounded-xl border p-4 transition sm:gap-4 sm:p-5 ${
                      deliveryMethod === "express"
                        ? "border-[#470d20] bg-white"
                        : "border-[#470d20]/15 bg-white/40"
                    }`}
                  >
                    <input
                      type="radio"
                      name="delivery"
                      value="express"
                      checked={deliveryMethod === "express"}
                      onChange={() => setDeliveryMethod("express")}
                      className="mt-1 shrink-0 accent-[#470d20]"
                    />
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold">
                        Express delivery
                      </span>
                      <span className="mt-1 block text-xs leading-5 text-[#80645b]">
                        For locations where available
                      </span>
                      <span className="mt-3 block font-mono text-[8px] leading-4 tracking-wider text-[#80645b] sm:text-[9px]">
                        AVAILABILITY TO BE CONFIRMED
                      </span>
                    </span>
                  </label>
                </div>
              </section>

              <div className="border-t border-[#470d20]/15" />

              {/* 04 — Payment method */}
              <section>
                <div className="mb-6 flex items-center gap-3 sm:mb-7 sm:gap-4">
                  <span className="font-mono text-[11px] text-[#b9a58a] sm:text-xs">
                    04
                  </span>
                  <div>
                    <h2 className="font-serif text-[1.65rem] leading-tight sm:text-3xl">
                      Payment method
                    </h2>
                    <p className="mt-1 text-[11px] text-[#80645b] sm:text-xs">
                      Choose your preferred payment option.
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  {paymentMethods.map((method) => (
                    <label
                      key={method.id}
                      className={`flex min-w-0 cursor-pointer items-center gap-3 rounded-xl border p-4 transition sm:gap-4 sm:p-5 ${
                        paymentMethod === method.id
                          ? "border-[#470d20] bg-white"
                          : "border-[#470d20]/15 bg-white/40"
                      }`}
                    >
                      <input
                        type="radio"
                        name="payment"
                        value={method.id}
                        checked={paymentMethod === method.id}
                        onChange={() => setPaymentMethod(method.id)}
                        className="shrink-0 accent-[#470d20]"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold">
                          {method.name}
                        </span>
                        <span className="mt-1 block text-[11px] leading-5 text-[#80645b] sm:text-xs">
                          {method.description}
                        </span>
                      </span>
                      {paymentMethod === method.id && (
                        <CheckCircle2
                          size={18}
                          className="shrink-0 text-[#64152f]"
                        />
                      )}
                    </label>
                  ))}
                </div>
              </section>

              {/* Submit */}
              <div>
                {errorMessage && (
                  <div
                    role="alert"
                    className="mb-5 rounded-xl border border-red-800/20 bg-red-50 p-4 text-xs leading-6 text-red-900 sm:text-sm"
                  >
                    {errorMessage}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting || verifyingCode}
                  className="flex min-h-14 w-full items-center justify-center gap-3 rounded-full bg-[#470d20] px-5 py-4 font-mono text-[9px] tracking-[0.14em] text-[#f1e8d8] transition hover:bg-[#64152f] disabled:cursor-not-allowed disabled:opacity-60 sm:px-8 sm:py-5 sm:text-[10px] sm:tracking-[0.17em]"
                >
                  {submitting ? "PLACING YOUR ORDER..." : "PLACE ORDER"}
                  {submitting ? (
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#f1e8d8]/40 border-t-[#f1e8d8]" />
                  ) : (
                    <ArrowRight size={16} />
                  )}
                </button>

                <p className="mt-4 text-center font-mono text-[8px] leading-5 tracking-wider text-[#80645b] sm:text-[9px]">
                  <LockKeyhole size={11} className="mr-1 inline" />
                  YOUR DETAILS ARE SECURELY SUBMITTED FOR ORDER PLACEMENT
                </p>
              </div>
            </div>

            {/* Right column — Order summary */}
            <aside className="min-w-0 rounded-2xl border border-[#470d20]/15 bg-[#f1e8d8] p-4 sm:p-8 lg:sticky lg:top-8">
              <p className="mb-2 font-mono text-[9px] tracking-[0.2em] text-[#80645b]">
                YOUR SELECTION
              </p>

              <h2 className="mb-6 font-serif text-2xl sm:mb-8 sm:text-3xl">
                Order summary
              </h2>

              <div className="space-y-5 sm:space-y-6">
                {items.map((item) => {
                  const originalPrice = item.originalPrice ?? item.price;
                  const hasDiscount = originalPrice > item.price;
                  const itemSavings =
                    (originalPrice - item.price) * item.quantity;

                  return (
                    <div
                      key={item.id}
                      className="flex min-w-0 gap-3 border-b border-[#470d20]/10 pb-5 sm:gap-4 sm:pb-6"
                    >
                      <div
                        className="h-20 w-16 shrink-0 rounded-lg bg-[#e8dece] bg-cover bg-center sm:h-24 sm:w-20"
                        style={{
                          backgroundImage: `url("${item.image}")`,
                        }}
                      />

                      <div className="flex min-w-0 flex-1 flex-col">
                        <p className="break-words font-serif text-base leading-tight sm:text-lg">
                          {item.name}
                        </p>

                        {item.variantName && (
                          <p className="mt-1 text-[10px] text-[#80645b]">
                            Option: {item.variantName}
                          </p>
                        )}

                        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="font-mono text-[10px] font-semibold text-[#470d20] sm:text-[11px]">
                            {formatPrice(item.price)}
                          </span>

                          {hasDiscount && (
                            <>
                              <span className="font-mono text-[9px] text-[#80645b] line-through sm:text-[10px]">
                                {formatPrice(originalPrice)}
                              </span>
                              {item.discountPercent ? (
                                <span className="rounded-full bg-[#470d20] px-2 py-0.5 font-mono text-[8px] font-semibold tracking-wide text-[#f1e8d8]">
                                  {item.discountPercent}% OFF
                                </span>
                              ) : null}
                            </>
                          )}
                        </div>

                        {hasDiscount && (
                          <p className="mt-1 text-[10px] text-[#80645b]">
                            You save {formatPrice(itemSavings)}
                          </p>
                        )}

                        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
                          <div className="flex shrink-0 items-center rounded-full border border-[#470d20]/20">
                            <button
                              type="button"
                              aria-label={`Decrease ${item.name} quantity`}
                              disabled={item.quantity <= 1 || submitting}
                              onClick={() =>
                                updateQuantity(item.id, item.quantity - 1)
                              }
                              className="p-2 transition hover:bg-white disabled:opacity-30"
                            >
                              <Minus size={11} />
                            </button>

                            <span className="min-w-6 text-center font-mono text-[11px]">
                              {item.quantity}
                            </span>

                            <button
                              type="button"
                              aria-label={`Increase ${item.name} quantity`}
                              disabled={item.quantity >= 10 || submitting}
                              onClick={() =>
                                updateQuantity(item.id, item.quantity + 1)
                              }
                              className="p-2 transition hover:bg-white disabled:opacity-30"
                            >
                              <Plus size={11} />
                            </button>
                          </div>

                          <div className="min-w-0 text-right">
                            <p className="text-[11px] font-semibold tabular-nums sm:text-xs">
                              {formatPrice(item.price * item.quantity)}
                            </p>
                            {hasDiscount && (
                              <p className="mt-0.5 text-[9px] text-[#80645b] line-through sm:text-[10px]">
                                {formatPrice(originalPrice * item.quantity)}
                              </p>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => removeItem(item.id)}
                            disabled={submitting}
                            aria-label={`Remove ${item.name}`}
                            className="rounded-full p-2 text-[#80645b] transition hover:bg-white hover:text-red-800 disabled:opacity-30"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Unified code */}
              <div className="mt-6 rounded-xl border border-[#470d20]/15 bg-white/50 p-4 sm:mt-8 sm:p-5">
                <label
                  htmlFor="checkoutCode"
                  className="mb-3 block font-mono text-[9px] tracking-[0.15em] sm:text-[10px]"
                >
                  APPLY A CODE
                </label>

                <div className="flex flex-col gap-2 min-[380px]:flex-row">
                  <input
                    id="checkoutCode"
                    name="code"
                    type="text"
                    maxLength={64}
                    autoComplete="off"
                    spellCheck={false}
                    value={code}
                    onChange={(event) => {
                      setCode(event.target.value.toUpperCase());
                      setVerifiedCode(null);
                      setCodeMessage("");
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        void handleVerifyCode();
                      }
                    }}
                    placeholder="Enter your code"
                    disabled={submitting || verifyingCode}
                    className="min-w-0 flex-1 rounded-lg border border-[#470d20]/20 bg-white px-3 py-3 text-xs uppercase tracking-wider outline-none transition placeholder:normal-case placeholder:tracking-normal placeholder:text-[#80645b]/60 focus:border-[#470d20] disabled:opacity-60 sm:text-sm"
                  />

                  <button
                    type="button"
                    onClick={() => void handleVerifyCode()}
                    disabled={
                      submitting || verifyingCode || !code.trim()
                    }
                    className="w-full shrink-0 rounded-full bg-[#470d20] px-4 py-3 font-mono text-[9px] tracking-wider text-[#f1e8d8] transition hover:bg-[#64152f] disabled:cursor-not-allowed disabled:opacity-50 min-[380px]:w-auto"
                  >
                    {verifyingCode
                      ? "CHECKING..."
                      : codeIsApplied
                        ? "APPLIED"
                        : "APPLY"}
                  </button>
                </div>

                {codeMessage && (
                  <p
                    role="status"
                    className={`mt-3 text-xs leading-5 ${
                      codeIsApplied ? "text-green-800" : "text-red-800"
                    }`}
                  >
                    {codeMessage}
                  </p>
                )}

                {codeIsApplied && verifiedCode && (
                  <div className="mt-3 flex items-center justify-between gap-3 rounded-lg bg-[#f1e8d8] px-3 py-2.5">
                    <div className="min-w-0">
                      <p className="font-mono text-[9px] tracking-wider text-[#80645b]">
                        {getCodeTypeLabel(verifiedCode.codeType).toUpperCase()}
                      </p>
                      <p className="mt-1 break-all text-xs font-semibold">
                        {verifiedCode.code}
                      </p>
                    </div>
                    <CheckCircle2
                      size={17}
                      className="shrink-0 text-[#64152f]"
                    />
                  </div>
                )}

                <p className="mt-3 text-[11px] leading-5 text-[#80645b] sm:text-xs">
                  Enter an eligible AURELIS code to apply its available
                  discount or benefit to your order.
                </p>
              </div>

              {/* Price breakdown */}
              <div className="mt-6 space-y-3 text-xs sm:mt-8 sm:space-y-4 sm:text-sm">
                <div className="flex items-start justify-between gap-3">
                  <span className="text-[#80645b]">Original subtotal</span>
                  <span className="shrink-0 font-medium tabular-nums">
                    {formatPrice(originalSubtotal)}
                  </span>
                </div>

                {productSavings > 0 && (
                  <div className="flex items-start justify-between gap-3 text-green-800">
                    <span>Product discounts</span>
                    <span className="shrink-0 font-medium tabular-nums">
                      -{formatPrice(productSavings)}
                    </span>
                  </div>
                )}

                <div className="flex items-start justify-between gap-3">
                  <span className="text-[#80645b]">Discounted subtotal</span>
                  <span className="shrink-0 font-medium tabular-nums">
                    {formatPrice(subtotal)}
                  </span>
                </div>

                {codeIsApplied && verifiedCode && appliedCodeDiscount > 0 && (
                  <div className="flex items-start justify-between gap-3 text-green-800">
                    <span className="min-w-0">
                      {verifiedCode.codeType === "review_reward"
                        ? "Review reward (30% OFF)"
                        : verifiedCode.codeType === "promo"
                          ? "Promo code discount"
                          : "Gift card applied"}
                    </span>
                    <span className="shrink-0 font-medium tabular-nums">
                      -{formatPrice(appliedCodeDiscount)}
                    </span>
                  </div>
                )}

                {codeIsApplied &&
                  verifiedCode?.codeType === "gift" &&
                  giftBalance !== null && (
                    <div className="flex items-start justify-between gap-3 text-[#80645b]">
                      <span>Gift card balance</span>
                      <span className="shrink-0 font-medium tabular-nums">
                        {formatPrice(giftBalance)}
                      </span>
                    </div>
                  )}

                <div className="flex items-start justify-between gap-3">
                  <span className="text-[#80645b]">Delivery fee</span>
                  <span className="max-w-[55%] text-right text-[10px] leading-5 text-[#80645b] sm:text-xs">
                    {selectedDistrict
                      ? "Rate pending setup"
                      : "Select district first"}
                  </span>
                </div>

                <div className="border-t border-[#470d20]/20 pt-4 sm:pt-5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-serif text-lg sm:text-xl">
                      Estimated total
                    </span>
                    <span className="shrink-0 font-serif text-xl tabular-nums sm:text-2xl">
                      {formatPrice(estimatedTotal)}
                    </span>
                  </div>

                  <p className="mt-2 text-right text-[9px] leading-5 text-[#80645b] sm:text-[10px]">
                    {codeIsApplied && verifiedCode?.codeType === "gift"
                      ? "Gift card balance is applied at checkout. Final delivery charges are confirmed separately."
                      : codeIsApplied
                        ? "Your code benefit is applied. Delivery fee is confirmed separately."
                        : "Product discounts applied. Delivery fee confirmed separately."}
                  </p>
                </div>
              </div>

              {/* Security note */}
              <div className="mt-6 border-t border-[#470d20]/15 pt-5 sm:mt-8 sm:pt-6">
                <div className="flex items-start gap-3">
                  <ShieldCheck
                    size={19}
                    strokeWidth={1.4}
                    className="shrink-0 text-[#80645b]"
                  />
                  <p className="text-[11px] leading-5 text-[#80645b] sm:text-xs sm:leading-6">
                    Your order will be saved once submitted. Online payment
                    options are recorded as pending; no payment gateway is
                    connected yet. Delivery charges will be confirmed
                    separately.
                  </p>
                </div>
              </div>

              <Link
                href="/shop"
                className="mt-6 flex min-h-12 items-center justify-center gap-2 rounded-full border border-[#470d20]/25 px-4 py-3 font-mono text-[9px] tracking-[0.15em] transition hover:bg-white/60 sm:mt-7 sm:py-4"
              >
                <ArrowLeft size={13} />
                BACK TO SHOP
              </Link>
            </aside>
          </form>
        )}
      </section>
    </main>
  );
}
