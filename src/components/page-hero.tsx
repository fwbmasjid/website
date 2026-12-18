import SiteMedia from "./site-media";
import type { MediaSlot } from "@/lib/media";
export default function PageHero({title,intro,slot}:{title:string;intro?:string;slot:MediaSlot}) {
 return <><header className="page-hero"><div className="fwb-container"><h1>{title}</h1>{intro&&<p>{intro}</p>}</div></header><div className="fwb-container"><SiteMedia slot={slot}/></div></>;
}
