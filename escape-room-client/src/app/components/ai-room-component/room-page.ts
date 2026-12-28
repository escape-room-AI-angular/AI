// *** קובץ חדש: בונה את הדף של חדר שהסוכן בנה - רקע קבוע של צוללת, ומעליו החפצים ***

const bolts = [236, 490, 744].map(x => [130, 200, 270, 340].map(y =>
  `<circle cx="${x - 14}" cy="${y}" r="5" fill="url(#bg-bolt)"/><circle cx="${x + 16}" cy="${y}" r="5" fill="url(#bg-bolt)"/>`
).join('') + `<rect x="${x - 3}" width="7" height="420" fill="#000" opacity=".55"/><rect x="${x + 4}" width="1.5" height="420" fill="#b5d0d8" opacity=".22"/>`
).join('');

const gauge = (x: number, y: number) =>
  `<circle cx="${x}" cy="${y}" r="34" fill="url(#bg-brass)"/><circle cx="${x}" cy="${y}" r="27" fill="#cfc6a6"/>` +
  `<path d="M${x} ${y}l13 -17" stroke="#14100a" stroke-width="3"/><circle cx="${x}" cy="${y}" r="4" fill="url(#bg-bolt)"/>`;

const background =
  `<svg class="bg" viewBox="0 0 1014 570" preserveAspectRatio="none" aria-hidden="true">
  <defs>
    <linearGradient id="bg-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#17343f"/><stop offset="1" stop-color="#07151b"/></linearGradient>
    <linearGradient id="bg-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#22343a"/><stop offset="1" stop-color="#05090b"/></linearGradient>
    <linearGradient id="bg-pipe" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1215"/><stop offset=".3" stop-color="#8fa4ab"/><stop offset="1" stop-color="#05090b"/></linearGradient>
    <linearGradient id="bg-brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e2c78a"/><stop offset=".5" stop-color="#4a3717"/><stop offset="1" stop-color="#8d7038"/></linearGradient>
    <radialGradient id="bg-bolt" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#d7e2e6"/><stop offset="1" stop-color="#070c0e"/></radialGradient>
    <radialGradient id="bg-lamp"><stop offset="0" stop-color="#ffe2a0" stop-opacity=".5"/><stop offset="1" stop-color="#ffe2a0" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="1014" height="420" fill="url(#bg-wall)"/>
  ${bolts}
  <rect y="18" width="1014" height="24" fill="url(#bg-pipe)"/><rect y="52" width="1014" height="13" fill="url(#bg-pipe)"/>
  ${[110, 400, 690, 930].map(x => `<rect x="${x}" y="12" width="14" height="36" rx="2" fill="url(#bg-pipe)"/>`).join('')}
  ${gauge(820, 100)}${gauge(905, 96)}
  <circle cx="507" cy="90" r="120" fill="url(#bg-lamp)"/><path d="M487 65h40v14a20 20 0 0 1-40 0z" fill="#ffd57a"/>
  <rect y="420" width="1014" height="150" fill="url(#bg-floor)"/><rect y="416" width="1014" height="7" fill="url(#bg-brass)"/>
  ${Array.from({ length: 15 }, (_, i) => `<path d="M${i * 72 + 4} 423L${i * 90 - 120} 570" stroke="#000" stroke-width="3" opacity=".6"/>`).join('')}
</svg>`;

export function roomPage(html: string, css: string) {
  return `<style>body{margin:0;overflow:hidden}.bg{position:fixed;inset:0;width:100%;height:100%}[data-note],[data-puzzle]{cursor:pointer}</style>` +
    `<style>${css}</style>` +
    `<style>.ai-room{position:relative;z-index:1;height:100vh !important;background:transparent !important}</style>` +
    // *** הרקע הקבוע מוצג רק בחדר ישן שאין לו ציור רקע משלו ***
    (html.includes('class="scene"') ? '' : background) + html;
}
