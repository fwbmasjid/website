"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { syncDirectGoogleTag } from "@/lib/direct-google-tag";

export default function DirectGoogleTag() {
  const pathname = usePathname();
  useEffect(() => {
    const sync = () => syncDirectGoogleTag();
    document.addEventListener("zarazConsentAPIReady", sync);
    document.addEventListener("zarazConsentChoicesUpdated", sync);
    sync();
    return () => {
      document.removeEventListener("zarazConsentAPIReady", sync);
      document.removeEventListener("zarazConsentChoicesUpdated", sync);
    };
  }, [pathname]);
  return null;
}
