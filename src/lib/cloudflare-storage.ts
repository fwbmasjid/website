import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { DurableObjectNamespace, R2Bucket } from "@cloudflare/workers-types";
import type { RateWindow } from "../../cloudflare/rate-window";

export function cloudflareStorage() {
  try {
    const env = getCloudflareContext().env as CloudflareEnv & {
      SITE_CONTENT: R2Bucket;
      RATE_WINDOWS: DurableObjectNamespace<RateWindow>;
    };
    return env.SITE_CONTENT && env.RATE_WINDOWS ? env : undefined;
  } catch {
    return undefined; // Static generation and standalone local development.
  }
}
