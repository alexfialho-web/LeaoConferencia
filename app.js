'use strict';

const $ = id => document.getElementById(id);
const key = 'leao-conf-v1';
const empty = () => ({schema: 2, prices: {}, notes: {}, extra: {}, counts: {}, history: [], closed: false});
const valid = value => /^(?:\d{8}|\d{12,14})$/.test(value);
const number = value => Number(String(value).trim().replace(',', '.'));
const format = value => value.toLocaleString('pt-BR', {maximumFractionDigits: 4});
const money = value => value == null ? 'Preço não cadastrado' :
  value.toLocaleString('pt-BR', {style: 'currency', currency: 'BRL'});
const priceFor = product => state.prices[product.ean || (valid(product.code) ? product.code : '')];
const round = value => Number(value.toFixed(8));
const record = value => value && typeof value === 'object' && !Array.isArray(value);
const quantity = value => typeof value === 'number' && Number.isFinite(value) && value >= 0;
const text = value => typeof value === 'string';
const identifier = value => text(value) && /^(?:EXTRA\|\d{8,14}|\d{8,14}\|.+|SEM\|\d{44}\|(?:\d+|null))$/.test(value);
const timestamp = value => text(value) && Number.isFinite(Date.parse(value));

function readState(data) {
  if (!record(data) || (data.schema != null && data.schema !== 2) ||
      !['prices', 'notes', 'extra', 'counts'].every(field => record(data[field])) ||
      typeof data.closed !== 'boolean') throw Error('Formato de backup incompatível.');
  const validPrices = Object.entries(data.prices).every(([ean, price]) => valid(ean) && quantity(price));
  const validNotes = Object.entries(data.notes).every(([id, note]) =>
    /^\d{44}$/.test(id) && record(note) && text(note.number) &&
    (note.xml == null || text(note.xml)) && Array.isArray(note.items) && note.items.every(item =>
      record(item) && (item.ean === '' || valid(item.ean)) && text(item.desc) && text(item.unit) && (item.cProd == null || text(item.cProd)) &&
      (item.notePrice == null || quantity(item.notePrice)) && quantity(item.qty) && item.qty > 0 && (item.line === null || /^\d+$/.test(item.line))));
  const validExtra = Object.entries(data.extra).every(([id, item]) =>
    record(item) && valid(item.ean) && id === 'EXTRA|' + item.ean && item.id === id &&
    text(item.desc) && text(item.unit) && item.expected === 0 && Array.isArray(item.refs) && item.refs.every(text));
  const validCounts = Object.entries(data.counts).every(([id, count]) => identifier(id) && quantity(count));
  const history = data.schema === 2 ? data.history : [];
  const validHistory = Array.isArray(history) && history.every(entry =>
    record(entry) && identifier(entry.id) && timestamp(entry.at) && quantity(entry.qty) && entry.qty > 0 &&
    (entry.ean === '' || valid(entry.ean)) && text(entry.desc) &&
    (entry.pv == null || quantity(entry.pv)) && (entry.undoneAt == null || timestamp(entry.undoneAt)) &&
    (entry.corrections == null || Array.isArray(entry.corrections) &&
      entry.corrections.every(change => record(change) && timestamp(change.at) && quantity(change.previous) && change.previous > 0)));
  if (!validPrices || !validNotes || !validExtra || !validCounts || !validHistory) {
    throw Error('Os dados do lote são inválidos.');
  }
  return {...data, schema: 2, history};
}

let raw = null;
let state = empty();
let readable = true;
let current = null;
try {
  raw = localStorage.getItem(key);
  if (raw != null) state = readState(JSON.parse(raw));
} catch {
  readable = false;
  message('Falha ao recuperar o lote. Exporte os dados locais antes de restaurar um backup.');
}

function message(value) {
  $('msg').textContent = value;
}

function save(next, restoring = false) {
  try {
    if (!readable && !restoring) throw Error('Restaure um backup válido antes de continuar.');
    if (localStorage.getItem(key) !== raw) throw Error('O lote mudou em outra janela. Reabra o aplicativo.');
    const serialized = JSON.stringify(next);
    localStorage.setItem(key, serialized);
    raw = serialized;
    readable = true;
    state = next;
    return true;
  } catch (error) {
    alert(error.name === 'QuotaExceededError' ?
      'Sem espaço para salvar. Exporte o backup do lote antes de liberar espaço.' : 'Não foi possível salvar. ' + error.message);
    return false;
  }
}

