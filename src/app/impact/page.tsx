import { permanentRedirect } from "next/navigation";
// Impact records remain available to administrators, not a public standalone page.
export default function ImpactPage(){permanentRedirect("/about")}
