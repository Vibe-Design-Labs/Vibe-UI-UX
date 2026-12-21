import {createTransitionGroup,transitionCards} from './site-transitions.js';

const controls = document.querySelector('#discovery-controls');
const search = document.querySelector('#discovery-search');
const savedFilter = document.querySelector('#discovery-saved');
const status = document.querySelector('#discovery-status');
const sections = [...document.querySelectorAll('.discovery-section')];
const publicSection = document.querySelector('#public-inspiration');
const publicNote = publicSection.querySelector('.inspiration-note');
const cards = [...document.querySelectorAll('.inspiration-card')];
const entries = [...document.querySelectorAll('.inspiration-card,.discovery-community')];
const galleryTransition = createTransitionGroup();
const key = 'intentkit-inspiration-saved-v1';
let saved = new Set();
try {
  const stored = JSON.parse(localStorage.getItem(key) ?? '[]');
  if (Array.isArray(stored)) saved = new Set(stored.filter(id => cards.some(card => card.id === id)));
} catch {
  // Browsing remains available when local storage is unavailable.
}

const records = entries.map(entry => {
  const section = entry.closest('.discovery-section');
  const heading = entry.querySelector('h3') ?? section.querySelector('h2');
  const source = entry.querySelector('.inspiration-cover,[data-discovery-source]');
  const details = [...entry.querySelectorAll('.inspiration-links a')].map(link => ({
    title:link.textContent, url:link.href
  }));
  const guide = new URL(location.href);
  guide.search = '';
  guide.hash = entry.id || section.id;
  const record = {
    title:heading.textContent,
    collection:section.querySelector('h2').textContent,
    description:entry.querySelector('p').textContent,
    source:source.href,
    page:guide.href,
    effects:details
  };
  return {entry, section, record, text:[record.title,record.collection,record.description,record.source,
    ...details.map(link => link.title)].join(' ').toLowerCase()};
});

function matchingRecords(query) {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return records.filter(({text}) => words.every(word => text.includes(word)));
}

function render() {
  const savedOnly = savedFilter.getAttribute('aria-pressed') === 'true';
  const matches = new Set(matchingRecords(search.value).filter(({entry}) => !savedOnly || saved.has(entry.id)));
  for (const result of records) result.entry.hidden = !matches.has(result);
  const visibleSections = new Set([...matches].map(({section}) => section));
  for (const section of sections) section.hidden = !visibleSections.has(section);
  publicNote.hidden = publicSection.hidden;
  const browsing = !savedOnly && !search.value.trim();
  status.classList.toggle('sr-only', browsing);
  status.textContent = matches.size ? matches.size+' 条结果' : savedOnly && !search.value.trim()
    ? '还没有收藏。点作品卡片上的「收藏」即可保存。' : '没有匹配的内容，试试其他关键词。';
}

for (const card of cards) {
  const button = document.createElement('button');
  const title = card.querySelector('h3');
  button.type = 'button';
  button.className = 'discovery-save';
  button.setAttribute('aria-label','收藏 '+title.textContent);
  function updateButton() {
    const active = saved.has(card.id);
    button.setAttribute('aria-pressed',String(active));
    button.textContent = active ? '已收藏' : '收藏';
  }
  button.addEventListener('click',() => {
    const next = new Set(saved);
    if (next.has(card.id)) next.delete(card.id);
    else next.add(card.id);
    try {
      localStorage.setItem(key,JSON.stringify([...next]));
    } catch {
      status.classList.remove('sr-only');
      status.textContent = '当前浏览器无法保存收藏。';
      return;
    }
    saved = next;
    updateButton();
    transitionCards(entries,render,galleryTransition);
    if (card.hidden) savedFilter.focus();
  });
  updateButton();
  title.after(button);
}

savedFilter.addEventListener('click',() => {
  savedFilter.setAttribute('aria-pressed',String(savedFilter.getAttribute('aria-pressed') !== 'true'));
  transitionCards(entries,render,galleryTransition);
});
search.addEventListener('input',() => transitionCards(entries,render,galleryTransition));
for (const link of document.querySelectorAll('.discovery-nav a, .portal a[href="#moonspace-community"]')) {
  link.addEventListener('click',() => {
    if (!document.getElementById(link.hash.slice(1)).hidden) return;
    search.value = '';
    savedFilter.setAttribute('aria-pressed','false');
    render();
  });
}
controls.hidden = false;
render();

// Give compatible browser assistants a read-only way to find or list the same entries.
const discoveryTool = {
  name:'search_intentkit_inspiration',
  description:'Find public design references and MoonSpace community entries by keyword. Omit query to list all available entries and choose relevant ones semantically.',
  inputSchema:{type:'object',properties:{query:{type:'string',maxLength:200}},additionalProperties:false},
  execute(input = {}) {
    const query = input.query ?? '';
    if (typeof query !== 'string' || query.length > 200) return {error:'Use a query of up to 200 characters.'};
    return {items:matchingRecords(query).map(({record}) => record)};
  },
  annotations:{readOnlyHint:true}
};
try {
  const context = document.modelContext ?? navigator.modelContext;
  Promise.resolve(context?.registerTool?.(discoveryTool)).catch(() => {});
} catch {
  // Local browsing and search work without a browser tool provider.
}
