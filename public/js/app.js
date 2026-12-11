// DCE public site: renders every page from /api/content (edited in /admin)
let C = null;
const $ = s => document.querySelector(s);
const app = $('#app');

// ---------- helpers ----------
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function url(u) {
  u = String(u || '').trim();
  if (!u) return '';
  if (/^(https?:|mailto:|tel:)/i.test(u) || u.startsWith('/') || u.startsWith('#')) return esc(u);
  if (/^[\w.-]+\.[a-z]{2,}/i.test(u)) return esc('https://' + u);
  return '';
}
const isExt = u => /^https?:/i.test(u || '');
const tgt = u => isExt(u) ? ' target="_blank" rel="noopener"' : '';
const items = k => (C[k] && C[k].items) || [];
const initials = n => String(n || '').replace(/\(.*?\)/g, '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase() || 'DC';
const fmtDate = d => { const t = new Date(d); return isNaN(t) ? esc(d || '') : t.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); };
const firstNum = s => { const m = String(s || '').match(/\d+(\.\d+)?/); return m ? parseFloat(m[0]) : 0; };
const img = (src, alt = '') => src ? `<img src="${url(src)}" alt="${esc(alt)}" loading="lazy">` : '';
const slug = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const idOf = (x, i) => x.id || slug(x.title || x.name) || String(i);
function head(eyebrow, title, sub, moreHref, moreLabel) {
  return `<div class="sec-head reveal"><div>${eyebrow ? `<span class="eyebrow">${esc(eyebrow)}</span>` : ''}<h2>${esc(title)}</h2>${sub ? `<p>${esc(sub)}</p>` : ''}</div>${moreHref ? `<a class="more" href="${moreHref}">${esc(moreLabel || 'View all')} ${icon('arrow-right', 18)}</a>` : ''}</div>`;
}
function pageBanner(key, crumb) {
  const b = (C.pageBanners && C.pageBanners[key]) || {};
  return `<section class="pbanner"><div class="slide-bg" data-bg="${url(b.image)}"></div><div class="wrap">
    <div class="crumbs"><a href="/">${icon('home', 14)} Home</a>${icon('chevron-right', 14)}<span>${esc(crumb || b.title)}</span></div>
    ${b.eyebrow ? `<span class="eyebrow">${esc(b.eyebrow)}</span>` : ''}<h1>${esc(b.title)}</h1>${b.subtitle ? `<p>${esc(b.subtitle)}</p>` : ''}</div></section>`;
}
const empty = (ic, msg) => `<div class="empty">${icon(ic, 36)}<div>${esc(msg)}</div></div>`;

// ---------- shell ----------
function brandMark(s) {
  return s.logo ? `<span class="brand-logo"><img src="${url(s.logo)}" alt="${esc(s.shortName || s.name)} logo"></span>` : `<span class="brand-mark">${esc(s.shortName || 'DCE')}</span>`;
}
// Menu: a link, or a group with a dropdown of links (children)
const kids = n => (n.children || []).filter(c => c && c.label);
const flatNav = nav => (nav || []).flatMap(n => kids(n).length ? kids(n) : (n.href ? [n] : []));
function navItem(n) {
  const ch = kids(n);
  if (!ch.length) return `<a href="${url(n.href)}"${tgt(n.href)}>${esc(n.label)}</a>`;
  const top = n.href ? `<a class="dd-t" href="${url(n.href)}"${tgt(n.href)} aria-haspopup="true">${esc(n.label)}${icon('chevron-down', 15)}</a>`
    : `<button type="button" class="dd-t" aria-haspopup="true" aria-expanded="false">${esc(n.label)}${icon('chevron-down', 15)}</button>`;
  return `<div class="dd">${top}<div class="dd-m">${ch.map(c => `<a href="${url(c.href)}"${tgt(c.href)}>${esc(c.label)}</a>`).join('')}</div></div>`;
}
function renderShell() {
  const s = C.site;
  document.title = `${s.name} | ${s.university}`;
  if (s.logo) { const fav = document.querySelector('link[rel=icon]'); fav.href = s.logo; fav.removeAttribute('type'); }
  $('#brand').innerHTML = `${brandMark(s)}<span class="brand-txt"><b>${esc(s.name)}</b><span>${esc(s.university)}</span></span>`;
  $('#nav').innerHTML = (s.nav || []).map(navItem).join('');
  const ab = $('#applyBtn');
  ab.href = s.applyUrl || '#'; ab.textContent = s.applyLabel || 'Apply Now';
  $('#burger').innerHTML = icon('menu', 22);
  const soc = [['facebook', s.facebook], ['instagram', s.instagram], ['tiktok', s.tiktok], ['youtube', s.youtube]].filter(x => x[1]);
  $('#footer').innerHTML = `<div class="wrap"><div class="ftr-grid">
    <div><a href="/" class="brand">${brandMark(s)}<span class="brand-txt"><b>${esc(s.name)}</b><span>${esc(s.school)}</span></span></a>
      <p>${esc(s.footerAbout)}</p>
      <div class="social">${soc.map(([k, v]) => `<a href="${url(v)}" target="_blank" rel="noopener" aria-label="${k}">${icon(k, 18)}</a>`).join('')}${s.schoolUrl ? `<a href="${url(s.schoolUrl)}" target="_blank" rel="noopener" aria-label="School website">${icon('globe', 18)}</a>` : ''}</div></div>
    <div><h4>Explore</h4><ul>${flatNav(s.nav).map(n => `<li><a href="${url(n.href)}"${tgt(n.href)}>${esc(n.label)}</a></li>`).join('')}${s.officialUrl ? `<li><a href="${url(s.officialUrl)}" target="_blank" rel="noopener">Official program page</a></li>` : ''}</ul></div>
    <div><h4>Contact</h4><div class="contact-list">
      ${s.address ? `<div>${icon('map-pin', 18)}<span>${esc(s.address)}</span></div>` : ''}
      ${s.phone ? `<div>${icon('phone', 18)}<span>${esc(s.phone)}</span></div>` : ''}
      ${s.email ? `<a href="mailto:${esc(s.email)}">${icon('mail', 18)}<span>${esc(s.email)}</span></a>` : ''}
      ${s.officeHours ? `<div>${icon('clock', 18)}<span>${esc(s.officeHours)}</span></div>` : ''}</div></div>
  </div><div class="ftr-bottom"><span>&copy; ${new Date().getFullYear()} ${esc(s.copyright)}</span><span>${esc(s.nameTh || '')}</span></div></div>`;
}
function markNav(path) {
  document.querySelectorAll('#nav a').forEach(a => {
    const h = a.getAttribute('href') || '';
    a.classList.toggle('on', h.startsWith('/') && !h.includes('#') && (h === '/' ? path === '/' : path.startsWith(h)));
  });
  document.querySelectorAll('#nav .dd').forEach(d => { d.classList.toggle('on', !!d.querySelector('.dd-m a.on')); d.classList.remove('open'); });
}

