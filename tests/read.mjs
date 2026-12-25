import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
export const ROOT = new URL('..', import.meta.url).pathname;
export const text = (p) => readFileSync(join(ROOT, p), 'utf8');
export const json = (p) => JSON.parse(text(p));
export const has = (p) => existsSync(join(ROOT, p));
export const walk = (dir) => readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${dir}/${e.name}`) : [`${dir}/${e.name}`]));
/** Tests of the finished site need a build. */
export const built = has('dist/index.html');
export const needsBuild = built ? false : 'run "npm run build" first';
