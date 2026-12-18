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
    if (env.SITE_CONTENT) return { RATE_WINDOWS: env.RATE_WINDOWS, SITE_CONTENT: env.SITE_CONTENT };
    const namespace = env.SITE_CONTENT_DO;
    if (!namespace) return undefined;
    const object = (key: string) => namespace.get(namespace.idFromName(key));
    return {
      RATE_WINDOWS: env.RATE_WINDOWS,
      SITE_CONTENT: {
        async get(key: string) {
          const bytes = await object(key).getBytes();
          return bytes === null ? null : {
            async json<T>() { return JSON.parse(new TextDecoder().decode(bytes)) as T; },
            async arrayBuffer() { return bytes; }
          };
        },
        async put(key: string, value: string | Uint8Array) {
          const bytes = typeof value === "string" ? new TextEncoder().encode(value) : value;
          await object(key).putBytes(Uint8Array.from(bytes).buffer);
        },
      }
    };
  } catch {
    return undefined; // Static generation and standalone local development.
  }
}