// ---------- home ----------
let heroTimer = null;
const num = (v, d) => { const n = parseFloat(v); return isFinite(n) ? n : d; };
// Photos placed on the banner in the admin canvas editor (positions are % of the hero)
function heroLayers(layers) {
  const ls = (layers || []).filter(l => l && l.image);
  if (!ls.length) return '';
  return '<div class="layers" aria-hidden="true">' + ls.map((l, j) => `<div class="layer${l.shadow ? ' shadow' : ''}${l.hideMobile !== false ? ' hm' : ''}" style="left:${num(l.x, 60)}%;top:${num(l.y, 15)}%;width:${num(l.w, 20)}%;--r:${num(l.rotate, 0)}deg;--o:${num(l.opacity, 1)};--rad:${num(l.radius, 0)}px;--j:${j}"><div class="la"><div class="lf${l.float ? ' on' : ''}"><img src="${url(l.image)}" alt=""></div></div></div>`).join('') + '</div>';
}
function pageHome() {
  const h = C.hero, o = C.overview, slides = h.slides || [];
  const btn = (label, link, cls) => label && link ? `<a class="btn ${cls}" href="${url(link)}"${tgt(link)}>${esc(label)} ${icon('arrow-right', 18)}</a>` : '';
  const total = (C.curriculum.items || []).reduce((a, b) => a + (+b.credits || 0), 0) || 1;
  const colors = ['#f5a623', '#38bdf8', '#818cf8', '#34d399', '#f472b6', '#facc15', '#fb7185'];
  const latest = (k, n) => [...items(k)].slice(0, n);
  const words = t => esc(t).split(/\s+/).map((w, i) => `<span class="w"><span style="--i:${i}">${w}</span></span>`).join(' ');
  return `<div class="home">
  <section class="hero" id="hero">
    <div class="hero-glow" aria-hidden="true"></div>
    ${slides.map((s, i) => `<div class="slide${i ? '' : ' on'}"><div class="slide-bg" data-bg="${url(s.image)}"></div>${heroLayers(s.layers)}<div class="wrap"><div class="slide-inner">
      ${s.eyebrow ? `<span class="eyebrow">${esc(s.eyebrow)}</span>` : ''}<h1>${words(s.title)}</h1>${s.subtitle ? `<p>${esc(s.subtitle)}</p>` : ''}
      <div class="actions">${btn(s.primaryLabel, s.primaryLink, 'btn-acc')}${btn(s.secondaryLabel, s.secondaryLink, 'btn-ghost')}</div></div></div></div>`).join('')}
    <div class="hero-bottom"><div class="wrap">
      ${slides.length > 1 ? `<div class="hero-ctrl"><div class="dots">${slides.map((_, i) => `<button aria-label="Slide ${i + 1}" data-i="${i}" class="${i ? '' : 'on'}"><i></i></button>`).join('')}</div>
        <div class="arrows"><button data-d="-1" aria-label="Previous">${icon('chevron-left')}</button><button data-d="1" aria-label="Next">${icon('chevron-right')}</button></div></div>` : ''}
      ${(o.facts || []).length ? `<div class="facts reveal">${o.facts.map(f => `<div class="fact"><small>${esc(f.label)}</small><b data-count>${esc(f.value)}</b></div>`).join('')}</div>` : ''}
    </div></div>
    <a class="scroll-cue" href="#about" aria-label="Scroll down">${icon('chevron-down', 22)}</a>
  </section>

  <section class="sec" id="about"><div class="wrap split">
    <div class="reveal from-left"><span class="eyebrow">${esc(o.eyebrow)}</span><h2 class="h2">${esc(o.title)}</h2><p class="lead">${esc(o.body)}</p>
      <div class="actions" style="margin-top:28px"><a class="btn btn-acc" href="/study-plan">View Study Plan ${icon('arrow-right', 18)}</a>${C.site.officialUrl ? `<a class="btn btn-ghost" href="${url(C.site.officialUrl)}" target="_blank" rel="noopener">Official Page ${icon('external', 16)}</a>` : ''}</div></div>
    <div class="split-img reveal from-right${o.video ? ' is-video' : ''}">${aboutMedia(o)}</div>
  </div></section>

  <section class="sec alt"><div class="wrap">${head(C.highlights.eyebrow, C.highlights.title)}
    <div class="grid g3">${items('highlights').map(x => `<div class="card hov reveal"><div class="ibox">${icon(x.icon || 'layers', 24)}</div><h3>${esc(x.title)}</h3><p>${esc(x.text)}</p></div>`).join('')}</div></div></section>

  <section class="sec"><div class="wrap">${head(C.curriculum.eyebrow, C.curriculum.title, C.curriculum.note, '/study-plan', 'Full study plan')}
    <div class="reveal"><div class="cbar">${C.curriculum.items.map((c, i) => `<span title="${esc(c.label)}" style="--w:${(+c.credits || 0) / total * 100}%;--d:${i * 120}ms;background:${colors[i % colors.length]}"></span>`).join('')}</div>
    <div class="clegend">${C.curriculum.items.map((c, i) => `<div><i style="background:${colors[i % colors.length]}"></i><span>${esc(c.label)}</span><b data-count>${esc(c.credits)}</b></div>`).join('')}</div></div></div></section>

  <section class="sec alt"><div class="wrap">${head(C.careers.eyebrow, C.careers.title, C.careers.subtitle)}
    <div class="grid g3">${items('careers').map(x => `<div class="card hov reveal"><div class="ibox">${icon(x.icon || 'briefcase', 24)}</div><h3>${esc(x.title)}</h3>${x.titleTh ? `<span class="th">${esc(x.titleTh)}</span>` : ''}</div>`).join('')}</div></div></section>

  ${items('projects').length ? `<section class="sec"><div class="wrap">${head('Showcase', 'Student projects', '', '/projects', 'All projects')}
    <div class="grid g3">${latest('projects', 3).map(projectCard).join('')}</div></div></section>` : ''}

  ${items('achievements').length ? `<section class="sec alt"><div class="wrap">${head('Achievements', 'Student achievements', '', '/achievements', 'All achievements')}
    <div class="grid g2 ach-grid">${latest('achievements', 2).map(achCard).join('')}</div></div></section>` : ''}

  ${items('outstanding').length ? `<section class="sec"><div class="wrap">${head(C.outstanding.eyebrow, C.outstanding.title, C.outstanding.subtitle, '/students', 'All students')}
    <div class="grid g4">${items('outstanding').slice(0, 4).map(osCard).join('')}</div></div></section>` : ''}

  ${items('facilities').length ? `<section class="sec alt"><div class="wrap">${head(C.facilities.eyebrow, C.facilities.title, C.facilities.subtitle)}
    <div class="grid g3">${items('facilities').map(f => `<div class="mcard reveal"><div class="thumb">${img(f.image, f.title)}</div><div class="body"><h3>${esc(f.title)}</h3><p>${esc(f.text)}</p></div></div>`).join('')}</div></div></section>` : ''}

  ${items('news').length ? `<section class="sec alt"><div class="wrap">${head('News', 'Latest news', '', '/news', 'All news')}
    <div class="grid g3">${sortByDate(items('news')).slice(0, 3).map(newsCard).join('')}</div></div></section>` : ''}

  ${ttItems().length && +(C.videos.homeCount ?? 4) > 0 ? `<section class="sec"><div class="wrap">${head(C.videos.eyebrow, C.videos.title, C.videos.subtitle, '/videos', 'All videos')}
    <div class="tt-grid">${ttItems().slice(0, +(C.videos.homeCount ?? 4)).map(videoCard).join('')}</div>${ttFollow()}</div></section>` : ''}

  <section class="sec"><div class="wrap">${head(C.admission.eyebrow, C.admission.title, C.admission.body)}
    <div class="grid g3 steps">${(C.admission.steps || []).map((s, i) => `<div class="card step reveal"><div class="num">${String(i + 1).padStart(2, '0')}</div><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></div>`).join('')}</div></div></section>

  ${items('faq').length ? `<section class="sec alt"><div class="wrap">${head(C.faq.eyebrow, C.faq.title)}
    <div class="faq">${items('faq').map(f => `<details class="reveal"><summary>${esc(f.q)}${icon('chevron-down')}</summary><p>${esc(f.a)}</p></details>`).join('')}</div></div></section>` : ''}

  <section class="sec"><div class="wrap"><div class="cta reveal zoom"><div><h2>Ready to apply?</h2><p>${esc(C.admission.body)}</p></div>
    <div class="actions">${C.admission.ctaLink ? `<a class="btn btn-acc" href="${url(C.admission.ctaLink)}"${tgt(C.admission.ctaLink)}>${esc(C.admission.ctaLabel || 'Apply')} ${icon('arrow-right', 18)}</a>` : ''}<a class="btn btn-ghost" href="/contact">Contact us</a></div></div></div></section></div>`;
}
function initHero() {
  clearInterval(heroTimer);
  const hero = $('#hero'); if (!hero) return;
  const slides = [...hero.querySelectorAll('.slide')], dots = [...hero.querySelectorAll('.dots button')];
  if (slides.length < 2) return;
  let i = 0;
  hero.style.setProperty('--dur', Math.max(3, +C.hero.autoplaySeconds || 6) + 's');
  const go = n => { i = (n + slides.length) % slides.length; slides.forEach((s, k) => s.classList.toggle('on', k === i)); dots.forEach((d, k) => d.classList.toggle('on', k === i)); };
  const start = () => { clearInterval(heroTimer); heroTimer = setInterval(() => go(i + 1), Math.max(3, +C.hero.autoplaySeconds || 6) * 1000); };
  dots.forEach(d => d.onclick = () => { go(+d.dataset.i); start(); });
  hero.querySelectorAll('.arrows button').forEach(b => b.onclick = () => { go(i + +b.dataset.d); start(); });
  start();
}

