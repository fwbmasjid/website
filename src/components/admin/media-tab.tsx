"use client";
import { useEffect, useState } from "react";
import { ImageIcon, Check, ExternalLink } from "lucide-react";
import { BRAND_LOGO,BRAND_ALT } from "@/lib/brand";
import { MEDIA_SLOTS, type MediaAsset, type MediaPlacements, type MediaSlot } from "@/lib/media";
import ImageUpload from "./image-upload";
import { api, TabHeader, Field, Button, inputStyle, panelStyle, useDirty } from "./ui";

export default function MediaTab() {
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [placements, setPlacements] = useState<MediaPlacements>({});
  const [slot, setSlot] = useState<MediaSlot>("home");
  const [url, setUrl] = useState("");
  const [alt, setAlt] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const dirty = url !== (placements[slot]?.url ?? "") || alt !== (placements[slot]?.alt ?? "");
  useDirty("media", dirty);
  async function load(initial = false) {
    try {
      const data = await api<{assets: MediaAsset[]; placements: MediaPlacements}>("/api/admin/media");
      setAssets(data.assets); setPlacements(data.placements); setLoaded(true);
      if (initial) {setUrl(data.placements.home?.url ?? "");setAlt(data.placements.home?.alt ?? "");}
      setError("");
    } catch (e) {setError(e instanceof Error ? e.message : "Could not load media.");}
  }
  useEffect(() => {void load(true);}, []);
  function chooseSlot(next: MediaSlot) {
    if (dirty && !window.confirm("Discard unsaved placement changes? Your uploaded files will stay in the library.")) return;
    setSlot(next);setUrl(placements[next]?.url ?? "");setAlt(placements[next]?.alt ?? "");setStatus("");setError("");
  }
  async function save() {
    setBusy(true);setError("");setStatus("");
    try {
      const d = await api<{placements: MediaPlacements}>("/api/admin/media","POST",{slot,url,alt:url ? alt : ""});
      setPlacements(d.placements); if (!url) setAlt("");
      setStatus("Placement saved. All existing uploads have been retained.");
    } catch(e) {setError(e instanceof Error ? e.message : "Could not save.");}
    finally {setBusy(false);}
  }
  return <div>
    <TabHeader icon={<ImageIcon className="h-6 w-6"/>} title="Media library" description="Upload once, reuse anywhere. Assign photos and the logo to every public page. Clearing a placement does not delete the file." siteHref="/"/>
    <div className="admin-media-grid">
      <section style={panelStyle}>
        <h2>Page placement</h2>
        <Field label="Where should the image appear?" htmlFor="media-slot">
          <select id="media-slot" style={inputStyle} value={slot} onChange={e=>chooseSlot(e.target.value as MediaSlot)}>{Object.entries(MEDIA_SLOTS).filter(([key]) => key !== "ramadan" && key !== "impact").map(([k,v])=><option key={k} value={k}>{placements[k as MediaSlot] ? "✓ " : ""}{v}</option>)}</select>
        </Field>
        {slot==="logo"&&<p style={{fontSize:13,color:"var(--muted-foreground)",marginBottom:12}}>The new official SVG is active when no custom logo is assigned. <button type="button" className="quiet-link" onClick={()=>{setUrl(BRAND_LOGO);setAlt(BRAND_ALT)}}>Use official logo</button></p>}
        <ImageUpload value={url} onChange={v=>{setUrl(v);if (!v) setAlt("");void load();}} />
        <Field label="Image description (alt text)" htmlFor="media-alt" hint="Describe the actual photo in a short sentence for accessibility.">
          <input id="media-alt" style={inputStyle} value={alt} maxLength={300} onChange={e=>setAlt(e.target.value)} disabled={!url}/>
        </Field>
        <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
          <Button onClick={save} disabled={!loaded || !dirty || (!!url&&!alt.trim())} busy={busy}>Save placement</Button>
          <Button variant="secondary" disabled={!url||busy} onClick={()=>{setUrl("");setAlt("");}}>Clear placement</Button>
        </div>
        {status && <p role="status" style={{color:"#155b4d"}}><Check size={15} style={{display:"inline"}}/> {status}</p>}
        {error && <p role="alert" style={{color:"#b71c1c"}}>{error}</p>}
      </section>
      <section style={panelStyle}>
        <div style={{display:"flex",justifyContent:"space-between",gap:8,alignItems:"center"}}><h2>Uploaded images ({assets.length})</h2><Button variant="secondary" onClick={()=>load()}>Refresh</Button></div>
        {!loaded ? <p>{error || "Loading images…"}</p> : <div className="media-library-grid">{assets.map(asset=><article key={asset.url} className={url===asset.url?"media-thumb selected":"media-thumb"}>
          <button aria-label={"Choose "+asset.name} type="button" onClick={()=>{setUrl(asset.url);setAlt("");}}><img src={asset.url} alt="" loading="lazy"/><span>{asset.name==="fwb-logo.svg"?"Official SVG logo":asset.name==="logo.png"?"Legacy raster logo":asset.name.slice(0,12)+"…"}</span></button>
          <a href={asset.url} target="_blank" rel="noreferrer" aria-label="Open full image"><ExternalLink size={14}/></a>
        </article>)}</div>}
      </section>
    </div>
  </div>;
}
