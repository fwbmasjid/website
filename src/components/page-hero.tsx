import Link from "next/link";
import SiteMedia from "./site-media";
import type { MediaSlot } from "@/lib/media";
export default function PageHero({title, intro, slot}: {title:string;intro:string;slot:MediaSlot}) {
  return <>
    <header className="page-hero"><div className="fwb-container"><nav className="breadcrumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden>/</span><span aria-current="page">{title}</span></nav><h1>{title}</h1><p>{intro}</p></div></header>
    <div className="fwb-container"><SiteMedia slot={slot}/></div>
  </>;
}
