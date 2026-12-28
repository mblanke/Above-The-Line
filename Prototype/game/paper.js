// Draws the newspaper of news.js, and the photograph on its front page: a moment of your own flight, printed in dots.
import { edition, told, credit, MASTHEAD } from './news.js';
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

// A coarse screen of dots at 45 degrees, as newspapers printed photographs
export function halftone(src, w = 760, h = 410) {
  const k = Math.max(w / src.width, h / src.height), small = document.createElement('canvas'); small.width = w; small.height = h; const s = small.getContext('2d', { willReadFrequently: true }); s.filter = 'grayscale(1) contrast(1.25)'; s.drawImage(src, (w - src.width * k) / 2, (h - src.height * k) / 2, src.width * k, src.height * k);
  const d = s.getImageData(0, 0, w, h).data, seen = new Uint32Array(256); let total = 0; for (let i = 0; i < d.length; i += 16) { seen[d[i]]++; total++; } let lo = 0, hi = 255, c = 0; while (c < total * .01) c += seen[lo++]; c = 0; while (c < total * .01) c += seen[hi--]; const span = Math.max(30, hi - lo);
  const out = document.createElement('canvas'), z = 2; out.width = w * z; out.height = h * z; const g = out.getContext('2d'); g.fillStyle = '#ded6c0'; g.fillRect(0, 0, w * z, h * z); g.fillStyle = '#201d19'; g.beginPath(); const P = 4.4, R = Math.SQRT1_2;
  for (let a = -h; a < w + h; a += P) for (let b = -w; b < w + h; b += P) { const x = (a - b) * R, y = (a + b) * R; if (x < 0 || y < 0 || x >= w || y >= h) continue; const v = Math.min(1, Math.max(0, (d[((y | 0) * w + (x | 0)) * 4] - lo) / span)), r = Math.sqrt(1 - v) * P * .74; if (r < .35) continue; g.moveTo((x + r) * z, y * z); g.arc(x * z, y * z, r * z, 0, 6.3); }
  g.fill(); return out;
}
// Fills the page. Returns false when there is no paper that day
export function drawPaper(box, { missions, day, side, result, war, photo, caption, who = '' }) {
  const e = edition(missions, day, side); if (!e) return false; const M = MASTHEAD[side], [lead, ...rest] = e.items;
  const story = (n, big) => { const s = el('article', big ? 'lead' : ''), h = el(big ? 'h2' : 'h3', '', n.head); if (n.en) h.lang = 'de'; s.append(h); if (n.en) s.append(el('p', 'inenglish', n.en)); s.append(el('p', '', n.text)); const a = el('a', 'credit', credit(n)); a.href = n.url; a.target = '_blank'; a.rel = 'noopener'; s.append(a); return s; };
  const head = el('header'), name = el('h1', '', M.name); if (side === 'C') name.lang = 'de'; head.append(name); const line = el('p', 'dateline'); line.append(el('span', '', M.sub), el('span', '', e.date), el('span', '', M.where || 'Arras front')); head.append(line);
  const body = el('div', `columns n${rest.length}${photo ? '' : ' nophoto'}`), first = story(lead, true), own = el('article', 'own'); own.append(el('h3', '', side === 'C' ? 'From the Staffel' : 'From the squadron'), ...told(missions[day], result, war, who).map(t => el('p', '', t)));
  if (photo) { const f = el('figure'); photo.setAttribute('role', 'img'); photo.setAttribute('aria-label', caption); f.append(photo, el('figcaption', '', caption)); body.append(first, f, ...(rest.length > 1 ? [own, ...rest.map(n => story(n))] : [...rest.map(n => story(n)), own])); } else body.append(first, ...rest.map(n => story(n)), own);
  box.replaceChildren(head, body, el('p', 'colophon', `${side === 'F' ? 'The news is real, shortened by us: each item names the paper that printed it. The American ones are from the Library of Congress list for this squadron. We have not read those articles, so the lines under them are the squadron’s history and not the paper’s words.' : 'The headlines are real: each names the paper that printed it.'} The ${photo ? 'photograph and the ' : ''}report “${side === 'C' ? 'From the Staffel' : 'From the squadron'}” ${photo ? 'are' : 'is'} from your own flight, and the name of this paper is ours.`)); box.dataset.side = side; return true;
}
