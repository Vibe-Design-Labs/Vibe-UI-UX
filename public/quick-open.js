import {contentFor,searchItems} from './core.js';
import {locale,t} from './i18n.js';

const pages = [
  {key:'navInspiration',href:'./inspiration.html',keywords:'网站 案例 收藏 gallery websites inspiration'},
  {key:'browse',href:'./studio.html',keywords:'设计词库 工作台 studio library catalog'},
  {key:'composerLink',href:'./composer.html',keywords:'组合工作台 对比 composer combine'},
  {key:'interactive',href:'#play',keywords:'互动 动效 演示 时间轴 timeline animation preview'},
  {key:'navCommunity',href:'./community.html',keywords:'社区 案例 community cases'},
  {key:'docs',href:'./docs.html',keywords:'文档 指南 docs guide'}
];

export function setupQuickOpen() {
  const trigger = document.querySelector('#quick-open');
  const dialog = document.querySelector('#quick-dialog');
  const query = document.querySelector('#quick-query');
  const list = document.querySelector('#quick-results');
  const empty = document.querySelector('#quick-empty');
  let previousFocus = null;
  let items = [];
  let results = [];
  let selected = 0;

  function select(index) {
    selected = index;
    for (const [i,option] of [...list.children].entries()) {
      option.setAttribute('aria-selected',String(i === index));
    }
    const option = list.children[index];
    if (option) {
      query.setAttribute('aria-activedescendant',option.id);
      const viewport = list.getBoundingClientRect();
      const row = option.getBoundingClientRect();
      if (row.top < viewport.top) list.scrollTop += row.top - viewport.top;
      else if (row.bottom > viewport.bottom) list.scrollTop += row.bottom - viewport.bottom;
    } else query.removeAttribute('aria-activedescendant');
  }

  function render() {
    const value = query.value.trim().toLowerCase();
    const matches = pages.map(page => ({...page,title:t(page.key),kind:t('quickPage')}))
      .filter(page => (page.title+' '+page.keywords).toLowerCase().includes(value));
    if (value) {
      matches.push(...searchItems(items,value).slice(0,7).map(item => ({
        title:contentFor(item,locale).name,
        href:'./studio.html?item='+encodeURIComponent(item.id),
        kind:t('quickTerm')
      })));
    }
    results = matches;
    list.replaceChildren();
    for (const [index,result] of results.entries()) {
      const option = document.createElement('li');
      const title = document.createElement('span');
      const kind = document.createElement('small');
      option.id = 'quick-result-'+index;
      option.setAttribute('role','option');
      title.textContent = result.title;
      kind.textContent = result.kind;
      option.append(title,kind);
      option.addEventListener('click',() => activate(index));
      list.append(option);
    }
    empty.hidden = results.length > 0;
    list.hidden = results.length === 0;
    list.scrollTop = 0;
    query.setAttribute('aria-expanded',String(results.length > 0));
    select(0);
  }

  function activate(index) {
    const result = results[index];
    if (!result) return;
    dialog.close();
    if (!result.href.startsWith('#')) {
      location.assign(result.href);
      return;
    }
    const target = document.querySelector(result.href);
    // Let the dialog restore focus before moving it into the requested section.
    previousFocus = null;
    target.tabIndex = -1;
    target.focus({preventScroll:true});
    location.hash = result.href;
    target.scrollIntoView({block:'start'});
  }

  function open({focusSearch = true} = {}) {
    if (dialog.open) return;
    previousFocus = document.activeElement;
    query.value = '';
    dialog.showModal();
    render();
    if (focusSearch) query.focus({preventScroll:true});
  }

  const shortcut = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘K' : 'Ctrl+K';
  document.querySelector('#quick-shortcut').textContent = shortcut;
  trigger.hidden = false;
  const touchInterface = matchMedia('(pointer: coarse)');
  trigger.addEventListener('click',event => {
    const nativeApp = document.documentElement.classList.contains('intentkit-ios');
    open({focusSearch:event.detail === 0 || !(nativeApp || touchInterface.matches)});
  });
  document.querySelector('#quick-close').addEventListener('click',() => dialog.close());
  dialog.addEventListener('close',() => {
    query.setAttribute('aria-expanded','false');
    previousFocus?.focus({preventScroll:true});
    previousFocus = null;
  });
  query.addEventListener('input',render);
  query.addEventListener('keydown',event => {
    if (event.isComposing || event.keyCode === 229 || !results.length) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      activate(selected);
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      select((selected + step + results.length) % results.length);
    }
  });
  document.addEventListener('keydown',event => {
    if (event.defaultPrevented || event.isComposing || event.altKey || event.shiftKey ||
        !(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'k') return;
    event.preventDefault();
    if (dialog.open) query.focus({preventScroll:true});
    else open();
  });

  return {setItems(value) {
    items = value;
    if (dialog.open) render();
  }};
}
