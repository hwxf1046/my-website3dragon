(() => {
  'use strict';
  const find = selector => document.querySelector(selector);
  const list = find('#hospital-list');
  const panel = find('#finder');
  const term = find('#hospital-name'), region = find('#country'), city = find('#city');
  const status = find('#matches'), more = find('#more-pages'), current = find('#current-page');
  const prev = find('#previous'), next = find('#next'), clear = find('#reset-search');
  const shortcuts = [...document.querySelectorAll('[data-jump]')];
  const locale = document.documentElement.lang;
  const fold = text => text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').normalize('NFC')
    .toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
  const cities = [...city.options].slice(1);
  const regions = new Map([...region.options].map(o => [o.value, o.textContent+' '+(o.dataset.alt || '')]));
  const places = new Map(cities.map(o => [o.value, {
    region: o.dataset.region, local: (o.dataset.alt || '').match(/[\u4E00-\u9FFF]+/)?.[0], keys: [o.textContent,o.dataset.alt,regions.get(o.dataset.region)].join(' ')
  }]));
  const records = Array.from(list.children, row => {
    const id = row.dataset.location, place = places.get(id);
    const keys = [row.querySelector('strong').textContent, row.querySelector('small')?.textContent, row.dataset.alt, place.keys];
    return {row, id, region: place.region, local: place.local, keys:keys.filter(Boolean).map(fold).join(' ')};
  });
  let filtered = records, page = 1;
  const limit = 20;
  function showPage(number, move = false) {
    const pages = Math.ceil(filtered.length / limit);
    page = Math.max(1, Math.min(number, pages));
    const start = (page-1)*limit;
    list.replaceChildren(...filtered.slice(start,start+limit).map(item => item.row));
    prev.disabled = page <= 1;
    next.disabled = page >= pages;
    if (current.length !== pages) {
      current.replaceChildren(...Array.from({length: pages}, (_, i) => new Option((i+1)+' / '+pages, i+1)));
    }
    current.value = page;
    more.hidden = pages <= 1;
    if (move) {
      status.focus({preventScroll:true});
      status.scrollIntoView({block:'start',behavior:'instant'});
    }
  }
  function search() {
    const tokens = term.value.split(/\s+/u).map(fold).filter(Boolean);
    filtered = records.filter(item => (!region.value || item.region === region.value)
      && (!city.value || item.id === city.value) && tokens.every(t => item.keys.includes(t)
        || (item.local && t.startsWith(item.local) && t.length > item.local.length+1 && t.slice(item.local.length) !== '医院' && item.keys.includes(t.slice(item.local.length)))));
    status.textContent = filtered.length ? status.dataset.template.replace('{n}', filtered.length.toLocaleString(locale)) : status.dataset.empty;
    clear.hidden = !(term.value || region.value || city.value);
    for (const b of shortcuts) b.setAttribute('aria-pressed', String(b.dataset.jump === city.value));
    showPage(1);
  }
  function refreshCities(id = '') {
    city.replaceChildren(city.options[0], ...cities.filter(o => !region.value || o.dataset.region === region.value));
    city.value = id;
    if (city.selectedIndex === -1) city.selectedIndex = 0;
    search();
  }
  term.addEventListener('input', search);
  region.onchange = () => refreshCities();
  city.onchange = search;
  shortcuts.forEach(b => b.onclick = () => {
    const id = city.value === b.dataset.jump ? '' : b.dataset.jump;
    region.value = id ? places.get(id).region : '';
    term.value = '';
    refreshCities(id);
  });
  clear.onclick = () => {term.value = region.value = ''; refreshCities(); term.focus()};
  prev.onclick = () => showPage(page-1,true);
  next.onclick = () => showPage(page+1,true);
  current.onchange = () => showPage(Number(current.value),true);
  const direction = find('dialog select'), message = find('dialog textarea[name="message"]');
  const title = find('#contact-title'), original = [title.textContent,message.placeholder,message.parentNode.firstChild.nodeValue];
  function labelForm(){
    const updating = direction.selectedIndex === 3;
    title.textContent = updating ? direction.selectedOptions[0].text : original[0];
    message.placeholder = updating ? message.dataset.prompt : original[1];
    message.parentNode.firstChild.nodeValue = updating ? message.dataset.prompt : original[2];
  }
  direction.addEventListener('change',labelForm);
  document.querySelectorAll('[data-contact]').forEach(b => b.addEventListener('click',labelForm));
  refreshCities(city.value);
  panel.hidden = false;
  document.querySelectorAll('[data-contact]').forEach(b => b.hidden = false);
})();
