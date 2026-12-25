// Runs at the end of cf:build. The Worker cannot read a static file's size at run time (Cloudflare
// leaves Content-Length out), and a partial answer has to state it.
import { readdirSync, statSync, writeFileSync } from 'node:fs';

const folder = '.open-next/assets/videos';
const sizes = Object.fromEntries(readdirSync(folder).map((name) => [`/videos/${name}`, statSync(`${folder}/${name}`).size]));
writeFileSync('.open-next/video-sizes.mjs', `export default ${JSON.stringify(sizes)};\n`);
