// Google tag discovery on public landing pages; measurement gated by independent Zaraz choices.
// Never send donor contact data, checkout session IDs, or personalized ads.
const TAG = "AW-16874372516";
const GA4 = "G-FZKJ37E7SV";
const CONVERSION = TAG + "/uV6QCPSxlNMdEKT7qe4-";
const PURPOSE = "xERl";
const ANALYTICS_PURPOSE = "sDJx";
const ID = "fwb-direct-google-tag";
const denied = { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "denied" };
type Choices = { ads: boolean; analytics: boolean };
function states(choices: Choices) {
  return { ...denied, ad_storage: choices.ads ? "granted" : "denied", ad_user_data: choices.ads ? "granted" : "denied", analytics_storage: choices.analytics ? "granted" : "denied" };
}
type Browser = Window & {
  zaraz?: { consent?: { APIReady?: boolean; get: (purpose: string) => boolean | undefined } };
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  __fwbEarlyGoogleTag?: boolean;
};
let installed = false;
let active = { ads: false, analytics: false };
const configured = new Set<string>();
const lastPage = new Map<string, string>();
const reported = new Set<string>();
function choices(w: Browser): Choices {
  const consent = w.zaraz?.consent;
  return { ads: consent?.APIReady === true && consent.get(PURPOSE) === true,
    analytics: consent?.APIReady === true && consent.get(ANALYTICS_PURPOSE) === true };
}
function anyConsent(c: Choices) { return c.ads || c.analytics; }
function applyConsent(w: Browser, c: Choices) {
  if (active.ads !== c.ads || active.analytics !== c.analytics) {
    w.gtag?.("consent", "update", states(c));
    active = c;
  }
}
function isLanding(url: URL) {
  return /^(\/|\/(?:about|prayer-times|programs-and-services|programs|services|events|announcements|resources|fundraisers|donate|impact|ramadan)(?:\/[a-z0-9-]+)?\/?)$/.test(url.pathname)
    && url.pathname !== "/donate/complete"
    && [...url.searchParams].every(([key, value]) => /^(gclid|gbraid|wbraid|gtm_debug|utm_(source|medium|campaign|term|content|id))$/.test(key) && /^[A-Za-z0-9_.~-]{1,256}$/.test(value));
}
// Early HTML bootstrap: only public, allowlisted URLs; no cookies or
// personalized advertising before consent. GA4 may send limited cookieless
// consent/configuration signals; page views and purchases still require opt-in.
export const earlyGoogleTag = String.raw`
(function () {
  var url = new URL(window.location.href);
  if (!/^(\/|\/(?:about|prayer-times|programs-and-services|programs|services|events|announcements|resources|fundraisers|donate|impact|ramadan)(?:\/[a-z0-9-]+)?\/?)$/.test(url.pathname) ||
      url.pathname === "/donate/complete" ||
      !Array.from(url.searchParams).every(function (entry) {
        return /^(gclid|gbraid|wbraid|gtm_debug|utm_(source|medium|campaign|term|content|id))$/.test(entry[0]) &&
          /^[A-Za-z0-9_.~-]{1,256}$/.test(entry[1]);
      }) || url.hash || window.gtag || document.getElementById("fwb-direct-google-tag")) return;
  window.dataLayer = window.dataLayer || [];
  function gtag(){ window.dataLayer.push(arguments); }
  window.gtag = gtag;
  gtag('consent', 'default', {ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',wait_for_update:500});
  gtag('set', 'ads_data_redaction', true);
  gtag('js', new Date());
  gtag('config', 'G-FZKJ37E7SV', {allow_ad_personalization_signals:false,allow_google_signals:false,restricted_data_processing:true,send_page_view:false,page_location:url.origin+url.pathname,page_referrer:''});
  var script = document.createElement('script');
  script.id = 'fwb-direct-google-tag';
  script.async = true;
  script.referrerPolicy = 'no-referrer';
  script.src = 'https://www.googletagmanager.com/gtag/js?id=G-FZKJ37E7SV';
  window.__fwbEarlyGoogleTag = true;
  document.head.appendChild(script);
})();
`;

