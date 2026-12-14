'use strict';
const $ = selector => document.querySelector(selector);
const board = JSON.parse($('#manifest').textContent);
const dual = !!board.bottom;
const photoOnly = dual && !board.bottom.components.length;
const faces = dual ? [board, board.bottom] : [board];
const parts = faces.flatMap(face => face.components);
const sideOf = i => i < board.components.length ? 0 : 1;
const sideNames = ['Top','Bottom'], remembered = [0,board.components.length];
const title = p => p.designator ? p.designator+' · '+p.name : p.name;
const stage = $('#stage'), plane = $('#plane'), search = $('input');
const label = n => String(n+1).padStart(2,'0');
const clamp = (v,min,max) => Math.min(max,Math.max(min,v));
const find = id => parts.findIndex(p => p.id === id);
const fragment = () => find(location.hash.slice(1));
const indices = parts.map((_,i) => i);
let visible = indices, current = Math.max(0,fragment()), markers = true;
let zoom = 1, dx = 0, dy = 0, drag, lastHash = location.hash;
let side, image, frame;
const groups = [];
$('#app').classList.toggle('dual',dual);
if (dual) {
  $('#sides').hidden = $('#revision').hidden = false;
  $('#revision').textContent = board.revision;
  for (const [s,button] of [$('#top'),$('#bottom')].entries()) {
    button.onclick = () => {
      if (s && photoOnly) return showUnderside();
      const match = visible.find(i => sideOf(i) === s);
      select(visible.includes(remembered[s]) ? remembered[s] : (match ?? remembered[s]));
    };
  }
}
if (parts.some(p => p.designator)) {
  $('#app').classList.add('technical');
  search.placeholder = 'Part or designator';
}
$('#print').onclick = () => window.print();
$('#total').textContent = '/ ' + parts.length;
$('#count').textContent = parts.length;
$('#app').hidden = false;
for (const icon of document.querySelectorAll('#app svg')) icon.setAttribute('aria-hidden','true');

function showSide(s) {
  if (side === s) return;
  side = s;
  zoom = 1;
  image = faces[s].image;
  frame = image.frame ?? {x:0,y:0,width:image.width,height:image.height};
  stage.classList.toggle('toolbar',dual || !!image.frame);
  $('#board').src = $('#detail img').src = $(s ? '#guide-bottom-photo' : '#guide-photo').getAttribute('href');
  $('#board').alt = image.alt;
  $('#frame').style.overflow = image.frame ? 'hidden' : 'visible';
  Object.assign($('#board').style,{
    width:100*image.width/frame.width+'%',height:100*image.height/frame.height+'%',
    left:-100*frame.x/frame.width+'%',top:-100*frame.y/frame.height+'%'
  });
  $('#top').setAttribute('aria-pressed',s === 0);
  $('#bottom').setAttribute('aria-pressed',s === 1);
  if (dual && groups[s]) $('#index').prepend(groups[s]);
  $('#app').classList.toggle('photo-only',!faces[s].components.length);
  indices.forEach(i => {
    if (sideOf(i) !== s) return;
    pins[i].style.left = 100*(parts[i].x-frame.x)/frame.width+'%';
    pins[i].style.top = 100*(parts[i].y-frame.y)/frame.height+'%';
  });
  updatePins();
}

function updatePins() {
  indices.forEach(i => {pins[i].hidden = !markers || rows[i].hidden || sideOf(i) !== side;});
}

// A bare underside still has a useful photograph, but no synthetic component.
function showUnderside(updateHash = true) {
  search.value = '';
  filter();
  showSide(1);
  current = -1;
  for (const btn of [...pins,...rows]) btn.removeAttribute('aria-current');
  $('#part').textContent = 'Bottom view';
  $('#status').textContent = $('#description').textContent = image.alt;
  $('#links').replaceChildren();
  link('Return to top','#'+parts[remembered[0]].id,false);
  $('aside').scrollTop = 0;
  renderView(true);
  if (updateHash) location.hash = lastHash = '#view/bottom';
}

function control(i, pin) {
  const part = parts[i];
  const btn = document.createElement('button');
  btn.className = pin ? 'pin' : 'row';
  btn.setAttribute('aria-label',label(i) + ' ' + title(part));
  if (pin) {
    btn.title = title(part);
    btn.textContent = label(i);
    plane.append(btn);
  } else {
    const s = sideOf(i);
    if (dual && !groups[s]) {
      groups[s] = document.createElement('div');
      const heading = document.createElement('h3');
      heading.textContent = sideNames[s]+' side';
      groups[s].append(heading);
      $('#index').append(groups[s]);
    }
    const number = document.createElement('span');
    number.textContent = label(i);
    btn.append(number,part.name);
    if (part.designator) {
      const ref = document.createElement('small');
      ref.textContent = part.designator;
      btn.append(ref);
    }
    (groups[s] ?? $('#index')).append(btn);
  }
  btn.onclick = () => select(i);
  btn.onkeydown = e => {
    const step = {ArrowLeft:-1,ArrowRight:1,ArrowUp:-1,ArrowDown:1}[e.key];
    if (!step) return;
    e.preventDefault();
    advance(step);
    (pin ? pins : rows)[current].focus({preventScroll:true});
  };
  return btn;
}
const pins = indices.map(i => control(i,true)), rows = indices.map(i => control(i,false));