const productsByNote = new WeakMap();

function storedProduct(note, line) {
  if (!note.xml) return undefined;
  if (!productsByNote.has(note)) {
    const xml = new DOMParser().parseFromString(note.xml, 'application/xml');
    const products = new Map();
    for (const detail of xml.getElementsByTagNameNS('*', 'det')) {
      const product = detail.getElementsByTagNameNS('*', 'prod')[0];
      if (product) products.set(detail.getAttribute('nItem'), product);
    }
    productsByNote.set(note, products);
  }
  return productsByNote.get(note).get(line);
}

function noteUnitPrice(product, qty) {
  if (!product) return null;
  const unit = tag(product, 'vUnCom');
  if (unit && quantity(Number(unit))) return Number(unit);
  const total = tag(product, 'vProd');
  return total && quantity(Number(total)) ? Number(total) / qty : null;
}

function itemId(key, item) {
  return item.ean ? item.ean + '|' + item.unit : 'SEM|' + key + '|' + item.line;
}

function items() {
  const products = new Map();
  for (const [key, note] of Object.entries(state.notes)) {
    for (const p of note.items) {
      const id = itemId(key, p);
      const original = p.notePrice === undefined || (!p.ean && p.cProd == null) ? storedProduct(note, p.line) : undefined;
      if (!products.has(id)) {
        const code = p.ean ? '' : (p.cProd ?? (original ? tag(original, 'cProd') : ''));
        products.set(id, {id, ean: p.ean, code, desc: p.desc, unit: p.unit, expected: 0, refs: [], noteValue: 0, pricedQty: 0});
      }
      const item = products.get(id);
      item.expected = round(item.expected + p.qty);
      item.refs.push(note.number);
      const unitPrice = p.notePrice === undefined ? noteUnitPrice(original, p.qty) : p.notePrice;
      if (quantity(unitPrice)) {
        item.noteValue += unitPrice * p.qty;
        item.pricedQty += p.qty;
      }
    }
  }
  for (const [id, p] of Object.entries(state.extra)) products.set(id, p);
  return [...products.values()];
}

function totals(products) {
  const accumulated = new Map(Object.entries(state.counts));
  for (const entry of state.history) {
    if (!entry.undoneAt) accumulated.set(entry.id, round((accumulated.get(entry.id) ?? 0) + entry.qty));
  }
  return products.map(p => {
    const located = accumulated.get(p.id) ?? 0;
    return {...p, located, balance: round(p.expected - located)};
  });
}

function visible(products) {
  const filter = $('filter').value;
  return products.filter(p => filter === 'all' || (filter === 'missing' ? p.balance > 0 : p.balance < 0));
}

function element(tag, content) {
  const node = document.createElement(tag);
  node.textContent = content;
  return node;
}

function button(label, action) {
  const node = element('button', label);
  node.className = 'secondary';
  node.onclick = action;
  return node;
}

function renderNoteProgress(products) {
  const balances = new Map(products.map(p => [p.id, Math.min(1, p.located / p.expected)]));
  const list = $('noteProgress');
  list.replaceChildren();
  for (const [key, note] of Object.entries(state.notes)) {
    if (!note.items.length) continue;
    const progress = note.items.reduce((sum, item) => sum + (balances.get(itemId(key, item)) ?? 0), 0) / note.items.length;
    const percent = progress === 1 ? 100 : Math.min(99.9, Math.round(progress * 1000) / 10);
    const label = 'NF-e ' + (note.number || key.slice(-8)) + ' • ' + format(percent) + '% conferida';
    const bar = element('progress', '');
    bar.max = 100;
    bar.value = percent;
    bar.setAttribute('aria-label', label);
    const row = element('li', '');
    row.append(element('span', label), bar);
    list.append(row);
  }
}

