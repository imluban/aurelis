"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

export default function HomeLoadingScreen() {
  const [visible, setVisible] = useState(true);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => {
      setFading(true);
    }, 3000);

    const removeTimer = window.setTimeout(() => {
      setVisible(false);
    }, 3700);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(removeTimer);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      className={`fixed inset-0 z-[99999] flex items-center justify-center bg-[#20040d] transition-opacity duration-700 ease-in-out ${
        fading ? "opacity-0" : "opacity-100"
      }`}
    >
      <Image
        src="/aurelis-logo-cream.png"
        alt="AURELIS"
        width={480}
        height={200}
        priority
        loading="eager"
        className="h-auto w-[210px] object-contain sm:w-[240px] animate-[aurelisFade_3.5s_ease-in-out_infinite]"
      />
    </div>
  );
}