function renderView(center) {
  const w = stage.clientWidth, h = stage.clientHeight;
  if (!w || !h) return;
  const bar = stage.classList.contains('toolbar');
  const scale = zoom * Math.min((w-18)/frame.width,(h-(bar ? 113 : 16))/frame.height);
  const bw = frame.width*scale, bh = frame.height*scale;
  const marginX = Math.max(0,(bw-w)/2+24), marginY = Math.max(0,(bh-h)/2+24);
  if (center && current === -1) {
    dx = dy = 0;
  } else if (center) {
    dx = bw/2 - (parts[current].x-frame.x)*scale;
    dy = bh/2 - (parts[current].y-frame.y)*scale;
  }
  dx = zoom === 1 ? 0 : clamp(dx,-marginX,marginX);
  dy = zoom === 1 ? 0 : clamp(dy,-marginY,marginY);
  const x = (w-bw)/2 + dx, y = (h-bh)/2 + dy;
  plane.style.width = bw+'px';
  plane.style.height = bh+'px';
  plane.style.transform = 'translate('+x+'px,'+y+'px)';
  const diameter = bar ? clamp(Math.min(bw,bh)*.053,22,35) : clamp(Math.min(w,h)*.054,26,39);
  plane.style.setProperty('--diameter',diameter+'px');
  $('#minus').disabled = zoom === 1;
  $('#plus').disabled = zoom >= 4;
  stage.classList.toggle('moving',zoom > 1);
  // Do not leave keyboard focus in an off-canvas button when panned.
  parts.forEach((p,i) => {
    const a = x+(p.x-frame.x)*scale, b = y+(p.y-frame.y)*scale;
    pins[i].tabIndex = a<0 || a>w || b<0 || b>h ? -1 : 0;
  });
}

function changeZoom(factor) {
  zoom = clamp(zoom * factor,1,4);
  renderView(true);
}
$('#plus').onclick = () => changeZoom(Math.SQRT2);
$('#minus').onclick = () => changeZoom(1/Math.SQRT2);
$('#fit').onclick = () => changeZoom(0);
new ResizeObserver(() => renderView(true)).observe(stage);
stage.onpointerdown = e => {
  if (zoom === 1 || e.target.closest('button') || e.button || !e.isPrimary) return;
  drag = {x:e.clientX-dx, y:e.clientY-dy, id:e.pointerId};
  stage.setPointerCapture(e.pointerId);
  stage.classList.add('dragging');
};
stage.onpointermove = e => {
  if (drag?.id !== e.pointerId) return;
  dx = e.clientX-drag.x;
  dy = e.clientY-drag.y;
  renderView(false);
};
stage.onlostpointercapture = () => {
  drag = null;
  stage.classList.remove('dragging');
};

function link(label,href,external,container = $('#links')) {
  const anchor = document.createElement('a');
  const mark = document.createElement('span');
  mark.setAttribute('aria-hidden','true');
  mark.textContent = external ? '↗' : '→';
  anchor.append(label,mark);
  anchor.href = href;
  if (external) {
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
  } else {
    anchor.onclick = event => {
      event.preventDefault();
      if ($('#quick').open) $('#quick').close();
      select(find(href.slice(1)));
      if (innerWidth <= 980) stage.scrollIntoView({block:'start'});
    };
  }
  container.append(anchor);
}

if (board.start) {
  const dialog = $('#quick');
  $('#start').hidden = false;
  $('#start').onclick = () => dialog.showModal();
  $('#close').onclick = () => dialog.close();
  $('#quick-title').textContent = board.name+' setup';
  for (const step of board.start) {
    const row = document.createElement('li');
    const heading = document.createElement('h3');
    const copy = document.createElement('p');
    const actions = document.createElement('div');
    heading.textContent = step.title;
    copy.textContent = step.description;
    row.append(heading,copy,actions);
    for (const item of step.links ?? []) link(item.label,item.url,true,actions);
    if (step.component) {
      const p = parts[find(step.component)];
      link('Locate '+(p.designator ?? p.name),'#'+p.id,false,actions);
    }
    $('#quick ol').append(row);
  }
}

function revealRow(i, switched = false) {
  const list = dual ? $('#index') : $('nav');
  const nav = list.getBoundingClientRect();
  if (dual && switched) list.scrollTop = 0;
  const row = rows[i].getBoundingClientRect();
  if (row.bottom > nav.bottom) list.scrollTop += row.bottom-nav.bottom+4;
  if (row.top < nav.top) list.scrollTop -= nav.top-row.top+4;
}

