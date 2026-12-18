"use client";

import React, { useRef, useState } from "react";
import type { MediaAsset } from "@/lib/media";
import { ImagePlus, Loader2 } from "lucide-react";
import { FWB } from "../ui-primitives";

/** Photo picker that uploads immediately and shows a preview. */
export default function ImageUpload({ value, onChange }: { value: string; onChange: (url: string) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [library, setLibrary] = useState<MediaAsset[] | null>(null);
  const [loadingLibrary, setLoadingLibrary] = useState(false);
  const selectFromLibrary = async () => {
    if (library !== null) {setLibrary(null); return;}
    setLoadingLibrary(true); setError("");
    try {
      const res = await fetch("/api/admin/media", {cache: "no-store"});
      if (!res.ok) throw new Error("Could not load the media library.");
      setLibrary((await res.json()).assets ?? []);
    } catch(e) {setError(e instanceof Error ? e.message : "Could not load the media library.");}
    finally {setLoadingLibrary(false);}
  };

  const upload = async (file: File) => {
    setError("");
    if (file.size > 5 * 1024 * 1024) {
      setError(`That photo is ${(file.size / 1024 / 1024).toFixed(1)} MB — the limit is 5 MB.`);
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.url) throw new Error(data.error || "Upload failed. Please try again.");
      onChange(data.url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div>
      <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" style={{ display: "none" }} onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
      {value ? (
        <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={value} alt="Selected photo" style={{ width: 140, height: 96, objectFit: "cover", borderRadius: 0, border: `1px solid ${FWB.border}` }} />
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button type="button" onClick={() => inputRef.current?.click()} disabled={uploading} style={btn}>{uploading ? "Uploading…" : "Replace photo"}</button>
            <button type="button" onClick={() => onChange("")} disabled={uploading} style={{ ...btn, color: "#c62828", borderColor: "#f0c9c9" }}>Remove</button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          style={{ width: "100%", padding: "22px 16px", border: `1.5px dashed ${FWB.border}`, borderRadius: 0, background: FWB.bgCard, color: FWB.primary, cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 6, fontSize: 14, fontWeight: 600, fontFamily: "Manrope,Arial,Helvetica,sans-serif" }}
        >
          {uploading ? <Loader2 className="h-6 w-6 animate-spin" /> : <ImagePlus className="h-6 w-6" />}
          {uploading ? "Uploading…" : "Add a photo"}
          <span style={{ fontWeight: 400, fontSize: 12.5, color: FWB.textMuted }}>JPG, PNG or WebP, up to 5 MB</span>
        </button>
      )}
      <button type="button" style={{...btn,marginTop:8}} onClick={selectFromLibrary} disabled={loadingLibrary}>{loadingLibrary?"Loading…":library===null?"Choose from library":"Close library"}</button>
      {library!==null&&<div className="media-library-grid" style={{marginTop:10,maxHeight:330,overflowY:"auto"}}>{library.map(a=><button type="button" className="media-thumb" key={a.url} onClick={()=>{onChange(a.url);setLibrary(null);}} aria-label={"Select "+a.name}><img src={a.url} alt="" loading="lazy"/><span>{a.name==="logo.png"?"Default logo":a.name.slice(0,12)+"…"}</span></button>)}</div>}
      {error && <div role="alert" style={{ marginTop: 8, fontSize: 13.5, color: "#b71c1c" }}>⚠ {error}</div>}
    </div>
  );
}

const btn: React.CSSProperties = { minHeight: 36, padding: "6px 12px", borderRadius: 0, fontSize: 13, fontWeight: 600, border: `1px solid ${FWB.border}`, background: "#fff", color: FWB.primary, cursor: "pointer" };