// ---------- cards ----------
function projectCard(p, i) {
  const st = (p.students || []).filter(s => s && (s.name || s.photo));
  const adv = lecturerById(p.advisorId);
  const q = [p.title, p.summary, p.team, p.year, p.category, ...(p.tags || []), ...st.map(s => s.name + ' ' + (s.studentId || '')), adv ? adv.name : ''].join(' ').toLowerCase();
  return `<a class="pcard reveal" href="/projects/${encodeURIComponent(idOf(p, i))}" data-c="${esc(p.category || '')}" data-q="${esc(q)}">
    <div class="pc-media">${img(p.image, p.title)}<span class="pc-shade"></span>
      <div class="pc-top">${p.category ? `<span class="badge">${icon('folder', 13)} ${esc(p.category)}</span>` : '<span></span>'}${p.year ? `<span class="pc-year">${esc(p.year)}</span>` : ''}</div>
      <span class="pc-go">${icon('arrow-right', 18)}</span></div>
    <div class="pc-body"><h3>${esc(p.title)}</h3>${p.summary ? `<p>${esc(p.summary)}</p>` : ''}
      ${(p.tags || []).length ? `<div class="chips">${p.tags.slice(0, 4).map(t => `<span class="chip">${esc(t)}</span>`).join('')}</div>` : ''}
      <div class="pc-foot">
        ${st.length ? `<div class="pc-team"><div class="avs">${st.slice(0, 4).map(s => avatar(s.photo, s.name)).join('')}${st.length > 4 ? `<span class="av more"><b>+${st.length - 4}</b></span>` : ''}</div><span>${st.length} student${st.length === 1 ? '' : 's'}</span></div>`
          : p.team ? `<div class="pc-team"><span>${icon('users', 15)} ${esc(p.team)}</span></div>` : '<span></span>'}
        ${adv ? `<div class="pc-adv">${avatar(adv.photo, adv.name)}<span><small>Advisor</small>${esc(adv.name)}</span></div>` : p.advisor ? `<div class="pc-adv"><span><small>Advisor</small>${esc(p.advisor)}</span></div>` : ''}
      </div></div></a>`;
}
const names = s => String(s || '').split(/\n|,|;/).map(x => x.trim()).filter(Boolean);
// award colour: gold for winners, silver for 2nd place, bronze for 3rd, blue for finalists and honourable mentions
const tierOf = t => /top\s*\d|finalist|final round|shortlist|honou?rable|merit|participa|semi/i.test(t) ? 'merit' : /2nd runner|second runner|3rd|third|bronze/i.test(t) ? 'bronze' : /runner|2nd|second|silver/i.test(t) ? 'silver' : 'gold';
const splitMajor = m => { const r = !m.major && String(m.name || '').match(/\s*[•·|\-–,]?\s*\b(DCE|SE|CE|DTBI|MTA)\s*(\d{2,4})?\s*$/i); return r && r.index > 0 && (r[2] || /[•·|\-–,]/.test(r[0])) ? { ...m, name: m.name.slice(0, r.index).trim(), major: r[1].toUpperCase(), cohort: m.cohort || r[2] || '' } : m; };
const person = id => items('people').find(p => p && p.id === id);
// a member is either a link to a Student Profile ({ pid }) or a typed name
const achMembers = a => (Array.isArray(a.members) && a.members.length ? a.members : names(a.students).map(name => ({ name })))
  .map(m => m && m.pid ? (person(m.pid) ? { ...person(m.pid), pid: m.pid } : null) : m).filter(m => m && m.name).map(splitMajor);
const majTag = m => `<span class="a4-maj" data-m="${esc(m.major || 'DCE')}">${esc((m.major || 'DCE') + (m.cohort || ''))}</span>`;
const memPh = m => `<span class="a4-ph">${m.photo ? img(m.photo, m.name) : `<b>${esc(initials(m.name))}</b>`}</span>`;
const achId = a => idOf(a, items('achievements').indexOf(a));
function achCard(a) {
  const ms = achMembers(a), more = ms.length - 5;
  return `<a class="ach4 ach5 reveal" href="/achievements/${encodeURIComponent(achId(a))}" data-tier="${tierOf(a.award || '')}" data-y="${esc(String(a.date || '').slice(0, 4))}">
    <div class="a4-media">${img(a.image, a.title)}
      ${a.award ? `<span class="a4-award">${icon('trophy', 15)} ${esc(a.award)}</span>` : ''}
      ${a.date ? `<span class="a4-date">${icon('calendar', 13)} ${fmtDate(a.date)}</span>` : ''}</div>
    <div class="a5-body">
      ${a.event ? `<span class="a4-event">${icon('award', 14)} ${esc(a.event)}</span>` : ''}
      <h3>${esc(a.title)}</h3>
      <div class="a5-foot">
        ${ms.length ? `<div class="a5-stack">${ms.slice(0, 5).map(m => memPh(m).replace('<span class="a4-ph">', `<span class="a4-ph" title="${esc(m.name)}">`)).join('')}${more > 0 ? `<span class="a4-ph a5-more"><b>+${more}</b></span>` : ''}</div>` : ''}
        <span class="a5-meta">${a.team ? `Team <b>${esc(a.team)}</b>` : ms.length ? `<b>${ms.length}</b> student${ms.length > 1 ? 's' : ''}` : ''}</span>
        <span class="a5-go">Details ${icon('arrow-right', 15)}</span>
      </div></div></a>`;
}
function pageAch(id) {
  const all = items('achievements'), a = all.find(x => achId(x) === id);
  if (!a) return notFound();
  const ms = achMembers(a), L = lecturerById(a.advisorId), tier = tierOf(a.award || '');
  const paras = String(a.description || '').split(/\n\s*\n|\n/).map(x => x.trim()).filter(Boolean);
  const row = m => { const inner = `${memPh(m)}<span class="a4-mt"><span class="a4-nm"><b>${esc(m.name)}</b>${majTag(m)}</span>${m.studentId ? `<small>ID ${esc(m.studentId)}</small>` : ''}</span>`;
    return m.pid ? `<a class="a4-m amem" href="/people/${encodeURIComponent(m.pid)}">${inner}<span class="amem-go">Profile ${icon('chevron-right', 14)}</span></a>` : `<div class="a4-m">${inner}</div>`; };
  const others = sortByDate(all.filter(x => x !== a)).slice(0, 2);
  const bn = C.pageBanners.achievements || {};
  return `<section class="pbanner" style="padding:90px 0 36px"><div class="slide-bg" data-bg="${url(bn.image)}"></div><div class="wrap">
    <div class="crumbs"><a href="/">${icon('home', 14)} Home</a>${icon('chevron-right', 14)}<a href="/achievements">${esc(bn.title || 'Achievements')}</a>${icon('chevron-right', 14)}<span>${esc(a.title)}</span></div></div></section>
  <section class="sec ad" data-tier="${tier}" style="padding-top:36px;min-height:0"><div class="wrap">
    <div class="ad-head reveal">
      <div class="amod-tags">${a.award ? `<span class="a4-award ad-award">${icon('trophy', 15)} ${esc(a.award)}</span>` : ''}${a.event ? `<span class="a4-event">${icon('award', 14)} ${esc(a.event)}</span>` : ''}${a.date ? `<span class="amod-date">${icon('calendar', 13)} ${fmtDate(a.date)}</span>` : ''}</div>
      <h1>${esc(a.title)}</h1>
      ${a.team ? `<span class="a4-team">${icon('users', 14)} Team <b>${esc(a.team)}</b></span>` : ''}
    </div>
    <div class="ad-grid">
      <div class="ad-main reveal">
        <div class="ad-photo">${img(a.image, a.title)}</div>
        ${paras.length ? `<div class="amod-desc">${paras.map(p => `<p>${esc(p)}</p>`).join('')}</div>` : ''}
        ${a.link ? `<a class="btn btn-acc amod-link" href="${url(a.link)}" target="_blank" rel="noopener">Read the announcement ${icon('external', 16)}</a>` : ''}
      </div>
      <aside class="ad-side reveal">
        ${ms.length ? `<div class="ad-box"><h4>${icon('users', 15)} Students <span>${ms.length}</span></h4><div class="a4-members">${ms.map(row).join('')}</div></div>` : ''}
        ${L ? `<div class="ad-box"><h4>${icon('graduation', 15)} Advisor</h4><a class="a4-adv amod-adv" href="/lecturers/${encodeURIComponent(a.advisorId)}">${avatar(L.photo, L.name)}<span><b>${esc(lecName(L))}</b><small>View lecturer profile</small></span></a></div>` : ''}
        <a class="btn btn-ghost ad-back" href="/achievements">${icon('arrow-left', 17)} All achievements</a>
      </aside>
    </div></div></section>
  ${others.length ? `<section class="sec alt" style="min-height:0;padding:64px 0"><div class="wrap">${head('More', 'Other achievements', '', '/achievements', 'View all')}<div class="grid g2 ach-grid">${others.map(achCard).join('')}</div></div></section>` : ''}`;
}

