/**
 * Citations and evidence labels in Markdown.
 *
 *   text [@source-id]            numbered reference to the source register
 *   text [@a; @w:Article title]  several references; "w:" ids are Wikipedia revisions
 *   [[court]] The Court held...  label that says what kind of statement follows
 *
 * The ordered list of ids used on the page is passed to the page as frontmatter `cites`.
 * Ids are checked against the register by scripts/validate.mjs and by lib/sources.ts.
 */
import { visit, SKIP } from 'unist-util-visit';

export const EVIDENCE = {
  fact: ['Verified fact', 'official'],
  official: ['Official claim', 'official'],
  allegation: ['Allegation', 'allegation'],
  court: ['Court finding', 'court'],
  scholarly: ['Scholarly interpretation', 'scholarly'],
  described: ['Outside description', 'scholarly'],
  analysis: ['Editorial analysis', 'position'],
  position: ['Party position', 'position'],
  disputed: ['Unresolved controversy', 'disputed'],
};

const RE = /\[(@[^\]]+)\]|\[\[(\w+)\]\]/g;

export function remarkEvidence() {
  return (tree, file) => {
    const cites = [];
    visit(tree, 'text', (node, index, parent) => {
      if (!parent || parent.type === 'link' || !RE.test(node.value)) return;
      RE.lastIndex = 0;
      const out = [];
      let last = 0;
      let m;
      while ((m = RE.exec(node.value))) {
        let before = node.value.slice(last, m.index);
        if (m[1]) before = before.replace(/ $/, '');
        if (before) out.push({ type: 'text', value: before });
        if (m[1]) {
          const ids = m[1].split(';').map((s) => s.trim().replace(/^@/, '').replace(/[‘’]/g, "'").replace(/[“”]/g, '"')).filter(Boolean);
          const links = ids.map((id) => {
            let n = cites.indexOf(id);
            if (n < 0) n = cites.push(id) - 1;
            return `<a href="#s${n + 1}" aria-label="Source ${n + 1}">${n + 1}</a>`;
          });
          out.push({ type: 'html', value: `<sup class="cite">${links.join(',')}</sup>` });
        } else {
          const e = EVIDENCE[m[2]];
          if (!e) file.fail(`Unknown evidence label [[${m[2]}]]`, node);
          out.push({ type: 'html', value: `<span class="ev ev-${e[1]}">${e[0]}</span> ` });
        }
        last = m.index + m[0].length;
      }
      const rest = node.value.slice(last);
      if (rest) out.push({ type: 'text', value: rest });
      parent.children.splice(index, 1, ...out);
      return [SKIP, index + out.length];
    });
    const fm = file.data.astro?.frontmatter;
    if (fm) fm.cites = cites;
  };
}
