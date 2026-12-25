// The Worker's entry: the site as OpenNext builds it, plus partial answers for videos.
import site from '../.open-next/worker.js';
import videoSizes from '../.open-next/video-sizes.mjs';
import { partialResponse } from './range.mjs';

export * from '../.open-next/worker.js';

const worker = {
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);
    if (Object.hasOwn(videoSizes, pathname)) {
      return partialResponse(request, await env.ASSETS.fetch(request), videoSizes[pathname]);
    }
    return site.fetch(request, env, ctx);
  },
};
export default worker;
