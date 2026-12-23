import { isUploadUrl } from "./media";

export type CampaignStatus = "draft" | "published" | "closed";
export type Campaign = {
  slug: string; title: string; description: string; goal: number;
  image: string; status: CampaignStatus; updated: number;
};
export type CampaignSummary = Campaign & { online: number; offline: number };
export type OfflineGift = {
  id: string; slug: string; amount: number; method: "cash" | "check";
  date: string; reference: string; recordedBy: string; recordedAt: number;
  voidedAt?: number; voidedBy?: string;
};
export const ROOF_DRAFT: Campaign = {
  slug: "roof-replacement", title: "Help replace our Masjid’s roof",
  description: "The Islamic Da’awa Center of Fort Walton Beach is planning to replace its aging roof. Our estimated fundraising goal is $45,000. Help us care for the Masjid and preserve a welcoming place of worship for our community. Every contribution makes a difference.",
  goal: 4500000, image: "", status: "draft", updated: 0,
};
export const validSlug = (v: unknown): v is string =>
  typeof v === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v) && v.length <= 80;
export const money = (cents: number) => new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",maximumFractionDigits:2,minimumFractionDigits:0}).format(cents/100);
export function dollarsToCents(value: string): number | null {
  if (!/^\d{1,8}(?:\.\d{1,2})?$/.test(value)) return null;
  const cents = Math.round(Number(value)*100);
  return Number.isSafeInteger(cents) && cents > 0 && cents <= 1000000000 ? cents : null;
}
export function campaignInput(v: unknown): Omit<Campaign,"updated"> | null {
  if (!v || typeof v !== "object") return null;
  const {slug,title,description,goal,image,status} = v as Record<string,unknown>;
  if (!validSlug(slug) || typeof title !== "string" || !title.trim() || title.length > 150 ||
    typeof description !== "string" || !description.trim() || description.length > 5000 ||
    typeof goal !== "number" || !Number.isSafeInteger(goal) || goal < 100 || goal > 1000000000 ||
    typeof image !== "string" || (image !== "" && !isUploadUrl(image)) ||
    (status !== "draft" && status !== "published" && status !== "closed")) return null;
  return {slug,title:title.trim(),description:description.trim(),goal,image,status};
}
export function offlineInput(v: unknown): Pick<OfflineGift,"id"|"slug"|"amount"|"method"|"date"|"reference"> | null {
  if (!v || typeof v !== "object") return null;
  const {id,slug,amount,method,date,reference} = v as Record<string,unknown>;
  if (typeof id !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id) ||
      !validSlug(slug) || typeof amount !== "number" || !Number.isSafeInteger(amount) || amount < 1 || amount > 1000000000 ||
      (method !== "cash" && method !== "check") || typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0,10)!==date ||
      typeof reference !== "string" || !reference.trim() || reference.length > 150) return null;
  return {id,slug,amount,method,date,reference:reference.trim()};
}
