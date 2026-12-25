import '@/styles/search.css';
import { el, loadNames, suggest } from './search';

const TRY = ['Emergency', 'Article 370', 'Karnataka', 'MGR', '1977', 'GST', '42nd Amendment', 'Amethi'];
let box: HTMLDialogElement | undefined, input: HTMLInputElement, draw: () => void;

function make() {
  input = el('input', { type: 'search', name: 'q', placeholder: 'A leader, state, party, year, law or seat', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-label': 'Search the site', enterkeyhint: 'search' });
  const list = el('ul', { class: 'hits' }), status = el('p', { class: 'label sr', role: 'status' });
  const shut = el('button', { type: 'button', class: 'shut' }, 'Close');
  const form = el('form', { action: '/search/', method: 'get', role: 'search' }, input, shut);
  box = el('dialog', { class: 'sd', 'aria-label': 'Search' }, form, status, list);
  const empty = () => [el('li', { class: 'try' }, el('span', { class: 'label' }, 'Try'), ...TRY.map((t) => { const b = el('button', { type: 'button' }, t); b.addEventListener('click', () => { input.value = t; input.focus(); draw(); }); return b; }))];
  draw = suggest(input, list, status, { empty, more: (q) => el('a', { href: `/search/?q=${encodeURIComponent(q)}`, class: 'all' }, `Search the full text for “${q}”`) });
  shut.addEventListener('click', () => box!.close());
  box.addEventListener('click', (e) => { if (e.target === box) box!.close(); });
  // A link to a place on the page already open must also close the box.
  list.addEventListener('click', (e) => { if ((e.target as Element).closest('a')) box!.close(); });
  document.body.append(box);
}

export function open() {
  if (!box) make();
  if (!box!.open) box!.showModal();
  input.select(); draw();
  loadNames().catch(() => {});
}