function render() {
  const products = totals(items());
  $('priceCount').textContent = Object.keys(state.prices).length + ' preços carregados';
  $('noteCount').textContent = Object.keys(state.notes).length + ' notas importadas';
  $('filesSummary').textContent = $('noteCount').textContent + ' • ' + $('priceCount').textContent;
  $('summary').textContent = products.length + ' itens • ' +
    products.filter(p => p.balance > 0).length + ' faltantes • ' +
    products.filter(p => p.balance < 0).length + ' excedentes' + (state.closed ? ' • Lote encerrado' : '');
  renderNoteProgress(products);
  $('list').replaceChildren();
  for (const p of visible(products)) {
    const article = element('article', '');
    const amount = p.balance > 0 ? 'Faltam ' + format(p.balance) :
      p.balance < 0 ? 'Excedente de ' + format(-p.balance) : 'Conferido';
    article.append(element('strong', p.desc), element('p', (p.ean || (p.code ? 'Cód. produto ' + p.code : 'Sem EAN')) + ' • ' + amount + ' ' + p.unit),
      button('Conferir', () => show(p)));
    $('list').append(article);
  }
  const last = state.history.findLastIndex(entry => !entry.undoneAt);
  const entry = state.history[last];
  $('lastItem').hidden = !entry;
  if (entry) {
    $('lastProduct').textContent = entry.desc + ' × ' + format(entry.qty);
    $('lastProduct').title = entry.desc;
    $('lastPrice').textContent = entry.pv === undefined ? money(priceFor(entry)) : money(entry.pv);
  }
  $('undo').disabled = last < 0;
  $('history').replaceChildren();
  for (let i = state.history.length - 1; i >= 0; i--) {
    const entry = state.history[i];
    const row = element('article', '');
    const date = new Date(entry.at).toLocaleString('pt-BR');
    row.append(element('div', date + ' • ' + (entry.ean || (entry.code ? 'Cód. produto ' + entry.code : 'Sem EAN')) + ' • ' + entry.desc + ' • ' + format(entry.qty)));
    if (entry.undoneAt) row.append(element('small', 'Desfeita em ' + new Date(entry.undoneAt).toLocaleString('pt-BR')));
    else row.append(button('Corrigir', () => correct(i)));
    for (const change of entry.corrections ?? []) {
      row.append(element('div', 'Anterior: ' + format(change.previous) + ' • ' + new Date(change.at).toLocaleString('pt-BR')));
    }
    $('history').append(row);
  }
}

function correct(index) {
  const entry = state.history[index];
  const input = prompt('Informe a nova quantidade desta contagem.', String(entry.qty).replace('.', ','));
  if (input == null) return;
  const qty = number(input);
  if (!quantity(qty) || qty <= 0) return alert('Informe uma quantidade maior que zero.');
  if (qty === entry.qty) return;
  const change = {at: new Date().toISOString(), previous: entry.qty};
  const history = state.history.map((row, i) => i === index ?
    {...row, qty, corrections: [...(row.corrections ?? []), change]} : row);
  if (save({...state, history, closed: false})) {
    closeProduct();
    render();
    announceExcess(entry.id);
  }
}

$('undo').onclick = () => {
  const index = state.history.findLastIndex(entry => !entry.undoneAt);
  if (index < 0 || !confirm('Desfazer a última contagem?')) return;
  const history = state.history.map((row, i) => i === index ? {...row, undoneAt: new Date().toISOString()} : row);
  if (save({...state, history, closed: false})) {
    closeProduct();
    render();
  }
};

$('txt').onchange = async () => {
  const file = $('txt').files[0];
  if (!file) return;
  try {
    const prices = {};
    let ignored = 0;
    for (const line of (await file.text()).replace(/^\uFEFF/, '').split(/\r?\n/)) {
      if (!line.trim()) continue;
      const [ean, value, ...rest] = line.split(';').map(part => part.trim());
      if (rest.length || !valid(ean) || !/^\d+(?:,\d{1,2})?$/.test(value) || !quantity(number(value)) || number(value) <= 0) {
        ignored++;
        continue;
      }
      const price = number(value);
      if (ean in prices && prices[ean] !== price) throw Error('EAN com preços diferentes: ' + ean);
      prices[ean] = price;
    }
    if (!Object.keys(prices).length) throw Error('Nenhum preço válido. Use EAN;preço em reais.');
    if (save({...state, prices})) {
      render();
      if (current) $('price').textContent = money(priceFor(current));
      message('Preços importados. Linhas ignoradas: ' + ignored);
    }
  } catch (error) {
    message(error.message);
  } finally {
    $('txt').value = '';
  }
};