// ---------- student profile ----------
function pagePerson(id) {
  const p = person(id); if (!p) return notFound();
  const as = sortByDate(items('achievements').filter(a => (a.members || []).some(m => m && m.pid === id)));
  const os = items('outstanding').find(s => p.studentId && s.studentId === p.studentId), osI = items('outstanding').indexOf(os);
  return `<section class="pbanner" style="padding:90px 0 40px"><div class="slide-bg" data-bg="${url((C.pageBanners.achievements || {}).image)}"></div><div class="wrap">
    <div class="crumbs"><a href="/">${icon('home', 14)} Home</a>${icon('chevron-right', 14)}<a href="/achievements">${esc((C.pageBanners.achievements || {}).title || 'Achievements')}</a>${icon('chevron-right', 14)}<span>${esc(p.name)}</span></div></div></section>
  <section class="sec" style="padding-top:40px;min-height:0"><div class="wrap pp">
    <div class="pp-ph reveal">${memPh(p)}</div>
    <div class="pp-info reveal">
      <div class="pp-tags">${majTag(p)}${p.studentId ? `<span class="pp-id">ID ${esc(p.studentId)}</span>` : ''}</div>
      <h1>${esc(p.name)}</h1>
      ${p.bio ? `<p class="lead">${esc(p.bio)}</p>` : ''}
      <div class="pp-stats"><div><b>${as.length}</b><small>Achievement${as.length === 1 ? '' : 's'}</small></div>${as.filter(a => tierOf(a.award || '') === 'gold' && a.award).length ? `<div><b>${as.filter(a => tierOf(a.award || '') === 'gold' && a.award).length}</b><small>Top prizes</small></div>` : ''}</div>
      ${os ? `<a class="btn btn-ghost" style="margin-top:22px" href="/students/${encodeURIComponent(idOf(os, osI))}">${icon('award', 17)} Outstanding student profile</a>` : ''}
    </div></div></section>
  <section class="sec alt" style="min-height:0;padding:64px 0"><div class="wrap">${head('Achievements', 'Competitions and awards', '')}
    ${as.length ? `<div class="grid g2 ach-grid">${as.map(achCard).join('')}</div>` : empty('trophy', 'No achievements yet.')}</div></section>`;
}
function newsCard(n, i) {
  return `<a class="mcard reveal" href="/news/${encodeURIComponent(idOf(n, i))}"><div class="thumb">${img(n.image, n.title)}${(n.images || []).filter(Boolean).length > 1 ? `<span class="ncount">${icon('image', 13)} ${n.images.filter(Boolean).length}</span>` : ''}</div><div class="body">
    <div class="meta"><span>${icon('calendar', 14)}${fmtDate(n.date)}</span></div><h3>${esc(n.title)}</h3><p>${esc(n.summary)}</p></div></a>`;
}
const sortByDate = arr => [...arr].sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

// ---------- study plan ----------
function pageStudyPlan() {
  const sp = C.studyPlan, years = sp.years || [];
  return pageBanner('studyPlan') + `<section class="sec" style="padding-top:48px"><div class="wrap">
    ${sp.intro ? `<p class="lead" style="max-width:820px">${esc(sp.intro)}</p>` : ''}
    ${sp.note ? `<div class="note">${icon('help', 18)}<span>${esc(sp.note)}</span></div>` : ''}
    <div class="yr-tabs"><div class="toolbar" style="margin:0">
      <div class="pills">${years.map((y, i) => `<a class="pill" href="#y${i}" data-y="${i}">${esc(y.year)}</a>`).join('')}</div>
      <label class="search">${icon('search', 18)}<span class="sr">Search courses</span><input id="spq" placeholder="Search course code or name"></label>
      <button class="btn btn-ghost btn-sm" onclick="print()">${icon('download', 16)} Print / PDF</button></div></div>
    <div id="spList">${years.map((y, yi) => `<div class="year" id="y${yi}"><h2>${esc(y.year)} <small>${(y.semesters || []).reduce((a, s) => a + (s.courses || []).reduce((b, c) => b + firstNum(c.credit), 0), 0)} credits</small></h2>
      ${(y.semesters || []).map(s => {
        const cs = s.courses || [], cr = cs.reduce((a, c) => a + firstNum(c.credit), 0);
        return `<div class="sem"><div class="sem-h"><h3>${esc(s.name)}</h3><span class="chip acc">${cs.length} subjects · ${cr} credits</span></div>
        ${cs.length ? `<table><thead><tr><th>Course Code</th><th>Course Name</th><th style="text-align:right">Credit</th></tr></thead><tbody>
          ${cs.map(c => `<tr data-q="${esc((c.code + ' ' + c.name + ' ' + (c.note || '')).toLowerCase())}"><td class="code">${c.link ? `<a href="${url(c.link)}" target="_blank" rel="noopener">${esc(c.code)} ${icon('external', 13)}</a>` : `<b>${esc(c.code)}</b>`}</td>
            <td class="nm"><div class="cname">${esc(c.name)}</div>${c.note ? `<div class="eq">${esc(c.note)}</div>` : ''}</td><td class="cr">${esc(c.credit)}</td></tr>`).join('')}
          </tbody></table><div class="sem-f"><span>Aggregate <b>${cs.length}</b> subjects</span><span>Total <b>${cr}</b> credits</span></div>`
          : `<div class="sem-empty">${icon('clock', 18)} Courses for this semester have not been published yet.</div>`}</div>`;
      }).join('')}</div>`).join('')}</div>
  </div></section>`;
}
function initStudyPlan() {
  const q = $('#spq'); if (!q) return;
  q.oninput = () => {
    const v = q.value.trim().toLowerCase();
    document.querySelectorAll('#spList tr[data-q]').forEach(tr => tr.style.display = !v || tr.dataset.q.includes(v) ? '' : 'none');
  };
}

// ---------- lecturers ----------
function lecturerCard(l, i) {
  return `<a class="lcard reveal" href="/lecturers/${encodeURIComponent(idOf(l, i))}" data-q="${esc((l.name + ' ' + (l.specializations || []).join(' ') + ' ' + (l.position || '')).toLowerCase())}" data-tags="${esc((l.specializations || []).join('|'))}">
    <div class="lc-top"><div class="lring"><div class="lphoto">${l.photo ? img(l.photo, l.name) : `<span class="initials">${esc(initials(l.name))}</span>`}</div></div></div>
    <div class="body">${l.position ? `<span class="lc-role">${esc(l.position)}</span>` : ''}${l.academicTitle ? `<span class="ttl">${esc(l.academicTitle)}</span>` : ''}<h3>${esc(l.name)}</h3>
    <div class="lc-foot"><span>${icon('file-text', 15)} ${(l.publications || []).length} publications</span><span class="lc-go">Profile ${icon('arrow-right', 15)}</span></div></div></a>`;
}
function pageLecturers() {
  const ls = items('lecturers').filter(l => l.dce !== false);
  const tags = [...new Set(ls.flatMap(l => l.specializations || []))].sort();
  return pageBanner('lecturers') + `<section class="sec" style="padding-top:48px"><div class="wrap">
    <div class="toolbar"><label class="search">${icon('search', 18)}<span class="sr">Search lecturers</span><input id="lq" placeholder="Search by name or expertise"></label></div>
    ${tags.length ? `<div class="pills" style="margin:-12px 0 32px" id="ltags"><button class="pill on" data-t="">All</button>${tags.map(t => `<button class="pill" data-t="${esc(t)}">${esc(t)}</button>`).join('')}</div>` : ''}
    ${ls.length ? `<div class="grid g3" id="lgrid">${ls.map(lecturerCard).join('')}</div>` : empty('users', 'No lecturer profiles yet.')}
  </div></section>`;
}
function initLecturers() {
  const q = $('#lq'); if (!q) return;
  let tag = '';
  const apply = () => {
    const v = q.value.trim().toLowerCase();
    document.querySelectorAll('#lgrid .lcard').forEach(c => c.style.display = (!v || c.dataset.q.includes(v)) && (!tag || c.dataset.tags.split('|').includes(tag)) ? '' : 'none');
  };
  q.oninput = apply;
  document.querySelectorAll('#ltags .pill').forEach(b => b.onclick = () => { tag = b.dataset.t; document.querySelectorAll('#ltags .pill').forEach(x => x.classList.toggle('on', x === b)); apply(); });
}
function pageLecturer(id) {
  const ls = items('lecturers'), i = ls.findIndex((l, k) => idOf(l, k) === id), l = ls[i];
  if (!l) return notFound();
  const pubs = [...(l.publications || [])].sort((a, b) => String(b.year || '').localeCompare(String(a.year || '')));
  const byYear = pubs.reduce((m, p) => ((m[p.year || 'Other'] ||= []).push(p), m), {});
  const order = Object.keys(byYear).sort((a, b) => b.localeCompare(a));
  return `<section class="pbanner" style="padding:90px 0 40px"><div class="slide-bg" data-bg="${url((C.pageBanners.lecturers || {}).image)}"></div><div class="wrap">
    <div class="crumbs"><a href="/">${icon('home', 14)} Home</a>${icon('chevron-right', 14)}<a href="/lecturers">Lecturers</a>${icon('chevron-right', 14)}<span>${esc(l.name)}</span></div></div></section>
  <section class="sec" style="padding-top:48px"><div class="wrap lprofile">
    <aside class="lside"><div class="lring"><div class="lphoto">${l.photo ? img(l.photo, l.name) : `<span class="initials">${esc(initials(l.name))}</span>`}</div></div>
      <div class="card" style="padding:22px"><div class="contact-list">
        ${l.email ? `<a href="mailto:${esc(l.email)}">${icon('mail', 18)}<span>${esc(l.email)}</span></a>` : ''}
        ${l.office ? `<div>${icon('map-pin', 18)}<span>${esc(l.office)}</span></div>` : ''}
        ${l.website ? `<a href="${url(l.website)}" target="_blank" rel="noopener">${icon('globe', 18)}<span>Website / Scholar profile</span></a>` : ''}
        <div>${icon('file-text', 18)}<span>${pubs.length} publication${pubs.length === 1 ? '' : 's'}</span></div></div></div></aside>
    <div>
      ${l.academicTitle ? `<span class="eyebrow">${esc(l.academicTitle)}</span>` : ''}
      <h1 style="font:400 clamp(44px,6vw,72px)/1 var(--f-display);margin:12px 0 8px">${esc(l.name)}</h1>
      ${l.position ? `<p style="color:var(--accent);font-weight:600;margin:0 0 6px">${esc(l.position)}</p>` : ''}${l.department ? `<p style="color:var(--muted);margin:0 0 20px">${esc(l.department)}</p>` : ''}
      ${l.bio ? `<p class="lead">${esc(l.bio)}</p>` : ''}
      ${(l.specializations || []).length ? `<h2 class="h2" style="font-size:24px;margin-top:36px">Specialization</h2><div class="chips" style="margin-top:14px">${l.specializations.map(s => `<span class="chip">${esc(s)}</span>`).join('')}</div>` : ''}
      <h2 class="h2" style="font-size:24px;margin-top:40px">Publications</h2>
      ${pubs.length ? `<div class="pubs">${order.map(y => `<div class="pub-year">${esc(y)}</div>${byYear[y].map(p => `<div class="pub">${icon('file-text', 18)}<div>${p.link ? `<a href="${url(p.link)}" target="_blank" rel="noopener">${esc(p.title)} ${icon('external', 13)}</a>` : esc(p.title)}</div></div>`).join('')}`).join('')}</div>` : `<p style="color:var(--muted)">No publications listed yet.</p>`}
      ${supervised(l, i)}
      <div style="margin-top:40px"><a class="btn btn-ghost" href="/lecturers">${icon('arrow-left', 18)} All lecturers</a></div>
    </div></div></section>`;
}

