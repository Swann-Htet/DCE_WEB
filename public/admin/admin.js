// DCE admin panel: schema-driven editor for every section of /api/content
const root = document.getElementById('root');
let CONTENT = null, DRAFT = null, CUR = null, USER = null;

// ---------- tiny DOM helper ----------
function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const k in attrs || {}) {
    const v = attrs[k];
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'value') el.value = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(9)) if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(c));
  return el;
}
const I = (n, s = 18) => h('span', { html: icon(n, s), style: 'display:inline-flex' });
const skTiles = n => Array.from({ length: n }, () => h('div', { class: 'mtile' }, h('div', { class: 'sk', style: 'aspect-ratio:4/3;border-radius:0' }), h('div', { class: 'cap' }, h('span', { class: 'sk', style: 'width:70%;height:10px' }))));
function bootSkeleton() {
  const line = (w, ht = 12, extra = '') => h('span', { class: 'sk', style: `width:${w};height:${ht}px;${extra}` });
  const field = () => h('div', { class: 'f' }, line('35%', 10), line('100%', 42, 'border-radius:10px'));
  return h('div', { class: 'shell' },
    h('aside', { class: 'side' }, h('div', { class: 'side-h' }, line('40px', 40, 'border-radius:12px'), h('div', { style: 'flex:1;display:grid;gap:6px' }, line('70%'), line('50%', 9))),
      h('div', { style: 'padding:16px 20px;display:grid;gap:16px' }, Array.from({ length: 12 }, (_, i) => line(`${55 + (i * 37) % 35}%`, 14)))),
    h('main', { class: 'main' }, h('div', { class: 'top' }, line('200px', 22), h('div', { class: 'sp' }, line('90px', 36, 'border-radius:10px'))),
      h('div', { class: 'content' }, [0, 1].map(() => h('div', { class: 'box' }, line('180px', 16, 'margin-bottom:22px'), h('div', { class: 'fields' }, Array.from({ length: 6 }, field)))))));
}
const clone = o => JSON.parse(JSON.stringify(o));
const slug = s => String(s || '').toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
function toast(msg, ok = true) {
  const t = document.getElementById('toast');
  t.className = 'toast show ' + (ok ? 'ok' : 'bad');
  t.innerHTML = icon(ok ? 'check' : 'x', 18) + '<span></span>';
  t.lastChild.textContent = msg;
  clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('show'), 2800);
}
async function api(path, opts = {}) {
  const r = await fetch(path, { credentials: 'same-origin', ...opts, headers: { ...(opts.body && !(opts.body instanceof Blob) ? { 'Content-Type': 'application/json' } : {}), ...(opts.headers || {}) } });
  const data = r.headers.get('content-type')?.includes('json') ? await r.json() : null;
  if (r.status === 401 && path !== '/api/login') { USER = null; renderLogin('Your session has expired. Please sign in again.'); throw new Error('Not signed in'); }
  if (!r.ok) throw new Error((data && data.error) || 'Request failed (' + r.status + ')');
  return data;
}

// ---------- schemas ----------
const ICON_NAMES = Object.keys(ICONS);
const BANNER = [
  { k: 'image', t: 'image', label: 'Banner image', hint: 'Wide image, about 1920 x 900 px.' },
  { k: 'eyebrow', label: 'Small label above title' },
  { k: 'title', label: 'Title' },
  { k: 'subtitle', t: 'textarea', label: 'Subtitle', full: true },
];
const ID = (from) => ({ k: 'id', label: 'URL slug', hint: `Used in the page address. Left empty, it is made from the ${from}.` });

const MAJORS = [['DCE', 'DCE: Digital and Communication Engineering'], ['SE', 'SE: Software Engineering'], ['CE', 'CE: Computer Engineering'], ['DTBI', 'DTBI: Digital Technology for Business Innovation'], ['MTA', 'MTA: Multimedia Technology and Animation']];
const PERSON_FIELDS = [
  { k: 'photo', t: 'image', label: 'Photo (square 1:1)', full: true, square: true, crop: 1 }, { k: 'name', label: 'Full name' }, { k: 'studentId', label: 'Student ID (optional)' },
  { k: 'major', t: 'select', label: 'Major', default: 'DCE', options: MAJORS }, { k: 'cohort', label: 'Cohort (optional)', hint: 'Intake year, for example 66. Shown as DCE66.' },
  { k: 'bio', t: 'textarea', label: 'Short bio (optional)', full: true, rows: 3 }];
