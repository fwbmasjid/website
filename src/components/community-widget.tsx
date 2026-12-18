import { widgetUrl, type Widget } from "@/config/fwb";
export default function CommunityWidget({kind,title,height=550,eager=false}: {kind:Widget;title:string;height?:number;eager?:boolean}) {
  const url = widgetUrl(kind);
  return <div className="community-widget">
    <iframe title={title} src={url} width="100%" height={height} loading={eager?"eager":"lazy"} allow={kind==="donations"?"payment":undefined} referrerPolicy="strict-origin-when-cross-origin" />
    <a className="widget-fallback" href={url} target="_blank" rel="noopener noreferrer">Open {title.toLowerCase()} in ConnectMazjid ↗</a>
  </div>
}