const tag = (xml, name) => xml.getElementsByTagNameNS('*', name)[0]?.textContent.trim() ?? '';

$('xml').onchange = async () => {
  const files = [...$('xml').files];
  $('xml').value = '';
  const imported = new Map();
  const errors = [];
  let duplicates = 0;
  for (const file of files) {
    try {
      const xml = await file.text();
      const doc = new DOMParser().parseFromString(xml, 'application/xml');
      const inf = doc.getElementsByTagNameNS('*', 'infNFe')[0];
      if (!inf || doc.getElementsByTagName('parsererror').length) throw Error('XML NF-e inválido');
      const id = (inf.getAttribute('Id') ?? '').replace(/^NFe/, '');
      if (!/^\d{44}$/.test(id)) throw Error('Chave inválida');
      if (imported.has(id)) {
        duplicates++;
        continue;
      }
      const entries = [];
      for (const d of inf.getElementsByTagNameNS('*', 'det')) {
        const p = d.getElementsByTagNameNS('*', 'prod')[0];
        if (!p) continue;
        const qty = number(tag(p, 'qCom'));
        const unit = tag(p, 'uCom');
        const line = d.getAttribute('nItem');
        if (!quantity(qty) || qty <= 0 || !unit || !/^\d+$/.test(line)) throw Error('Item, quantidade ou unidade inválida');
        const ean = tag(p, 'cEAN');
        entries.push({ean: valid(ean) ? ean : '', desc: tag(p, 'xProd'), qty, unit, line, eanTrib: tag(p, 'cEANTrib'), cProd: tag(p, 'cProd'), notePrice: noteUnitPrice(p, qty)});
      }
      if (!entries.length) throw Error('Sem itens');
      imported.set(id, {number: tag(inf, 'nNF'), items: entries, xml});
    } catch (error) {
      errors.push(file.name + ': ' + error.message);
    }
  }
  const notes = {...state.notes};
  let added = 0;
  let completed = 0;
  for (const [id, note] of imported) {
    if (notes[id]) {
      duplicates++;
      if (notes[id].xml == null) {
        notes[id] = {...notes[id], xml: note.xml};
        completed++;
      }
    } else {
      notes[id] = note;
      added++;
    }
  }
  if ((added || completed) && !save({...state, notes, closed: added ? false : state.closed})) return;
  render();
  if (current) {
    current = totals(items()).find(p => p.id === current.id) ?? current;
    updateProduct();
  }
  message(added + ' notas importadas; ' + duplicates + ' duplicadas.' + (completed ? '\nXMLs históricos recuperados: ' + completed : '') + '\n' + errors.join('\n'));
};

function show(product) {
  current = product;
  $('scanStatus').textContent = '';
  $('product').hidden = false;
  $('ean').value = product.ean || product.code || '';
  $('desc').textContent = product.desc;
  $('price').textContent = money(priceFor(product));
  $('qty').value = '';
  updateProduct();
  $('product').scrollIntoView({block: 'nearest'});
  $('quickQty').querySelector('button').focus({preventScroll: true});
}

function closeProduct() {
  current = null;
  $('product').hidden = true;
  $('qty').value = '';
  $('ean').value = '';
}

function lookup() {
  const ean = $('ean').value.trim();
  if (!ean) return alert('Informe o EAN ou o código do produto.');
  const matches = totals(items()).filter(p => p.ean === ean || p.code === ean);
  if (matches.length === 1) return show(matches[0]);
  if (matches.length > 1) {
    const choice = prompt('O código corresponde a mais de um item. Escolha uma opção:\n' +
      matches.map((p, i) => (i + 1) + ' — ' + p.unit + ' — ' + p.desc).join('\n'));
    if (matches[Number(choice) - 1]) show(matches[Number(choice) - 1]);
    return;
  }
  if (!valid(ean)) return alert('Código de produto não localizado no lote.');
  show({id: 'EXTRA|' + ean, ean, desc: 'Produto fora das notas', unit: 'UN', expected: 0, refs: [], located: 0, balance: 0});
}

