/* MAN COFFEE POS — manager modal, menu editor, sales log and backups */

function openModal(id) {
  document.getElementById(id).classList.remove('hidden');
}

function closeModal(id) {
  document.getElementById(id).classList.add('hidden');
}

function backdropClose(event, id) {
  if (event.target && event.target.id === id) closeModal(id);
}

function openModalWithTab(id, tab) {
  openModal(id);
  if (id === 'manager-modal') switchManagerTab(tab || 'shop');
}

function switchManagerTab(tab) {
  ['shop', 'drinks', 'sales'].forEach((key) => {
    const panel = document.getElementById(`manager-panel-${key}`);
    panel.classList.toggle('hidden', key !== tab);
    const btn = document.getElementById(`manager-tab-${key}`);
    btn.className = `mgr-tab ${key === tab ? 'mgr-tab-active' : ''}`;
  });

  if (tab === 'shop') populateShopForm();
  if (tab === 'drinks') renderMenuEditor();
  if (tab === 'sales') renderSales();
}

/* ---------- Shop settings & logo ---------- */
function populateShopForm() {
  document.getElementById('input-shop-name').value = state.shop.name;
  document.getElementById('input-shop-sub').value = state.shop.sub;
  document.getElementById('input-shop-phone').value = state.shop.phone;
  document.getElementById('input-fx-rate').value = state.shop.fxRate;
  renderLogoPreview();
}

function renderLogoPreview() {
  const el = document.getElementById('manager-logo-preview');
  if (!el) return;
  el.innerHTML = `<img src="${state.shop.logo || DEFAULT_LOGO}" alt="Shop logo" class="max-h-[140px] max-w-full object-contain" />`;
}

function saveShopSettings() {
  const name = document.getElementById('input-shop-name').value.trim();
  const sub = document.getElementById('input-shop-sub').value.trim();
  const phone = document.getElementById('input-shop-phone').value.trim();
  const fxRate = Number(document.getElementById('input-fx-rate').value);

  if (!name) {
    toast('Shop name cannot be empty');
    return;
  }
  if (!Number.isFinite(fxRate) || fxRate < 100) {
    toast('Exchange rate must be at least 100 ៛');
    return;
  }

  state.shop = { ...state.shop, name, sub, phone, fxRate };
  saveState();
  renderAll();
  renderLogoPreview();
  toast('Shop settings saved');
}

function useDefaultLogo() {
  state.shop.logo = null;
  saveState();
  renderLogoPreview();
  toast('Default emblem restored');
}

function triggerQuickLogoUpload() {
  document.getElementById('quick-logo-input').click();
}

