import { money, type CampaignSummary } from "@/lib/campaign-data";
export default function CampaignProgress({campaign:c}:{campaign:CampaignSummary}) {
  const raised=c.online+c.offline, pct=Math.min(100,Math.floor(100*raised/c.goal));
  return <div style={{marginBlock:"16px 24px"}}>
    <p style={{fontSize:28,fontWeight:700,marginBottom:4}}>{money(raised)} <span style={{fontSize:15,fontWeight:400}}>raised of {money(c.goal)}</span></p>
    <progress aria-label="Fundraising progress" max={100} value={pct} style={{width:"100%",height:16,accentColor:"#17644e"}}/>
    <p className="small">{pct}% of goal{c.status==="closed"?" · Closed":""}</p>
  </div>;
}