const SECTIONS = [
  { key: 'dashboard', label: 'Dashboard', icon: 'layout', group: 'General', custom: renderDashboard },
  { key: 'site', label: 'Site & Contact', icon: 'settings', group: 'General', view: '/contact', fields: [
    { box: 'Identity', fields: [
      { k: 'name', label: 'Program name (English)' }, { k: 'nameTh', label: 'Program name (Thai)' },
      { k: 'shortName', label: 'Short name / logo text', hint: 'Shown in the logo box when no logo image is set.' }, { k: 'degree', label: 'Degree name' },
      { k: 'school', label: 'School' }, { k: 'university', label: 'University' },
      { k: 'logo', t: 'image', label: 'Logo image (optional)', square: true, full: true },
      { k: 'tagline', t: 'textarea', label: 'Tagline', full: true },
    ] },
    { box: 'Contact', fields: [
      { k: 'address', t: 'textarea', label: 'Address', full: true }, { k: 'phone', label: 'Phone' }, { k: 'email', label: 'Email' },
      { k: 'officeHours', label: 'Office hours' }, { k: 'mapEmbedUrl', t: 'url', label: 'Google Maps embed URL', hint: 'Google Maps > Share > Embed a map > copy the src link.' },
    ] },
    { box: 'Links', fields: [
      { k: 'applyLabel', label: 'Apply button text' }, { k: 'applyUrl', t: 'url', label: 'Apply button link' },
      { k: 'officialUrl', t: 'url', label: 'Official program page' }, { k: 'schoolUrl', t: 'url', label: 'School website' },
      { k: 'facebook', t: 'url', label: 'Facebook' }, { k: 'youtube', t: 'url', label: 'YouTube' }, { k: 'instagram', t: 'url', label: 'Instagram' }, { k: 'tiktok', t: 'url', label: 'TikTok' },
    ] },
    { box: 'Menu', fields: [
      { k: 'nav', t: 'list', label: 'Navigation links', full: true, itemLabel: x => x.label + ((x.children || []).length ? '  ▾  ' + x.children.map(c => c.label).join(', ') : ''), newItem: () => ({ label: 'New link', href: '/', children: [] }), fields: [
        { k: 'label', label: 'Label' }, { k: 'href', label: 'Link', hint: 'Page path like /projects, or a full https:// link. Leave empty for a dropdown-only group.' },
        { k: 'children', t: 'list', label: 'Dropdown links (optional)', full: true, hint: 'Add links here to turn this item into a dropdown menu.', itemLabel: x => x.label, newItem: () => ({ label: 'New link', href: '/' }), fields: [
          { k: 'label', label: 'Label' }, { k: 'href', label: 'Link' } ] } ] },
    ] },
    { box: 'Footer', fields: [
      { k: 'footerAbout', t: 'textarea', label: 'Footer description', full: true }, { k: 'copyright', label: 'Copyright text', full: true },
    ] },
  ] },

  { key: 'hero', label: 'Home Banners', icon: 'image', group: 'Home page', view: '/', fields: [
    { k: 'autoplaySeconds', t: 'number', label: 'Seconds per slide' },
    { k: 'slides', t: 'list', label: 'Banner slides', full: true, open: true, thumb: 'image', itemLabel: x => x.title, newItem: () => ({ image: '/assets/banner-1.svg', eyebrow: '', title: 'New slide', subtitle: '', primaryLabel: '', primaryLink: '', secondaryLabel: '', secondaryLink: '' }), fields: [
      ...BANNER,
      { k: 'primaryLabel', label: 'Main button text' }, { k: 'primaryLink', label: 'Main button link' },
      { k: 'secondaryLabel', label: 'Second button text' }, { k: 'secondaryLink', label: 'Second button link' },
      { k: 'layers', t: 'canvas', label: 'Photos on this banner' } ] },
  ] },
  { key: 'overview', label: 'About & Key Facts', icon: 'book', group: 'Home page', view: '/', fields: [
    { k: 'eyebrow', label: 'Small label' }, { k: 'title', label: 'Title' }, { k: 'body', t: 'textarea', label: 'Text', full: true, rows: 7 },
    { k: 'image', t: 'image', label: 'Image', full: true, hint: 'Also used as the video poster.' },
    { k: 'video', t: 'video', label: 'Video (optional, shown instead of the image)', full: true, hint: 'Paste a YouTube, Vimeo or Google Drive link, or upload a short MP4 up to 4 MB. Ready-made videos: /video/dce-intro.mp4 and /video/dce-website-tour.mp4' },
    { k: 'videoAutoplay', t: 'bool', default: true, text: 'Play uploaded MP4 automatically, muted, on loop (visitors can still unmute)', full: true },
    { k: 'facts', t: 'list', label: 'Key facts (strip under banner)', full: true, itemLabel: x => `${x.label}: ${x.value}`, newItem: () => ({ label: 'Label', value: 'Value' }), fields: [{ k: 'label', label: 'Label' }, { k: 'value', label: 'Value' }] },
  ] },
  { key: 'highlights', label: 'Highlights', icon: 'zap', group: 'Home page', view: '/', fields: [
    { k: 'eyebrow', label: 'Small label' }, { k: 'title', label: 'Title' },
    { k: 'items', t: 'list', label: 'Highlights', full: true, itemLabel: x => x.title, iconKey: 'icon', newItem: () => ({ icon: 'layers', title: 'New highlight', text: '' }), fields: [{ k: 'icon', t: 'icon', label: 'Icon' }, { k: 'title', label: 'Title' }, { k: 'text', t: 'textarea', label: 'Text', full: true }] },
  ] },
  { key: 'curriculum', label: 'Curriculum Structure', icon: 'layers', group: 'Home page', view: '/', fields: [
    { k: 'eyebrow', label: 'Small label' }, { k: 'title', label: 'Title' }, { k: 'note', t: 'textarea', label: 'Note', full: true },
    { k: 'items', t: 'list', label: 'Credit categories', full: true, itemLabel: x => `${x.label} (${x.credits} cr.)`, newItem: () => ({ label: 'Category', credits: 3 }), fields: [{ k: 'label', label: 'Category' }, { k: 'credits', t: 'number', label: 'Credits' }] },
  ] },
  { key: 'careers', label: 'Career Outcomes', icon: 'briefcase', group: 'Home page', view: '/', fields: [
    { k: 'eyebrow', label: 'Small label' }, { k: 'title', label: 'Title' }, { k: 'subtitle', t: 'textarea', label: 'Subtitle', full: true },
    { k: 'items', t: 'list', label: 'Careers', full: true, itemLabel: x => x.title, iconKey: 'icon', newItem: () => ({ icon: 'briefcase', title: 'New career', titleTh: '' }), fields: [{ k: 'icon', t: 'icon', label: 'Icon' }, { k: 'title', label: 'Title (English)' }, { k: 'titleTh', label: 'Title (Thai)' }] },
  ] },
  { key: 'facilities', label: 'Labs & Facilities', icon: 'flask', group: 'Home page', view: '/', fields: [
    { k: 'eyebrow', label: 'Small label' }, { k: 'title', label: 'Title' }, { k: 'subtitle', t: 'textarea', label: 'Subtitle', full: true },
    { k: 'items', t: 'list', label: 'Facilities', full: true, thumb: 'image', itemLabel: x => x.title, newItem: () => ({ image: '', title: 'New lab', text: '' }), fields: [{ k: 'image', t: 'image', label: 'Photo', full: true }, { k: 'title', label: 'Name' }, { k: 'text', t: 'textarea', label: 'Description', full: true }] },
  ] },
  { key: 'admission', label: 'Admission', icon: 'graduation', group: 'Home page', view: '/', fields: [
    { k: 'eyebrow', label: 'Small label' }, { k: 'title', label: 'Title' }, { k: 'body', t: 'textarea', label: 'Text', full: true },
    { k: 'ctaLabel', label: 'Button text' }, { k: 'ctaLink', t: 'url', label: 'Button link' },
    { k: 'steps', t: 'list', label: 'Steps', full: true, itemLabel: x => x.title, newItem: () => ({ title: 'New step', text: '' }), fields: [{ k: 'title', label: 'Title' }, { k: 'text', t: 'textarea', label: 'Text', full: true }] },
  ] },
  { key: 'faq', label: 'FAQ', icon: 'help', group: 'Home page', view: '/', fields: [
    { k: 'eyebrow', label: 'Small label' }, { k: 'title', label: 'Title' },
    { k: 'items', t: 'list', label: 'Questions', full: true, itemLabel: x => x.q, newItem: () => ({ q: 'New question?', a: '' }), fields: [{ k: 'q', label: 'Question', full: true }, { k: 'a', t: 'textarea', label: 'Answer', full: true }] },
  ] },

  { key: 'pageBanners', label: 'Page Banners', icon: 'image', group: 'Pages', fields: [
    ['studyPlan', 'Study Plan page', '/study-plan'], ['lecturers', 'Lecturers page', '/lecturers'], ['achievements', 'Achievements page', '/achievements'],
    ['projects', 'Projects page', '/projects'], ['outstanding', 'Outstanding Students page', '/students'], ['news', 'News page', '/news'], ['videos', 'Videos page', '/videos'], ['contact', 'Contact page', '/contact'],
  ].map(([k, label]) => ({ k, t: 'group', box: label, fields: BANNER })) },
  { key: 'studyPlan', label: 'Study Plan', icon: 'calendar', group: 'Pages', view: '/study-plan', fields: [
    { k: 'intro', t: 'textarea', label: 'Intro text', full: true }, { k: 'note', t: 'textarea', label: 'Note box', full: true },
    { k: 'years', t: 'list', label: 'Years', full: true, open: true, itemLabel: x => `${x.year} · ${(x.semesters || []).reduce((a, s) => a + (s.courses || []).length, 0)} courses`, newItem: () => ({ year: 'Year ' + ((DRAFT.years || []).length + 1), semesters: [{ name: 'First Semester', courses: [] }, { name: 'Second Semester', courses: [] }] }), fields: [
      { k: 'year', label: 'Year title', full: true },
      { k: 'semesters', t: 'list', label: 'Semesters', full: true, itemLabel: x => `${x.name} · ${(x.courses || []).length} courses`, newItem: () => ({ name: 'Summer', courses: [] }), fields: [
        { k: 'name', label: 'Semester name', full: true },
        { k: 'courses', t: 'list', label: 'Courses', full: true, itemLabel: x => `${x.code}  ${x.name}`, newItem: () => ({ code: '', name: 'New course', credit: '3 (3-0-6)', link: '', note: '' }),
          extra: [{ label: 'Paste from registrar', icon: 'copy', run: pasteCourses }], fields: [
          { k: 'code', label: 'Course code' }, { k: 'credit', label: 'Credit', hint: 'For example 3 (3-0-6)' },
          { k: 'name', label: 'Course name', full: true }, { k: 'link', t: 'url', label: 'Course info link', full: true },
          { k: 'note', t: 'textarea', label: 'Equivalent courses / notes', full: true, rows: 3 } ] } ] } ] },
  ] },
  { key: 'lecturers', label: 'Lecturers', icon: 'users', group: 'Pages', view: '/lecturers', idFrom: 'name', fields: [
    { k: 'items', t: 'list', label: 'Lecturer profiles', full: true, thumb: 'photo', itemLabel: x => [x.academicTitle, x.name].filter(Boolean).join(' ') + (x.dce === false ? '  ·  other major' : ''),
      newItem: () => ({ id: '', dce: true, department: 'Digital and Communication Engineering', photo: '', name: 'New Lecturer', academicTitle: '', position: '', email: '', office: '', website: '', bio: '', specializations: [], publications: [] }), fields: [
      { k: 'dce', t: 'bool', default: true, text: 'DCE lecturer (show on the Lecturers page)', full: true, hint: 'Untick for lecturers from other majors. They stay off the Lecturers page but can still be picked as a project advisor or committee member.' },
      { k: 'department', label: 'Major / department', full: true },
      { k: 'photo', t: 'image', label: 'Photo', square: true, full: true, hint: 'Square photo works best.' },
      { k: 'academicTitle', label: 'Academic title', hint: 'For example Asst. Prof. Dr.' }, { k: 'name', label: 'Full name' },
      { k: 'position', label: 'Position (optional)', hint: 'For example Program Chair' }, { k: 'email', label: 'Email' },
      { k: 'office', label: 'Office' }, { k: 'website', t: 'url', label: 'Website / Google Scholar' },
      { k: 'specializations', t: 'tags', label: 'Specialization', full: true, hint: 'Type and press Enter to add.' },
      { k: 'bio', t: 'textarea', label: 'Short biography', full: true },
      { k: 'publications', t: 'list', label: 'Publications', full: true, itemLabel: x => `${x.year ? '[' + x.year + '] ' : ''}${x.title}`, newItem: () => ({ title: '', link: '', year: String(new Date().getFullYear()) }), fields: [
        { k: 'title', label: 'Publication name', full: true }, { k: 'link', t: 'url', label: 'Web link' }, { k: 'year', label: 'Year' } ] },
      ID('name') ] },
  ] },
  { key: 'achievements', label: 'Student Achievements', icon: 'trophy', group: 'Pages', view: '/achievements', idFrom: 'title',
    // older entries kept students as plain text: turn them into member rows once
    prepare: d => (d.items || []).forEach(x => { if (!Array.isArray(x.members)) { x.members = String(x.students || '').split(/\n|,|;/).map(s => s.trim()).filter(Boolean).map(name => ({ name, studentId: '', photo: '' })); delete x.students; }
      x.members.forEach(m => { const r = !m.major && String(m.name || '').match(/\s*[•·|\-–,]?\s*\b(DCE|SE|CE|DTBI|MTA)\s*(\d{2,4})?\s*$/i); if (r && r.index > 0 && (r[2] || /[•·|\-–,]/.test(r[0]))) { m.name = m.name.slice(0, r.index).trim(); m.major = r[1].toUpperCase(); m.cohort = m.cohort || r[2] || ''; } }); }),
    fields: [
    { k: 'items', t: 'list', label: 'Achievements', full: true, thumb: 'image', itemLabel: x => x.title, newItem: () => ({ id: '', image: '', title: 'New achievement', award: '', event: '', date: new Date().toISOString().slice(0, 10), team: '', members: [], advisorId: '', description: '', link: '' }), fields: [
      { k: 'image', t: 'image', label: 'Photo (wide 16:9)', full: true, crop: 16 / 9, hint: 'After choosing a file, drag and zoom to crop it 16:9. Use Crop to re-crop an existing photo.' }, { k: 'title', label: 'Title', full: true },
      { k: 'award', label: 'Award', hint: 'For example 1st Place, Gold Medal' }, { k: 'event', label: 'Competition / event' },
      { k: 'date', t: 'date', label: 'Date' }, { k: 'team', label: 'Team name (optional)', hint: 'For example STELLARION' }, { k: 'advisorId', t: 'ref', dceOnly: true, label: 'Advisor', hint: 'Chosen from DCE lecturers. Add new lecturers in Lecturers first.' }, { k: 'link', t: 'url', label: 'Link (optional)' },
      { k: 'description', t: 'textarea', label: 'Description', full: true },
      { k: 'members', t: 'members', label: 'Students' },
      ID('title') ] },
  ] },
  { key: 'people', label: 'Student Profiles', icon: 'user', group: 'Pages', view: '/achievements', idFrom: 'name', fields: [
    { k: 'items', t: 'list', label: 'Students', full: true, thumb: 'photo', hint: 'Each student gets a profile page listing their achievements. You can also add students straight from an achievement.', itemLabel: x => [x.name || 'New student', (x.major || 'DCE') + (x.cohort || ''), x.studentId].filter(Boolean).join('  ·  '), newItem: () => ({ id: '', photo: '', name: '', studentId: '', major: 'DCE', cohort: '', bio: '' }), fields: [...PERSON_FIELDS, ID('name')] },
  ] },
  { key: 'outstanding', label: 'Outstanding Students', icon: 'award', group: 'Pages', view: '/students', idFrom: 'name', fields: [
    { k: 'eyebrow', label: 'Small label' }, { k: 'title', label: 'Title' }, { k: 'subtitle', t: 'textarea', label: 'Subtitle', full: true, rows: 2 },
    { k: 'frame', t: 'image', label: 'Photo frame overlay (optional)', full: true, hint: 'A transparent PNG frame laid over every student photo, for example a DCE frame from DCE Image Studio (dcestudio.vercel.app). Use a square (1:1) frame, for example 1080 x 1080.' },
    { k: 'items', t: 'list', label: 'Students', full: true, thumb: 'photo', itemLabel: x => [x.name, x.cohort].filter(Boolean).join('  ·  '), newItem: () => ({ id: '', photo: '', name: 'New student', studentId: '', cohort: '', award: '', achievement: '', description: '', link: '', certificates: [] }), fields: [
      { k: 'photo', t: 'image', label: 'Photo (square 1:1)', full: true, square: true, crop: 1, hint: 'After choosing a file, drag and zoom to crop it square. Use Crop to re-crop an existing photo.' }, { k: 'name', label: 'Full name' }, { k: 'studentId', label: 'Student ID' },
      { k: 'cohort', label: 'Cohort / year', hint: 'For example DCE 2022. Used as a filter.' }, { k: 'award', label: 'Award badge', hint: 'Short, for example Grand Prize' },
      { k: 'achievement', label: 'Achievement / honour', full: true }, { k: 'description', t: 'textarea', label: 'Description', full: true }, { k: 'link', t: 'url', label: 'Link (optional)', full: true },
      { k: 'certificates', t: 'list', label: 'Certificates & awards', full: true, thumb: 'image', hint: 'Upload a photo or scan of each certificate (JPG or PNG). Visitors can open them full size on the student page.', itemLabel: x => [x.title || 'Certificate', x.year].filter(Boolean).join('  ·  '), newItem: () => ({ image: '', title: '', issuer: '', year: String(new Date().getFullYear()) }), fields: [
        { k: 'image', t: 'image', label: 'Certificate image', full: true }, { k: 'title', label: 'Certificate / award name', full: true }, { k: 'issuer', label: 'Issued by', hint: 'For example Huawei Thailand' }, { k: 'year', label: 'Year' } ] },
      ID('name') ] },
  ] },
  { key: 'projects', label: 'Project Showcase', icon: 'folder', group: 'Pages', view: '/projects', idFrom: 'title', fields: [
    { k: 'items', t: 'list', label: 'Projects', full: true, thumb: 'image', itemLabel: x => `${x.title}${x.year ? ' (' + x.year + ')' : ''}`, newItem: () => ({ id: '', image: '', title: 'New project', year: String(new Date().getFullYear()), category: '', summary: '', description: '', tags: [], students: [{ name: '', studentId: '', photo: '' }, { name: '', studentId: '', photo: '' }, { name: '', studentId: '', photo: '' }], advisorId: '', committeeIds: [], links: [] }), fields: [
      { k: 'image', t: 'image', label: 'Cover image', full: true }, { k: 'title', label: 'Title', full: true },
      { k: 'year', label: 'Year' }, { k: 'category', label: 'Category', hint: 'Used as a filter, for example IoT, Network, Security' },
      { k: 'advisorId', t: 'ref', label: 'Advisor', hint: 'Chosen from Lecturers (DCE and other majors). Save new lecturers first.' },
      { k: 'committeeIds', t: 'refs', label: 'Committee', hint: 'Add one or more lecturers.' },
      { k: 'students', t: 'list', label: 'Students', full: true, thumb: 'photo', itemLabel: x => [x.name || 'New student', x.studentId].filter(Boolean).join('  ·  '), newItem: () => ({ name: '', studentId: '', photo: '' }), fields: [
        { k: 'name', label: 'Student name' }, { k: 'studentId', label: 'Student ID' }, { k: 'photo', t: 'image', label: 'Photo', square: true, full: true } ] },
      { k: 'summary', t: 'textarea', label: 'Short summary (card)', full: true, rows: 2 }, { k: 'description', t: 'textarea', label: 'Full description', full: true, rows: 7 },
      { k: 'tags', t: 'tags', label: 'Tags', full: true },
      { k: 'links', t: 'list', label: 'Links', full: true, itemLabel: x => x.label || x.url, newItem: () => ({ label: 'Video', url: '' }), fields: [{ k: 'label', label: 'Label' }, { k: 'url', t: 'url', label: 'URL' }] },
      ID('title') ] },
  ] },
  { key: 'videos', label: 'TikTok Videos', icon: 'tiktok', group: 'Pages', view: '/videos', fields: [
    { k: 'eyebrow', label: 'Small label' }, { k: 'title', label: 'Title' }, { k: 'subtitle', t: 'textarea', label: 'Subtitle', full: true, rows: 2 },
    { k: 'profile', t: 'url', label: 'TikTok profile link', hint: 'Used for the Follow on TikTok button.' }, { k: 'homeCount', t: 'number', label: 'Videos on the home page', hint: '0 hides the home page section.' },
    { k: 'items', t: 'list', label: 'Videos', full: true, thumb: 'cover', hint: 'Newest first. Paste the TikTok video link and upload a cover image (a screenshot of the video works).', itemLabel: x => [x.date, String(x.caption || '').replace(/#\S+/g, '').trim().slice(0, 60) || x.url].filter(Boolean).join('  ·  '), newItem: () => ({ url: '', cover: '', caption: '', date: new Date().toISOString().slice(0, 10) }), fields: [
      { k: 'url', t: 'url', label: 'TikTok video link', full: true, hint: 'For example https://www.tiktok.com/@dce.adt.mfu/video/7714704859588545800' },
      { k: 'cover', t: 'image', label: 'Cover image', full: true, crop: 9 / 16 }, { k: 'date', t: 'date', label: 'Date' }, { k: 'caption', t: 'textarea', label: 'Caption', full: true, rows: 3 } ] },
  ] },
  { key: 'news', label: 'News', icon: 'newspaper', group: 'Pages', view: '/news', idFrom: 'title', fields: [
    { k: 'items', t: 'list', label: 'News posts', full: true, thumb: 'image', itemLabel: x => `${x.date || ''}  ${x.title}`, newItem: () => ({ id: '', date: new Date().toISOString().slice(0, 10), image: '', images: [], title: 'New post', summary: '', body: '', link: '' }), fields: [
      { k: 'images', t: 'gallery', cover: 'image', crop: 16 / 9, label: 'Photos', hint: 'Upload one or more photos; each is cropped to 16:9. Click Set banner on the photo to use as the cover and news card image.' }, { k: 'title', label: 'Title', full: true }, { k: 'date', t: 'date', label: 'Date' }, { k: 'link', t: 'url', label: 'External link (optional)' },
      { k: 'summary', t: 'textarea', label: 'Summary', full: true, rows: 2 }, { k: 'body', t: 'textarea', label: 'Full text', full: true, rows: 8 }, ID('title') ] },
  ] },

  { key: 'media', label: 'Media Library', icon: 'image', group: 'Tools', custom: renderMedia },
  { key: 'account', label: 'Account & Backup', icon: 'lock', group: 'Tools', custom: renderAccount },
];
const byKey = k => SECTIONS.find(s => s.key === k);

// ---------- extra field types: checkbox, lecturer picker(s), video ----------
const lecturerOptions = () => (CONTENT.lecturers.items || []).filter(l => l.id).map(l => ({ id: l.id, label: [l.academicTitle, l.name].filter(Boolean).join(' ') + (l.dce === false ? `  (${l.department || 'other major'})` : ''), dce: l.dce !== false }));
function boolField(val, set, def) {
  return h('label', { class: 'cv-chk', style: 'padding:6px 0' }, h('input', { type: 'checkbox', checked: def.default === true ? val !== false : !!val, onchange: e => set(e.target.checked) }), def.text || 'Yes');
}
function lecSelect(val, onPick, exclude = [], dceOnly = false) {
  const opts = lecturerOptions().filter(o => !dceOnly || o.dce || o.id === val);
  const sel = h('select', { onchange: e => onPick(e.target.value) },
    h('option', { value: '' }, opts.length ? '-- Select a lecturer --' : 'No saved lecturers yet'),
    ...[['DCE lecturers', true], ['Other majors', false]].map(([label, d]) => { const os = opts.filter(o => o.dce === d && !exclude.includes(o.id)); return os.length ? h('optgroup', { label }, os.map(o => h('option', { value: o.id, selected: o.id === val }, o.label))) : null; }));
  if (val && !opts.some(o => o.id === val)) sel.prepend(h('option', { value: val, selected: true }, `(missing lecturer: ${val})`));
  return sel;
}
function refField(val, set, def = {}) { return lecSelect(val || '', v => set(v), [], def.dceOnly); }
function refsField(arr, set) {
  const box = h('div', { class: 'refs' });
  const draw = () => {
    box.innerHTML = '';
    const opts = lecturerOptions();
    arr.forEach((id, i) => box.append(h('span', { class: 'tag' }, (opts.find(o => o.id === id) || { label: id }).label,
      h('button', { type: 'button', 'aria-label': 'Remove', onclick: () => { arr.splice(i, 1); set(arr); draw(); } }, I('x', 12)))));
    box.append(lecSelect('', v => { if (v && !arr.includes(v)) { arr.push(v); set(arr); } draw(); }, arr));
  };
  draw();
  return box;
}
// ---------- achievement students: pick a saved profile or create one ----------
const peopleList = () => ((CONTENT.people && CONTENT.people.items) || []).filter(p => p && p.id);
const personById = id => peopleList().find(p => p.id === id);
const MEM_BOXES = new Set(); // every open Students picker, redrawn when a profile is saved
const inits = n => String(n || '').trim().split(/\s+/).slice(0, 2).map(w => w[0] || '').join('').toUpperCase();
function editPerson(p, done) {
  const o = clone(p || { name: '', studentId: '', major: 'DCE', cohort: '', photo: '', bio: '' });
  if (!o.major) o.major = 'DCE';
  const saveBtn = h('button', { type: 'button', class: 'btn btn-acc btn-sm', onclick: async () => {
    if (!String(o.name || '').trim()) return toast('Enter the student name', false);
    o.name = o.name.trim();
    const people = clone(CONTENT.people || {}); people.items = Array.isArray(people.items) ? people.items : [];
    if (p && p.id && people.items.some(x => x.id === p.id)) people.items[people.items.findIndex(x => x.id === p.id)] = { ...o, id: p.id };
    else { const base = slug(o.name) || 'student'; let id = base, n = 2; while (people.items.some(x => x.id === id)) id = base + '-' + n++; o.id = id; people.items.push(o); }
    saveBtn.disabled = true;
    try { const r = await api('/api/content/people', { method: 'PUT', body: JSON.stringify({ value: people }) }); CONTENT.people = r.value; close(); toast('Student profile saved'); done(o.id); MEM_BOXES.forEach(d => d.isConnected() ? d() : MEM_BOXES.delete(d)); }
    catch (e) { toast(e.message, false); saveBtn.disabled = false; }
  } }, I('save', 16), p && p.id ? 'Save profile' : 'Create profile');
  const close = modal(p && p.id ? 'Edit student profile' : 'New student profile', h('div', {}, h('p', { class: 'hint', style: 'margin:0 0 14px' }, 'Saved to Student Profiles straight away, so you can pick this student in other achievements too.'), fieldsGrid(o, PERSON_FIELDS)), saveBtn);
}
// searchable card grid of saved profiles; clicking a card adds or removes that student
function pickPeople(arr, redraw) {
  let q = '', mj = '';
  const has = id => arr.some(m => m && m.pid === id);
  const grid = h('div', { class: 'pk-grid' }), count = h('span', { class: 'pk-n' });
  const inp = h('input', { type: 'search', placeholder: 'Search by name, student ID or cohort (for example DCE66)', oninput: e => { q = e.target.value.trim().toLowerCase(); paint(); } });
  const pills = h('div', { class: 'pk-pills' }, [['', 'All'], ...MAJORS.map(([m]) => [m, m])].map(([v, t]) => h('button', { type: 'button', class: 'pk-pill' + (v === '' ? ' on' : ''), onclick: e => { mj = v; pills.querySelectorAll('.pk-pill').forEach(b => b.classList.toggle('on', b === e.currentTarget)); paint(); } }, t)));
  const paint = () => {
    const ps = peopleList().filter(p => (!mj || (p.major || 'DCE') === mj) && (!q || [p.name, p.studentId, (p.major || 'DCE') + (p.cohort || ''), p.cohort].join(' ').toLowerCase().includes(q)))
      .sort((a, b) => String(a.name || '').trim().localeCompare(String(b.name || '').trim()));
    count.textContent = `${ps.length} student${ps.length === 1 ? '' : 's'}`;
    grid.innerHTML = '';
    if (!ps.length) grid.append(h('div', { class: 'hint', style: 'grid-column:1/-1;padding:24px;text-align:center' }, peopleList().length ? 'No student matches this search.' : 'No student profiles yet. Use New student to add one.'));
    ps.forEach(p => {
      const ph = p.photo ? String(p.photo).replace(/'/g, '%27') : '', on = has(p.id);
      grid.append(h('button', { type: 'button', class: 'pk-card' + (on ? ' on' : ''), title: on ? 'Click to remove' : 'Click to add', onclick: () => {
        if (has(p.id)) arr.splice(arr.findIndex(m => m && m.pid === p.id), 1); else arr.push({ pid: p.id });
        onDirty(); redraw(); paint(); } },
        h('span', { class: 'pk-ph', style: ph ? `background-image:url('${ph}')` : '' }, ph ? '' : inits(p.name)),
        h('b', {}, p.name), h('small', {}, p.studentId ? 'ID ' + p.studentId : 'No student ID'),
        h('span', { class: 'pk-maj', 'data-m': p.major || 'DCE' }, (p.major || 'DCE') + (p.cohort || '')),
        h('span', { class: 'pk-chk' }, I('check', 14))));
    });
  };
  paint();
  const close = modal('Add existing students', h('div', { class: 'pk' }, h('div', { class: 'pk-top' }, h('label', { class: 'pk-search' }, I('search', 18), inp), pills, count), grid),
    h('button', { type: 'button', class: 'btn btn-acc btn-sm', onclick: () => close() }, I('check', 16), 'Done'));
  setTimeout(() => inp.focus(), 50);
}
function membersField(obj, def) {
  if (!Array.isArray(obj[def.k])) obj[def.k] = [];
  const arr = obj[def.k], box = h('div', { class: 'mem' });
  const draw = () => {
    box.innerHTML = '';
    box.append(h('div', { class: 'sublabel' }, def.label, h('span', { class: 'count' }, `${arr.length} student${arr.length === 1 ? '' : 's'}`)));
    const list = h('div', { class: 'mem-list' });
    arr.forEach((m, i) => {
      if (!m || typeof m !== 'object') return;
      const p = m.pid ? personById(m.pid) : null, d = p || m;
      const twin = !m.pid && peopleList().find(q => (m.studentId && q.studentId === m.studentId) || String(q.name || '').trim().toLowerCase() === String(m.name || '').trim().toLowerCase()), ph = d.photo ? String(d.photo).replace(/'/g, '%27') : '';
      const mv = (j) => { [arr[i], arr[j]] = [arr[j], arr[i]]; onDirty(); draw(); };
      list.append(h('div', { class: 'mem-it' + (m.pid && !p ? ' miss' : '') },
        h('span', { class: 'mem-ph', style: ph ? `background-image:url('${ph}')` : '' }, ph ? '' : inits(d.name)),
        h('span', { class: 'mem-t' }, h('b', {}, d.name || (m.pid ? `Missing profile: ${m.pid}` : 'Unnamed')),
          h('small', {}, [(d.major || 'DCE') + (d.cohort || ''), d.studentId && 'ID ' + d.studentId, p ? 'Profile' : m.pid ? '' : 'Typed name, no profile yet'].filter(Boolean).join('  ·  '))),
        twin ? h('button', { type: 'button', class: 'btn btn-g btn-sm', title: 'A saved profile matches this name: use it', onclick: () => { arr[i] = { pid: twin.id }; onDirty(); draw(); } }, I('link', 16), 'Link profile') : null,
        !m.pid && !twin ? h('button', { type: 'button', class: 'btn btn-g btn-sm', title: 'Create a student profile from this name', onclick: () => editPerson({ name: m.name || '', studentId: m.studentId || '', major: m.major || 'DCE', cohort: m.cohort || '', photo: m.photo || '', bio: '' }, id => { arr[i] = { pid: id }; onDirty(); draw(); }) }, I('user', 16), 'Make profile') : null,
        p ? h('button', { type: 'button', class: 'btn btn-g btn-sm', onclick: () => editPerson(p, () => draw()) }, I('edit', 16), 'Edit') : null,
        h('button', { type: 'button', class: 'ibtn', title: 'Move up', disabled: i === 0, onclick: () => mv(i - 1) }, I('chevron-up', 16)),
        h('button', { type: 'button', class: 'ibtn', title: 'Move down', disabled: i === arr.length - 1, onclick: () => mv(i + 1) }, I('chevron-down', 16)),
        h('button', { type: 'button', class: 'ibtn del', title: 'Remove from this achievement', onclick: () => { arr.splice(i, 1); onDirty(); draw(); } }, I('x', 16))));
    });
    if (!arr.length) list.append(h('div', { class: 'hint', style: 'padding:6px 2px' }, 'No students yet. Pick an existing student or add a new one.'));
    const add = h('button', { type: 'button', class: 'btn btn-acc btn-sm', onclick: () => pickPeople(arr, draw) }, I('search', 16), 'Add existing student');
    box.append(list, h('div', { class: 'mem-add' }, add, h('button', { type: 'button', class: 'btn btn-g btn-sm', onclick: () => editPerson(null, id => { arr.push({ pid: id }); onDirty(); draw(); }) }, I('plus', 16), 'New student')));
  };
  draw.isConnected = () => box.isConnected;
  MEM_BOXES.add(draw);
  draw();
  return box;
}
function videoField(val, set) {
  const inp = h('input', { type: 'text', placeholder: 'YouTube, Vimeo or Google Drive link, or upload a short MP4', value: val || '' });
  const pv = h('div', { class: 'vpv' });
  const paint = v => {
    pv.innerHTML = '';
    if (!v) { pv.append(I('youtube', 26)); return; }
    const yt = v.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/);
    if (yt) pv.append(h('img', { src: `https://i.ytimg.com/vi/${yt[1]}/hqdefault.jpg`, alt: '' }));
    else if (/vimeo\.com/.test(v)) pv.append(I('youtube', 26), h('span', { class: 'hint' }, 'Vimeo'));
    else if (/drive\.google\.com/.test(v)) pv.append(I('youtube', 26), h('span', { class: 'hint' }, 'Google Drive'));
    else pv.append(h('video', { src: v, muted: true, playsinline: true, preload: 'metadata' }));
  };
  const choose = v => { inp.value = v; set(v); paint(v); };
  inp.oninput = () => { set(inp.value.trim()); paint(inp.value.trim()); };
  const file = h('input', { type: 'file', accept: 'video/mp4,video/webm', style: 'display:none', onchange: async e => {
    const f = e.target.files[0]; if (!f) return; e.target.value = '';
    if (f.size > 4 * 1024 * 1024) return toast('Video is over 4 MB. Upload it to YouTube and paste the link instead.', false);
    try { toast('Uploading video...'); const r = await api('/api/media', { method: 'POST', body: f, headers: { 'Content-Type': f.type, 'X-Filename': encodeURIComponent(f.name).slice(0, 180) } }); choose(r.url); toast('Video uploaded'); } catch (err) { toast(err.message, false); }
  } });
  paint(val);
  return h('div', { class: 'imgf' }, pv, h('div', { class: 'ctl' }, inp, h('div', { class: 'row' },
    h('button', { type: 'button', class: 'btn btn-g btn-sm', onclick: () => file.click() }, I('upload', 16), 'Upload MP4 (max 4 MB)'),
    h('button', { type: 'button', class: 'btn btn-g btn-sm', onclick: () => pickMedia(choose, 'video') }, I('image', 16), 'Library'),
    h('button', { type: 'button', class: 'btn btn-g btn-sm', onclick: () => choose('') }, I('x', 16), 'Remove'), file)));
}

// ---------- image crop tool ----------
// Opens a crop window with a fixed aspect ratio (drag to move, slider or wheel to zoom).
// Resolves with a WEBP blob, or null if cancelled.
function cropImage(src, aspect, title = 'Crop image') {
  return new Promise(async resolve => {
    const im = new Image();
    const isBlob = src instanceof Blob;
    if (!isBlob && !src.startsWith('/') && !src.startsWith(location.origin)) im.crossOrigin = 'anonymous';
    im.src = isBlob ? URL.createObjectURL(src) : src;
    try { await im.decode(); } catch { toast('Could not load this image', false); return resolve(null); }
    const iw = im.naturalWidth, ih = im.naturalHeight;
    let done = false; const finish = v => { if (done) return; done = true; if (isBlob) URL.revokeObjectURL(im.src); resolve(v); };
    const view = h('div', { class: 'crop-view', style: `aspect-ratio:${aspect};--ar:${aspect}` }, im, h('div', { class: 'crop-grid' }));
    const zoom = h('input', { type: 'range', min: 1, max: 4, step: 0.01, value: 1 });
    const label = aspect === 1 ? 'Square 1:1' : Math.abs(aspect - 16 / 9) < .01 ? 'Wide 16:9' : 'Fixed ratio';
    const body = h('div', {}, view, h('div', { class: 'crop-ctl' }, I('search', 16), zoom,
      h('span', { class: 'hint', style: 'margin:0;white-space:nowrap' }, `${label} · drag to move`)));
    const apply = h('button', { type: 'button', class: 'btn btn-acc' }, I('check', 16), 'Crop & use');
    const cancel = h('button', { type: 'button', class: 'btn btn-g' }, 'Cancel');
    const close = modal(title, body, [cancel, apply]);
    const obs = new MutationObserver(() => { if (!document.body.contains(view)) { obs.disconnect(); finish(null); } });
    obs.observe(document.body, { childList: true });
    let W, H, base, z = 1, x = 0, y = 0;
    const s = () => base * z;
    const clamp = () => { x = Math.min(0, Math.max(W - iw * s(), x)); y = Math.min(0, Math.max(H - ih * s(), y)); };
    const draw = () => { clamp(); im.style.transform = `translate(${x}px,${y}px) scale(${s()})`; };
    const setZoom = (nz, cx = W / 2, cy = H / 2) => { nz = Math.min(4, Math.max(1, nz)); const r = nz / z; x = cx - (cx - x) * r; y = cy - (cy - y) * r; z = nz; zoom.value = z; draw(); };
    const layout = () => { const r = view.getBoundingClientRect(); const ox = W ? (x - W / 2) / s() : null, oy = H ? (y - H / 2) / s() : null; W = r.width; H = r.height; base = Math.max(W / iw, H / ih);
      if (ox === null) { x = (W - iw * s()) / 2; y = (H - ih * s()) / 2; } else { x = W / 2 + ox * s(); y = H / 2 + oy * s(); } draw(); };
    requestAnimationFrame(layout); addEventListener('resize', layout);
    zoom.oninput = () => setZoom(+zoom.value);
    view.addEventListener('wheel', e => { e.preventDefault(); const r = view.getBoundingClientRect(); setZoom(z * (e.deltaY < 0 ? 1.08 : 1 / 1.08), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
    view.onpointerdown = e => { view.setPointerCapture(e.pointerId); const sx = e.clientX - x, sy = e.clientY - y; view.classList.add('drag');
      view.onpointermove = ev => { x = ev.clientX - sx; y = ev.clientY - sy; draw(); };
      view.onpointerup = () => { view.onpointermove = null; view.classList.remove('drag'); }; };
    cancel.onclick = () => close();
    apply.onclick = async () => {
      const sw = W / s(), sh = H / s(), sx = -x / s(), sy = -y / s();
      const maxW = aspect >= 1.5 ? 1920 : 1200, ow = Math.round(Math.min(maxW, sw)), oh = Math.round(ow / aspect);
      const c = document.createElement('canvas'); c.width = ow; c.height = oh;
      const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, sx, sy, sw, sh, 0, 0, ow, oh);
      try { const b = await new Promise((ok, no) => { try { c.toBlob(v => v ? ok(v) : no(new Error('empty')), 'image/webp', 0.88); } catch (err) { no(err); } }); removeEventListener('resize', layout); finish(b); close(); }
      catch { toast('This image is hosted on another website, so it cannot be cropped here. Upload the file instead.', false); }
    };
  });
}
async function uploadBlob(blob, name) {
  if (blob.size > 4 * 1024 * 1024) throw new Error('Image is larger than 4 MB');
  return api('/api/media', { method: 'POST', body: blob, headers: { 'Content-Type': blob.type || 'image/webp', 'X-Filename': encodeURIComponent(name || 'cropped.webp').slice(0, 180) } });
}
// Upload a picked file, cropping it first when the field has a fixed ratio
async function uploadMaybeCrop(file, aspect) {
  if (!aspect || !/^image\/(jpeg|png|webp|avif|gif|bmp)$/.test(file.type)) return uploadImage(file);
  const b = await cropImage(file, aspect);
  if (!b) return null;
  return uploadBlob(b, file.name.replace(/\.\w+$/, '') + '.webp');
}
// Several photos, one chosen as the banner (stored in obj[def.cover])
function galleryField(obj, def) {
  const ck = def.cover || 'image';
  if (!Array.isArray(obj[def.k])) obj[def.k] = obj[ck] ? [obj[ck]] : [];
  const arr = obj[def.k];
  const box = h('div', { class: 'gal' });
  const dirty = () => { if (obj[ck] && !arr.includes(obj[ck])) obj[ck] = arr[0] || ''; if (!obj[ck] && arr.length) obj[ck] = arr[0]; onDirty(); draw(); };
  const file = h('input', { type: 'file', accept: 'image/*', multiple: true, style: 'display:none', onchange: async e => {
    const fs = [...e.target.files]; e.target.value = '';
    for (const f of fs) { try { const r = await uploadMaybeCrop(f, def.crop); if (r) { arr.push(r.url); dirty(); toast('Photo added'); } } catch (err) { toast(f.name + ': ' + err.message, false); } }
  } });
  const draw = () => {
    box.innerHTML = '';
    arr.forEach((u, i) => {
      const on = obj[ck] === u;
      box.append(h('div', { class: 'gal-it' + (on ? ' on' : '') }, h('img', { src: u, alt: '' }),
        on ? h('span', { class: 'gal-badge' }, I('check', 12), 'Banner') : null,
        h('div', { class: 'gal-act' },
          on ? null : h('button', { type: 'button', title: 'Use as banner', onclick: () => { obj[ck] = u; onDirty(); draw(); } }, I('image', 15), 'Set banner'),
          def.crop ? h('button', { type: 'button', title: 'Crop', 'aria-label': 'Crop', onclick: async () => { const b = await cropImage(u, def.crop); if (!b) return; try { toast('Uploading...'); const r = await uploadBlob(b); if (obj[ck] === u) obj[ck] = r.url; arr[i] = r.url; dirty(); toast('Photo cropped'); } catch (err) { toast(err.message, false); } } }, I('layout', 15)) : null,
          i > 0 ? h('button', { type: 'button', title: 'Move left', 'aria-label': 'Move left', onclick: () => { arr.splice(i - 1, 0, arr.splice(i, 1)[0]); dirty(); } }, I('arrow-left', 15)) : null,
          h('button', { type: 'button', title: 'Remove', 'aria-label': 'Remove', onclick: () => { arr.splice(i, 1); dirty(); } }, I('trash', 15)))));
    });
    box.append(h('button', { type: 'button', class: 'gal-add', onclick: () => file.click() }, I('upload', 22), h('span', {}, 'Upload photos'), h('small', {}, 'Select one or more')),
      h('button', { type: 'button', class: 'gal-add', onclick: () => pickMedia(u => { arr.push(u); dirty(); }) }, I('image', 22), h('span', {}, 'From library')), file);
  };
  draw();
  return box;
}

// ---------- field renderers ----------
let onDirty = () => {};
function field(obj, def) {
  const set = v => { obj[def.k] = v; onDirty(); };
  const val = obj[def.k];
  const wrap = (...kids) => h('div', { class: 'f' + (def.full || ['textarea', 'list', 'image', 'tags'].includes(def.t) && def.full !== false ? ' full' : '') }, kids);
  const label = def.label ? h('label', {}, def.label) : null;
  const hint = def.hint ? h('div', { class: 'hint' }, def.hint) : null;
  switch (def.t) {
    case 'bool': return wrap(label, boolField(val, set, def), hint);
    case 'ref': return wrap(label, refField(val, set, def), hint);
    case 'refs': return wrap(label, refsField(Array.isArray(val) ? val : (obj[def.k] = []), set), hint);
    case 'video': return wrap(label, videoField(val, set), hint);
    case 'select': return wrap(label, h('select', { onchange: e => set(e.target.value) }, (def.options || []).map(o => { const [v, t] = Array.isArray(o) ? o : [o, o]; return h('option', { value: v, selected: (val ?? def.default ?? '') === v }, t); })), hint);
    case 'members': return h('div', { class: 'f full' }, membersField(obj, def));
    case 'gallery': return h('div', { class: 'f full' }, label, galleryField(obj, def), hint);
    case 'textarea': return wrap(label, h('textarea', { rows: def.rows || 4, value: val ?? '', oninput: e => set(e.target.value) }), hint);
    case 'number': return wrap(label, h('input', { type: 'number', value: val ?? '', oninput: e => set(e.target.value === '' ? '' : +e.target.value) }), hint);
    case 'date': return wrap(label, h('input', { type: 'date', value: val ?? '', oninput: e => set(e.target.value) }), hint);
    case 'url': return wrap(label, h('input', { type: 'text', inputmode: 'url', placeholder: 'https://', value: val ?? '', oninput: e => set(e.target.value) }), hint);
    case 'image': return wrap(label, imageField(val, set, def), hint);
    case 'icon': return wrap(label, iconField(val, set), hint);
    case 'tags': return wrap(label, tagsField(Array.isArray(val) ? val : [], set), hint);
    case 'list': return h('div', { class: 'f full' }, listField(obj, def));
    case 'canvas': return h('div', { class: 'f full' }, canvasField(obj, def));
    case 'group': return h('div', { class: 'f full' }, h('div', { class: 'item open' }, h('div', { class: 'item-b', style: 'display:block;border:0' }, h('div', { class: 'sublabel' }, def.box), fieldsGrid(obj[def.k] ||= {}, def.fields))));
    default: return wrap(label, h('input', { type: 'text', value: val ?? '', oninput: e => set(e.target.value) }), hint);
  }
}
function fieldsGrid(obj, defs) {
  return h('div', { class: 'fields' }, defs.map(d => field(obj, d)));
}
function imageField(val, set, def) {
  const pv = h('div', { class: 'pv' + (def.square ? ' sq' : '') });
  const inp = h('input', { type: 'text', placeholder: 'Image URL or upload', value: val || '' });
  const paint = v => { pv.innerHTML = ''; pv.append(v ? h('img', { src: v, alt: '' }) : I('image', 26)); };
  paint(val);
  inp.oninput = () => { set(inp.value); paint(inp.value); };
  const choose = v => { inp.value = v; set(v); paint(v); };
  const file = h('input', { type: 'file', accept: 'image/*', style: 'display:none', onchange: async e => {
    const f = e.target.files[0]; if (!f) return;
    e.target.value = '';
    try { const r = await uploadMaybeCrop(f, def.crop); if (!r) return; toast('Uploading...'); choose(r.url); toast('Image uploaded'); } catch (err) { toast(err.message, false); }
  } });
  return h('div', { class: 'imgf' }, pv, h('div', { class: 'ctl' }, inp, h('div', { class: 'row' },
    h('button', { type: 'button', class: 'btn btn-g btn-sm', onclick: () => file.click() }, I('upload', 16), 'Upload'),
    h('button', { type: 'button', class: 'btn btn-g btn-sm', onclick: () => pickMedia(choose) }, I('image', 16), 'Library'),
    def.crop ? h('button', { type: 'button', class: 'btn btn-g btn-sm', onclick: async () => { const v = inp.value.trim(); if (!v) return toast('Upload or choose an image first', false); const b = await cropImage(v, def.crop); if (!b) return; try { toast('Uploading...'); choose((await uploadBlob(b)).url); toast('Image cropped'); } catch (err) { toast(err.message, false); } } }, I('layout', 16), 'Crop') : null,
    val !== '' ? h('button', { type: 'button', class: 'btn btn-g btn-sm', onclick: () => choose('') }, I('x', 16), 'Remove') : null, file)));
}
function iconField(val, set) {
  const cur = h('div', { class: 'cur', html: icon(val || 'layers', 22) });
  const btn = h('button', { type: 'button', class: 'btn btn-g btn-sm', onclick: () => {
    const grid = h('div', { class: 'icgrid' }, ICON_NAMES.map(n => h('button', { type: 'button', class: n === val ? 'on' : '', onclick: () => { val = n; set(n); cur.innerHTML = icon(n, 22); btn.lastChild.textContent = n; close(); } }, I(n, 22), n)));
    const close = modal('Choose an icon', grid);
  } }, 'Change ', h('span', {}, val || 'layers'));
  return h('div', { class: 'icsel' }, cur, btn);
}
function tagsField(arr, set) {
  const box = h('div', { class: 'tags' });
  const inp = h('input', { type: 'text', placeholder: 'Add and press Enter' });
  const draw = () => {
    box.innerHTML = '';
    arr.forEach((t, i) => box.append(h('span', { class: 'tag' }, t, h('button', { type: 'button', 'aria-label': 'Remove ' + t, onclick: () => { arr.splice(i, 1); set(arr); draw(); } }, I('x', 12)))));
    box.append(inp);
  };
  const add = () => { inp.value.split(',').map(s => s.trim()).filter(Boolean).forEach(v => { if (!arr.includes(v)) arr.push(v); }); inp.value = ''; set(arr); draw(); inp.focus(); };
  inp.onkeydown = e => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(); } else if (e.key === 'Backspace' && !inp.value && arr.length) { arr.pop(); set(arr); draw(); inp.focus(); } };
  inp.onblur = () => inp.value.trim() && add();
  box.onclick = e => e.target === box && inp.focus();
  draw();
  return box;
}
function listField(obj, def) {
  if (!Array.isArray(obj[def.k])) obj[def.k] = [];
  const arr = obj[def.k];
  const holder = h('div');
  const openSet = new WeakSet();
  if (def.open && arr.length <= 6) arr.forEach(x => openSet.add(x));
  const draw = () => {
    holder.innerHTML = '';
    holder.append(h('div', { class: 'sublabel' }, def.label, h('span', { class: 'count' }, `${arr.length} item${arr.length === 1 ? '' : 's'}`)));
    const list = h('div', { class: 'list' });
    arr.forEach((it, i) => {
      if (it === null || typeof it !== 'object') return;
      const title = h('span', { class: 't' }, (def.itemLabel && def.itemLabel(it)) || `Item ${i + 1}`);
      const item = h('div', { class: 'item' + (openSet.has(it) ? ' open' : '') });
      const stop = fn => e => { e.stopPropagation(); fn(); };
      const head = h('div', { class: 'item-h', onclick: () => { item.classList.toggle('open'); item.classList.contains('open') ? openSet.add(it) : openSet.delete(it); } },
        I('chevron-right', 16), h('span', { class: 'n' }, String(i + 1).padStart(2, '0')),
        def.thumb ? h('span', { class: 'thumb', style: it[def.thumb] ? `background-image:url('${String(it[def.thumb]).replace(/'/g, '%27')}')` : '' }) : null,
        def.iconKey ? I(it[def.iconKey] || 'layers', 18) : null, title,
        h('button', { type: 'button', class: 'ibtn', title: 'Move up', disabled: i === 0, onclick: stop(() => { [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]]; onDirty(); draw(); }) }, I('chevron-up', 16)),
        h('button', { type: 'button', class: 'ibtn', title: 'Move down', disabled: i === arr.length - 1, onclick: stop(() => { [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]]; onDirty(); draw(); }) }, I('chevron-down', 16)),
        h('button', { type: 'button', class: 'ibtn', title: 'Duplicate', onclick: stop(() => { const c = clone(it); if ('id' in c) c.id = ''; arr.splice(i + 1, 0, c); openSet.add(c); onDirty(); draw(); }) }, I('copy', 16)),
        h('button', { type: 'button', class: 'ibtn del', title: 'Delete', onclick: stop(() => { if (confirm(`Delete "${title.textContent}"?`)) { arr.splice(i, 1); onDirty(); draw(); } }) }, I('trash', 16)));
      head.firstChild.classList.add('chev');
      const body = h('div', { class: 'item-b' });
      const refreshTitle = () => { title.textContent = (def.itemLabel && def.itemLabel(it)) || `Item ${i + 1}`; if (def.thumb) head.querySelector('.thumb').style.backgroundImage = it[def.thumb] ? `url('${String(it[def.thumb]).replace(/'/g, '%27')}')` : ''; };
      body.addEventListener('input', refreshTitle); body.addEventListener('click', () => setTimeout(refreshTitle, 0)); body.addEventListener('change', refreshTitle);
      body.append(fieldsGrid(it, def.fields));
      item.append(head, body);
      list.append(item);
    });
    holder.append(list, h('div', { class: 'list-f' },
      h('button', { type: 'button', class: 'btn btn-g btn-sm', onclick: () => { const n = def.newItem ? def.newItem() : {}; arr.push(n); openSet.add(n); onDirty(); draw(); } }, I('plus', 16), 'Add'),
      (def.extra || []).map(x => h('button', { type: 'button', class: 'btn btn-g btn-sm', onclick: () => x.run(arr, draw) }, I(x.icon, 16), x.label))));
  };
  draw();
  return holder;
}