function supervised(l, i) {
  const id = idOf(l, i), ps = items('projects').filter(p => p.advisorId === id || (p.committeeIds || []).includes(id));
  if (!ps.length) return '';
  return `<h2 class="h2" style="font-size:24px;margin-top:40px">Projects supervised</h2><div class="grid g2" style="margin-top:18px">${ps.map(p => projectCard(p, items('projects').indexOf(p))).join('')}</div>`;
}

// ---------- lecturers lookup (projects reference lecturers by id) ----------
const lecturerById = id => id ? items('lecturers').find((l, k) => idOf(l, k) === id) : null;
const lecName = l => [l.academicTitle, l.name].filter(Boolean).join(' ');
const avatar = (p, name) => `<span class="av" title="${esc(name)}">${p ? img(p, name) : `<b>${esc(initials(name))}</b>`}</span>`;
function lecChip(l, role) {
  const k = items('lecturers').indexOf(l);
  return `<a class="lchip" href="/lecturers/${encodeURIComponent(idOf(l, k))}">${avatar(l.photo, l.name)}<span><small>${esc(role)}</small><b>${esc(lecName(l))}</b>${l.dce === false && l.department ? `<em>${esc(l.department)}</em>` : ''}</span>${icon('arrow-right', 16)}</a>`;
}

// ---------- about: image or video ----------
function aboutMedia(o) {
  const v = String(o.video || '').trim();
  if (!v) return img(o.image, o.title);
  const yt = v.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/);
  if (yt) return `<iframe src="https://www.youtube-nocookie.com/embed/${yt[1]}?rel=0&modestbranding=1" title="${esc(o.title)}" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe>`;
  const gd = v.match(/drive\.google\.com\/(?:file\/d\/|open\?(?:.*&)?id=|uc\?(?:.*&)?id=)([\w-]{20,})/);
  if (gd) return `<iframe src="https://drive.google.com/file/d/${gd[1]}/preview" title="${esc(o.title)}" allow="autoplay; fullscreen" allowfullscreen loading="lazy"></iframe>`;
  const vm = v.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vm) return `<iframe src="https://player.vimeo.com/video/${vm[1]}" title="${esc(o.title)}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen loading="lazy"></iframe>`;
  const auto = o.videoAutoplay !== false;
  return `<div class="vbox${auto ? '' : ' is-paused'}"><video src="${url(v)}"${o.image ? ` poster="${url(o.image)}"` : ''} playsinline muted loop${auto ? ' autoplay' : ''} preload="metadata"></video>`
    + `<div class="vctl"><button type="button" class="vbtn" data-vplay aria-label="${auto ? 'Pause' : 'Play'}">${icon(auto ? 'pause' : 'play', 20)}</button>`
    + `<button type="button" class="vbtn" data-vview aria-label="Watch with sound">${icon('maximize', 20)}</button></div></div>`;
}

// ---------- outstanding students ----------
const certs = s => (s.certificates || []).filter(c => c && c.image);
function certGrid(s) {
  const cs = certs(s);
  if (!cs.length) return '';
  return `<section class="sec alt" style="min-height:0;padding:70px 0"><div class="wrap">${head('Recognition', 'Certificates & awards', `${cs.length} certificate${cs.length > 1 ? 's' : ''} earned by ${s.name}. Click to view full size.`)}
    <div class="cert-grid" data-gal>${cs.map((c, i) => `<button type="button" class="cert reveal" style="--d:${(i % 4) * 70}ms" data-i="${i}" data-src="${url(c.image)}" aria-label="View ${esc(c.title || 'certificate')}">
      <span class="cert-img">${img(c.image, c.title || 'Certificate')}<span class="cert-zoom">${icon('search', 20)}</span></span>
      <span class="cert-cap"><b>${esc(c.title || 'Certificate')}</b>${c.issuer || c.year ? `<small>${esc([c.issuer, c.year].filter(Boolean).join(' · '))}</small>` : ''}</span></button>`).join('')}</div></div></section>`;
}
function osCard(s, i) {
  const frame = C.outstanding && C.outstanding.frame;
  return `<a class="os-card os2 reveal" href="/students/${encodeURIComponent(idOf(s, i))}" data-c="${esc(s.cohort || '')}">
    <div class="os-photo">${s.photo ? img(s.photo, s.name) : `<span class="initials">${esc(initials(s.name))}</span>`}${frame ? `<img class="os-frame" src="${url(frame)}" alt="" loading="lazy">` : ''}
      ${s.cohort ? `<span class="os-chip os-cohort">${icon('graduation', 14)} ${esc(s.cohort)}</span>` : ''}
      <div class="os-name"><h3>${esc(s.name)}</h3>${s.studentId ? `<span class="os-id">ID ${esc(s.studentId)}</span>` : ''}</div></div>
    <div class="os-body">${s.award ? `<span class="os-award2">${icon('trophy', 15)} ${esc(s.award)}</span>` : ''}
      ${s.achievement ? `<p>${esc(s.achievement)}</p>` : ''}
      <div class="os-foot"><span class="os-go">View profile ${icon('arrow-right', 15)}</span>${certs(s).length ? `<span class="os-certn">${icon('award', 14)} ${certs(s).length} certificate${certs(s).length > 1 ? 's' : ''}</span>` : ''}</div></div></a>`;
}
function pageStudents() {
  const ss = items('outstanding');
  const cohorts = [...new Set(ss.map(s => s.cohort).filter(Boolean))].sort().reverse();
  return pageBanner('outstanding') + `<section class="sec" style="padding-top:48px"><div class="wrap">
    ${C.outstanding.subtitle ? `<p class="lead" style="max-width:760px;margin-top:0">${esc(C.outstanding.subtitle)}</p>` : ''}
    ${cohorts.length > 1 ? `<div class="pills" style="margin:8px 0 32px" id="scoh"><button class="pill on" data-c="">All</button>${cohorts.map(c => `<button class="pill" data-c="${esc(c)}">${esc(c)}</button>`).join('')}</div>` : ''}
    ${ss.length ? `<div class="grid g4" id="sgrid">${ss.map(osCard).join('')}</div>` : empty('award', 'No outstanding students posted yet.')}
  </div></section>`;
}
function initStudents() {
  document.querySelectorAll('#scoh .pill').forEach(b => b.onclick = () => {
    document.querySelectorAll('#scoh .pill').forEach(x => x.classList.toggle('on', x === b));
    document.querySelectorAll('#sgrid .os-card').forEach(c => c.style.display = !b.dataset.c || c.dataset.c === b.dataset.c ? '' : 'none');
  });
}
function pageStudent(id) {
  const ss = items('outstanding'), s = ss.find((x, k) => idOf(x, k) === id);
  if (!s) return notFound();
  const frame = C.outstanding.frame;
  return `<section class="pbanner" style="padding:90px 0 40px"><div class="slide-bg" data-bg="${url((C.pageBanners.outstanding || {}).image)}"></div><div class="wrap">
    <div class="crumbs"><a href="/">${icon('home', 14)} Home</a>${icon('chevron-right', 14)}<a href="/students">${esc((C.pageBanners.outstanding || {}).title || 'Students')}</a>${icon('chevron-right', 14)}<span>${esc(s.name)}</span></div></div></section>
  <section class="sec" style="padding-top:48px"><div class="wrap os-detail">
    <div class="os-photo big reveal from-left">${s.photo ? img(s.photo, s.name) : `<span class="initials">${esc(initials(s.name))}</span>`}${frame ? `<img class="os-frame" src="${url(frame)}" alt="">` : ''}
      ${s.award ? `<span class="os-chip os-award">${icon('trophy', 14)} ${esc(s.award)}</span>` : ''}</div>
    <div class="reveal from-right">
      ${s.award ? `<span class="eyebrow">${esc(s.award)}</span>` : ''}
      <h1 style="font:400 clamp(44px,6vw,80px)/1 var(--f-display);margin:12px 0 16px">${esc(s.name)}</h1>
      <div class="dl">${[['Student ID', s.studentId], ['Cohort', s.cohort], ['Achievement', s.achievement]].filter(x => x[1]).map(([k, v]) => `<div><small>${k}</small><b>${esc(v)}</b></div>`).join('')}</div>
      ${s.description ? `<p class="lead">${esc(s.description)}</p>` : ''}
      <div class="actions" style="margin-top:28px">${s.link ? `<a class="btn btn-acc" href="${url(s.link)}" target="_blank" rel="noopener">Read more ${icon('external', 16)}</a>` : ''}<a class="btn btn-ghost" href="/students">${icon('arrow-left', 18)} All students</a></div>
    </div></div></section>${certGrid(s)}`;
}

