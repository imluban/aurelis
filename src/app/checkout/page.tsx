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

type VerifiedReward = {
  code: string;
  email: string;
  subtotal: number;
  discount: number;
};

export default function CheckoutPage() {
  const router = useRouter();
  const { items, updateQuantity, removeItem } = useCart();

  const [deliveryMethod, setDeliveryMethod] = useState("standard");
  const [paymentMethod, setPaymentMethod] = useState("cod");
  const [selectedDistrictId, setSelectedDistrictId] = useState("");
  const [selectedPoliceStationId, setSelectedPoliceStationId] = useState("");
  const [rewardCode, setRewardCode] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [verifiedReward, setVerifiedReward] = useState<VerifiedReward | null>(
    null,
  );
  const [verifyingReward, setVerifyingReward] = useState(false);
  const [rewardMessage, setRewardMessage] = useState("");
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

  // Current selling prices after product and scheduled discounts.
  const subtotal = items.reduce(
    (total, item) => total + item.price * item.quantity,
    0,
  );

  // Original prices before product discounts.
  const originalSubtotal = items.reduce(
    (total, item) => total + (item.originalPrice ?? item.price) * item.quantity,
    0,
  );

  const productSavings = Math.max(0, originalSubtotal - subtotal);

  const rewardIsApplied =
    verifiedReward !== null &&
    verifiedReward.code === rewardCode.trim().toUpperCase() &&
    verifiedReward.email === customerEmail.trim().toLowerCase() &&
    verifiedReward.subtotal === subtotal;

  // The review reward is applied after normal product discounts.
  const rewardDiscount = rewardIsApplied ? verifiedReward.discount : 0;
  const estimatedTotal = subtotal - rewardDiscount;

  async function handleVerifyReward() {
    const code = rewardCode.trim().toUpperCase();
    const email = customerEmail.trim().toLowerCase();

    setRewardMessage("");
    setVerifiedReward(null);

    if (!code) {
      setRewardMessage("Please enter your reward code.");
      return;
    }

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setRewardMessage("Please enter a valid checkout email first.");
      return;
    }

    if (subtotal <= 0) {
      setRewardMessage("Your shopping bag is empty.");
      return;
    }

    setVerifyingReward(true);

    try {
      const response = await fetch("/api/rewards/verify", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          rewardCode: code,
          customerEmail: email,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        setRewardMessage(
          result.message || "Unable to verify your reward code.",
        );
        return;
      }

      const discount = Math.round(subtotal * 0.3);

      setVerifiedReward({
        code,
        email,
        subtotal,
        discount,
      });

      setRewardMessage("Your 30% reward has been applied!");
    } catch {
      setRewardMessage("Connection error. Please try again.");
    } finally {
      setVerifyingReward(false);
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

    if (rewardCode.trim() && !rewardIsApplied) {
      setErrorMessage(
        "Please verify your reward code before placing your order.",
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
      rewardCode: rewardIsApplied ? rewardCode.trim().toUpperCase() : "",
      // Prices are deliberately not sent by the client.
      // The server calculates and verifies all order prices.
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
    <main className="min-h-screen bg-[#f8f4ed] text-[#470d20]">
      <section className="bg-[#350817] px-5 pb-12 pt-16 text-[#f1e8d8] sm:pb-16 sm:pt-32">
        <div className="container-main">
          <Link
            href="/shop"
            className="mb-8 inline-flex items-center gap-2 font-mono text-[10px] tracking-[0.14em] text-[#d2bea5] transition hover:text-white"
          >
            <ArrowLeft size={14} />
            CONTINUE SHOPPING
          </Link>

          <p className="mb-3 font-mono text-[10px] tracking-[0.25em] text-[#d2bea5]">
            THE FINAL STEP
          </p>

          <h1 className="font-serif text-5xl leading-none sm:text-7xl">
            Your order,
            <br />
            <span className="italic text-[#d2bea5]">
              beautifully considered.
            </span>
          </h1>

          <p className="mt-5 max-w-xl text-sm leading-7 text-[#f1e8d8]/70">
            A few details, and your chosen pieces will be one step closer to
            you.
          </p>
        </div>
      </section>

      <section className="container-main py-12 sm:py-16">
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
              className="mt-8 inline-flex items-center gap-3 rounded-sm bg-[#470d20] px-8 py-4 font-mono text-[10px] tracking-[0.15em] text-[#f1e8d8] transition hover:bg-[#64152f]"
            >
              EXPLORE THE SHOP
              <ArrowRight size={15} />
            </Link>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="grid items-start gap-12 lg:grid-cols-[1.4fr_0.8fr]"
          >
            <div className="space-y-12">
              <section>
                <div className="mb-7 flex items-center gap-4">
                  <span className="font-mono text-xs text-[#b9a58a]">01</span>
                  <div>
                    <h2 className="font-serif text-3xl">Your details</h2>
                    <p className="mt-1 text-xs text-[#80645b]">
                      Who should we deliver your order to?
                    </p>
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="fullName"
                      className="mb-2 block font-mono text-[10px] tracking-wider"
                    >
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
                      className="w-full rounded-sm border border-[#470d20]/20 bg-white/60 px-4 py-4 text-sm outline-none transition placeholder:text-[#80645b]/60 focus:border-[#470d20]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="phone"
                      className="mb-2 block font-mono text-[10px] tracking-wider"
                    >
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
                      className="w-full rounded-sm border border-[#470d20]/20 bg-white/60 px-4 py-4 text-sm outline-none transition placeholder:text-[#80645b]/60 focus:border-[#470d20]"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="email"
                      className="mb-2 block font-mono text-[10px] tracking-wider"
                    >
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
                        setVerifiedReward(null);
                        setRewardMessage("");
                      }}
                      className="w-full rounded-sm border border-[#470d20]/20 bg-white/60 px-4 py-4 text-sm outline-none transition placeholder:text-[#80645b]/60 focus:border-[#470d20]"
                    />
                    <p className="mt-2 text-xs leading-5 text-[#80645b]">
                      Use an email you can access. It will be needed to verify
                      your order when submitting a product review. Reward codes
                      must also be redeemed using their registered email.
                    </p>
                  </div>
                </div>
              </section>

              <div className="border-t border-[#470d20]/15" />

              <section>
                <div className="mb-7 flex items-center gap-4">
                  <span className="font-mono text-xs text-[#b9a58a]">02</span>
                  <div>
                    <h2 className="font-serif text-3xl">Delivery address</h2>
                    <p className="mt-1 text-xs text-[#80645b]">
                      Where should your order arrive?
                    </p>
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="district"
                      className="mb-2 block font-mono text-[10px] tracking-wider"
                    >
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
                      className="w-full rounded-sm border border-[#470d20]/20 bg-white/60 px-4 py-4 text-sm outline-none transition focus:border-[#470d20]"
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
                      <p className="mt-2 text-xs text-[#80645b]">
                        {selectedDistrict.name} · {selectedDivision} Division
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="policeStation"
                      className="mb-2 block font-mono text-[10px] tracking-wider"
                    >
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
                      className="w-full rounded-sm border border-[#470d20]/20 bg-white/60 px-4 py-4 text-sm outline-none transition focus:border-[#470d20] disabled:cursor-not-allowed disabled:opacity-60"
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
                      <p className="mt-2 text-xs text-[#80645b]">
                        Steadfast destination ID: {selectedPoliceStation.id}
                      </p>
                    )}
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="address"
                      className="mb-2 block font-mono text-[10px] tracking-wider"
                    >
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
                      className="w-full resize-y rounded-sm border border-[#470d20]/20 bg-white/60 px-4 py-4 text-sm outline-none transition placeholder:text-[#80645b]/60 focus:border-[#470d20]"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="notes"
                      className="mb-2 block font-mono text-[10px] tracking-wider"
                    >
                      DELIVERY NOTES{" "}
                      <span className="text-[#80645b]">(OPTIONAL)</span>
                    </label>
                    <textarea
                      id="notes"
                      name="notes"
                      maxLength={2000}
                      rows={2}
                      placeholder="Landmark, preferred delivery time, etc."
                      className="w-full resize-y rounded-sm border border-[#470d20]/20 bg-white/60 px-4 py-4 text-sm outline-none transition placeholder:text-[#80645b]/60 focus:border-[#470d20]"
                    />
                  </div>
                </div>
              </section>

              <div className="border-t border-[#470d20]/15" />

              <section>
                <div className="mb-7 flex items-center gap-4">
                  <span className="font-mono text-xs text-[#b9a58a]">03</span>
                  <div>
                    <h2 className="font-serif text-3xl">Delivery method</h2>
                    <p className="mt-1 text-xs text-[#80645b]">
                      Choose how you would like to receive your order.
                    </p>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label
                    className={`flex cursor-pointer items-start gap-4 rounded-sm border p-5 transition ${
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
                      className="mt-1 accent-[#470d20]"
                    />
                    <span>
                      <span className="block text-sm font-semibold">
                        Standard delivery
                      </span>
                      <span className="mt-1 block text-xs leading-5 text-[#80645b]">
                        Regular delivery service
                      </span>
                      <span className="mt-3 block font-mono text-[9px] tracking-wider text-[#80645b]">
                        FEE CONFIRMED LATER
                      </span>
                    </span>
                  </label>

                  <label
                    className={`flex cursor-pointer items-start gap-4 rounded-sm border p-5 transition ${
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
                      className="mt-1 accent-[#470d20]"
                    />
                    <span>
                      <span className="block text-sm font-semibold">
                        Express delivery
                      </span>
                      <span className="mt-1 block text-xs leading-5 text-[#80645b]">
                        For locations where available
                      </span>
                      <span className="mt-3 block font-mono text-[9px] tracking-wider text-[#80645b]">
                        AVAILABILITY TO BE CONFIRMED
                      </span>
                    </span>
                  </label>
                </div>
              </section>

              <div className="border-t border-[#470d20]/15" />

              <section>
                <div className="mb-7 flex items-center gap-4">
                  <span className="font-mono text-xs text-[#b9a58a]">04</span>
                  <div>
                    <h2 className="font-serif text-3xl">Payment method</h2>
                    <p className="mt-1 text-xs text-[#80645b]">
                      Choose your preferred payment option.
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  {paymentMethods.map((method) => (
                    <label
                      key={method.id}
                      className={`flex cursor-pointer items-center gap-4 rounded-sm border p-5 transition ${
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
                        className="accent-[#470d20]"
                      />
                      <span className="flex-1">
                        <span className="block text-sm font-semibold">
                          {method.name}
                        </span>
                        <span className="mt-1 block text-xs text-[#80645b]">
                          {method.description}
                        </span>
                      </span>
                      {paymentMethod === method.id && (
                        <CheckCircle2 size={18} className="text-[#64152f]" />
                      )}
                    </label>
                  ))}
                </div>
              </section>

              <div>
                {errorMessage && (
                  <div
                    role="alert"
                    className="mb-5 rounded-sm border border-red-800/20 bg-red-50 p-4 text-sm leading-6 text-red-900"
                  >
                    {errorMessage}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting || verifyingReward}
                  className="flex w-full items-center justify-center gap-3 rounded-sm bg-[#470d20] px-8 py-5 font-mono text-[10px] tracking-[0.17em] text-[#f1e8d8] transition hover:bg-[#64152f] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? "PLACING YOUR ORDER..." : "PLACE ORDER"}
                  {submitting ? (
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#f1e8d8]/40 border-t-[#f1e8d8]" />
                  ) : (
                    <ArrowRight size={16} />
                  )}
                </button>

                <p className="mt-4 text-center font-mono text-[9px] tracking-wider text-[#80645b]">
                  <LockKeyhole size={11} className="mr-1 inline" />
                  YOUR DETAILS ARE SECURELY SUBMITTED FOR ORDER PLACEMENT
                </p>
              </div>
            </div>

            <aside className="rounded-sm border border-[#470d20]/15 bg-[#f1e8d8] p-6 sm:p-8 lg:sticky lg:top-8">
              <p className="mb-3 font-mono text-[9px] tracking-[0.2em] text-[#80645b]">
                YOUR SELECTION
              </p>

              <h2 className="mb-8 font-serif text-3xl">Order summary</h2>

              <div className="space-y-6">
                {items.map((item) => {
                  const originalPrice = item.originalPrice ?? item.price;
                  const hasDiscount = originalPrice > item.price;
                  const itemSavings =
                    (originalPrice - item.price) * item.quantity;

                  return (
                    <div
                      key={item.id}
                      className="flex gap-4 border-b border-[#470d20]/10 pb-6"
                    >
                      <div
                        className="h-24 w-20 shrink-0 bg-[#e8dece] bg-cover bg-center"
                        style={{
                          backgroundImage: `url("${item.image}")`,
                        }}
                      />

                      <div className="flex min-w-0 flex-1 flex-col">
                        <p className="font-serif text-lg leading-tight">
                          {item.name}
                        </p>

                        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="font-mono text-[11px] font-semibold text-[#470d20]">
                            {formatPrice(item.price)}
                          </span>

                          {hasDiscount && (
                            <>
                              <span className="font-mono text-[10px] text-[#80645b] line-through">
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

                        <div className="mt-auto flex items-center justify-between pt-3">
                          <div className="flex items-center rounded-sm border border-[#470d20]/20">
                            <button
                              type="button"
                              aria-label={`Decrease ${item.name} quantity`}
                              disabled={item.quantity <= 1 || submitting}
                              onClick={() =>
                                updateQuantity(item.id, item.quantity - 1)
                              }
                              className="p-2 transition hover:bg-white disabled:opacity-30"
                            >
                              <Minus size={12} />
                            </button>

                            <span className="min-w-7 text-center font-mono text-xs">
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
                              <Plus size={12} />
                            </button>
                          </div>

                          <div className="text-right">
                            <p className="text-xs font-semibold tabular-nums">
                              {formatPrice(item.price * item.quantity)}
                            </p>
                            {hasDiscount && (
                              <p className="mt-0.5 text-[10px] text-[#80645b] line-through">
                                {formatPrice(originalPrice * item.quantity)}
                              </p>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => removeItem(item.id)}
                            disabled={submitting}
                            aria-label={`Remove ${item.name}`}
                            className="p-2 text-[#80645b] transition hover:text-red-800 disabled:opacity-30"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-8 rounded-sm border border-[#470d20]/15 bg-white/50 p-5">
                <label
                  htmlFor="rewardCode"
                  className="mb-3 block font-mono text-[10px] tracking-[0.15em]"
                >
                  REVIEW REWARD CODE
                </label>

                <div className="flex gap-2">
                  <input
                    id="rewardCode"
                    name="rewardCode"
                    type="text"
                    maxLength={64}
                    autoComplete="off"
                    spellCheck={false}
                    value={rewardCode}
                    onChange={(event) => {
                      setRewardCode(event.target.value.toUpperCase());
                      setVerifiedReward(null);
                      setRewardMessage("");
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        void handleVerifyReward();
                      }
                    }}
                    placeholder="Enter your reward code"
                    disabled={submitting || verifyingReward}
                    className="min-w-0 flex-1 rounded-sm border border-[#470d20]/20 bg-white px-3 py-3 text-sm uppercase tracking-wider outline-none transition placeholder:normal-case placeholder:tracking-normal placeholder:text-[#80645b]/60 focus:border-[#470d20] disabled:opacity-60"
                  />

                  <button
                    type="button"
                    onClick={() => void handleVerifyReward()}
                    disabled={
                      submitting || verifyingReward || !rewardCode.trim()
                    }
                    className="shrink-0 rounded-sm bg-[#470d20] px-4 py-3 font-mono text-[9px] tracking-wider text-[#f1e8d8] transition hover:bg-[#64152f] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {verifyingReward
                      ? "CHECKING..."
                      : rewardIsApplied
                        ? "APPLIED"
                        : "VERIFY"}
                  </button>
                </div>

                {rewardMessage && (
                  <p
                    role="status"
                    className={`mt-3 text-xs leading-5 ${
                      rewardIsApplied ? "text-green-800" : "text-red-800"
                    }`}
                  >
                    {rewardMessage}
                  </p>
                )}

                <p className="mt-3 text-xs leading-5 text-[#80645b]">
                  Get 30% off your product subtotal. Delivery charges are
                  excluded. Use the email address registered to your reward.
                </p>
              </div>

              <div className="mt-8 space-y-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#80645b]">Original subtotal</span>
                  <span className="font-medium tabular-nums">
                    {formatPrice(originalSubtotal)}
                  </span>
                </div>

                {productSavings > 0 && (
                  <div className="flex justify-between gap-4 text-green-800">
                    <span>Product discounts</span>
                    <span className="font-medium tabular-nums">
                      -{formatPrice(productSavings)}
                    </span>
                  </div>
                )}

                <div className="flex justify-between">
                  <span className="text-[#80645b]">Discounted subtotal</span>
                  <span className="font-medium tabular-nums">
                    {formatPrice(subtotal)}
                  </span>
                </div>

                {rewardIsApplied && (
                  <div className="flex justify-between gap-4 text-green-800">
                    <span>Review reward (30% OFF)</span>
                    <span className="font-medium tabular-nums">
                      -{formatPrice(rewardDiscount)}
                    </span>
                  </div>
                )}

                <div className="flex justify-between gap-4">
                  <span className="text-[#80645b]">Delivery fee</span>
                  <span className="text-right text-xs text-[#80645b]">
                    {selectedDistrict
                      ? "Rate pending setup"
                      : "Select district first"}
                  </span>
                </div>

                <div className="border-t border-[#470d20]/20 pt-5">
                  <div className="flex items-center justify-between">
                    <span className="font-serif text-xl">Estimated total</span>
                    <span className="font-serif text-2xl tabular-nums">
                      {formatPrice(estimatedTotal)}
                    </span>
                  </div>

                  <p className="mt-2 text-right text-[10px] text-[#80645b]">
                    {rewardIsApplied
                      ? "Product discounts and 30% reward applied. Delivery fee confirmed separately."
                      : "Product discounts applied. Delivery fee confirmed separately."}
                  </p>
                </div>
              </div>

              <div className="mt-8 border-t border-[#470d20]/15 pt-6">
                <div className="flex items-start gap-3">
                  <ShieldCheck
                    size={20}
                    strokeWidth={1.4}
                    className="shrink-0 text-[#80645b]"
                  />
                  <p className="text-xs leading-6 text-[#80645b]">
                    Your order will be saved once submitted. Online payment
                    options are recorded as pending; no payment gateway is
                    connected yet. Delivery charges will be confirmed
                    separately.
                  </p>
                </div>
              </div>

              <Link
                href="/shop"
                className="mt-7 flex items-center justify-center gap-2 rounded-sm border border-[#470d20]/25 py-4 font-mono text-[9px] tracking-[0.15em] transition hover:bg-white/60"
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
