'use strict';
const $ = selector => document.querySelector(selector);
const {image, components: parts} = JSON.parse($('#manifest').textContent);
const stage = $('#stage'), plane = $('#plane'), search = $('input');
const photo = $('#guide-photo').getAttribute('href');
const label = n => String(n+1).padStart(2,'0');
const clamp = (v,min,max) => Math.min(max,Math.max(min,v));
const find = id => parts.findIndex(p => p.id === id);
const fragment = () => find(location.hash.slice(1));
const indices = parts.map((_,i) => i);
let visible = indices, current = Math.max(0,fragment()), markers = true;
let zoom = 1, dx = 0, dy = 0, drag, lastHash = location.hash;
$('#board').src = $('#detail img').src = photo;
$('#board').alt = image.alt;
$('#print').onclick = () => window.print();
$('#total').textContent = '/ ' + parts.length;
$('#count').textContent = parts.length;
$('#app').hidden = false;
for (const icon of document.querySelectorAll('#app svg')) icon.setAttribute('aria-hidden','true');

function control(i, pin) {
  const part = parts[i];
  const btn = document.createElement('button');
  btn.className = pin ? 'pin' : 'row';
  btn.setAttribute('aria-label',label(i) + ' ' + part.name);
  if (pin) {
    btn.title = part.name;
    btn.textContent = label(i);
    btn.style.left = 100*part.x/image.width + '%';
    btn.style.top = 100*part.y/image.height + '%';
    plane.append(btn);
  } else {
    const number = document.createElement('span');
    number.textContent = label(i);
    btn.append(number,part.name);
    $('#index').append(btn);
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
  const scale = zoom * Math.min((w-18)/image.width,(h-16)/image.height);
  const bw = image.width*scale, bh = image.height*scale;
  const marginX = Math.max(0,(bw-w)/2+24), marginY = Math.max(0,(bh-h)/2+24);
  if (center) {
    dx = bw/2 - parts[current].x*scale;
    dy = bh/2 - parts[current].y*scale;
  }
  dx = zoom === 1 ? 0 : clamp(dx,-marginX,marginX);
  dy = zoom === 1 ? 0 : clamp(dy,-marginY,marginY);
  const x = (w-bw)/2 + dx, y = (h-bh)/2 + dy;
  plane.style.width = bw+'px';
  plane.style.height = bh+'px';
  plane.style.transform = 'translate('+x+'px,'+y+'px)';
  plane.style.setProperty('--diameter',clamp(Math.min(w,h)*.054,26,39)+'px');
  $('#minus').disabled = zoom === 1;
  $('#plus').disabled = zoom >= 4;
  stage.classList.toggle('moving',zoom > 1);
  // Do not leave keyboard focus in an off-canvas button when panned.
  parts.forEach((p,i) => {
    const a = x+p.x*scale, b = y+p.y*scale;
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

function link(label,href,external) {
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
      select(find(href.slice(1)));
    };
  }
  $('#links').append(anchor);
}

function select(i, updateHash = true) {
  if (!visible.includes(i)) {
    search.value = '';
    filter();
  }
  current = i;
  const p = parts[i];
  indices.forEach(n => {
    for (const button of [pins[n],rows[n]]) {
      if (n === i) button.setAttribute('aria-current','true');
      else button.removeAttribute('aria-current');
    }
  });
  $('#number').textContent = label(i);
  $('#part').textContent = p.name;
  $('#category').textContent = p.category;
  $('#description').textContent = p.description;
  $('#links').replaceChildren();
  for (const item of p.links ?? []) link(item.label,item.url,true);
  if (p.related) link('See '+parts[find(p.related)].name,'#'+p.related,false);
  // A real, unmarked crop of exactly the same photograph.
  const w = p.detailWidth, h = w/1.32;
  const x = clamp((p.detailX ?? p.x)-w/2,0,image.width-w);
  const y = clamp((p.detailY ?? p.y)-h/2,0,Math.max(0,image.height-h));
  const detail = $('#detail img');
  detail.alt = 'Detail of '+p.name;
  detail.style.width = 100*image.width/w + '%';
  detail.style.left = (-100*x/w)+'%';
  detail.style.top = (-100*y/h)+'%';
  $('#status').textContent = p.name + ', ' + (i+1) + ' of ' + parts.length + '. ' + p.description;
  renderView(true);
  const list = $('nav'), row = rows[i].getBoundingClientRect(), nav = list.getBoundingClientRect();
  if (row.bottom > nav.bottom) list.scrollTop += row.bottom-nav.bottom+4;
  if (row.top < nav.top) list.scrollTop -= nav.top-row.top+4;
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

function filter() {
  const words = search.value.trim().toLowerCase().split(/\s+/);
  visible = indices.filter(i => {
    const p = parts[i];
    const haystack = [label(i),p.id,p.name,p.category,p.keywords].join(' ').toLowerCase();
    return words.every(word => haystack.includes(word));
  });
  indices.forEach(i => {
    rows[i].hidden = !visible.includes(i);
    pins[i].hidden = !markers || rows[i].hidden;
  });
  $('#count').textContent = visible.length;
  $('#empty').hidden = visible.length > 0;
  $('#prev').disabled = $('#next').disabled = visible.length <= 1;
  $('#status').textContent = visible.length+' matching components';
}
search.oninput = () => {
  filter();
  if (visible.length && !visible.includes(current)) select(visible[0],false);
};
function reset() {
  search.value = '';
  filter();
  search.focus();
}
search.onkeydown = e => {
  if (e.key === 'Escape') reset();
  if (e.key === 'Enter' && visible.length) {
    select(visible[0]);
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
  const i = fragment();
  if (i !== current) select(Math.max(0,i),false);
};
filter();
select(current,false);
