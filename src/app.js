import { createEditor } from './editor.js';
const editor = createEditor();
import { normalizeAddress, filterWorkshops, request } from './api.js';

const $ = id => document.getElementById(id);
let base = localStorage.getItem('serverAddress') || 'http://localhost:8000';
let workshops = [];
let connected = false;
$('address').value = base;

const call = (...args) => request(base, ...args);
const money = value => new Intl.NumberFormat('ru-RU').format(value) + ' ₽';
const dateText = value => new Date(value).toLocaleString('ru-RU', {
  day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'
});
function showMessage(text, success = false, id = 'message') {
  const target = $(id);
  target.textContent = text;
  target.hidden = !text;
  target.classList.toggle('success', success);
}
function el(tag, text = '', cls) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
function button(text, fn, cls) {
  const b = el('button', text, cls);
  b.type = 'button';
  b.onclick = () => run(fn);
  return b;
}
async function run(fn, errorTarget = 'message') {
  showMessage('', false, errorTarget);
  try { await fn(); }
  catch (e) { showMessage(e.message, false, errorTarget); }
}
function empty(title, description, action) {
  const block = el('div', '', 'empty');
  block.append(el('h3', title), el('p', description));
  if (action) block.append(action);
  return block;
}
function showTab(tab) {
  if (tab !== 'manage' && editor.id !== null) $('editor').reset();
  const isCatalog = tab === 'catalog';
  $('catalog').hidden = !isCatalog;
  $('organizer').hidden = isCatalog;
  $('manage').hidden = tab !== 'manage';
  $('bookings').hidden = tab !== 'bookings';
  for (const b of document.querySelectorAll('nav button')) {
    const active = b.closest('.navigation') ? b.dataset.tab === (isCatalog ? 'catalog' : 'manage') : b.dataset.tab === tab;
    b.classList.toggle('active', active);
    if (active) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  }
  showMessage('');
  if (tab === 'bookings') return refreshBookings();
}
function openBooking(w) {
  $('booking-form').reset();
  $('booking-form').elements.masterclass_id.value = w.id;
  $('booking-title').textContent = w.title;
  $('booking-details').textContent = dateText(w.date) + ' · ' + money(w.price);
  showMessage('', false, 'booking-error');
  $('modal').showModal();
}
function workshopCard(w) {
  const date = new Date(w.date);
  const expired = date <= new Date();
  const disabled = w.available <= 0 || expired;
  const card = el('article', '', 'card');
  const top = el('div', '', 'card-top');
  const tile = el('div', '', 'date-tile');
  tile.append(el('span', date.getDate(), 'date-day'), el('span', date.toLocaleDateString('ru-RU', { month: 'short' }).replace('.', ''), 'date-month'));
  const heading = el('div', '', 'card-heading');
  heading.append(el('span', w.category, 'tag'), el('h3', w.title), el('p', dateText(w.date), 'when'));
  top.append(tile, heading);
  const footer = el('div', '', 'card-footer');
  const info = el('div');
  info.append(el('strong', money(w.price), 'price'), el('p', expired ? 'Дата прошла' : w.available <= 0 ? 'Нет мест' : 'Свободно мест: ' + w.available + ' из ' + w.capacity, 'availability' + (disabled ? ' closed' : '')));
  const reserve = button(expired ? 'Завершён' : w.available <= 0 ? 'Нет мест' : 'Записаться', () => openBooking(w));
  reserve.disabled = disabled;
  footer.append(info, reserve);
  const cover = el('div', '', 'cover');
  cover.append(picture(currentCover(w)), tile);
  card.append(cover, top, el('p', w.description, 'description'), footer);
  return card;
}
function render() {
  const target = $('cards');
  target.replaceChildren();
  const category = $('category').value;
  const items = filterWorkshops(workshops, $('search').value, $('available').checked)
    .filter(w => !category || w.category === category);
  $('catalog-count').textContent = connected ? 'Найдено: ' + items.length : '';
  if (!connected) target.append(empty('Нет подключения', 'Запустите сервер и проверьте его адрес.', button('Настройки подключения', openSettings)));
  else if (!workshops.length) target.append(empty('Пока нет мастер-классов', 'Организатор может добавить первое мероприятие.', button('Добавить мастер-класс', () => showTab('manage'))));
  else if (!items.length) target.append(empty('Ничего не найдено', 'Измените запрос или сбросьте фильтры.', button('Сбросить фильтры', () => {
    $('search').value = ''; $('category').value = ''; $('available').checked = false; render();
  }, 'secondary')));
  else for (const w of items) target.append(workshopCard(w));
  renderManage();
}
function renderManage() {
  const list = $('manage-list');
  list.replaceChildren();
  $('manage-count').textContent = connected ? String(workshops.length) : '';
  if (!workshops.length) list.append(empty('Список пуст', connected ? 'Создайте мероприятие с помощью формы.' : 'Сначала подключитесь к серверу.'));
  for (const w of workshops) {
    const row = el('div', '', 'item');
    const copy = el('div', '', 'item-copy');
    copy.append(el('strong', w.title), el('p', dateText(w.date)), el('p', money(w.price) + ' · Записано: ' + (w.capacity - w.available) + ' из ' + w.capacity));
    const actions = el('div', '', 'item-actions');
    actions.append(button('Изменить', () => {
      const f = $('editor');
      editor.edit(w.id);
      selectCover(currentCover(w));
      $('save').textContent = 'Сохранить изменения';
      f.querySelector('[type=reset]').textContent = 'Создать новый';
      for (const key of ['title','description','category','price','capacity']) f.elements[key].value = w[key];
      const d = new Date(w.date);
      f.elements.date.value = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0,16);
      $('editor-title').textContent = 'Редактирование';
      f.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      f.elements.title.focus({ preventScroll: true });
    }, 'secondary'), button('Удалить', async () => {
      if (confirm('Удалить мастер-класс и все его записи?')) {
        await call('/masterclasses/' + w.id, 'DELETE');
        if (editor.id === w.id) $('editor').reset();
        await refresh();
        showMessage('Мастер-класс удалён', true);
      }
    }, 'secondary danger'));
    row.append(copy, actions);
    list.append(row);
  }
}
async function refresh() {
  workshops = await call('/masterclasses');
  const select = $('category');
  const selected = select.value;
  select.replaceChildren(new Option('Все категории',''));
  for (const name of [...new Set(workshops.map(w => w.category))].sort((a,b) => a.localeCompare(b,'ru'))) select.add(new Option(name,name));
  if ([...select.options].some(o => o.value === selected)) select.value = selected;
  render();
  if (!$('bookings').hidden) await refreshBookings();
}
async function refreshBookings() {
  const list = $('booking-list');
  list.replaceChildren();
  $('booking-count').textContent = '';
  if (!connected) {
    list.append(empty('Нет подключения', 'Сначала подключитесь к серверу.'));
    return;
  }
  const items = await call('/bookings');
  $('booking-count').textContent = String(items.length);
  if (!items.length) list.append(empty('Заявок пока нет', 'Они появятся после записи участников.'));
  for (const b of items) {
    const row = el('div', '', 'item');
    const copy = el('div', '', 'item-copy');
    copy.append(el('strong', b.name), el('p', b.email), el('p', b.title));
    const actions = el('div', '', 'item-actions');
    actions.append(button('Отменить запись', async () => {
      if (confirm('Отменить запись участника?')) {
        await call('/bookings/' + b.id, 'DELETE');
        await refresh();
        showMessage('Запись отменена', true);
      }
    }, 'secondary danger'));
    row.append(copy, actions);
    list.append(row);
  }
}
function openSettings() {
  $('address').value = base;
  showMessage('', false, 'connection-error');
  $('settings').showModal();
}
async function connect() {
  try {
    const next = normalizeAddress($('address').value);
    await request(next, '/health');
    if (next !== base) $('editor').reset();
    base = next;
    connected = true;
    localStorage.setItem('serverAddress', base);
    await refresh();
    $('status').textContent = 'Сервер подключён';
    $('status-dot').classList.add('online');
    if ($('settings').open) $('settings').close();
    showMessage('');
  } catch (e) {
    connected = false;
    workshops = [];
    $('booking-list').replaceChildren();
    $('status').textContent = 'Нет подключения';
    $('status-dot').classList.remove('online');
    render();
    throw new Error('Не удалось подключиться. Проверьте адрес и запуск сервера.');
  }
}
$('home').onclick = e => { e.preventDefault(); run(() => showTab('catalog')); };
$('settings-open').onclick = openSettings;
$('settings-close').onclick = () => $('settings').close();
$('connection').onsubmit = e => { e.preventDefault(); run(connect, 'connection-error'); };
$('search').oninput = render;
$('category').onchange = render;
$('available').onchange = render;
for (const b of document.querySelectorAll('nav button')) b.onclick = () => run(() => showTab(b.dataset.tab));
$('editor').onreset = () => {
  editor.clear();
  selectCover("0");
  $('editor-title').textContent = 'Новый мастер-класс';
  $('save').textContent = 'Создать мастер-класс';
  $('editor').querySelector('[type=reset]').textContent = 'Очистить';
};
$('editor').onsubmit = e => {
  e.preventDefault();
  run(async () => {
    const f = e.target, d = Object.fromEntries(new FormData(f));
    d.cover = selectedCover;
    d.price = Number(d.price);
    d.capacity = Number(d.capacity);
    d.date = new Date(d.date).toISOString();
    if (!connected) throw Error('Сначала подключитесь к серверу');
    if ($('save').disabled) return;
    $('save').disabled = true;
    $('organizer').inert = true;
    try { await editor.save(call, d); }
    finally { $('save').disabled = false; $('organizer').inert = false; }
    f.reset();
    await refresh();
    showMessage('Мастер-класс сохранён', true);
  });
};
$('booking-form').onsubmit = e => {
  e.preventDefault();
  run(async () => {
    const d = Object.fromEntries(new FormData(e.target));
    d.masterclass_id = Number(d.masterclass_id);
    await call('/bookings','POST',d);
    $('modal').close();
    await refresh();
    showMessage('Вы успешно записались на мастер-класс!', true);
  }, 'booking-error');
};
$('close').onclick = () => $('modal').close();
function currentCover(w) {
  if (w.cover != null) return w.cover;
  const theme = w.title + ' ' + w.category;
  return /цвет|флор|букет|растен/iu.test(theme) ? 3 :
    /кулин|паст[ауы]|еда|готов|выпеч|кухн|десерт/iu.test(theme) ? 2 :
    /рисов|живоп|картин|холст|акрил|арт|акварел/iu.test(theme) ? 1 :
    /лепк|гончар|керам|глин/iu.test(theme) ? 0 : w.id % 4;
}

