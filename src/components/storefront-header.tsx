"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { useCart } from "@/components/cart-provider";
import { formatPrice } from "@/lib/products";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  Menu,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  X,
} from "lucide-react";

const categories = [
  {
    number: "01",
    label: "Fashion & Accessories",
    href: "/categories/fashion-accessories",
    description: "Personal style, thoughtfully selected.",
  },
  {
    number: "02",
    label: "Electronics & Gadgets",
    href: "/categories/electronics-gadgets",
    description: "Technology for the way you live.",
  },
  {
    number: "03",
    label: "Home & Living",
    href: "/categories/home-living",
    description: "Make room for better living.",
  },
  {
    number: "04",
    label: "Beauty & Personal Care",
    href: "/categories/beauty-personal-care",
    description: "Everyday rituals, elevated.",
  },
  {
    number: "05",
    label: "Lifestyle & Everyday Essentials",
    href: "/categories/lifestyle-essentials",
    description: "The little things that matter.",
  },
];

const announcements = [
  "Fresh finds just landed. Take a look.",
  "Nationwide Cash on Delivery",
  "Enjoy 30% off selected items",
  "A Complimentary Gift on 2+ Items",
];

function getItemDiscount(item: {
  price: number;
  originalPrice?: number | null;
  discountPercent?: number;
}) {
  const originalPrice = item.originalPrice ?? item.price;

  if (originalPrice <= item.price || originalPrice <= 0) {
    return 0;
  }

  return (
    item.discountPercent ??
    Math.round(((originalPrice - item.price) / originalPrice) * 100)
  );
}