function updateProduct() {
  if (!current) return;
  $('expected').textContent = 'Esperado: ' + format(current.expected) + ' ' + current.unit;
  $('accumulated').textContent = 'Acumulado: ' + format(current.located) + ' ' + current.unit;
  $('balance').textContent = 'Saldo faltante: ' + format(Math.max(0, current.balance)) + ' ' + current.unit;
  const qty = $('qty').valueAsNumber;
  const excess = round(current.located + (quantity(qty) ? qty : 0) - current.expected);
  $('result').textContent = excess > 0 ? 'Quantidade excedente: ' + format(excess) + ' ' + current.unit : '';
  $('save').disabled = !quantity(qty) || qty <= 0 || !quantity(current.located + qty);
}

function announceExcess(id) {
  const product = totals(items()).find(p => p.id === id);
  $('scanStatus').textContent = product?.balance < 0 ?
    'Quantidade excedente de ' + format(-product.balance) + ' ' + product.unit + ' — ' + product.desc : '';
}

$('retryScan').onclick = () => {
  closeProduct();
  $('scanStatus').textContent = '';
  if (stream) {
    cameraMessage('Aponte para outro código. Para repetir a etiqueta, retire-a do quadro e aponte novamente.');
    $('camera').scrollIntoView({block: 'nearest'});
    return;
  }
  $('scan').click();
};

$('lookup').onclick = lookup;
$('ean').onkeydown = event => { if (event.key === 'Enter') lookup(); };
$('qty').oninput = updateProduct;
$('quickQty').onclick = event => {
  const step = Number(event.target.closest('button')?.dataset.step);
  if (!current || !step) return;
  const value = $('qty').valueAsNumber;
  $('qty').value = round((quantity(value) ? value : 0) + step);
  updateProduct();
};
$('save').onclick = () => {
  const qty = $('qty').valueAsNumber;
  if (!current || $('save').disabled || !quantity(qty) || qty <= 0) return;
  $('save').disabled = true;
  const product = current;
  const {id, ean, code, desc} = product;
  const pv = priceFor(product) ?? null;
  const extra = id.startsWith('EXTRA|') ? {...state.extra, [id]: product} : state.extra;
  const history = [...state.history, {id, ean, code, desc, pv, at: new Date().toISOString(), qty, corrections: []}];
  if (!save({...state, extra, history, closed: false})) return updateProduct();
  closeProduct();
  render();
  announceExcess(id);
  if (stream) {
    cameraMessage('Aponte para o próximo código. Para repetir a etiqueta, retire-a do quadro e aponte novamente.');
    $('camera').scrollIntoView({block: 'nearest'});
  } else {
    $('ean').focus();
  }
};

let stream = null;
let controls = null;
let scanAttempt = 0;
let lastScan = '';
let lastSeen = 0;

function cameraMessage(message) {
  $('cameraStatus').textContent = message;
  $('cameraStatus').hidden = !message;
}

function scannerReader() {
  const {BrowserMultiFormatReader, BarcodeFormat} = window.ZXingBrowser;
  const reader = new BrowserMultiFormatReader(new Map(), {delayBetweenScanAttempts: 150, delayBetweenScanSuccess: 250});
  reader.possibleFormats = [BarcodeFormat.EAN_8, BarcodeFormat.EAN_13, BarcodeFormat.UPC_A, BarcodeFormat.ITF];
  return reader;
}

function barcode(result) {
  const code = result.getText();
  return valid(code) && (result.getBarcodeFormat() !== window.ZXingBrowser.BarcodeFormat.ITF || code.length === 14) ? code : '';
}

$('openPhoto').onclick = () => $('photo').click();
$('photo').onchange = async () => {
  const file = $('photo').files[0];
  $('photo').value = '';
  if (!file) return;
  stop();
  const attempt = scanAttempt;
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    if (attempt !== scanAttempt) return;
    const result = await scannerReader().decodeFromImageElement(image);
    if (attempt !== scanAttempt) return;
    const code = barcode(result);
    if (!code) throw Error();
    $('ean').value = code;
    lookup();
  } catch {
    if (attempt === scanAttempt) cameraMessage('Código não reconhecido. Use uma foto nítida com um único código de barras.');
  } finally {
    URL.revokeObjectURL(url);
  }
};

