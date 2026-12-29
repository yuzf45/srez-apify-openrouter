import { analyze } from './api.mjs';
const el = id => document.getElementById(id);
const dialog = el('dialog');
let keys, pending;
function configure(start) {
  pending = start;
  el('apply').textContent = start ? 'Начать анализ' : 'Применить';
  el('apify').value = keys?.apify || '';
  el('router').value = keys?.router || '';
  dialog.showModal();
}
el('settings').onclick = () => configure(false);
document.querySelector('.close').onclick = () => dialog.close();
el('clear').onclick = () => {
  keys = null;
  el('keys').reset();
  el('keyLabel').textContent = 'Ключи API';
  dialog.close();
};
el('keys').onsubmit = event => {
  event.preventDefault();
  const apify = el('apify').value.trim(), router = el('router').value.trim();
  if (!apify || !router) return;
  keys = {apify,router};
  el('keys').reset();
  el('keyLabel').textContent = 'Ключи введены';
  dialog.close();
  if (pending) el('analyze').requestSubmit();
};

function display(data) {
  for (const id of ['heading','answer','source','extract']) el(id).textContent = data[id];
  el('status').textContent = '';
  el('copy').textContent = 'Скопировать разбор';
  el('result').hidden = false;
  document.querySelector('details').open = false;
  el('result').scrollIntoView({behavior:'smooth',block:'nearest'});
}
el('analyze').onsubmit = async event => {
  event.preventDefault();
  if (!keys) return configure(true);
  el('result').hidden = true;
  const controls = document.querySelectorAll('#analyze input, #analyze button, #settings');
  controls.forEach(c=>c.disabled=true);
  try {
    display(await analyze(el('url').value,document.querySelector(':checked').value,keys,
      message => el('status').textContent=message));
  } catch (error) {
    el('status').textContent = error.message;
  } finally {
    controls.forEach(c=>c.disabled=false);
  }
};
el('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(el('answer').textContent);
    el('copy').textContent = 'Скопировано ✓';
  } catch {
    el('copy').textContent = 'Выделите и скопируйте текст вручную';
  }
};
el('example').onclick = () => display({
  source:'ДЕМО · ПРИМЕР БЕЗ ЗАПРОСОВ К API',
  heading:'Как библиотека вернула читателей',
  answer:'Библиотека стала закрываться в девять вечера, чтобы читатели успевали зайти после работы. За месяц посещаемость выросла на 20%. Пока рано связывать рост только с графиком. В тот же месяц открылся книжный клуб.',
  extract:'В апреле районная библиотека продлила работу до 21 часа по просьбе работающих читателей. За март мы зарегистрировали 1000 посещений, за апрель уже 1200. В начале апреля также открылся книжный клуб. Данных о том, сколько гостей пришло именно на встречи клуба, пока нет.'
});