// ---------- hero canvas: drag / resize photos on a banner slide ----------
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const r1 = v => Math.round(v * 10) / 10;
function canvasField(slide, def) {
  if (!Array.isArray(slide[def.k])) slide[def.k] = [];
  const L = slide[def.k];
  let sel = -1;
  const stage = h('div', { class: 'cv-stage', tabindex: 0, 'aria-label': 'Banner layout. Drag photos to move them.' });
  const textPv = h('div', { class: 'cv-text' });
  const facts = h('div', { class: 'cv-facts' }, [0, 1, 2, 3].map(() => h('span')));
  const props = h('div', { class: 'cv-props' });
  stage.append(textPv, facts);
  const bg = () => { stage.style.backgroundImage = slide.image ? `url('${String(slide.image).replace(/'/g, '%27')}')` : ''; };
  const drawText = () => { textPv.innerHTML = ''; textPv.append(h('div', { class: 'e' }, slide.eyebrow || ''), h('div', { class: 't' }, slide.title || ''), h('div', { class: 's' }, slide.subtitle || '')); };
  const refresh = () => { bg(); drawText(); };

  function draw() {
    refresh();
    stage.querySelectorAll('.cv-layer').forEach(n => n.remove());
    L.forEach((l, i) => {
      const el = h('div', { class: 'cv-layer' + (i === sel ? ' sel' : '') + (l.shadow ? ' shadow' : '') },
        h('img', { src: l.image || '', alt: '', draggable: 'false' }), h('span', { class: 'cv-h', title: 'Drag to resize' }));
      place(el, l, i);
      el.addEventListener('pointerdown', e => startDrag(e, i, e.target.classList.contains('cv-h') ? 'resize' : 'move'));
      stage.append(el);
    });
    drawProps();
  }
  function place(el, l, i) {
    Object.assign(el.style, { left: l.x + '%', top: l.y + '%', width: l.w + '%', transform: `rotate(${l.rotate || 0}deg)`, opacity: l.opacity ?? 1, zIndex: 10 + i });
    el.querySelector('img').style.borderRadius = (l.radius || 0) * 0.5 + 'px';
  }
  function select(i) { sel = i; stage.querySelectorAll('.cv-layer').forEach((n, k) => n.classList.toggle('sel', k === i)); drawProps(); }
  function startDrag(e, i, mode) {
    e.preventDefault(); e.stopPropagation(); stage.focus({ preventScroll: true });
    if (sel !== i) select(i);
    const l = L[i], el = e.currentTarget, r = stage.getBoundingClientRect(), sx = e.clientX, sy = e.clientY, o = { x: l.x, y: l.y, w: l.w };
    el.setPointerCapture(e.pointerId); el.classList.add('drag');
    const mv = ev => {
      const dx = (ev.clientX - sx) / r.width * 100, dy = (ev.clientY - sy) / r.height * 100;
      if (mode === 'move') { l.x = r1(clamp(o.x + dx, -40, 130)); l.y = r1(clamp(o.y + dy, -40, 130)); }
      else l.w = r1(clamp(o.w + dx, 3, 100));
      place(el, l, i); syncProps();
    };
    const up = () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); el.classList.remove('drag'); onDirty(); };
    el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  }
  stage.addEventListener('pointerdown', e => { if (e.target === stage || !e.target.closest('.cv-layer')) select(-1); });
  stage.addEventListener('pointerenter', refresh);
  stage.addEventListener('keydown', e => {
    if (sel < 0) return;
    const l = L[sel], s = e.shiftKey ? 2 : 0.5, k = e.key;
    if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); L.splice(sel, 1); sel = -1; onDirty(); draw(); return; }
    const d = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[k];
    if (!d) return;
    e.preventDefault(); l.x = r1(l.x + d[0]); l.y = r1(l.y + d[1]); place(stage.querySelectorAll('.cv-layer')[sel], l, sel); syncProps(); onDirty();
  });

  let inputs = {};
  function syncProps() { for (const k in inputs) if (document.activeElement !== inputs[k].el) inputs[k].set(); }
  function drawProps() {
    props.innerHTML = ''; inputs = {};
    if (sel < 0 || !L[sel]) { props.append(h('div', { class: 'hint' }, L.length ? 'Click a photo to select it. Drag to move, drag the corner handle to resize, arrow keys to nudge (Shift for bigger steps), Delete to remove.' : 'No photos on this banner yet. Add student photos (transparent PNG cut-outs look best).')); return; }
    const l = L[sel];
    const upd = () => { place(stage.querySelectorAll('.cv-layer')[sel], l, sel); stage.querySelectorAll('.cv-layer')[sel].classList.toggle('shadow', !!l.shadow); onDirty(); };
    const num = (k, label, min, max, step, suffix = '') => {
      const range = h('input', { type: 'range', min, max, step, value: l[k] ?? 0 });
      const box = h('input', { type: 'number', min, max, step, value: l[k] ?? 0 });
      const on = v => { l[k] = r1(+v); range.value = l[k]; box.value = l[k]; upd(); };
      range.oninput = () => on(range.value); box.oninput = () => box.value !== '' && on(box.value);
      inputs[k] = { el: box, set: () => { range.value = l[k] ?? 0; box.value = l[k] ?? 0; } };
      return h('div', { class: 'f cv-num' }, h('label', {}, label + suffix), h('div', { class: 'cv-row' }, range, box));
    };
    const chk = (k, label) => h('label', { class: 'cv-chk' }, h('input', { type: 'checkbox', checked: !!(k === 'hideMobile' ? l[k] !== false : l[k]), onchange: e => { l[k] = e.target.checked; upd(); } }), label);
    const act = (ic, label, fn, cls = 'btn-g') => h('button', { type: 'button', class: 'btn btn-sm ' + cls, onclick: fn }, I(ic, 15), label);
    props.append(
      h('div', { class: 'fields' },
        field(l, { k: 'image', t: 'image', label: 'Photo', full: true, square: true }),
        num('x', 'Left', -40, 130, 0.5, ' (%)'), num('y', 'Top', -40, 130, 0.5, ' (%)'), num('w', 'Width', 3, 100, 0.5, ' (%)'),
        num('rotate', 'Rotate', -45, 45, 1, ' (deg)'), num('radius', 'Corner radius', 0, 400, 2, ' (px)'), num('opacity', 'Opacity', 0.1, 1, 0.05)),
      h('div', { class: 'cv-chks' }, chk('shadow', 'Drop shadow'), chk('float', 'Float animation'), chk('hideMobile', 'Hide on phones')),
      h('div', { class: 'cv-acts' },
        act('chevron-up', 'Bring forward', () => { if (sel < L.length - 1) { [L[sel], L[sel + 1]] = [L[sel + 1], L[sel]]; sel++; onDirty(); draw(); } }),
        act('chevron-down', 'Send back', () => { if (sel > 0) { [L[sel], L[sel - 1]] = [L[sel - 1], L[sel]]; sel--; onDirty(); draw(); } }),
        act('copy', 'Duplicate', () => { const c = clone(l); c.x = r1(c.x + 3); c.y = r1(c.y + 3); L.push(c); sel = L.length - 1; onDirty(); draw(); }),
        act('trash', 'Delete', () => { L.splice(sel, 1); sel = -1; onDirty(); draw(); }, 'btn-d')));
    // when the photo itself is swapped in the image field, redraw the stage
    props.querySelector('.imgf input[type=text]').addEventListener('input', () => setTimeout(draw, 0));
    props.querySelectorAll('.imgf button').forEach(b => b.addEventListener('click', () => setTimeout(draw, 300)));
  }
  const addLayer = url => { L.push({ image: url, x: 58, y: 12, w: 22, rotate: 0, radius: 0, opacity: 1, shadow: true, float: true, hideMobile: true }); sel = L.length - 1; onDirty(); draw(); };
  const file = h('input', { type: 'file', accept: 'image/*', multiple: true, style: 'display:none', onchange: async e => {
    for (const f of e.target.files) { try { toast('Uploading...'); addLayer((await uploadImage(f)).url); toast('Photo added'); } catch (err) { toast(err.message, false); } }
    e.target.value = '';
  } });
  setTimeout(() => { const b = stage.closest('.item-b'); if (b) { b.addEventListener('input', refresh); b.addEventListener('click', () => setTimeout(refresh, 0)); } }, 0);
  draw();
  return h('div', { class: 'cv' },
    h('div', { class: 'sublabel' }, def.label || 'Banner photos', h('span', { class: 'count' }, 'drag to arrange')),
    h('div', { class: 'cv-tools' },
      h('button', { type: 'button', class: 'btn btn-acc btn-sm', onclick: () => file.click() }, I('upload', 15), 'Upload photo'),
      h('button', { type: 'button', class: 'btn btn-g btn-sm', onclick: () => pickMedia(addLayer) }, I('image', 15), 'Add from library'), file,
      h('span', { class: 'hint', style: 'margin-left:auto' }, 'Preview of the desktop banner')),
    stage, props);
}

