import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(__dirname, '..', 'public', 'images', 'games');
fs.mkdirSync(outDir, { recursive: true });

const exactLookups = [
  { slug: 'mobile-legends', id: '1160056295' },
  { slug: 'fc-mobile', id: '1094930513' }
];

const searchLookups = [
  { slug: 'free-fire', term: 'Free Fire Garena', matchSeller: 'GARENA', matchTitle: 'Free Fire' },
  { slug: 'pubg-mobile', term: 'PUBG MOBILE', matchSeller: 'Tencent', altSeller: 'Proxima', matchTitle: 'PUBG' },
  { slug: 'genshin-impact', term: 'Genshin Impact', matchSeller: 'COGNOSPHERE', matchTitle: 'Genshin Impact' },
  { slug: 'honkai-star-rail', term: 'Honkai Star Rail', matchSeller: 'COGNOSPHERE', matchTitle: 'Honkai: Star Rail' },
  { slug: 'call-of-duty-mobile', term: 'Call of Duty Mobile', matchSeller: 'Garena', altSeller: 'Activision', matchTitle: 'Call of Duty' },
  { slug: 'efootball-mobile', term: 'eFootball KONAMI', matchSeller: 'KONAMI', matchTitle: 'eFootball' },
  { slug: 'roblox', term: 'Roblox', matchSeller: 'Roblox', matchTitle: 'Roblox' },
  { slug: 'arena-breakout', term: 'Arena Breakout', matchSeller: 'Proxima', altSeller: 'Level Infinite', matchTitle: 'Arena Breakout' },
  { slug: 'clash-of-clans', term: 'Clash of Clans', matchSeller: 'Supercell', matchTitle: 'Clash of Clans' },
  { slug: 'honor-of-kings', term: 'Honor of Kings', matchSeller: 'Proxima', altSeller: 'Level Infinite', matchTitle: 'Honor of Kings' },
  { slug: 'wuthering-waves', term: 'Wuthering Waves', matchSeller: 'Kuro', matchTitle: 'Wuthering Waves' }
];

async function fetchExact(item) {
  for (const country of ['id', 'us']) {
    const res = await fetch(`https://itunes.apple.com/lookup?id=${item.id}&country=${country}`);
    const data = await res.json();
    const app = data.results?.[0];
    if (app && (app.artworkUrl512 || app.artworkUrl100)) {
      const url = (app.artworkUrl512 || app.artworkUrl100).replace('100x100bb', '512x512bb');
      const imgRes = await fetch(url);
      if (imgRes.ok) {
        fs.writeFileSync(path.join(outDir, `${item.slug}.jpg`), Buffer.from(await imgRes.arrayBuffer()));
        console.log(`OK ${item.slug} -> ${app.trackName}`);
        return;
      }
    }
  }
}

async function fetchSearch(game) {
  for (const country of ['id', 'us']) {
    const res = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(game.term)}&entity=software&country=${country}&limit=10`);
    const data = await res.json();
    const results = data.results || [];
    let best = results.find((r) => {
      const seller = (r.sellerName || r.artistName || '').toLowerCase();
      const title = (r.trackName || '').toLowerCase();
      return (seller.includes(game.matchSeller.toLowerCase()) || (game.altSeller && seller.includes(game.altSeller.toLowerCase()))) &&
        title.includes(game.matchTitle.toLowerCase());
    }) || results.find((r) => (r.trackName || '').toLowerCase().includes(game.matchTitle.toLowerCase()));

    if (best && (best.artworkUrl512 || best.artworkUrl100)) {
      const url = (best.artworkUrl512 || best.artworkUrl100).replace('100x100bb', '512x512bb');
      const imgRes = await fetch(url);
      if (imgRes.ok) {
        fs.writeFileSync(path.join(outDir, `${game.slug}.jpg`), Buffer.from(await imgRes.arrayBuffer()));
        console.log(`OK ${game.slug} -> ${best.trackName}`);
        return;
      }
    }
  }
}

async function writeValorant() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="vbg" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#0f1923"/><stop offset="100%" stop-color="#21101d"/></linearGradient>
    <radialGradient id="vg" cx="50%" cy="50%" r="55%"><stop offset="0%" stop-color="#ff4655" stop-opacity="0.32"/><stop offset="100%" stop-color="#0f1923" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="512" height="512" fill="url(#vbg)"/><rect width="512" height="512" fill="url(#vg)"/>
  <path fill="#FF4655" d="M84 114v130l126 154h86L84 114zm344 0L276 298h86l66-82V114z"/>
</svg>`;
  fs.writeFileSync(path.join(outDir, 'valorant.svg'), svg);
  console.log('OK valorant -> Official geometric Valorant emblem SVG');
}

await Promise.all([...exactLookups.map(fetchExact), ...searchLookups.map(fetchSearch), writeValorant()]);