function handleLogoFileUpload(event) {
  const file = event.target.files && event.target.files[0];
  event.target.value = '';
  if (!file) return;
  if (!file.type.startsWith('image/')) {
    toast('Please choose an image file');
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    const image = new Image();
    image.onload = () => {
      let dataUrl = reader.result;
      try {
        const max = 240;
        const scale = Math.min(1, max / Math.max(image.width, image.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
        dataUrl = canvas.toDataURL('image/png');
      } catch (err) {
        /* keep the original data URL for SVG and other non-canvas formats */
      }
      state.shop.logo = dataUrl;
      saveState();
      renderLogoPreview();
      toast('Logo updated');
    };
    image.onerror = () => toast('Could not read that image');
    image.src = reader.result;
  };
  reader.readAsDataURL(file);
}

/* ---------- Menu editor ---------- */
function renderMenuEditor() {
  document.getElementById('menu-items-count').textContent = state.menu.length;
  const list = document.getElementById('manager-drinks-list');

  if (!state.menu.length) {
    list.innerHTML = `<div class="px-3 py-6 text-center text-slate-400 font-bold">Menu is empty — add a drink above.</div>`;
    return;
  }

  list.innerHTML = state.menu.map((drink) => `
    <div class="px-3 py-2 flex items-center gap-2">
      <span class="mono text-[10px] font-black bg-slate-900 text-amber-300 px-1.5 py-0.5 rounded">${escapeHtml(drink.code)}</span>
      <div class="flex-1 min-w-0">
        <div class="font-bold text-xs text-slate-900 truncate">${escapeHtml(drink.name)}</div>
        <div class="text-[10px] text-slate-500 font-semibold">${escapeHtml(CATEGORY_LABELS[drink.cat] || drink.cat)}</div>
      </div>
      <div class="mono font-black text-xs text-slate-900">${usd(drink.price)}</div>
      <button onclick="deleteDrink('${drink.code}')" class="pos-key key-rose px-2 py-1 rounded-lg font-black text-[10px]">Del</button>
    </div>`).join('');
}

function handleAddDrink(event) {
  event.preventDefault();
  const code = document.getElementById('new-drink-code').value.trim().toUpperCase();
  const name = document.getElementById('new-drink-name').value.trim();
  const cat = document.getElementById('new-drink-cat').value;
  const price = Number(document.getElementById('new-drink-price').value);

  if (!code || !name || !Number.isFinite(price) || price < 0) {
    toast('Fill in code, name and price');
    return;
  }
  if (state.menu.some((drink) => drink.code === code)) {
    toast('That code already exists');
    return;
  }

  state.menu.push({ code, name, cat, price: Math.round(price * 100) / 100 });
  saveState();
  renderMenuEditor();
  renderDrinks();
  renderCategories();

  document.getElementById('new-drink-code').value = '';
  document.getElementById('new-drink-name').value = '';
  document.getElementById('new-drink-price').value = '1.50';
  toast(`${name} added to the menu`);
}

function deleteDrink(code) {
  state.menu = state.menu.filter((drink) => drink.code !== code);
  saveState();
  renderMenuEditor();
  renderDrinks();
  toast(`Drink ${code} removed`);
}

function resetDefaultMenu() {
  state.menu = defaultMenu();
  saveState();
  renderMenuEditor();
  renderDrinks();
  renderCategories();
  toast('Default $1.50 menu restored');
}

/* ---------- Sales log ---------- */
function renderSales() {
  const totalUsd = state.sales.reduce((sum, order) => sum + Number(order.totalUsd || 0), 0);
  const totalKhr = state.sales.reduce((sum, order) => sum + Number(order.totalKhr || 0), 0);

  document.getElementById('report-orders-count').textContent = state.sales.length;
  document.getElementById('report-total-usd').textContent = usd(totalUsd);
  document.getElementById('report-total-khr').textContent = khr(totalKhr);
  document.getElementById('header-sales-count').textContent = state.sales.length;

  const rows = document.getElementById('sales-log-rows');
  if (!state.sales.length) {
    rows.innerHTML = `<div class="px-3.5 py-6 text-center text-slate-400 font-bold">No sales yet</div>`;
    return;
  }

  rows.innerHTML = state.sales.slice(0, 100).map((order) => `
    <div class="px-3.5 py-2 flex items-center justify-between gap-2">
      <div class="min-w-0">
        <div class="font-black text-slate-900">#${order.ticket} • ${escapeHtml(order.channel)}</div>
        <div class="text-[10px] text-slate-500 font-semibold">${formatStamp(order.time)} • ${order.items.length} lines • ${escapeHtml(order.orderType)}</div>
      </div>
      <div class="text-right shrink-0">
        <div class="mono font-black text-emerald-700">${usd(order.totalUsd)}</div>
        <div class="mono text-[10px] text-slate-500">${khr(order.totalKhr)}</div>
      </div>
    </div>`).join('');
}

function clearSalesHistory() {
  state.sales = [];
  saveState();
  renderSales();
  renderShop();
  toast('Sales log cleared');
}

/* ---------- Backup, restore & standalone download ---------- */
function buildBackupPayload() {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    shop: state.shop,
    menu: state.menu,
    sales: state.sales,
    lastTicket: state.lastTicket,
    orderTypeIndex: state.orderTypeIndex,
  };
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportBackupJson() {
  const json = JSON.stringify(buildBackupPayload(), null, 2);
  downloadBlob(new Blob([json], { type: 'application/json' }), `man-coffee-backup-${fileStamp()}.json`);
  toast('Backup exported');
}

function applyBackup(data) {
  if (data.shop && typeof data.shop === 'object') {
    state.shop = { ...state.shop, ...data.shop };
    if (!Number.isFinite(Number(state.shop.fxRate)) || Number(state.shop.fxRate) < 100) {
      state.shop.fxRate = DEFAULT_SHOP.fxRate;
    }
  }
  if (Array.isArray(data.menu)) {
    const menu = data.menu.map(normalizeMenuItem).filter(Boolean);
    if (menu.length) state.menu = menu;
  }
  if (Array.isArray(data.sales)) state.sales = data.sales;
  if (Number.isFinite(Number(data.lastTicket))) state.lastTicket = Number(data.lastTicket);
  if (Number.isInteger(data.orderTypeIndex)) {
    state.orderTypeIndex = ((data.orderTypeIndex % ORDER_TYPES.length) + ORDER_TYPES.length) % ORDER_TYPES.length;
  }

  state.cart = [];
  state.selectedLineId = null;
  saveState();
  renderAll();
  populateShopForm();
  renderMenuEditor();
  renderSales();
}

function importBackupJson(event) {
  const file = event.target.files && event.target.files[0];
  event.target.value = '';
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      if (!data || !Array.isArray(data.menu)) throw new Error('invalid backup');
      applyBackup(data);
      toast('Backup restored');
    } catch (err) {
      toast('That file is not a valid MAN COFFEE backup');
    }
  };
  reader.readAsText(file);
}

async function downloadCleanIndexHtml() {
  try {
    const [html, css, storeJs, appJs, managerJs] = await Promise.all([
      fetch('index.html').then((response) => response.text()),
      fetch('styles.css').then((response) => response.text()),
      fetch('js/store.js').then((response) => response.text()),
      fetch('js/app.js').then((response) => response.text()),
      fetch('js/manager.js').then((response) => response.text()),
    ]);

    const seed = JSON.stringify(buildBackupPayload());
    const standalone = html
      .replace('<link rel="stylesheet" href="styles.css" />', `<style>\n${css}\n</style>`)
      .replace('<script src="js/store.js"></script>', `<script>window.__POS_SEED__ = ${seed};</script>\n<script>\n${storeJs}\n</script>`)
      .replace('<script src="js/app.js"></script>', `<script>\n${appJs}\n</script>`)
      .replace('<script src="js/manager.js"></script>', `<script>\n${managerJs}\n</script>`);

    downloadBlob(new Blob([standalone], { type: 'text/html' }), 'index.html');
    toast('index.html downloaded with your current data');
  } catch (err) {
    console.error(err);
    toast('Could not build index.html');
  }
}

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    closeModal('receipt-modal');
    closeModal('manager-modal');
  }
});
