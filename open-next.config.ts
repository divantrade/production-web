import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

// For a site whose pages only change with a new deployment: the built pages ship with the Worker,
// with no R2 or D1. If a page needs revalidation (revalidateTag, revalidatePath, a revalidate
// time), use open-next.config.ts instead.
export default defineCloudflareConfig({
  incrementalCache: staticAssetsIncrementalCache,
  // Serves the built pages without loading the Next.js server
  enableCacheInterception: true,
});