// ---------- achievements ----------
function pageAchievements() {
  const as = sortByDate(items('achievements'));
  const years = [...new Set(as.map(a => String(a.date || '').slice(0, 4)).filter(Boolean))];
  return pageBanner('achievements') + `<section class="sec" style="padding-top:48px"><div class="wrap">
    ${years.length > 1 ? `<div class="pills" style="margin-bottom:32px" id="ayears"><button class="pill on" data-y="">All years</button>${years.map(y => `<button class="pill" data-y="${esc(y)}">${esc(y)}</button>`).join('')}</div>` : ''}
    ${as.length ? `<div class="grid g2 ach-grid" id="agrid">${as.map(achCard).join('')}</div>` : empty('trophy', 'No achievements posted yet.')}
  </div></section>`;
}
function initAchievements() {
  document.querySelectorAll('#ayears .pill').forEach(b => b.onclick = () => {
    document.querySelectorAll('#ayears .pill').forEach(x => x.classList.toggle('on', x === b));
    document.querySelectorAll('#agrid .ach4').forEach(c => c.style.display = !b.dataset.y || c.dataset.y === b.dataset.y ? '' : 'none');
  });
}

// ---------- projects ----------
function pageProjects() {
  const ps = items('projects');
  const cats = [...new Set(ps.map(p => p.category).filter(Boolean))].sort();
  return pageBanner('projects') + `<section class="sec" style="padding-top:48px"><div class="wrap">
    <div class="toolbar"><label class="search">${icon('search', 18)}<span class="sr">Search projects</span><input id="pq" placeholder="Search projects, students, advisors or tags"></label></div>
    ${cats.length ? `<div class="pills" style="margin:-12px 0 32px" id="pcats"><button class="pill on" data-c="">All</button>${cats.map(c => `<button class="pill" data-c="${esc(c)}">${esc(c)}</button>`).join('')}</div>` : ''}
    ${ps.length ? `<div class="grid g3" id="pgrid">${ps.map(projectCard).join('')}</div>` : empty('folder', 'No projects posted yet.')}
  </div></section>`;
}
function initProjects() {
  const q = $('#pq'); if (!q) return;
  let cat = '';
  const apply = () => { const v = q.value.trim().toLowerCase(); document.querySelectorAll('#pgrid .pcard').forEach(c => c.style.display = (!v || c.dataset.q.includes(v)) && (!cat || c.dataset.c === cat) ? '' : 'none'); };
  q.oninput = apply;
  document.querySelectorAll('#pcats .pill').forEach(b => b.onclick = () => { cat = b.dataset.c; document.querySelectorAll('#pcats .pill').forEach(x => x.classList.toggle('on', x === b)); apply(); });
}
function detailPage(kind, key, x, backLabel, extras) {
  return `<section class="pbanner" style="padding:90px 0 50px"><div class="slide-bg" data-bg="${url((C.pageBanners[key] || {}).image)}"></div><div class="wrap">
    <div class="crumbs"><a href="/">${icon('home', 14)} Home</a>${icon('chevron-right', 14)}<a href="/${kind}">${esc((C.pageBanners[key] || {}).title)}</a>${icon('chevron-right', 14)}<span>${esc(x.title)}</span></div>
    <h1 style="font-size:clamp(44px,6vw,76px)">${esc(x.title)}</h1></div></section>
  <section class="sec" style="padding-top:48px"><div class="wrap article">
    ${x.image ? `<div class="cover">${img(x.image, x.title)}</div>` : ''}${extras}
    <div style="margin-top:40px"><a class="btn btn-ghost" href="/${kind}">${icon('arrow-left', 18)} ${esc(backLabel)}</a></div></div></section>`;
}
function pageProject(id) {
  const ps = items('projects'), p = ps.find((x, k) => idOf(x, k) === id);
  if (!p) return notFound();
  const st = (p.students || []).filter(s => s && (s.name || s.photo));
  const adv = lecturerById(p.advisorId), com = (p.committeeIds || []).map(lecturerById).filter(Boolean);
  const dl = [['Year', p.year], ['Category', p.category], ['Students', st.length ? String(st.length) : p.team], ['Advisor', adv ? '' : p.advisor]].filter(x => x[1]);
  return detailPage('projects', 'projects', p, 'All projects', `
    ${p.summary ? `<p class="lead" style="font-size:20px">${esc(p.summary)}</p>` : ''}
    <div class="dl">${dl.map(([k, v]) => `<div><small>${k}</small><b>${esc(v)}</b></div>`).join('')}</div>
    ${(p.tags || []).length ? `<div class="chips" style="margin-bottom:24px">${p.tags.map(t => `<span class="chip">${esc(t)}</span>`).join('')}</div>` : ''}
    <div class="txt">${esc(p.description)}</div>
    ${(p.links || []).length ? `<div class="actions" style="margin-top:28px">${p.links.filter(l => l.url).map(l => `<a class="btn btn-ghost" href="${url(l.url)}" target="_blank" rel="noopener">${icon(/github/i.test(l.url) ? 'github' : /youtu/i.test(l.url) ? 'youtube' : 'link', 18)} ${esc(l.label || 'Link')}</a>`).join('')}</div>` : ''}
    ${st.length ? `<h2 class="h2" style="font-size:26px;margin-top:48px">Project team</h2><div class="team-grid">${st.map(s => `<div class="tcard reveal"><div class="tphoto">${s.photo ? img(s.photo, s.name) : `<span class="initials">${esc(initials(s.name))}</span>`}</div><b>${esc(s.name)}</b>${s.studentId ? `<small>ID ${esc(s.studentId)}</small>` : ''}</div>`).join('')}</div>` : ''}
    ${adv || com.length ? `<h2 class="h2" style="font-size:26px;margin-top:48px">Supervision</h2><div class="sup-grid">${adv ? lecChip(adv, 'Advisor') : ''}${com.map(l => lecChip(l, 'Committee')).join('')}</div>` : ''}`);
}

// ---------- news ----------
function pageNews() {
  const ns = sortByDate(items('news'));
  return pageBanner('news') + `<section class="sec" style="padding-top:48px"><div class="wrap">
    ${ns.length ? `<div class="grid g3">${ns.map((n) => newsCard(n, items('news').indexOf(n))).join('')}</div>` : empty('newspaper', 'No news yet.')}</div></section>`;
}
function pageNewsItem(id) {
  const ns = items('news'), n = ns.find((x, k) => idOf(x, k) === id);
  if (!n) return notFound();
  return detailPage('news', 'news', n, 'All news', `<div class="meta" style="margin-bottom:16px"><span>${icon('calendar', 14)}${fmtDate(n.date)}</span></div>
    ${n.summary ? `<p class="lead" style="font-size:20px">${esc(n.summary)}</p>` : ''}<div class="txt">${esc(n.body)}</div>
    ${n.link ? `<a class="more" style="margin-top:20px" href="${url(n.link)}" target="_blank" rel="noopener">Read more ${icon('external', 15)}</a>` : ''}
    ${newsGallery(n)}`);
}
function newsGallery(n) {
  const ps = (n.images || []).filter(Boolean);
  if (ps.length < 2) return '';
  return `<div class="ngal-h"><h2>Photos</h2><span>${ps.length} photos</span></div><div class="ngal" data-gal>${ps.map((u, i) => `<button type="button" class="ngal-it reveal" style="--d:${(i % 6) * 60}ms" data-i="${i}" data-src="${url(u)}" aria-label="Open photo ${i + 1}">${img(u, n.title + ' photo ' + (i + 1))}<span>${icon('search', 18)}</span></button>`).join('')}</div>`;
}
// Full-screen photo viewer for [data-gal] grids
document.addEventListener('click', e => {
  const b = e.target.closest('[data-gal] [data-src]'); if (!b) return;
  const list = [...b.parentElement.querySelectorAll('[data-src]')].map(x => x.dataset.src); let i = +b.dataset.i;
  const lb = document.createElement('div'); lb.className = 'lbox';
  lb.innerHTML = `<img alt=""><button class="lb-x" aria-label="Close">${icon('x', 24)}</button>${list.length > 1 ? `<button class="lb-p" aria-label="Previous">${icon('chevron-left', 28)}</button><button class="lb-n" aria-label="Next">${icon('chevron-right', 28)}</button>` : ''}<div class="lb-c"></div>`;
  const show = () => { lb.querySelector('img').src = list[i]; lb.querySelector('.lb-c').textContent = `${i + 1} / ${list.length}`; };
  const go = d => { i = (i + d + list.length) % list.length; show(); };
  const close = () => { lb.remove(); removeEventListener('keydown', key); window.lenis && lenis.start(); };
  const key = ev => { if (ev.key === 'Escape') close(); if (ev.key === 'ArrowLeft') go(-1); if (ev.key === 'ArrowRight') go(1); };
  lb.onclick = ev => { if (ev.target.closest('.lb-p')) go(-1); else if (ev.target.closest('.lb-n')) go(1); else if (!ev.target.closest('img')) close(); };
  addEventListener('keydown', key); document.body.append(lb); window.lenis && lenis.stop(); show();
});

