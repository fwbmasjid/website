// A no-billing alternative to R2 for small content documents and photo uploads.
// Each object has its own SQLite database. Chunks are kept under SQLite's per-row limit.
import { DurableObject } from "cloudflare:workers";

const MAX_BYTES = 5 * 1024 * 1024;
const CHUNK_BYTES = 512 * 1024;

export class SiteContent extends DurableObject {
  private initialize() {
    this.ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS chunks (idx INTEGER PRIMARY KEY, bytes BLOB NOT NULL)");
    this.ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS metadata (id INTEGER PRIMARY KEY, size INTEGER NOT NULL)");
  }
  async putBytes(data: ArrayBuffer) {
    if (data.byteLength > MAX_BYTES) throw new Error("Content exceeds the 5 MB storage limit.");
    this.initialize();
    this.ctx.storage.transactionSync(() => {
      const sql = this.ctx.storage.sql;
      sql.exec("DELETE FROM chunks");
      for (let offset = 0, idx = 0; offset < data.byteLength; offset += CHUNK_BYTES, idx++) {
        sql.exec("INSERT INTO chunks (idx, bytes) VALUES (?, ?)", idx, data.slice(offset, offset + CHUNK_BYTES));
      }
      sql.exec("INSERT INTO metadata (id, size) VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET size=excluded.size", data.byteLength);
    });
  }
  async getBytes(): Promise<ArrayBuffer | null> {
    this.initialize();
    const sql = this.ctx.storage.sql;
    const info = sql.exec<{size:number}>("SELECT size FROM metadata WHERE id=1").toArray()[0];
    if (!info) return null;
    const bytes = new Uint8Array(info.size);
    let offset = 0;
    for (const row of sql.exec<{bytes:ArrayBuffer}>("SELECT bytes FROM chunks ORDER BY idx")) {
      const chunk = new Uint8Array(row.bytes);
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    if (offset !== info.size) throw new Error("Stored object is incomplete.");
    return bytes.buffer;
  }
}
