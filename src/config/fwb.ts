export const location = {
  address: "300 South Ave, Fort Walton Beach, FL 32547",
  map: "https://www.google.com/maps/search/?api=1&query=300+South+Ave,+Fort+Walton+Beach,+FL+32547",
  phone: "(850) 664-0373", email: "info@fwbmasjid.org"
};
export function stripePaymentLink(value?:string): string | undefined {
  if (value && /^https:\/\/(?:buy|donate)\.stripe\.com\/[A-Za-z0-9_]+$/.test(value)) return value;
}
