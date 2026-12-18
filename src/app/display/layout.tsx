import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Prayer Times Display | Islamic Da’awa Center of Fort Walton Beach",
};

export default function DisplayLayout({ children }: { children: React.ReactNode }) {
  return children;
}
