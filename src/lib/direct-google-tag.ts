// Google Ads measurement only, gated by the existing Zaraz choice.
// Never send donor contact data, checkout session IDs, or personalized ads.
const TAG = "AW-16874372516";
const CONVERSION = TAG + "/uV6QCPSxlNMdEKT7qe4-";
const PURPOSE = "xERl";
const ID = "fwb-direct-google-tag";
const denied = { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "denied" };
const allowed = { ...denied, ad_storage: "granted", ad_user_data: "granted" };
type Browser = Window & {
  zaraz?: { consent?: { APIReady?: boolean; get: (purpose: string) => boolean | undefined } };
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
};
let installed = false;
let active = false;
let lastPage = "";
const reported = new Set<string>();
function hasConsent(w: Browser) {
  const consent = w.zaraz?.consent;
  return consent?.APIReady === true && consent.get(PURPOSE) === true;
}
function isLanding(url: URL) {
  return /^(\/|\/(?:about|prayer-times|programs-and-services|programs|services|events|announcements|resources|fundraisers|donate|impact|ramadan)(?:\/[a-z0-9-]+)?\/?)$/.test(url.pathname)
    && url.pathname !== "/donate/complete"
    && [...url.searchParams].every(([key, value]) => /^(gclid|gbraid|wbraid|gtm_debug|utm_(source|medium|campaign|term|content|id))$/.test(key) && /^[A-Za-z0-9_.~-]{1,256}$/.test(value));
}
function cleanPage(url: URL) {
  const clean = new URL(url.origin + url.pathname);
  for (const key of ["gclid", "gbraid", "wbraid"]) {
    const value = url.searchParams.get(key);
    if (value && /^[A-Za-z0-9_.~-]{1,256}$/.test(value)) clean.searchParams.set(key, value);
  }
  return clean.href;
}
function ensureTag(url: URL) {
  const w = window as Browser;
  if (!hasConsent(w)) return false;
  if (installed) {
    if (!active) { w.gtag?.("consent", "update", allowed); active = true; }
    return true;
  }
  // Do not interact with a separate pre-existing Google tag.
  if (w.gtag || document.getElementById(ID)) return false;
  w.dataLayer = w.dataLayer || [];
  // Google's official gtag queue expects the arguments object.
  // eslint-disable-next-line prefer-rest-params
  w.gtag = function () { w.dataLayer!.push(arguments); };
  w.gtag("consent", "default", denied);
  w.gtag("consent", "update", allowed);
  w.gtag("set", "ads_data_redaction", true);
  w.gtag("js", new Date());
  w.gtag("config", TAG, { allow_ad_personalization_signals: false, allow_google_signals: false, restricted_data_processing: true, send_page_view: false, page_location: cleanPage(url), page_referrer: "" });
  const script = document.createElement("script");
  script.id = ID;
  script.async = true;
  script.referrerPolicy = "no-referrer";
  script.src = "https://www.googletagmanager.com/gtag/js?id=" + TAG;
  document.head.appendChild(script);
  installed = true;
  active = true;
  return true;
}
export function syncDirectGoogleTag() {
  const w = window as Browser;
  const url = new URL(w.location.href);
  const completed = url.pathname === "/donate/complete" && url.search === "" && reported.size > 0;
  if ((!isLanding(url) && !completed) || !hasConsent(w)) {
    if (installed && active) { w.gtag?.("consent", "update", denied); active = false; }
    return;
  }
  if (completed || !ensureTag(url)) return;
  const page = cleanPage(url);
  if (page !== lastPage) {
    w.gtag?.("event", "page_view", { send_to: TAG, page_location: page, page_referrer: "" });
    lastPage = page;
  }
}
// Called only after the server has verified a paid live Stripe one-time donation.
export function reportDirectDonation(reference: string, value: number, currency: string) {
  const w = window as Browser;
  const url = new URL(w.location.href);
  if (url.pathname !== "/donate/complete" || !hasConsent(w) || !/^FWB-[A-Za-z0-9_]{14}$/.test(reference) || !Number.isFinite(value) || value <= 0 || currency !== "USD" || reported.has(reference)) return;
  // Strip the checkout session from the address BEFORE the third-party script loads.
  const clean = url.origin + url.pathname;
  if (url.href !== clean) w.history.replaceState(w.history.state, "", clean);
  if (!ensureTag(new URL(clean))) return;
  w.gtag?.("event", "conversion", { send_to: CONVERSION, value, currency, transaction_id: reference, page_location: clean, page_referrer: "", allow_ad_personalization_signals: false });
  reported.add(reference);
}
