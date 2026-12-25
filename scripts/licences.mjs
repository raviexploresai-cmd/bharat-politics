// Gathers the notices of everything that is shipped to readers' browsers into public/third-party-licences.txt.
// Run after changing dependencies: node scripts/licences.mjs
import fs from 'node:fs';
import path from 'node:path';
const LIBS = ['react', 'react-dom', 'scheduler', 'd3-array', 'd3-color', 'd3-format', 'd3-geo', 'd3-interpolate', 'd3-path', 'd3-scale', 'd3-shape', 'd3-time', 'd3-time-format', 'internmap', 'topojson-client', 'pagefind', 'astro', '@astrojs/react', '@fontsource-variable/eczar', '@fontsource-variable/anek-latin', '@fontsource/mukta', '@fontsource/tiro-devanagari-hindi'];
const DATA = [
  ['india-lok-sabha-results: election tables', 'https://github.com/sameerumralkar/india-lok-sabha-results', 'Copyright (c) 2026 Sameer Umralkar'],
  ['india-constituency-maps: constituency boundaries', 'https://github.com/skthewimp/india-constituency-maps', 'Copyright (c) 2026 Karthik Shashidhar'],
  ['eci_results: used to check elections since November 2023', 'https://github.com/in-rolls/eci_results', 'Copyright (c) 2026 Gaurav Sood'],
];
const MIT = `Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.`;
const rule = '\n' + '='.repeat(78) + '\n';
const groups = new Map();
for (const name of LIBS) {
  const dir = path.join('node_modules', name);
  const pkg = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
  const file = fs.readdirSync(dir).find((f) => /^licen[cs]e/i.test(f) && fs.statSync(path.join(dir, f)).isFile());
  const text = file ? fs.readFileSync(path.join(dir, file), 'utf8').trim() : `Licence: ${pkg.license}. No licence file is shipped with the package. See ${pkg.homepage ?? pkg.repository?.url ?? ''}`;
  if (!file) console.warn(`${name}: no licence file, ${pkg.license}`);
  groups.set(text, [...(groups.get(text) ?? []), `${name} ${pkg.version} (${pkg.license})`]);
}
let out = 'Bharat Politics: notices for the libraries, fonts and data shipped with this site.\nThe licences of the text, the maps and each picture are on /about/licences/.\n';
for (const [t, names] of groups) out += `${rule}${names.join('\n')}\n\n${t}\n`;
for (const [t, u, c] of DATA) out += `${rule}${t}\n${u}\n\nMIT License\n\n${c}\n\n${MIT}\n`;
out += `${rule}DataMeet community maps
https://github.com/datameet/maps
Districts of the 2011 census and assembly constituencies: Creative Commons Attribution 2.5 India, https://creativecommons.org/licenses/by/2.5/in/
Parliamentary constituencies of 2019: DataMeet Trust, Creative Commons Attribution-ShareAlike 2.5 India, https://creativecommons.org/licenses/by-sa/2.5/in/
Changed here: districts were joined into states and territories of each period, lines were simplified, and seats in Jammu and Kashmir and Ladakh were
trimmed at the lines of control. The simplified parliamentary constituencies (geo/pc-post2008.json, geo/pc-2024.json) are offered under CC BY-SA 4.0.
`;
fs.writeFileSync('public/third-party-licences.txt', out);
console.log('public/third-party-licences.txt', out.length, 'characters,', LIBS.length, 'packages');