export default function StorefrontHeader() {
  const pathname = usePathname();

  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [bagOpen, setBagOpen] = useState(false);
  const [promoTabVisible, setPromoTabVisible] = useState(true);

  const headerRef = useRef<HTMLElement>(null);
  const hoverCloseTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );

  const { items, updateQuantity, removeItem } = useCart();

  const itemCount = items.reduce((total, item) => total + item.quantity, 0);

  const subtotal = items.reduce(
    (total, item) => total + item.price * item.quantity,
    0,
  );

  const originalSubtotal = items.reduce(
    (total, item) => total + (item.originalPrice ?? item.price) * item.quantity,
    0,
  );

  const totalSavings = Math.max(0, originalSubtotal - subtotal);

  function closeAll() {
    if (hoverCloseTimeoutRef.current) {
      clearTimeout(hoverCloseTimeoutRef.current);
      hoverCloseTimeoutRef.current = null;
    }

    setMenuOpen(false);
    setSearchOpen(false);
    setBagOpen(false);
  }

  function togglePanel(panel: "menu" | "search" | "bag") {
    if (hoverCloseTimeoutRef.current) {
      clearTimeout(hoverCloseTimeoutRef.current);
      hoverCloseTimeoutRef.current = null;
    }

    setMenuOpen(panel === "menu" ? !menuOpen : false);
    setSearchOpen(panel === "search" ? !searchOpen : false);
    setBagOpen(panel === "bag" ? !bagOpen : false);
  }

  function handleDiscoverMouseEnter() {
    if (hoverCloseTimeoutRef.current) {
      clearTimeout(hoverCloseTimeoutRef.current);
      hoverCloseTimeoutRef.current = null;
    }

    setMenuOpen(true);
    setSearchOpen(false);
    setBagOpen(false);
  }

  function handleDiscoverMouseLeave() {
    if (hoverCloseTimeoutRef.current) {
      clearTimeout(hoverCloseTimeoutRef.current);
    }

    hoverCloseTimeoutRef.current = setTimeout(() => {
      setMenuOpen(false);
      hoverCloseTimeoutRef.current = null;
    }, 180);
  }

  useEffect(() => {
    if (!menuOpen && !searchOpen && !bagOpen) return;

    function handleOutsideClick(event: PointerEvent) {
      if (
        headerRef.current &&
        !headerRef.current.contains(event.target as Node)
      ) {
        closeAll();
      }
    }

    document.addEventListener("pointerdown", handleOutsideClick);

    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick);
    };
  }, [menuOpen, searchOpen, bagOpen]);

  useEffect(() => {
    return () => {
      if (hoverCloseTimeoutRef.current) {
        clearTimeout(hoverCloseTimeoutRef.current);
      }
    };
  }, []);

  const navItemClass =
    "relative flex h-9 w-full appearance-none items-center justify-center rounded-full border border-transparent bg-transparent p-0 font-sans text-[10px] font-bold leading-none tracking-[0.12em] uppercase text-[#470d20] no-underline shadow-none outline-none transition-colors duration-200 hover:border-[#470d20]/15 hover:bg-[#470d20]/[0.07] hover:text-[#9b6b70] focus-visible:outline-none";

  const activeNavStyle = {
    backgroundColor: "#470d20",
    color: "#f1e8d8",
    borderColor: "#470d20",
  };

  return (
    <>
      {/* ANNOUNCEMENT BAR */}
      <div className="fixed inset-x-0 top-0 z-[60] h-[30px] overflow-hidden bg-[#350817] text-[#f1e8d8]">
        <Link
          href="/shop"
          aria-label="Shop AURELIS"
          className="flex h-full w-full items-center overflow-hidden"
        >
          <motion.div
            className="flex w-max shrink-0"
            initial={{ x: 0 }}
            animate={{ x: "-50%" }}
            transition={{
              duration: 72,
              ease: "linear",
              repeat: Infinity,
              repeatType: "loop",
            }}
          >
            {[0, 1].map((copy) => (
              <div
                key={copy}
                aria-hidden={copy === 1}
                className="flex w-max shrink-0 items-center"
              >
                {Array.from({ length: 4 }).map((_, repetition) => (
                  <div key={repetition} className="flex shrink-0 items-center">
                    {announcements.map((announcement, index) => (
                      <span
                        key={`${repetition}-${index}`}
                        className="flex shrink-0 items-center whitespace-nowrap font-mono text-[9px] font-medium tracking-[0.13em] uppercase sm:text-[10px]"
                      >
                        <span className="px-5">{announcement}</span>
                        <span aria-hidden="true" className="px-1">
                          •
                        </span>
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            ))}
          </motion.div>
        </Link>
      </div>

      {/* FIXED PROMOTIONAL TAB */}
      {promoTabVisible && (
        <div className="group fixed left-0 top-[58%] z-[55] flex -translate-y-1/2 flex-col items-center overflow-hidden rounded-r-md bg-[#d2bea5] px-2 py-3 text-[#350817] shadow-[0_5px_25px_rgba(35,5,15,0.18)] sm:px-2.5">
          {/* HOVER SHINE */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -translate-x-[150%] skew-x-[-20deg] bg-gradient-to-r from-transparent via-[#fff8e9]/65 to-transparent opacity-0 transition-all duration-700 ease-out group-hover:translate-x-[150%] group-hover:opacity-100"
          />

          <button
            type="button"
            aria-label="Close promotion"
            onClick={() => setPromoTabVisible(false)}
            className="relative z-10 mb-3 flex h-5 w-5 items-center justify-center transition-opacity hover:opacity-60"
          >
            <X size={15} />
          </button>

          <Link
            href="/offers"
            className="relative z-10 rotate-180 font-mono text-[9px] font-bold tracking-[0.14em] uppercase [writing-mode:vertical-rl]"
          >
            UP TO 30% OFF
          </Link>
        </div>
      )}

      <header
        ref={headerRef}
        className="fixed top-[38px] left-1/2 z-50 w-[calc(100%-24px)] max-w-[1160px] -translate-x-1/2 rounded-full border border-[#d2bea5]/55 bg-[#f1e8d8]/85 text-[#470d20] shadow-[0_12px_45px_rgba(35,5,15,0.18)] backdrop-blur-2xl sm:w-[calc(100%-48px)] lg:w-[calc(100%-100px)]"
      >
        {/* MAIN NAVIGATION */}
        <div className="mx-auto flex h-[62px] items-center justify-between rounded-full px-2.5 sm:px-5 lg:px-7">
          {/* DESKTOP LINKS */}
          <nav className="hidden h-full w-[360px] grid-cols-3 items-center gap-1 lg:grid">
            <Link
              href="#discover"
              role="button"
              aria-expanded={menuOpen}
              onMouseEnter={handleDiscoverMouseEnter}
              onMouseLeave={handleDiscoverMouseLeave}
              onClick={(event) => {
                event.preventDefault();
                togglePanel("menu");
              }}
              className={navItemClass}
              style={menuOpen ? activeNavStyle : undefined}
            >
              <span>Discover</span>
              <ChevronDown
                size={12}
                className={`pointer-events-none absolute right-3 transition-transform duration-300 ${
                  menuOpen ? "rotate-180" : ""
                }`}
              />
            </Link>

            <Link
              href="/collections"
              onClick={closeAll}
              className={navItemClass}
              style={pathname === "/collections" ? activeNavStyle : undefined}
            >
              Collections
            </Link>

            <Link
              href="/about"
              onClick={closeAll}
              className={navItemClass}
              style={pathname === "/about" ? activeNavStyle : undefined}
            >
              Our Story
            </Link>
          </nav>

          {/* MOBILE MENU BUTTON */}
          <button
            type="button"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            onClick={() => togglePanel("menu")}
            className="flex items-center gap-2 text-[#470d20] transition-colors hover:text-[#9b6b70] lg:hidden"
          >
            {menuOpen ? <X size={21} /> : <Menu size={21} />}

            <span className="hidden font-mono text-[9px] tracking-[0.15em] uppercase sm:inline">
              Menu
            </span>
          </button>

          {/* BRAND LOGO */}
          <Link
            href="/"
            onClick={closeAll}
            aria-label="AURELIS homepage"
            className="absolute left-1/2 flex -translate-x-1/2 items-center justify-center"
          >
            <Image
              src="/aurelis-logo.png"
              alt="AURELIS"
              width={180}
              height={60}
              priority
              className="!h-[30px] !w-[104px] object-contain sm:!h-[34px] sm:!w-[145px]"
            />
          </Link>

          {/* ACTION ICONS */}
          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              aria-label="Open search"
              aria-expanded={searchOpen}
              onClick={() => togglePanel("search")}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-transparent bg-transparent text-[#470d20] transition-colors duration-200 hover:border-[#470d20]/15 hover:bg-[#470d20]/[0.07] hover:text-[#9b6b70]"
              style={searchOpen ? activeNavStyle : undefined}
            >
              <Search size={18} strokeWidth={1.7} />
            </button>

            <button
              type="button"
              aria-label={`Open shopping bag, ${itemCount} items`}
              aria-expanded={bagOpen}
              data-cart-animation-target="true"
              onClick={() => togglePanel("bag")}
              className="relative flex h-9 w-9 items-center justify-center rounded-full border border-transparent bg-transparent text-[#470d20] transition-colors duration-200 hover:border-[#470d20]/15 hover:bg-[#470d20]/[0.07] hover:text-[#9b6b70]"
              style={bagOpen ? activeNavStyle : undefined}
            >
              <ShoppingBag size={18} strokeWidth={1.7} />

              {itemCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#470d20] px-1 text-[9px] text-[#f1e8d8]">
                  {itemCount > 99 ? "99+" : itemCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* DESKTOP DISCOVER DROPDOWN */}
        <AnimatePresence>
          {menuOpen && (
            <motion.div
              onMouseEnter={handleDiscoverMouseEnter}
              onMouseLeave={handleDiscoverMouseLeave}
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              className="absolute top-[calc(100%+12px)] right-0 left-0 hidden overflow-hidden rounded-[26px] border border-[#d2bea5]/25 bg-[#470d20] text-[#f1e8d8] shadow-[0_20px_60px_rgba(35,5,15,0.3)] lg:block"
            >
              <div className="mx-auto grid max-w-[1600px] grid-cols-[1.4fr_0.8fr] gap-16 px-16 py-12">
                <div>
                  <div className="mb-9 flex items-end justify-between gap-6">
                    <div>
                      <p className="font-mono text-[9px] tracking-[0.2em] text-[#b9a58a]">
                        THE AURELIS DIRECTORY
                      </p>

                      <h2 className="mt-3 font-serif text-4xl text-[#f1e8d8]">
                        Explore our world.
                      </h2>
                    </div>

                    <Link
                      href="/shop"
                      onClick={closeAll}
                      className="mb-1 flex shrink-0 items-center gap-2 text-[9px] tracking-[0.15em] text-[#d2bea5] uppercase transition-colors hover:text-white"
                    >
                      View all products
                      <ArrowUpRight size={15} />
                    </Link>
                  </div>

                  <div className="grid grid-cols-2 gap-x-10">
                    {categories.map((category) => (
                      <Link
                        key={category.number}
                        href={category.href}
                        onClick={closeAll}
                        className="group flex items-start gap-4 border-t border-white/15 py-5"
                      >
                        <span className="pt-1 font-mono text-[9px] text-[#b9a58a]">
                          {category.number}
                        </span>

                        <div>
                          <h3 className="font-serif text-xl text-[#f1e8d8] transition-colors group-hover:text-[#d2bea5]">
                            {category.label}
                          </h3>

                          <p className="mt-1 text-xs text-[#d0bdb5]">
                            {category.description}
                          </p>
                        </div>

                        <ArrowUpRight
                          size={15}
                          className="ml-auto shrink-0 text-[#b9a58a] opacity-0 transition-all group-hover:translate-x-1 group-hover:opacity-100"
                        />
                      </Link>
                    ))}
                  </div>
                </div>

                <div className="relative flex min-h-[330px] flex-col justify-end overflow-hidden rounded-[22px] bg-[#350817] p-8">
                  <div
                    className="absolute inset-0 bg-cover bg-center opacity-55 transition-transform duration-700 hover:scale-105"
                    style={{
                      backgroundImage:
                        "linear-gradient(0deg,rgba(35,5,15,.95), rgba(71,13,32,.15) 85%), url('https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1000&q=85')",
                    }}
                  />

                  <div className="relative z-10">
                    <p className="font-mono text-[9px] tracking-[0.2em] text-[#d2bea5]">
                      THE AURELIS EXPERIENCE
                    </p>

                    <h3 className="mt-3 max-w-[300px] font-serif text-4xl leading-tight text-[#f1e8d8]">
                      Beyond Ordinary,
                      <span className="block italic text-[#d2bea5]">
                        Within Reach.
                      </span>
                    </h3>

                    <Link
                      href="/about"
                      onClick={closeAll}
                      className="mt-6 inline-flex items-center gap-3 border-b border-[#d2bea5]/60 pb-2 text-[9px] tracking-[0.15em] text-[#f1e8d8] uppercase transition-colors hover:text-white"
                    >
                      Discover our story
                      <ArrowRight size={14} />
                    </Link>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* MOBILE DISCOVER DROPDOWN */}
        <AnimatePresence>
          {menuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              className="absolute top-[calc(100%+12px)] right-0 left-0 max-h-[calc(100vh-100px)] overflow-y-auto rounded-[22px] border border-[#d2bea5]/25 bg-[#470d20] px-6 py-8 text-[#f1e8d8] shadow-[0_20px_60px_rgba(35,5,15,0.3)] lg:hidden"
            >
              <div className="mb-7">
                <p className="font-mono text-[9px] tracking-[0.2em] text-[#b9a58a]">
                  THE AURELIS DIRECTORY
                </p>

                <h2 className="mt-3 font-serif text-3xl text-[#f1e8d8]">
                  Explore our world.
                </h2>
              </div>

              <nav className="flex flex-col">
                {categories.map((category) => (
                  <Link
                    key={category.number}
                    href={category.href}
                    onClick={closeAll}
                    className="group flex items-center justify-between border-t border-white/15 py-5"
                  >
                    <div className="flex items-center gap-4">
                      <span className="font-mono text-[9px] text-[#b9a58a]">
                        {category.number}
                      </span>

                      <span className="font-serif text-xl text-[#f1e8d8] transition-colors group-hover:text-[#d2bea5]">
                        {category.label}
                      </span>
                    </div>

                    <ArrowUpRight size={17} className="text-[#b9a58a]" />
                  </Link>
                ))}
              </nav>

              <div className="mt-5 grid grid-cols-2 gap-3">
                <Link
                  href="/collections"
                  onClick={closeAll}
                  className="rounded-full border border-white/25 px-4 py-4 text-center text-[9px] tracking-[0.15em] text-[#f1e8d8] uppercase transition-colors hover:bg-[#f1e8d8] hover:text-[#470d20]"
                >
                  Collections
                </Link>

                <Link
                  href="/about"
                  onClick={closeAll}
                  className="rounded-full border border-white/25 px-4 py-4 text-center text-[9px] tracking-[0.15em] text-[#f1e8d8] uppercase transition-colors hover:bg-[#f1e8d8] hover:text-[#470d20]"
                >
                  Our Story
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* SEARCH DROPDOWN */}
        <AnimatePresence>
          {searchOpen && (
            <motion.div
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              className="absolute top-[calc(100%+12px)] right-0 left-0 overflow-hidden rounded-[26px] border border-[#d2bea5]/40 bg-[#f1e8d8] text-[#470d20] shadow-[0_20px_60px_rgba(35,5,15,0.25)]"
            >
              <div className="mx-auto max-w-[1000px] px-6 py-8 sm:px-10 sm:py-10">
                <div className="mb-7 flex items-center justify-between gap-5">
                  <div>
                    <p className="font-mono text-[9px] tracking-[0.2em] text-[#80645b]">
                      AURELIS SEARCH
                    </p>

                    <h2 className="mt-2 font-serif text-3xl text-[#470d20] sm:text-4xl">
                      What are you looking for?
                    </h2>
                  </div>

                  <button
                    type="button"
                    aria-label="Close search"
                    onClick={() => setSearchOpen(false)}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#470d20]/20 text-[#470d20] transition-colors hover:bg-[#470d20] hover:text-[#f1e8d8]"
                  >
                    <X size={18} />
                  </button>
                </div>

                <form
                  action="/shop"
                  method="GET"
                  className="flex min-h-[62px] items-center gap-3 rounded-xl border-b-2 border-[#470d20] bg-white/35 px-4 transition-colors focus-within:border-[#64152f] focus-within:bg-white/60 sm:px-6"
                >
                  <Search size={20} className="shrink-0 text-[#470d20]" />

                  <input
                    type="text"
                    name="q"
                    autoFocus
                    placeholder="Search products, categories, collections..."
                    className="h-[60px] min-w-0 flex-1 border-0 bg-transparent text-sm text-[#470d20] outline-none ring-0 placeholder:text-[#80645b] focus:border-0 focus:outline-none focus:ring-0 focus-visible:outline-none sm:text-base"
                  />

                  <button
                    type="submit"
                    className="flex shrink-0 items-center gap-2 rounded-full bg-[#470d20] px-4 py-3 text-[9px] font-semibold tracking-[0.13em] text-[#f1e8d8] uppercase transition-colors hover:bg-[#64152f] sm:px-6"
                  >
                    Search
                    <ArrowUpRight size={15} />
                  </button>
                </form>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <span className="font-mono text-[8px] tracking-[0.15em] text-[#80645b]">
                    EXPLORE
                  </span>

                  {["Fashion", "Electronics", "Home", "Beauty"].map((term) => (
                    <Link
                      key={term}
                      href={`/shop?q=${encodeURIComponent(term)}`}
                      onClick={closeAll}
                      className="rounded-full border border-[#470d20]/15 px-4 py-2 text-[10px] text-[#470d20] transition-colors hover:border-[#470d20] hover:bg-[#470d20] hover:text-[#f1e8d8]"
                    >
                      {term}
                    </Link>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* SHOPPING BAG DROPDOWN */}
        <AnimatePresence>
          {bagOpen && (
            <motion.div
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              className="absolute top-[calc(100%+12px)] right-0 flex h-[calc(100dvh-100px)] max-h-[680px] w-[min(440px,calc(100vw-32px))] flex-col overflow-hidden rounded-[26px] border border-[#d2bea5]/40 bg-[#f1e8d8] text-[#470d20] shadow-[0_20px_60px_rgba(35,5,15,0.3)]"
            >
              {/* DROPDOWN HEADER */}
              <div className="flex shrink-0 items-center justify-between border-b border-[#470d20]/15 px-6 py-5">
                <div>
                  <p className="font-mono text-[9px] tracking-[0.18em] text-[#80645b]">
                    YOUR SELECTION
                  </p>

                  <h2 className="mt-1 font-serif text-2xl text-[#470d20]">
                    Shopping bag
                    <span className="ml-2 font-sans text-sm text-[#80645b]">
                      ({itemCount})
                    </span>
                  </h2>
                </div>

                <button
                  type="button"
                  aria-label="Close shopping bag"
                  onClick={() => setBagOpen(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-[#470d20]/20 text-[#470d20] transition-colors hover:bg-[#470d20] hover:text-[#f1e8d8]"
                >
                  <X size={17} />
                </button>
              </div>

              {/* EMPTY BAG */}
              {items.length === 0 ? (
                <div className="flex min-h-[330px] flex-col items-center justify-center px-7 py-10 text-center">
                  <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-full border border-[#470d20]/20">
                    <ShoppingBag
                      size={24}
                      strokeWidth={1}
                      className="text-[#470d20]"
                    />
                  </div>

                  <p className="font-mono text-[9px] tracking-[0.2em] text-[#80645b]">
                    A FRESH START
                  </p>

                  <h3 className="mt-3 font-serif text-2xl text-[#470d20]">
                    Your bag is empty.
                  </h3>

                  <p className="mt-3 max-w-[270px] text-sm leading-7 text-[#62534d]">
                    There is something wonderful waiting to be discovered. Find
                    pieces that feel like they belong to you.
                  </p>

                  <Link
                    href="/shop"
                    onClick={closeAll}
                    className="mt-7 inline-flex min-h-[48px] items-center justify-center gap-4 rounded-full bg-[#470d20] px-7 py-3 text-[10px] font-semibold tracking-[0.15em] !text-[#f1e8d8] uppercase transition-colors hover:bg-[#64152f]"
                  >
                    Explore the Shop
                    <ArrowRight size={15} />
                  </Link>
                </div>
              ) : (
                <>
                  {/* CART ITEMS */}
                  <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain touch-pan-y px-5 py-5">
                    <div className="space-y-5">
                      {items.map((item) => {
                        const originalPrice = item.originalPrice ?? item.price;
                        const discountPercent = getItemDiscount(item);
                        const itemSavings = Math.max(
                          0,
                          (originalPrice - item.price) * item.quantity,
                        );

                        return (
                          <div
                            key={item.id}
                            className="flex gap-4 border-b border-[#470d20]/15 pb-5"
                          >
                            <Link
                              href={`/products/${item.slug}`}
                              onClick={closeAll}
                              className="relative aspect-square h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-[#e8dece]"
                            >
                              <Image
                                src={item.image}
                                alt={item.name}
                                width={96}
                                height={96}
                                unoptimized
                                className="h-full w-full object-cover"
                              />

                              {discountPercent > 0 && (
                                <span className="absolute left-1 top-1 rounded-sm bg-[#470d20] px-1.5 py-1 font-mono text-[8px] font-bold text-[#f1e8d8]">
                                  -{discountPercent}%
                                </span>
                              )}
                            </Link>

                            <div className="flex min-w-0 flex-1 flex-col">
                              <div className="flex items-start justify-between gap-3">
                                <Link
                                  href={`/products/${item.slug}`}
                                  onClick={closeAll}
                                  className="font-serif text-lg leading-tight hover:underline"
                                >
                                  {item.name}
                                </Link>

                                <button
                                  type="button"
                                  aria-label={`Remove ${item.name} from bag`}
                                  onClick={() => removeItem(item.id)}
                                  className="shrink-0 text-[#80645b] transition-colors hover:text-red-800"
                                >
                                  <X size={16} />
                                </button>
                              </div>

                              {item.variantName && (
                                <p className="mt-1 text-xs text-[#80645b]">
                                  {item.variantName}
                                </p>
                              )}

                              <div className="mt-2 flex flex-wrap items-center gap-2">
                                <span className="text-sm font-semibold text-[#470d20]">
                                  {formatPrice(item.price)}
                                </span>

                                {discountPercent > 0 && (
                                  <span className="text-xs text-[#80645b] line-through">
                                    {formatPrice(originalPrice)}
                                  </span>
                                )}
                              </div>

                              {itemSavings > 0 && (
                                <p className="mt-1 text-[10px] font-medium text-[#64152f]">
                                  You save {formatPrice(itemSavings)}
                                </p>
                              )}

                              <div className="mt-auto flex items-center justify-between gap-3 pt-3">
                                {/* QUANTITY CONTROLS */}
                                <div className="flex h-8 items-center rounded-full border border-[#470d20]/25">
                                  <button
                                    type="button"
                                    aria-label={`Decrease ${item.name} quantity`}
                                    disabled={item.quantity <= 1}
                                    onClick={() =>
                                      updateQuantity(item.id, item.quantity - 1)
                                    }
                                    className="flex h-full w-8 items-center justify-center rounded-l-full transition-colors hover:bg-[#470d20] hover:text-[#f1e8d8] disabled:opacity-30"
                                  >
                                    <Minus size={12} />
                                  </button>

                                  <span className="w-7 text-center text-xs tabular-nums">
                                    {item.quantity}
                                  </span>

                                  <button
                                    type="button"
                                    aria-label={`Increase ${item.name} quantity`}
                                    disabled={item.quantity >= 10}
                                    onClick={() =>
                                      updateQuantity(item.id, item.quantity + 1)
                                    }
                                    className="flex h-full w-8 items-center justify-center rounded-r-full transition-colors hover:bg-[#470d20] hover:text-[#f1e8d8] disabled:opacity-30"
                                  >
                                    <Plus size={12} />
                                  </button>
                                </div>

                                <span className="text-xs font-semibold">
                                  {formatPrice(item.price * item.quantity)}
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* SUBTOTAL AND CHECKOUT */}
                  <div className="shrink-0 border-t border-[#470d20]/20 px-6 py-5">
                    {totalSavings > 0 && (
                      <div className="mb-4 flex items-center justify-between rounded-xl border border-[#64152f]/15 bg-[#e8dece]/65 px-4 py-3">
                        <div>
                          <p className="font-mono text-[9px] tracking-[0.12em] text-[#80645b]">
                            YOUR SAVINGS
                          </p>
                          <p className="mt-1 text-xs text-[#64152f]">
                            Discounts applied to your selection
                          </p>
                        </div>

                        <span className="text-sm font-semibold text-[#64152f]">
                          -{formatPrice(totalSavings)}
                        </span>
                      </div>
                    )}

                    {totalSavings > 0 && (
                      <div className="mb-2 flex items-center justify-between text-xs text-[#80645b]">
                        <span>Original subtotal</span>
                        <span className="line-through">
                          {formatPrice(originalSubtotal)}
                        </span>
                      </div>
                    )}

                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] tracking-[0.14em]">
                        SUBTOTAL
                      </span>

                      <span className="text-lg font-semibold">
                        {formatPrice(subtotal)}
                      </span>
                    </div>

                    <p className="mt-2 text-xs text-[#80645b]">
                      Delivery charges are calculated at checkout.
                    </p>

                    <Link
                      href="/checkout"
                      onClick={closeAll}
                      className="mt-4 flex min-h-12 w-full items-center justify-center gap-3 rounded-full bg-[#470d20] px-6 py-3 font-mono text-[10px] tracking-[0.15em] !text-[#f1e8d8] uppercase transition-colors hover:bg-[#64152f]"
                    >
                      Proceed to checkout
                      <ArrowRight size={15} />
                    </Link>

                    <Link
                      href="/shop"
                      onClick={closeAll}
                      className="mt-4 block text-center font-mono text-[9px] tracking-[0.13em] text-[#80645b] underline underline-offset-4 transition-colors hover:text-[#470d20]"
                    >
                      CONTINUE SHOPPING
                    </Link>
                  </div>
                </>
              )}

              {/* DROPDOWN FOOTER */}
              <div className="shrink-0 border-t border-[#470d20]/15 px-6 py-3">
                <p className="text-center font-mono text-[8px] tracking-[0.16em] text-[#80645b]">
                  BEYOND ORDINARY, WITHIN REACH.
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>
    </>
  );
}
