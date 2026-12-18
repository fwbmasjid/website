import PageHero from "@/components/page-hero";
import React from "react";
import { Metadata } from "next";
import { store } from "@/lib/store";
import ResourcesClient from "@/components/resources-client";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Islamic Resources",
  description: "Access curated online resources for learning Quran, Hadith, Islamic media, and Zakat calculators.",
};

export default async function ResourcesPage() {
  const [resources,links]=await Promise.all([store.getHalalResources(),store.getResourceLinks()]);
  return <><PageHero title="Islamic resources" intro="Curated resources for learning, practice and community connection." slot="resources"/><ResourcesClient resources={resources} links={links}/></>;
}