// ---------- study plan: paste from the MFU registrar page ----------
function parseRegistrar(text) {
  const out = []; let cur = null;
  const credRe = /^\d+(\.\d+)?\s*\(\s*[\dxX]+\s*-\s*[\dxX]+\s*-\s*[\dxX]+\s*\)$/;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/\t/g, ' ').trim();
    if (!line || /^(Course Code|Course Name|Credit|Aggregate\b)/i.test(line)) continue;
    const m = line.match(/^\[?([\dxX]{6,8})\]?(?:\((https?:\/\/[^)\s]+)\))?$/);
    if (m) { cur = { code: m[1], name: '', credit: '', link: m[2] || '', note: '' }; continue; }
    if (!cur) continue;
    if (!cur.name) { cur.name = line; continue; }
    if (credRe.test(line)) { cur.credit = line; cur.note = cur.note.trim(); out.push(cur); cur = null; continue; }
    cur.note += (cur.note ? '\n' : '') + line;
  }
  return out;
}
function pasteCourses(arr, redraw) {
  const ta = h('textarea', { rows: 14, placeholder: 'Copy the course table from reg.mfu.ac.th and paste it here.\n\n10061001\nEnglish for Communication 1\n     E2 : 1006134 English for Communication 1   3 (3-0-6)\n3 (3-0-6)' });
  const info = h('div', { class: 'hint', style: 'margin-top:8px' }, 'Each course: code line, name line, optional equivalent lines, then the credit line. Markdown links like [10061001](https://...) keep their link.');
  const mode = h('select', {}, h('option', { value: 'append' }, 'Add to existing courses'), h('option', { value: 'replace' }, 'Replace existing courses'));
  const close = modal('Paste courses from registrar', h('div', {}, ta, info, h('div', { style: 'margin-top:14px;max-width:280px' }, mode)), [
    h('button', { type: 'button', class: 'btn btn-acc', onclick: () => {
      const cs = parseRegistrar(ta.value);
      if (!cs.length) return toast('No courses found in the pasted text', false);
      if (mode.value === 'replace') arr.splice(0, arr.length);
      arr.push(...cs); onDirty(); redraw(); close(); toast(`${cs.length} course${cs.length === 1 ? '' : 's'} added`);
    } }, I('plus', 16), 'Import courses')]);
}

