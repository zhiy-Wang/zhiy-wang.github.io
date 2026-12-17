const profile = window.PROFILE;
const byId = id => document.getElementById(id);
const make = (tag, text, cls) => {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  if (cls) el.className = cls;
  return el;
};
function link(text, href) {
  const a = make('a', text);
  a.href = href;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  return a;
}

const theme = byId('theme');
const root = document.documentElement;
theme.setAttribute('aria-pressed', root.dataset.theme === 'dark');
theme.onclick = () => {
  const dark = root.dataset.theme !== 'dark';
  root.dataset.theme = dark ? 'dark' : 'light';
  theme.setAttribute('aria-pressed', dark);
  localStorage.setItem('theme', root.dataset.theme);
};

const dialog = document.querySelector('dialog');
function showDetails(title, content, type = 'abstract') {
  dialog.className = type;
  dialog.setAttribute('aria-label', title);
  byId('details').replaceChildren(content);
  dialog.showModal();
}
byId('chat').onclick = () => {
  const card = new Image();
  card.src = 'wechat.jpg';
  card.alt = 'Scan the QR code to add me on WeChat';
  showDetails('WeChat contact card', card, 'wechat-card');
};
dialog.onclick = event => {
  if (event.target !== dialog) return;
  const r = dialog.getBoundingClientRect();
  if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
};

const papers = byId('papers');
for (const item of profile.publications) {
  const paper = make('article', '', 'paper');
  if (item.image) {
    const zoom = make('button', '', 'diagram');
    zoom.setAttribute('aria-label', 'Enlarge diagram: ' + item.imageAlt);
    zoom.setAttribute('aria-haspopup', 'dialog');
    const image = new Image();
    image.src = item.image;
    image.alt = item.imageAlt;
    zoom.append(image);
    zoom.onclick = () => {
      const full = link('', item.image);
      full.title = 'Open full resolution';
      full.append(image.cloneNode());
      showDetails(item.imageAlt, full, 'figure');
    };
    paper.append(zoom);
  }
  const body = make('div');
  const authors = make('p', '', 'authors');
  item.authors.split(', ').forEach((name, i) => {
    if (i) authors.append(', ');
    const url = profile.advisors['Prof. ' + name];
    if (url) authors.append(link(name, url));
    else authors.append(name === profile.authorName ? make('strong', name) : name);
  });
  if (item.acceptance) body.append(make('p', item.acceptance, 'acceptance'));
  const title = make('h3');
  title.append(item.paper ? link(item.title, item.paper) : item.title);
  body.append(title, authors, make('p', item.summary, 'summary'));
  const links = make('div', '', 'resources');
  if (item.code) links.append(link('Code ↗', item.code));
  if (item.abstract) {
    const button = make('button', 'Abstract');
    button.onclick = () => showDetails(item.title, item.abstract);
    links.append(button);
  }
  if (links.childElementCount) body.append(links);
  paper.append(body);
  papers.append(paper);
}

for (const item of profile.experience) {
  const row = make('article', '', 'position');
  if (item.id) row.id = item.id;
  const body = make('div');
  const role = make('p', item.role + ' · ', 'role');
  role.append(link(item.advisor, profile.advisors[item.advisor]));
  body.append(make('h3', item.institution), role, make('p', item.description));
  row.append(make('span', item.status, 'period'), body);
  byId('positions').append(row);
}
for (const item of profile.education) {
  const advisor = make('p', 'Advisor: ');
  advisor.append(link(item.advisor, profile.advisors[item.advisor]));
  byId('degrees').append(make('h3', item.institution), make('p', item.degree), advisor);
}
for (const item of profile.awards) {
  const li = make('li');
  const body = make('div');
  body.append(make('h3', item.title), make('p', item.description));
  li.append(make('span', item.year, 'period'), body);
  byId('honors').append(li);
}

const menu = byId('menu');
const nav = byId('navigation');
function setMenu(open) {
  menu.setAttribute('aria-expanded', open);
  nav.classList.toggle('open', open);
}
menu.onclick = () => setMenu(!nav.classList.contains('open'));
document.addEventListener('click', event => {
  if (nav.classList.contains('open') && !menu.contains(event.target)) setMenu(false);
});
nav.addEventListener('focusout', event => {
  if (!nav.contains(event.relatedTarget) && event.relatedTarget !== menu) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});
const entries = [...nav.querySelectorAll('a')].map(a => [a, document.querySelector(a.hash)]);
function highlightSection() {
  const bottom = scrollY + innerHeight >= root.scrollHeight - 2;
  const target = entries.find(([a, section]) => a.hash === location.hash && section.getBoundingClientRect().top >= 0);
  const active = bottom ? target || entries.at(-1) : entries.findLast(([, section]) => section.getBoundingClientRect().top <= 155);
  for (const [a] of entries) {
    if (a === active?.[0]) a.setAttribute('aria-current', 'location');
    else a.removeAttribute('aria-current');
  }
}
addEventListener('scroll', highlightSection, { passive: true });
addEventListener('resize', highlightSection);
addEventListener('hashchange', highlightSection);
highlightSection();