// ---------- TikTok videos ----------
const ttId = u => (String(u || '').match(/video\/(\d{8,25})/) || [])[1];
const ttItems = () => items('videos').filter(v => v && ttId(v.url));
const ttCap = v => String(v.caption || '').replace(/#\S+/g, '').replace(/\s+/g, ' ').trim();
const ttFollow = () => C.videos.profile ? `<div class="tt-follow"><a class="btn btn-ghost" href="${url(C.videos.profile)}" target="_blank" rel="noopener">${icon('tiktok', 18)} Follow ${esc((C.videos.profile.match(/@[\w.]+/) || ['us'])[0])} on TikTok</a></div>` : '';
function videoCard(v, i) {
  const id = ttId(v.url), cap = ttCap(v);
  return `<div class="tt reveal" style="--d:${(i % 4) * 70}ms"><button type="button" class="tt-play" data-tt="${id}" data-url="${url(v.url)}" aria-label="Play video${cap ? ': ' + esc(cap.slice(0, 80)) : ''}">
    ${v.cover ? img(v.cover, '') : ''}<span class="tt-shade"></span><span class="tt-btn">${icon('play', 24)}</span>
    <span class="tt-info">${v.date ? `<small>${fmtDate(v.date)}</small>` : ''}${cap ? `<span>${esc(cap)}</span>` : ''}</span></button></div>`;
}
function pageVideos() {
  const vs = ttItems();
  return pageBanner('videos') + `<section class="sec" style="padding-top:48px"><div class="wrap">
    ${vs.length ? `<div class="tt-grid">${vs.map(videoCard).join('')}</div>${ttFollow()}` : empty('tiktok', 'No videos posted yet.')}</div></section>`;
}
// play in place: the cover turns into TikTok's own player; only one plays at a time
document.addEventListener('click', e => {
  const b = e.target.closest('[data-tt]'); if (!b) return;
  document.querySelectorAll('.tt.playing').forEach(t => { t.classList.remove('playing'); t.innerHTML = t._cover; });
  const t = b.parentElement; t._cover = t.innerHTML; t.classList.add('playing');
  t.innerHTML = `<iframe src="https://www.tiktok.com/player/v1/${b.dataset.tt}?autoplay=1&rel=0&description=1" title="TikTok video" allow="autoplay; fullscreen; encrypted-media; picture-in-picture" allowfullscreen></iframe><a class="tt-open" href="${b.dataset.url}" target="_blank" rel="noopener">${icon('tiktok', 14)} Open on TikTok ${icon('external', 13)}</a>`;
});

// ---------- contact ----------
function pageContact() {
  const s = C.site;
  const row = (ic, label, val, href) => val ? `<${href ? `a href="${href}"` : 'div'} class="card hov" style="display:flex;gap:16px;align-items:flex-start;padding:22px"><div class="ibox" style="margin:0">${icon(ic, 22)}</div><div><small style="color:var(--dim);font-size:12px;letter-spacing:.1em;text-transform:uppercase">${label}</small><div style="font-weight:600">${esc(val)}</div></div></${href ? 'a' : 'div'}>` : '';
  return pageBanner('contact') + `<section class="sec" style="padding-top:48px"><div class="wrap split" style="align-items:stretch">
    <div class="grid" style="align-content:start">
      ${row('map-pin', 'Address', s.address)}${row('phone', 'Phone', s.phone, s.phone ? 'tel:' + esc(s.phone.split('/')[0].replace(/[^\d+]/g, '')) : '')}
      ${row('mail', 'Email', s.email, s.email ? 'mailto:' + esc(s.email) : '')}${row('clock', 'Office hours', s.officeHours)}
      <div class="actions" style="margin-top:8px">${s.applyUrl ? `<a class="btn btn-acc" href="${url(s.applyUrl)}" target="_blank" rel="noopener">${esc(s.applyLabel || 'Apply')} ${icon('arrow-right', 18)}</a>` : ''}
      ${s.facebook ? `<a class="btn btn-ghost" href="${url(s.facebook)}" target="_blank" rel="noopener">${icon('facebook', 18)} Facebook</a>` : ''}
      ${s.instagram ? `<a class="btn btn-ghost" href="${url(s.instagram)}" target="_blank" rel="noopener">${icon('instagram', 18)} Instagram</a>` : ''}
      ${s.tiktok ? `<a class="btn btn-ghost" href="${url(s.tiktok)}" target="_blank" rel="noopener">${icon('tiktok', 18)} TikTok</a>` : ''}
      ${s.youtube ? `<a class="btn btn-ghost" href="${url(s.youtube)}" target="_blank" rel="noopener">${icon('youtube', 18)} YouTube</a>` : ''}</div>
    </div>
    <div class="map">${/^https:\/\/(www\.)?google\.[a-z.]+\/maps/.test(s.mapEmbedUrl || '') ? `<iframe src="${esc(s.mapEmbedUrl)}" loading="lazy" title="Map" referrerpolicy="no-referrer-when-downgrade"></iframe>` : ''}</div>
  </div></section>`;
}
const notFound = () => `<section class="sec"><div class="wrap">${empty('search', 'Page not found.')}<div style="text-align:center;margin-top:24px"><a class="btn btn-acc" href="/">Back home</a></div></div></section>`;

// ---------- router ----------
const routes = [
  [/^\/$/, () => [pageHome(), initHero]],
  [/^\/study-plan\/?$/, () => [pageStudyPlan(), initStudyPlan]],
  [/^\/lecturers\/?$/, () => [pageLecturers(), initLecturers]],
  [/^\/lecturers\/([^/]+)$/, m => [pageLecturer(decodeURIComponent(m[1]))]],
  [/^\/achievements\/?$/, () => [pageAchievements(), initAchievements]],
  [/^\/achievements\/([^/]+)$/, m => [pageAch(decodeURIComponent(m[1]))]],
  [/^\/projects\/?$/, () => [pageProjects(), initProjects]],
  [/^\/projects\/([^/]+)$/, m => [pageProject(decodeURIComponent(m[1]))]],
  [/^\/news\/?$/, () => [pageNews()]],
  [/^\/videos\/?$/, () => [pageVideos()]],
  [/^\/news\/([^/]+)$/, m => [pageNewsItem(decodeURIComponent(m[1]))]],
  [/^\/students\/?$/, () => [pageStudents(), initStudents]],
  [/^\/students\/([^/]+)$/, m => [pageStudent(decodeURIComponent(m[1]))]],
  [/^\/people\/([^/]+)$/, m => [pagePerson(decodeURIComponent(m[1]))]],
  [/^\/contact\/?$/, () => [pageContact()]],
];
let io;
function render() {
  const path = location.pathname;
  clearInterval(heroTimer);
  let out = [notFound()];
  for (const [re, fn] of routes) { const m = path.match(re); if (m) { out = fn(m); break; } }
  app.innerHTML = out[0];
  app.classList.remove('page-in'); void app.offsetWidth; app.classList.add('page-in');
  document.body.classList.toggle('is-home', path === '/');
  if (out[1]) out[1]();
  markNav(path);
  $('#nav').classList.remove('open');
  // stagger children of grids so cards cascade in
  document.querySelectorAll('#app .grid, #app .clegend, #app .faq').forEach(g => [...g.children].forEach((c, i) => c.style.setProperty('--d', (i % 6) * 90 + 'ms')));
  lazyMedia();
  io && io.disconnect();
  io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in'); io.unobserve(e.target);
    e.target.querySelectorAll('[data-count]').forEach(countUp);
  }), { threshold: .12 });
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));
  if (location.hash) { const t = document.getElementById(location.hash.slice(1)); if (t) setTimeout(() => window.lenis ? lenis.scrollTo(t, { offset: -80 }) : t.scrollIntoView(), 80); }
}