$('torch').onclick = async () => {
  const track = stream?.getVideoTracks()[0];
  if (!track) return;
  const enabled = $('torch').getAttribute('aria-pressed') !== 'true';
  try {
    await track.applyConstraints({advanced: [{torch: enabled}]});
    if (stream?.getVideoTracks()[0] === track) $('torch').setAttribute('aria-pressed', String(enabled));
  } catch {
    cameraMessage('A lanterna está indisponível neste aparelho.');
  }
};

function stop() {
  scanAttempt++;
  controls?.stop();
  stream?.getTracks().forEach(track => track.stop());
  controls = stream = null;
  $('video').pause();
  $('video').srcObject = null;
  $('resumeVideo').hidden = true;
  $('resumeVideo').onclick = null;
  $('camera').hidden = true;
  $('torch').hidden = true;
  $('torch').setAttribute('aria-pressed', 'false');
  cameraMessage('');
  $('stop').hidden = true;
  $('scan').disabled = false;
  lastScan = '';
}


function cameraError(error) {
  switch (error?.name) {
    case 'NotAllowedError':
      return 'O navegador bloqueou a câmera. Confira a permissão do site ou tente abrir pelo Safari.';
    case 'NotReadableError':
    case 'AbortError':
      return 'O iPhone não conseguiu iniciar a câmera. Feche outros apps que estejam usando a câmera e tente novamente.';
    case 'NotFoundError':
      return 'O navegador não encontrou uma câmera disponível.';
    default:
      return 'Não foi possível abrir a câmera. ' + (error?.message || 'Tente novamente ou use Ler foto.');
  }
}

function onBarcode(attempt, result) {
  if (attempt !== scanAttempt || !result) return;
  const ean = barcode(result);
  if (!ean) return;
  const now = Date.now();
  const repeated = ean === lastScan && now - lastSeen < 900;
  lastScan = ean;
  lastSeen = now;
  if (current || repeated) return;
  $('ean').value = ean;
  lookup();
  if (current) cameraMessage('Código lido. Informe a quantidade em mãos.');
}

function configureTorch(track) {
  try {
    $('torch').hidden = !track?.getCapabilities?.()?.torch;
  } catch {
    $('torch').hidden = true;
  }
}

function startPreview(reader, attempt) {
  const video = $('video');
  const resume = $('resumeVideo');
  const play = async () => {
    try {
      await video.play();
      if (attempt !== scanAttempt || controls) return;
      controls = reader.scan(video, result => onBarcode(attempt, result));
      resume.hidden = true;
      cameraMessage('Centralize um único código no quadro e aproxime até ficar nítido.');
      configureTorch(stream?.getVideoTracks()[0]);
    } catch {
      if (attempt === scanAttempt && !controls) {
        cameraMessage('Câmera autorizada. Toque em Iniciar vídeo para mostrar a imagem.');
        resume.hidden = false;
      }
    }
  };
  resume.onclick = play;
  resume.hidden = false;
  cameraMessage('Câmera autorizada. Iniciando vídeo…');
  void play();
}

$('stop').onclick = stop;
$('scan').onclick = async () => {
  stop();
  const attempt = scanAttempt;
  $('scan').disabled = true;
  $('stop').hidden = false;
  cameraMessage('Solicitando acesso à câmera…');
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw Error('Abra o aplicativo pelo Safari em HTTPS.');
    if (!window.ZXingBrowser) throw Error('O leitor não carregou. Reabra o aplicativo com internet.');
    const reader = scannerReader();
    const media = await navigator.mediaDevices.getUserMedia({
      audio: false, video: {facingMode: {ideal: 'environment'}}
    });
    if (attempt !== scanAttempt) {
      media.getTracks().forEach(track => track.stop());
      return;
    }
    stream = media;
    const video = $('video');
    video.muted = true;
    video.playsInline = true;
    $('camera').hidden = false;
    video.srcObject = media;
    startPreview(reader, attempt);
  } catch (error) {
    if (attempt === scanAttempt) {
      stop();
      cameraMessage(cameraError(error));
    }
  }
};
window.addEventListener('pagehide', stop);

function download(name, body, type) {
  const url = URL.createObjectURL(new Blob([body], {type}));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}

