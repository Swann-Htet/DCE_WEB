// Generates the animated SVG banners in public/assets (run: node tools/make-banners.js)
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '..', 'public', 'assets');
function rnd(s) { return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
const W = 1920, H = 900;
const STYLE = `<style>
.flow{fill:none;stroke-linecap:round;animation:flow linear infinite}
@keyframes flow{from{stroke-dashoffset:1000}to{stroke-dashoffset:0}}
.tw{animation:tw ease-in-out infinite alternate}
@keyframes tw{from{opacity:.25}to{opacity:1}}
.dr{animation:dr ease-in-out infinite alternate}
@keyframes dr{from{transform:translateY(-14px)}to{transform:translateY(14px)}}
</style>`;
function banner(seed, c1, c2, accent, kind) {
  const r = rnd(seed); let g = '';
  for (let x = 0; x <= W; x += 60) g += `<path d="M${x} 0V${H}" stroke="#fff" stroke-opacity=".035"/>`;
  for (let y = 0; y <= H; y += 60) g += `<path d="M0 ${y}H${W}" stroke="#fff" stroke-opacity=".035"/>`;
  const pulse = (d, col, i) => `<path class="flow" d="${d}" stroke="${col}" stroke-width="3" stroke-dasharray="70 930" style="animation-duration:${(4 + r() * 5).toFixed(1)}s;animation-delay:-${(r() * 8).toFixed(1)}s" opacity=".95"/>`;
  if (kind === 'waves') {
    for (let i = 0; i < 9; i++) {
      const a = 40 + i * 14, f = 0.004 + i * 0.0006, y0 = 430 + i * 22, P = 2 * Math.PI / f;
      let d = `M${(-P).toFixed(1)} ${y0}`;
      for (let x = -P; x <= W + P; x += 20) d += ` L${x.toFixed(1)} ${(y0 + Math.sin(x * f + i) * a).toFixed(1)}`;
      const col = i % 3 ? c2 : accent;
      g += `<g><animateTransform attributeName="transform" type="translate" from="0 0" to="${P.toFixed(1)} 0" dur="${(14 + i * 3)}s" repeatCount="indefinite"/>`
        + `<path d="${d}" fill="none" stroke="${col}" stroke-opacity="${(.15 + i * .05).toFixed(2)}" stroke-width="${i % 3 ? 1.5 : 2.5}"/>`
        + (i % 2 ? '' : pulse(d, accent, i)) + `</g>`;
    }
  }
  if (kind === 'circuit') {
    for (let i = 0; i < 46; i++) {
      let x = Math.round(r() * 32) * 60, y = Math.round(r() * 15) * 60, d = `M${x} ${y}`;
      for (let k = 0; k < 4; k++) { if (r() > .5) x += (r() > .5 ? 1 : -1) * 60 * Math.ceil(r() * 4); else y += (r() > .5 ? 1 : -1) * 60 * Math.ceil(r() * 3); d += ` L${x} ${y}`; }
      const col = i % 4 ? c2 : accent;
      g += `<path d="${d}" fill="none" stroke="${col}" stroke-opacity=".3" stroke-width="2"/>`;
      if (i % 2 === 0) g += pulse(d, i % 4 ? c2 : accent, i);
      g += `<circle class="tw" cx="${x}" cy="${y}" r="5" fill="${col}" style="animation-duration:${(1.5 + r() * 2.5).toFixed(1)}s;animation-delay:-${(r() * 3).toFixed(1)}s"/>`;
    }
  }
  if (kind === 'nodes') {
    const pts = []; for (let i = 0; i < 60; i++) pts.push([r() * W, r() * H]);
    let n = 0;
    pts.forEach((p, i) => pts.forEach((q, j) => {
      if (j > i && Math.hypot(p[0] - q[0], p[1] - q[1]) < 230) {
        const d = `M${p[0] | 0} ${p[1] | 0}L${q[0] | 0} ${q[1] | 0}`;
        g += `<path d="${d}" stroke="${c2}" stroke-opacity=".22"/>`;
        if (n++ % 3 === 0) g += `<path class="flow" d="${d}" stroke="${n % 2 ? accent : c2}" stroke-width="2.5" stroke-dasharray="30 970" style="animation-duration:${(2 + r() * 3).toFixed(1)}s;animation-delay:-${(r() * 4).toFixed(1)}s"/>`;
      }
    }));
    pts.forEach((p, i) => g += `<circle class="tw" cx="${p[0] | 0}" cy="${p[1] | 0}" r="${i % 7 ? 3 : 6}" fill="${i % 7 ? c2 : accent}" style="animation-duration:${(1.2 + r() * 2.5).toFixed(1)}s;animation-delay:-${(r() * 3).toFixed(1)}s"/>`);
  }
  if (kind === 'rings') {
    for (let i = 1; i < 12; i++) {
      const dir = i % 2 ? 360 : -360;
      g += `<circle cx="1500" cy="450" r="${i * 70}" fill="none" stroke="${i % 4 ? c2 : accent}" stroke-opacity="${(.3 - i * .02).toFixed(2)}" stroke-width="${i % 4 ? 1.5 : 2.5}" stroke-dasharray="${i % 2 ? '4 10' : '60 30 4 30'}">`
        + `<animateTransform attributeName="transform" type="rotate" from="0 1500 450" to="${dir} 1500 450" dur="${40 + i * 12}s" repeatCount="indefinite"/></circle>`;
    }
    g += `<circle cx="1500" cy="450" r="10" fill="${accent}"><animate attributeName="r" values="8;16;8" dur="3s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;.4;1" dur="3s" repeatCount="indefinite"/></circle>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">${STYLE}<defs><radialGradient id="a" cx="75%" cy="35%" r="80%"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="#030b1a"/></radialGradient></defs><rect width="${W}" height="${H}" fill="url(#a)"/>${g}</svg>`;
}
fs.writeFileSync(path.join(OUT, 'banner-1.svg'), banner(7, '#0d2a5c', '#38bdf8', '#f5a623', 'waves'));
fs.writeFileSync(path.join(OUT, 'banner-2.svg'), banner(42, '#102a4a', '#60a5fa', '#f5a623', 'circuit'));
fs.writeFileSync(path.join(OUT, 'banner-3.svg'), banner(99, '#1a1f4d', '#818cf8', '#f5a623', 'nodes'));
fs.writeFileSync(path.join(OUT, 'banner-page.svg'), banner(5, '#0b2248', '#38bdf8', '#f5a623', 'rings'));
console.log('banners written');