function select(i, updateHash = true) {
  if (!visible.includes(i)) {
    search.value = '';
    filter();
  }
  current = i;
  const switched = side !== sideOf(i);
  showSide(sideOf(i));
  remembered[side] = i;
  const p = parts[i];
  indices.forEach(n => {
    for (const button of [pins[n],rows[n]]) {
      if (n === i) button.setAttribute('aria-current','true');
      else button.removeAttribute('aria-current');
    }
  });
  $('#number').textContent = label(i);
  $('#part').textContent = p.name;
  $('#ref').hidden = !p.designator;
  $('#ref').textContent = p.designator ?? '';
  $('#category').textContent = p.spec ?? p.category;
  $('#device').hidden = !p.partNumber;
  $('#device').textContent = p.partNumber ?? '';
  $('#description').textContent = p.description;
  $('#check').hidden = !p.command;
  $('#check code').textContent = p.command ?? '';
  $('#links').replaceChildren();
  for (const item of p.links ?? []) link(item.label,item.url,true);
  if (p.related) {
    const other = find(p.related), target = parts[other];
    const action = sideOf(other) === side ? 'See ' : 'Flip to ';
    link(action+title(target),'#'+p.related,false);
  }
  // A real, unmarked crop of exactly the same photograph.
  const w = p.detailWidth, h = w/1.32;
  const x = clamp((p.detailX ?? p.x)-w/2,0,image.width-w);
  const y = clamp((p.detailY ?? p.y)-h/2,0,Math.max(0,image.height-h));
  const detail = $('#detail img');
  detail.alt = 'Detail of '+p.name;
  detail.style.width = 100*image.width/w + '%';
  detail.style.left = (-100*x/w)+'%';
  detail.style.top = (-100*y/h)+'%';
  $('#status').textContent = [dual && sideNames[side]+' side', title(p), p.spec,
    (i+1)+' of '+parts.length,p.description].filter(Boolean).join('. ');
  renderView(true);
  $('aside').scrollTop = 0;
  revealRow(i,switched);
  if (updateHash && fragment() !== i) {
    lastHash = '#'+p.id;
    location.hash = lastHash;
  }
  if (updateHash && innerWidth <= 980 && stage.getBoundingClientRect().top < -48)
    stage.scrollIntoView({block:'start'});
}

function advance(step) {
  if (!visible.length) return;
  const i = visible.indexOf(current);
  select(visible[(i+step+visible.length)%visible.length]);
}
$('#prev').onclick = () => advance(-1);
$('#next').onclick = () => advance(1);

const designators = parts.map(p => (p.designator ?? '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean));
const exactRefs = new Set(designators.flat());
const normalize = value => value.toLowerCase().replace(/(\d)\s+(?=[kmg]i?b(?:it)?\b)/g,'$1');
function filter() {
  const words = normalize(search.value.trim()).split(/\s+/);
  visible = indices.filter(i => {
    const p = parts[i];
    const haystack = normalize([label(i),p.id,p.name,p.category,p.keywords,p.designator,p.spec,
      p.partNumber,dual ? sideNames[sideOf(i)] : ''].join(' '));
    return words.every(word => {
      if (exactRefs.has(word)) return designators[i].includes(word);
      // Match the whole capacity so 2 GB doesn't also select 32 GB eMMC.
      if (/^\d+[kmg]i?b(it)?$/.test(word)) return haystack.split(/\W+/).includes(word);
      return haystack.includes(word);
    });
  });
  indices.forEach(i => {rows[i].hidden = !visible.includes(i);});
  groups.forEach((group,s) => {group.hidden = !visible.some(i => sideOf(i) === s);});
  updatePins();
  $('#count').textContent = visible.length;
  $('#empty').hidden = visible.length > 0;
  $('#prev').disabled = $('#next').disabled = visible.length <= 1;
  $('#status').textContent = visible.length+' matching components';
}
search.oninput = () => {
  filter();
  if (visible.length && !visible.includes(current)) select(visible[0],false);
  else if (dual && visible.length) revealRow(current,true);
};
function reset() {
  search.value = '';
  filter();
  if (dual && current >= 0) revealRow(current,true);
  search.focus();
}
search.onkeydown = e => {
  if (e.key === 'Escape') reset();
  if (e.key === 'Enter' && visible.length) {
    select(visible.includes(current) ? current : visible[0]);
    rows[current].focus({preventScroll:true});
  }
};
$('#clear').onclick = reset;
$('#toggle').onclick = () => {
  markers = !markers;
  $('#toggle').setAttribute('aria-pressed',markers);
  $('#toggle span').textContent = markers ? 'Hide markers' : 'Show markers';
  $('#toggle').setAttribute('aria-label',$('#toggle span').textContent);
  filter();
};
$('#toggle').setAttribute('aria-label','Hide markers');
window.onhashchange = () => {
  // Hash events are queued. Don't undo a newer search with a click's old selection.
  if (location.hash === lastHash) return;
  lastHash = location.hash;
  if (photoOnly && lastHash === '#view/bottom') return showUnderside(false);
  const i = Math.max(0,fragment());
  if (i !== current) select(i,false);
};
filter();
if (photoOnly && lastHash === '#view/bottom') showUnderside(false);
else select(current,false);