$('filter').onchange = render;
$('finish').onclick = () => {
  if (confirm('Encerrar o lote?') && save({...state, closed: true})) {
    closeProduct();
    $('filter').value = 'missing';
    render();
  }
};
$('reset').onclick = () => {
  if (confirm('Apagar notas, preços e conferências deste aparelho?') && save(empty())) {
    closeProduct();
    render();
  }
};
function downloadCsv(name, rows) {
  const cell = value => {
    const safe = typeof value === 'string' && /^[\s\uFEFF]*[=+@-]/.test(String(value)) ? "'" + value : value;
    return '"' + String(typeof safe === 'number' ? safe.toLocaleString('pt-BR', {useGrouping: false, maximumFractionDigits: 8}) : safe).replace(/"/g, '""') + '"';
  };
  download(name, '\uFEFF' + rows.map(row => row.map(cell).join(';')).join('\r\n'), 'text/csv;charset=utf-8');
}

$('export').onclick = () => {
  const filter = $('filter').value;
  const rows = [['EAN', 'Código do produto', 'Descrição', 'Unidade', filter === 'missing' ? 'Saldo faltante' : filter === 'excess' ? 'Excedente' : 'Diferença']];
  for (const p of visible(totals(items()))) {
    rows.push([p.ean, p.code ?? '', p.desc, p.unit, format(filter === 'excess' ? -p.balance : p.balance)]);
  }
  downloadCsv('conferencia-' + filter + '.csv', rows);
};

$('exportDifferences').onclick = () => {
  const rows = [['EAN', 'Código do produto', 'Descrição', 'Unidade', 'Faltou', 'Sobrou', 'Preço unitário usado (R$)', 'Valor da falta (R$)', 'Valor da sobra (R$)', 'Origem do preço']];
  let shortageCents = 0;
  let surplusCents = 0;
  let unpriced = 0;
  for (const product of totals(items())) {
    if (product.balance === 0) continue;
    const shortage = Math.max(0, product.balance);
    const surplus = Math.max(0, -product.balance);
    const salePrice = priceFor(product);
    const invoicePrice = product.pricedQty > 0 ? product.noteValue / product.pricedQty : null;
    const price = salePrice ?? invoicePrice;
    const source = salePrice != null ? 'Venda' : invoicePrice != null ? 'NF-e' : 'Sem preço';
    const cents = price == null ? 0 : Math.round(round(Math.abs(product.balance) * price) * 100 + 1e-8);
    if (price == null) unpriced++;
    if (shortage) shortageCents += cents;
    else surplusCents += cents;
    rows.push([product.ean, product.code ?? '', product.desc, product.unit, shortage, surplus,
      price ?? '', price == null ? '' : (shortage ? cents / 100 : 0), price == null ? '' : (surplus ? cents / 100 : 0), source]);
  }
  rows.push(
    ['Total valorizado', '', '', '', '', '', '', shortageCents / 100, surplusCents / 100],
    ['Saldo final (sobras menos faltas)', (surplusCents - shortageCents) / 100],
    ['Linhas sem preço, excluídas dos totais', unpriced]
  );
  downloadCsv('conferencia-faltas-e-sobras.csv', rows);
};

$('backup').onclick = () => {
  download('backup-leao-conferencia.json', raw ?? JSON.stringify(state), 'application/json;charset=utf-8');
};
$('restore').onchange = async () => {
  const file = $('restore').files[0];
  $('restore').value = '';
  if (!file) return;
  try {
    const backup = readState(JSON.parse(await file.text()));
    if (confirm('Substituir o lote deste aparelho pelo backup selecionado?') && save(backup, true)) {
      closeProduct();
      $('filter').value = 'missing';
      render();
      message('Backup restaurado.');
    }
  } catch (error) {
    message('Falha ao restaurar. ' + error.message);
  }
};

const filesPreference = 'leao-conf-arquivos-recolhidos';
try {
  $('files').open = localStorage.getItem(filesPreference) !== '1';
} catch {
  // A seção continua disponível se o navegador bloquear a preferência.
}
$('files').ontoggle = () => {
  try {
    localStorage.setItem(filesPreference, $('files').open ? '0' : '1');
  } catch {
    // A seção ainda pode ser aberta ou fechada nesta sessão.
  }
};

render();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
