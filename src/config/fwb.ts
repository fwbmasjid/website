// Public, already-embedded ConnectMazjid widget configuration from fwbmasjid.org.
// This is a public widget identifier, not a server credential.
const widgetToken = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJhc3NldFR5cGUiOiJzYWxhaCIsIm1hc2ppZElkIjoiNmFhZmQyNTZkZmQzNWRlNjlkYzI1OWRlIiwidXNlcklkIjoiNmFhZmQ0N2VkZmQzNWRlNjlkYzI1OWU1In0.HfK-uwmtsdRgE9ikfPp6qAOq_M1qSJXRoH-rnoO3llU";
export type Widget = "prayer-timing" | "services" | "programs" | "events" | "announcement" | "boardmembers" | "donations";
export function widgetUrl(kind: Widget): string {
  const params = new URLSearchParams({ language: "en", token: widgetToken, entityType:"MASJID" });
  if (kind === "prayer-timing" || kind === "services") {
    params.set("lat","30.4340716"); params.set("lon","-86.6071968");
  }
  if (["programs","boardmembers","donations"].includes(kind)) params.set("masjidid","6aafd256dfd35de69dc259de");
  return "https://cmzapp.com/cmz/widget/" + kind + "?" + params;
}
export const communityApp = "https://app.connectmazjid.com/share?type=masjid&key=6aafd256dfd35de69dc259de";
export const location = {
  address: "300 South Ave, Fort Walton Beach, FL 32547",
  map: "https://www.google.com/maps/search/?api=1&query=300+South+Ave,+Fort+Walton+Beach,+FL+32547",
  phone: "(850) 664-0373", email: "info@fwbmasjid.org"
};
export function stripePaymentLink(value?:string): string | undefined {
  if (value && /^https:\/\/buy\.stripe\.com\/[A-Za-z0-9_]+$/.test(value)) return value;
}
