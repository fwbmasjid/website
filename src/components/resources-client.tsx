import type {HalalResourcesItem,ResourceLink} from "@/lib/store";
import Link from "next/link";
import {ArrowUpRight} from "lucide-react";
export default function ResourcesClient({resources,links}:{resources:HalalResourcesItem;links:ResourceLink[]}){
 const grouped=links.reduce<Record<string,ResourceLink[]>>((acc,l)=>{(acc[l.category]??=[]).push(l);return acc},{});
 return <section className="fwb-container content-section"><div className="resource-grid">{Object.entries(grouped).map(([category,items])=><section className="resource-section" key={category}><h2>{category}</h2>{items.sort((a,b)=>a.order-b.order).map(l=><a key={l.id} href={l.url} target="_blank" rel="noopener noreferrer">{l.label}<ArrowUpRight size={16}/></a>)}</section>)}</div>{(resources?.restaurants||resources?.meatSupply)&&<section className="content-section"><h2>Local halal resources</h2><div className="resource-grid">{resources.restaurants&&<div><h3>Restaurants</h3><p style={{whiteSpace:"pre-wrap"}}>{resources.restaurants}</p></div>}{resources.meatSupply&&<div><h3>Meat supply</h3><p style={{whiteSpace:"pre-wrap"}}>{resources.meatSupply}</p></div>}</div></section>}<div className="content-tail"><Link className="quiet-link" href="/contact">Suggest a resource →</Link></div></section>;
}
