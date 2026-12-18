import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { DurableObjectNamespace, R2Bucket } from "@cloudflare/workers-types";
import type { SiteContent } from "../../cloudflare/site-content";
import type { RateWindow } from "../../cloudflare/rate-window";

export function cloudflareStorage() {
  try {
    const env = getCloudflareContext().env as CloudflareEnv & {
      SITE_CONTENT?: R2Bucket;
      SITE_CONTENT_DO?: DurableObjectNamespace<SiteContent>;
      RATE_WINDOWS: DurableObjectNamespace<RateWindow>;
    };
    if (!env.RATE_WINDOWS) return undefined;
    const bucket = env.SITE_CONTENT;
    const namespace = env.SITE_CONTENT_DO;
    async function listUploads() {
      if (!bucket) return [];
      const objects = [];
      let cursor: string | undefined;
      do {
        const page = await bucket.list({ prefix: "uploads/", cursor, limit: 1000 });
        objects.push(...page.objects);
        cursor = page.truncated ? page.cursor : undefined;
      } while (cursor);
      return objects;
    }
    if (!namespace) return bucket ? { RATE_WINDOWS: env.RATE_WINDOWS, SITE_CONTENT: bucket, listUploads } : undefined;
    const object = (key: string) => namespace.get(namespace.idFromName(key));
    return {
      RATE_WINDOWS: env.RATE_WINDOWS,
      listUploads,
      SITE_CONTENT: {
        async get(key: string) {
          // Retain access to any content saved during the temporary no-billing deployment.
          const stored = await bucket?.get(key);
          if (stored) return stored;
          const bytes = await object(key).getBytes();
          return bytes === null ? null : {
            async json<T>() { return JSON.parse(new TextDecoder().decode(bytes)) as T; },
            async arrayBuffer() { return bytes; }
          };
        },
        async put(key: string, value: string | Uint8Array) {
          // R2 is the preferred and authoritative storage for all new writes.
          if (bucket) { await bucket.put(key, value); return; }
          const bytes = typeof value === "string" ? new TextEncoder().encode(value) : value;
          await object(key).putBytes(Uint8Array.from(bytes).buffer);
        },
      }
    };
  } catch {
    return undefined; // Static generation and standalone local development.
  }
}