function adoptEarlyTag(w: Browser) {
  if (!installed && w.__fwbEarlyGoogleTag === true && w.gtag && document.getElementById(ID)) {
    installed = true;
    configured.add(GA4);
  }
}
function cleanPage(url: URL) {
  const clean = new URL(url.origin + url.pathname);
  for (const key of ["gclid", "gbraid", "wbraid"]) {
    const value = url.searchParams.get(key);
    if (value && /^[A-Za-z0-9_.~-]{1,256}$/.test(value)) clean.searchParams.set(key, value);
  }
  return clean.href;
}
function ensureTag(url: URL, c: Choices) {
  const w = window as Browser;
  adoptEarlyTag(w);
  if (!anyConsent(c)) return false;
  const initial = !installed;
  if (initial) {
    // Do not interact with a separate pre-existing Google tag.
    if (w.gtag || document.getElementById(ID)) return false;
    w.dataLayer = w.dataLayer || [];
    // Google's official gtag queue expects the arguments object.
    // eslint-disable-next-line prefer-rest-params
    w.gtag = function () { w.dataLayer!.push(arguments); };
    w.gtag("consent", "default", denied);
    w.gtag("set", "ads_data_redaction", true);
    w.gtag("js", new Date());
  }
  applyConsent(w, c);
  for (const [id, enabled] of [[TAG, c.ads], [GA4, c.analytics]] as const) {
    if (!enabled || configured.has(id)) continue;
    w.gtag?.("config", id, { allow_ad_personalization_signals: false, allow_google_signals: false, restricted_data_processing: true, send_page_view: false, page_location: id === TAG ? cleanPage(url) : url.origin + url.pathname, page_referrer: "" });
    configured.add(id);
  }
  if (initial) {
    const script = document.createElement("script");
    script.id = ID;
    script.async = true;
    script.referrerPolicy = "no-referrer";
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + (c.ads ? TAG : GA4);
    document.head.appendChild(script);
    installed = true;
  }
  return true;
}
export function syncDirectGoogleTag() {
  const w = window as Browser;
  adoptEarlyTag(w);
  const url = new URL(w.location.href);
  const c = choices(w);
  const completed = url.pathname === "/donate/complete" && url.search === "" && reported.size > 0;
  if ((!isLanding(url) && !completed) || !anyConsent(c)) {
    if (installed) applyConsent(w, { ads: false, analytics: false });
    return;
  }
  if (completed) { if (installed) applyConsent(w, c); return; }
  if (!ensureTag(url, c)) return;
  for (const [id, enabled] of [[TAG, c.ads], [GA4, c.analytics]] as const) {
    if (!enabled) continue;
    const page = id === TAG ? cleanPage(url) : url.origin + url.pathname;
    if (page !== lastPage.get(id)) {
      w.gtag?.("event", "page_view", { send_to: id, page_location: page, page_referrer: "" });
      lastPage.set(id, page);
    }
  }
}
// Called only after the server has verified a paid live Stripe one-time donation.
export function reportDirectDonation(reference: string, value: number, currency: string) {
  const w = window as Browser;
  const url = new URL(w.location.href);
  const c = choices(w);
  if (url.pathname !== "/donate/complete" || !anyConsent(c) || !/^FWB-[A-Za-z0-9_]{14}$/.test(reference) || !Number.isFinite(value) || value <= 0 || currency !== "USD") return;
  // Strip the checkout session from the address BEFORE the third-party script loads.
  const clean = url.origin + url.pathname;
  if (url.href !== clean) w.history.replaceState(w.history.state, "", clean);
  if (!ensureTag(new URL(clean), c)) return;
  const event = { value, currency, transaction_id: reference, page_location: clean, page_referrer: "", allow_ad_personalization_signals: false };
  if (c.ads && !reported.has(TAG + reference)) {
    w.gtag?.("event", "conversion", { ...event, send_to: CONVERSION });
    reported.add(TAG + reference);
  }
  if (c.analytics && !reported.has(GA4 + reference)) {
    w.gtag?.("event", "purchase", { ...event, send_to: GA4, items: [{ item_id: "donation", item_name: "Donation", price: value, quantity: 1 }] });
    reported.add(GA4 + reference);
  }
}