// ---------- uploads / media ----------
async function uploadImage(file) {
  let blob = file, type = file.type;
  if (!/^image\//.test(type)) throw new Error('Choose an image file');
  if (/^image\/(jpeg|png|webp)$/.test(type)) {
    const bmp = await createImageBitmap(file);
    const max = 2000, scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
    if (scale < 1 || file.size > 1.5e6) {
      const c = document.createElement('canvas');
      c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      blob = await new Promise(r => c.toBlob(r, 'image/webp', 0.85)); type = 'image/webp';
    }
  }
  if (blob.size > 4 * 1024 * 1024) throw new Error('Image is larger than 4 MB after compression');
  return api('/api/media', { method: 'POST', body: blob, headers: { 'Content-Type': type, 'X-Filename': encodeURIComponent(file.name).slice(0, 180) } });
}
const mediaThumb = m => /^video\//.test(m.type || '') ? h('video', { src: m.url, muted: true, preload: 'metadata', playsinline: true }) : h('img', { src: m.url, alt: '', loading: 'lazy' });
async function pickMedia(choose, kind = 'image') {
  const body = h('div', {}, h('div', { class: 'mgrid' }, skTiles(8)));
  const close = modal('Media library', body);
  try {
    const items = await api('/api/media');
    const assets = ['/assets/banner-1.svg', '/assets/banner-2.svg', '/assets/banner-3.svg', '/assets/banner-page.svg'].map(url => ({ url, name: url.split('/').pop() }));
    body.innerHTML = '';
    const list = kind === 'video' ? items.filter(m => /^video\//.test(m.type)) : [...items.filter(m => !/^video\//.test(m.type || '')), ...assets];
    if (!list.length) body.append(h('div', { class: 'hint' }, kind === 'video' ? 'No uploaded videos yet.' : 'No images yet.'));
    body.append(h('div', { class: 'mgrid' }, list.map(m => h('div', { class: 'mtile pick', onclick: () => { choose(m.url); close(); } }, mediaThumb(m), h('div', { class: 'cap' }, h('span', {}, decodeURIComponent(m.name || '')))))));
  } catch (e) { body.textContent = e.message; }
}
function modal(title, content, footer) {
  const m = h('div', { class: 'modal', onclick: e => e.target === m && close() },
    h('div', { class: 'modal-c', role: 'dialog', 'aria-label': title },
      h('div', { class: 'modal-h' }, h('h3', {}, title), h('button', { type: 'button', class: 'ibtn', 'aria-label': 'Close', onclick: () => close() }, I('x'))),
      h('div', { class: 'modal-b', 'data-lenis-prevent': true }, content), footer ? h('div', { class: 'modal-f' }, footer) : null));
  const esc = e => e.key === 'Escape' && close();
  const close = () => { m.remove(); document.removeEventListener('keydown', esc); window.lenis && lenis.start(); };
  document.addEventListener('keydown', esc);
  document.body.append(m);
  window.lenis && lenis.stop();
  return close;
}

// ---------- custom pages ----------
function renderDashboard(c) {
  const n = k => (CONTENT[k]?.items || []).length;
  const courses = (CONTENT.studyPlan.years || []).reduce((a, y) => a + (y.semesters || []).reduce((b, s) => b + (s.courses || []).length, 0), 0);
  const tile = (k, label, ic, count) => h('a', { href: '#' + k }, I(ic, 22), h('span', { class: 'k' }, String(count)), h('span', {}, label));
  c.append(
    h('div', { class: 'box' }, h('h2', {}, `Welcome, ${USER}`), h('p', { class: 'hint', style: 'margin:6px 0 0' }, 'Pick a section on the left to edit it. Changes go live on the public site as soon as you press Save.')),
    h('div', { class: 'dash' },
      tile('hero', 'Home banner slides', 'image', (CONTENT.hero.slides || []).length), tile('studyPlan', 'Courses in study plan', 'calendar', courses),
      tile('lecturers', 'Lecturers', 'users', n('lecturers')), tile('achievements', 'Achievements', 'trophy', n('achievements')),
      tile('projects', 'Projects', 'folder', n('projects')), tile('outstanding', 'Outstanding students', 'award', n('outstanding')), tile('news', 'News posts', 'newspaper', n('news'))),
    h('div', { class: 'box', style: 'margin-top:20px' }, h('h2', {}, 'Tips'), h('ul', { class: 'hint', style: 'margin:10px 0 0;padding-left:18px;line-height:1.9' },
      h('li', {}, 'Images are compressed in your browser before upload and stored in the database.'),
      h('li', {}, 'Emoji are removed automatically when you save. Pick icons from the icon list instead.'),
      h('li', {}, 'In Study Plan, use "Paste from registrar" to import a semester copied from reg.mfu.ac.th.'),
      h('li', {}, 'Export a backup from Account & Backup before large changes.'))));
}
async function renderMedia(c) {
  const grid = h('div', { class: 'mgrid' }, skTiles(8));
  const file = h('input', { type: 'file', accept: 'image/*,video/mp4,video/webm', multiple: true, style: 'display:none', onchange: async e => {
    for (const f of e.target.files) { try { if (/^video\//.test(f.type)) { if (f.size > 4194304) throw new Error('video over 4 MB'); await api('/api/media', { method: 'POST', body: f, headers: { 'Content-Type': f.type, 'X-Filename': encodeURIComponent(f.name).slice(0, 180) } }); } else await uploadImage(f); } catch (err) { toast(f.name + ': ' + err.message, false); } }
    toast('Upload finished'); e.target.value = ''; load();
  } });
  c.append(h('div', { class: 'box' }, h('h2', {}, 'Uploaded images'), h('p', { class: 'hint' }, 'All images uploaded from the admin panel. Deleting an image breaks any page that still uses it.'),
    h('div', { style: 'margin-bottom:16px' }, h('button', { class: 'btn btn-acc', onclick: () => file.click() }, I('upload', 16), 'Upload images'), file), grid));
  async function load() {
    try {
      const items = await api('/api/media');
      grid.innerHTML = '';
      if (!items.length) grid.append(h('div', { class: 'hint' }, 'No uploads yet.'));
      items.forEach(m => grid.append(h('div', { class: 'mtile' }, mediaThumb(m), h('div', { class: 'cap' },
        h('span', { title: decodeURIComponent(m.name || '') }, decodeURIComponent(m.name || '') || 'image'),
        h('span', { style: 'display:flex' },
          h('button', { class: 'ibtn', title: 'Copy URL', onclick: () => { navigator.clipboard.writeText(m.url); toast('URL copied'); } }, I('link', 15)),
          h('button', { class: 'ibtn del', title: 'Delete', onclick: async () => { if (!confirm('Delete this image permanently?')) return; await api(m.url, { method: 'DELETE' }); toast('Image deleted'); load(); } }, I('trash', 15)))))));
    } catch (e) { grid.textContent = e.message; }
  }
  load();
}
function renderAccount(c) {
  const f = { username: USER, current: '', next: '', confirm: '' };
  const inp = (k, label, type = 'password') => h('div', { class: 'f' }, h('label', {}, label), h('input', { type, value: f[k], autocomplete: k === 'current' ? 'current-password' : k === 'username' ? 'username' : 'new-password', oninput: e => f[k] = e.target.value }));
  c.append(h('form', { class: 'box', onsubmit: async e => {
    e.preventDefault();
    if (f.next !== f.confirm) return toast('New passwords do not match', false);
    try { await api('/api/password', { method: 'POST', body: JSON.stringify({ current: f.current, next: f.next, username: f.username }) }); USER = f.username; toast('Account updated'); go('account'); } catch (err) { toast(err.message, false); }
  } }, h('h2', {}, 'Admin account'), h('p', { class: 'hint' }, 'Change the username and password used to sign in. Other signed-in sessions will be signed out.'),
    h('div', { class: 'fields' }, inp('username', 'Username', 'text'), inp('current', 'Current password'), inp('next', 'New password (min 8 characters)'), inp('confirm', 'Confirm new password')),
    h('div', { style: 'margin-top:18px' }, h('button', { class: 'btn btn-acc' }, I('save', 16), 'Update account'))));
  const imp = h('input', { type: 'file', accept: 'application/json,.json', style: 'display:none', onchange: async e => {
    const file = e.target.files[0]; if (!file) return;
    try { const data = JSON.parse(await file.text()); if (!confirm('Replace all site content with this backup?')) return; await api('/api/import', { method: 'POST', body: JSON.stringify(data) }); await loadContent(); toast('Backup restored'); } catch (err) { toast(err.message, false); }
    e.target.value = '';
  } });
  c.append(h('div', { class: 'box' }, h('h2', {}, 'Backup'), h('p', { class: 'hint' }, 'Download all text content as a JSON file, or restore from one. Uploaded images stay in the database and are not part of the file.'),
    h('div', { style: 'display:flex;gap:10px;flex-wrap:wrap' },
      h('a', { class: 'btn btn-g', href: '/api/export', download: 'dce-content-backup.json' }, I('download', 16), 'Export backup'),
      h('button', { class: 'btn btn-g', onclick: () => imp.click() }, I('upload', 16), 'Import backup'), imp)));
  c.append(h('div', { class: 'box' }, h('h2', {}, 'Reset content'), h('p', { class: 'hint' }, 'Restore every section to the original starter content. Uploaded images are kept.'),
    h('button', { class: 'btn btn-d', onclick: async () => {
      if (prompt('Type RESET to restore all content to the starter version.') !== 'RESET') return;
      try { await api('/api/reset', { method: 'POST' }); await loadContent(); toast('Content reset'); } catch (err) { toast(err.message, false); }
    } }, I('refresh', 16), 'Reset all content')));
}

// ---------- shell ----------
function isDirty() { return CUR && DRAFT && JSON.stringify(DRAFT) !== JSON.stringify(CONTENT[CUR]); }
window.addEventListener('beforeunload', e => { if (isDirty()) { e.preventDefault(); e.returnValue = ''; } });
window.addEventListener('hashchange', () => { const k = location.hash.slice(1) || 'dashboard'; if (k !== CUR) go(k); });
window.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); save(); } });

function fillIds(sec, value) {
  if (!sec.idFrom || !Array.isArray(value.items)) return;
  const seen = new Set();
  value.items.forEach((it, i) => {
    let id = slug(it.id) || slug(it[sec.idFrom]) || 'item-' + (i + 1), base = id, n = 2;
    while (seen.has(id)) id = `${base}-${n++}`;
    seen.add(id); it.id = id;
  });
}
async function save() {
  const sec = byKey(CUR);
  if (!sec || sec.custom || !isDirty()) return;
  const btn = document.getElementById('saveBtn');
  btn.disabled = true;
  try {
    fillIds(sec, DRAFT);
    const r = await api('/api/content/' + CUR, { method: 'PUT', body: JSON.stringify({ value: DRAFT }) });
    CONTENT[CUR] = r.value;
    const changed = JSON.stringify(r.value) !== JSON.stringify(DRAFT);
    DRAFT = clone(r.value);
    toast(changed ? 'Saved (emoji were removed)' : 'Saved. Changes are live.');
    renderSection();
  } catch (e) { toast(e.message, false); btn.disabled = false; }
}
function go(k) {
  if (isDirty() && !confirm('You have unsaved changes. Leave this section without saving?')) { history.replaceState(null, '', '#' + CUR); return; }
  if (!byKey(k)) k = 'dashboard';
  CUR = k; DRAFT = byKey(k).custom ? null : clone(CONTENT[k]);
  if (location.hash.slice(1) !== k) history.replaceState(null, '', '#' + k);
  renderShell();
}
function renderShell() {
  const sec = byKey(CUR);
  const groups = [...new Set(SECTIONS.map(s => s.group))];
  const side = h('aside', { class: 'side', id: 'side', 'data-lenis-prevent': true },
    h('div', { class: 'side-h' }, logoMark(CONTENT.site.logo, 24), h('div', {}, h('b', {}, 'DCE Admin'), h('span', {}, CONTENT.site.name))),
    h('nav', {}, groups.map(g => [h('div', { class: 'grp' }, g), SECTIONS.filter(s => s.group === g).map(s => h('a', { href: '#' + s.key, class: s.key === CUR ? 'on' : '' }, I(s.icon, 18), s.label))])),
    h('div', { class: 'side-f' },
      h('a', { href: '/', target: '_blank', rel: 'noopener' }, I('eye', 18), 'View website'),
      h('button', { onclick: async () => { if (isDirty() && !confirm('Discard unsaved changes and sign out?')) return; await fetch('/api/logout', { method: 'POST' }); DRAFT = null; renderLogin(); } }, I('log-out', 18), 'Sign out')));
  const dirty = h('span', { class: 'dirty', id: 'dirty' }, 'Unsaved changes');
  const top = h('div', { class: 'top' },
    h('button', { class: 'ibtn burger', 'aria-label': 'Menu', onclick: () => document.getElementById('side').classList.toggle('open') }, I('menu')),
    h('div', {}, h('h1', {}, sec.label), h('div', { class: 'sub' }, sec.group)),
    h('div', { class: 'sp' }, dirty,
      sec.view ? h('a', { class: 'btn btn-g btn-sm', href: sec.view, target: '_blank', rel: 'noopener' }, I('eye', 16), 'View') : null,
      !sec.custom ? h('button', { class: 'btn btn-g btn-sm', id: 'undoBtn', onclick: () => { if (confirm('Discard unsaved changes in this section?')) { DRAFT = clone(CONTENT[CUR]); renderSection(); } } }, I('refresh', 16), 'Discard') : null,
      !sec.custom ? h('button', { class: 'btn btn-acc', id: 'saveBtn', title: 'Ctrl+S', onclick: save }, I('save', 16), 'Save') : null));
  const content = h('div', { class: 'content', id: 'content' });
  root.innerHTML = '';
  root.append(h('div', { class: 'shell' }, side, h('main', { class: 'main' }, top, content)));
  renderSection();
}
function renderSection() {
  const sec = byKey(CUR), c = document.getElementById('content');
  c.innerHTML = '';
  const updateDirty = () => {
    const d = isDirty();
    document.getElementById('dirty')?.classList.toggle('show', d);
    const sb = document.getElementById('saveBtn'); if (sb) sb.disabled = !d;
    const ub = document.getElementById('undoBtn'); if (ub) ub.style.display = d ? '' : 'none';
  };
  onDirty = updateDirty;
  if (sec.custom) { sec.custom(c); updateDirty(); return; }
  if (sec.prepare) sec.prepare(DRAFT);
  const loose = [];
  const flush = () => { if (loose.length) { c.append(h('div', { class: 'box' }, fieldsGrid(DRAFT, loose.splice(0)))); } };
  for (const d of sec.fields) {
    if (d.box && !d.k) { flush(); c.append(h('div', { class: 'box' }, h('h2', {}, d.box), h('div', { style: 'height:14px' }), fieldsGrid(DRAFT, d.fields))); }
    else if (d.t === 'group') { flush(); c.append(h('div', { class: 'box' }, h('h2', {}, d.box), h('div', { style: 'height:14px' }), fieldsGrid(DRAFT[d.k] ||= {}, d.fields))); }
    else if (d.t === 'list') { flush(); c.append(h('div', { class: 'box' }, field(DRAFT, d))); }
    else loose.push(d);
  }
  flush();
  updateDirty();
}

// ---------- login / boot ----------
function logoMark(logo, size) {
  if (logo) { setFavicon(logo); return h('div', { class: 'logo-img' }, h('img', { src: logo, alt: 'Logo' })); }
  return h('div', { class: 'mark', html: icon('radio', size) });
}
function setFavicon(u) { const f = document.querySelector('link[rel=icon]'); if (f && u) { f.href = u; f.removeAttribute('type'); } }
function renderLogin(msg = '') {
  const loginLogo = h('div', {}, logoMark('', 26));
  fetch('/api/content').then(r => r.json()).then(c => { if (c.site && c.site.logo) loginLogo.replaceChildren(logoMark(c.site.logo)); }).catch(() => {});
  const err = h('div', { class: 'err' }, msg);
  const u = h('input', { type: 'text', autocomplete: 'username', required: true });
  const p = h('input', { type: 'password', autocomplete: 'current-password', required: true });
  const b = h('button', { class: 'btn btn-acc w100', style: 'margin-top:18px;padding:12px' }, I('lock', 16), 'Sign in');
  root.innerHTML = '';
  root.append(h('div', { class: 'login' }, h('form', { onsubmit: async e => {
    e.preventDefault(); b.disabled = true; err.textContent = '';
    try { const r = await api('/api/login', { method: 'POST', body: JSON.stringify({ username: u.value, password: p.value }) }); USER = r.username; await loadContent(); }
    catch (x) { err.textContent = x.message; b.disabled = false; }
  } }, loginLogo, h('h1', {}, 'Admin Panel'), h('p', {}, 'Digital and Communication Engineering website'),
    h('div', { class: 'f' }, h('label', {}, 'Username'), u), h('div', { class: 'f', style: 'margin-top:14px' }, h('label', {}, 'Password'), p), b, err,
    h('a', { href: '/', class: 'hint', style: 'display:inline-flex;gap:6px;align-items:center;margin-top:16px' }, I('arrow-left', 14), 'Back to website'))));
  u.focus();
}
async function loadContent() {
  CONTENT = await api('/api/content');
  CUR = null; DRAFT = null;
  go(location.hash.slice(1) || 'dashboard');
}
(async () => {
  root.append(bootSkeleton());
  try { const r = await fetch('/api/me'); if (!r.ok) return renderLogin(); USER = (await r.json()).username; await loadContent(); }
  catch { renderLogin('Could not reach the server.'); }
})();
