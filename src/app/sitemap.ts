import { MetadataRoute } from "next";
import { activeCampaigns } from "@/lib/campaign-server";
export const dynamic="force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const campaigns=await activeCampaigns();
  const base = "https://fwbmasjid.org";
  return [
    { url: `${base}/fundraisers`, changeFrequency:"weekly", priority:0.7 },
    ...campaigns.map(c=>({url:`${base}/fundraisers/${c.slug}`,lastModified:new Date(c.updated),changeFrequency:"weekly" as const,priority:0.8})),
    { url: base, lastModified: new Date(), changeFrequency: "daily", priority: 1 },
    { url: `${base}/prayer-times`, lastModified: new Date(), changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/events`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/donate`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.8 },
    ...["programs-and-services","announcements","privacy"].map(path=>({ url: `${base}/${path}`, changeFrequency: "weekly" as const, priority: 0.6 })),
    { url: `${base}/about`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/resources`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/contact`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.6 },
  ];
}