// Skeleton shimmer until each image / banner background has loaded
function lazyMedia() {
  document.querySelectorAll('#app img').forEach(im => {
    if (im.complete && im.naturalWidth) return;
    const p = im.parentElement; p.classList.add('sk'); im.classList.add('fade');
    im.addEventListener('load', () => { p.classList.remove('sk'); im.classList.add('ok'); }, { once: true });
    im.addEventListener('error', () => p.classList.remove('sk'), { once: true });
  });
  document.querySelectorAll('#app .slide-bg[data-bg]').forEach(bg => {
    const u = bg.dataset.bg; if (!u) { bg.classList.add('ok'); return; }
    const i = new Image();
    i.onload = i.onerror = () => { bg.style.backgroundImage = `url('${u.replace(/'/g, '%27')}')`; bg.classList.add('ok'); };
    i.src = u;
  });
}

// Count numbers up from 0 (keeps any prefix/suffix such as "28,000 THB")
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
function countUp(el) {
  if (el.dataset.done || reduceMotion) return;
  const txt = el.textContent, m = txt.match(/\d[\d,]*(\.\d+)?/);
  if (!m) return;
  el.dataset.done = 1;
  const target = parseFloat(m[0].replace(/,/g, '')), comma = m[0].includes(','), pre = txt.slice(0, m.index), post = txt.slice(m.index + m[0].length);
  const t0 = performance.now(), dur = 1400;
  const step = now => {
    const p = Math.min(1, (now - t0) / dur), v = Math.round(target * (1 - Math.pow(1 - p, 3)));
    el.textContent = pre + (comma ? v.toLocaleString('en-US') : v) + post;
    if (p < 1) requestAnimationFrame(step); else el.textContent = txt;
  };
  requestAnimationFrame(step);
}

// Spotlight that follows the pointer on cards
document.addEventListener('pointermove', e => {
  const o = e.target.closest && e.target.closest('.os-card');
  if (o) { const r = o.getBoundingClientRect(); o.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 10 + 'deg'); o.style.setProperty('--rx', (.5 - (e.clientY - r.top) / r.height) * 10 + 'deg'); }
  const c = e.target.closest && e.target.closest('.card.hov'); if (!c) return;
  const r = c.getBoundingClientRect();
  c.style.setProperty('--mx', e.clientX - r.left + 'px'); c.style.setProperty('--my', e.clientY - r.top + 'px');
}, { passive: true });

document.addEventListener('pointerout', e => {
  const o = e.target.closest && e.target.closest('.os-card');
  if (o && !o.contains(e.relatedTarget)) { o.style.removeProperty('--rx'); o.style.removeProperty('--ry'); }
});

// Scroll progress bar + header shadow
const prog = document.createElement('div'); prog.className = 'progress'; document.body.append(prog);
addEventListener('scroll', () => {
  const max = document.documentElement.scrollHeight - innerHeight;
  prog.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
  document.querySelector('.hdr').classList.toggle('scrolled', scrollY > 10);
}, { passive: true });
document.addEventListener('click', e => {
  const a = e.target.closest('a');
  if (!a || a.target === '_blank' || e.ctrlKey || e.metaKey || e.shiftKey) return;
  const h = a.getAttribute('href') || '';
  if (h.startsWith('#')) return;
  if (!h.startsWith('/') || h.startsWith('//') || h.startsWith('/admin') || h.startsWith('/api')) return;
  e.preventDefault();
  if (h !== location.pathname + location.search) { history.pushState(null, '', h); window.lenis ? lenis.scrollTo(0, { immediate: true }) : window.scrollTo(0, 0); }
  render();
});
window.addEventListener('popstate', render);
// Close every dropdown. A hovered one is held shut until the pointer leaves it, so it
// does not stay open under the mouse after a link is clicked.
function closeMenus() {
  document.querySelectorAll('#nav .dd').forEach(d => {
    d.classList.remove('open'); d.querySelector('.dd-t')?.setAttribute('aria-expanded', false);
    if (d.matches(':hover') || d.contains(document.activeElement)) { d.classList.add('shut'); d.addEventListener('mouseleave', () => d.classList.remove('shut'), { once: true }); }
  });
  if (document.activeElement && document.activeElement.closest('#nav')) document.activeElement.blur();
}
$('#nav').addEventListener('click', e => {
  const t = e.target.closest('.dd-t');
  if (t && t.tagName === 'BUTTON') { const d = t.parentElement, o = !d.classList.contains('open') && !d.classList.contains('shut'); d.classList.remove('shut'); document.querySelectorAll('#nav .dd.open').forEach(x => x.classList.remove('open')); d.classList.toggle('open', o); t.setAttribute('aria-expanded', o); return; }
  if (e.target.closest('.dd-m a, #nav > a, #nav a.dd-t')) closeMenus();
  if (e.target.closest('.dd-m a, #nav > a')) { $('#nav').classList.remove('open'); $('#burger').setAttribute('aria-expanded', false); }
});
$('#nav').addEventListener('mouseover', e => { const d = e.target.closest('#nav .dd, #nav > a'); if (d) document.querySelectorAll('#nav .dd.open').forEach(x => x !== d && x.classList.remove('open')); });
document.addEventListener('click', e => { if (!e.target.closest('#nav .dd')) document.querySelectorAll('#nav .dd.open').forEach(x => x.classList.remove('open')); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') document.querySelectorAll('#nav .dd.open').forEach(x => x.classList.remove('open')); });
$('#burger').addEventListener('click', () => { const n = $('#nav'); n.classList.toggle('open'); $('#burger').setAttribute('aria-expanded', n.classList.contains('open')); });

fetch('/api/content').then(r => { if (!r.ok) throw new Error(); return r.json(); }).then(d => { C = d; renderShell(); render(); })
  .catch(() => { app.innerHTML = `<section class="sec"><div class="wrap">${empty('server', 'Could not load site content. Please try again later.')}</div></section>`; });

// ---------- about video: play/pause and pop-up player ----------
document.addEventListener('click', e => {
  const pb = e.target.closest('[data-vplay]');
  if (pb) { const v = pb.closest('.vbox').querySelector('video'); if (v.paused) { v.dataset.userPaused = ''; v.play(); } else { v.dataset.userPaused = '1'; v.pause(); } return; }
  const vb = e.target.closest('[data-vview]'); if (!vb) return;
  const inline = vb.closest('.vbox').querySelector('video'), wasPlaying = !inline.paused;
  inline.pause();
  const m = document.createElement('div');
  m.className = 'vmod'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', 'Video');
  m.innerHTML = `<div class="vmod-c"><video src="${inline.getAttribute('src')}"${inline.poster ? ` poster="${inline.getAttribute('poster')}"` : ''} playsinline controls autoplay></video>
    <button type="button" class="vmod-x" aria-label="Close">${icon('x', 22)}</button></div>`;
  const key = ev => { if (ev.key === 'Escape') close(); };
  const close = () => { m.classList.remove('in'); removeEventListener('keydown', key); window.lenis && lenis.start(); setTimeout(() => m.remove(), 250); if (wasPlaying) inline.play(); };
  m.addEventListener('click', ev => { if (ev.target === m || ev.target.closest('.vmod-x')) close(); });
  addEventListener('keydown', key); document.body.append(m); window.lenis && lenis.stop();
  requestAnimationFrame(() => m.classList.add('in'));
  m.querySelector('.vmod-x').focus({ preventScroll: true });
});
document.addEventListener('play', e => { const b = e.target.closest && e.target.closest('.vbox')?.querySelector('[data-vplay]'); if (b) { b.innerHTML = icon('pause', 20); b.setAttribute('aria-label', 'Pause'); b.closest('.vbox').classList.remove('is-paused'); } }, true);
document.addEventListener('pause', e => { const b = e.target.closest && e.target.closest('.vbox')?.querySelector('[data-vplay]'); if (b) { b.innerHTML = icon('play', 20); b.setAttribute('aria-label', 'Play'); b.closest('.vbox').classList.add('is-paused'); } }, true);

// Pause the About video when it scrolls out of view or the tab is hidden; resume on return unless the visitor paused it.
const vSeen = new WeakSet();
const vIO = 'IntersectionObserver' in window && new IntersectionObserver(es => es.forEach(en => {
  const v = en.target;
  if (!en.isIntersecting) { if (!v.paused) { v.dataset.autoPaused = '1'; v.pause(); } }
  else if (v.dataset.autoPaused && !v.dataset.userPaused && !document.hidden) { v.dataset.autoPaused = ''; v.play().catch(() => {}); }
}), { threshold: 0.25 });
document.addEventListener('play', e => { const v = e.target; if (vIO && v.closest && v.closest('.vbox') && !vSeen.has(v)) { vSeen.add(v); vIO.observe(v); } }, true);
document.addEventListener('visibilitychange', () => document.querySelectorAll('.vbox video').forEach(v => {
  if (document.hidden) { if (!v.paused) { v.dataset.autoPaused = '1'; v.pause(); } }
  else if (v.dataset.autoPaused && !v.dataset.userPaused) { const r = v.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) { v.dataset.autoPaused = ''; v.play().catch(() => {}); } }
}));