function picture(value) {
  if (String(value).startsWith('data:image/jpeg;base64,')) {
    const img = el('img', '', 'photo');
    img.src = value;
    img.alt = '';
    return img;
  }
  return el('div', '', 'photo pic' + value);
}

let selectedCover = '0', generation = 0;
function selectCover(value) {
  generation++;
  selectedCover = String(value);
  $('preview').replaceChildren(picture(value));
  $('file').value = '';
  $('file-info').textContent = selectedCover.startsWith('data:') ? 'Выбрано своё фото' : 'JPG, PNG или WebP до 8 МБ';
  $('file-info').classList.remove('form-error');
  $('save').disabled = false;
  [...$('choices').children].forEach((item, i) => item.setAttribute('aria-pressed', String(i) === selectedCover));
}
['Керамика','Живопись','Кулинария','Флористика'].forEach((label,i) => {
  const item = button('', () => selectCover(i));
  item.title = label;
  item.setAttribute('aria-label',label);
  item.append(picture(i));
  $('choices').append(item);
});
selectCover(0);
$('upload').onclick = () => $('file').click();
$('file').onchange = async () => {
  const file = $('file').files[0];
  if (!file) return;
  const ticket = ++generation;
  $('save').disabled = true;
  $('file-info').textContent = 'Подготовка фотографии…';
  let bitmap;
  try {
    if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 8*1024*1024)
      throw Error();
    bitmap = await createImageBitmap(file);
    if (ticket !== generation) return;
    const canvas = document.createElement('canvas');
    const scale = Math.min(1, 1200/bitmap.width, 900/bitmap.height);
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
    let data = canvas.toDataURL('image/jpeg',0.84);
    if (data.length > 1000000) data = canvas.toDataURL('image/jpeg',0.55);
    if (data.length > 1000000 || !data.startsWith('data:image/jpeg;')) throw Error();
    selectCover(data);
  } catch {
    if (ticket !== generation) return;
    $('file').value = '';
    $('file-info').textContent = 'Фото не загружено. Выберите JPG, PNG или WebP до 8 МБ. Предыдущая обложка сохранена.';
    $('file-info').classList.add('form-error');
    $('save').disabled = false;
  } finally { bitmap?.close(); }
};

let slide = 0;
function changeSlide(step) {
  slide = (slide + step + 4) % 4;
  const picture = document.querySelector('.hero-picture');
  picture.className = 'hero-picture pic' + slide;
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
    picture.animate([{opacity: .4}, {opacity: 1}], {duration: 420});
}
$('prev').onclick = () => changeSlide(-1);
$('next').onclick = () => changeSlide(1);
run(connect);
