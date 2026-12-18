/** Repository-owned assets only; permissions for arbitrary SVG uploads are unchanged. */
export const BRAND_LOGO = "/brand/fwb-logo.svg";
export const BRAND_LOGO_REVERSE = "/brand/fwb-logo-reverse.svg";
export const BRAND_MARK = "/brand/fwb-mark.svg";
export const BRAND_MARK_REVERSE = "/brand/fwb-mark-reverse.svg";
export const BRAND_ALT = "FWB Masjid";
type LogoPlacement = {url:string;alt:string} | undefined;
export function isCustomLogo(placement:LogoPlacement) {
  return !!placement&&placement.url!==BRAND_LOGO&&placement.url!=="/uploads/logo.png";
}
export function brandLogo(placement:LogoPlacement, variant:"primary"|"reverse"|"mark"="primary") {
  if(isCustomLogo(placement))return placement!;
  return {url:variant==="reverse"?BRAND_LOGO_REVERSE:variant==="mark"?BRAND_MARK:BRAND_LOGO,alt:BRAND_ALT};
}
