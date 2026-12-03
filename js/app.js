/* MAN COFFEE POS — main screen rendering and interactions */

const DISCOUNT_PRESETS = { pct: [5, 10, 15, 20], usd: [0.25, 0.5, 1, 2] };

function nextTicketNumber() {
  return state.lastTicket + 1;
}

function lineUnitPrice(line) {
  return Number(line.price) + (line.size === 'Large' ? SIZE_UPCHARGE : 0);
}

function cartSubtotal() {
  return state.cart.reduce((sum, line) => sum + lineUnitPrice(line) * line.qty, 0);
}

function discountAmount() {
  const subtotal = cartSubtotal();
  const value = Math.max(0, Number(state.discountValue) || 0);
  const raw = state.discountMode === 'pct'
    ? subtotal * Math.min(value, 100) / 100
    : Math.min(value, subtotal);
  return Math.round(raw * 100) / 100;
}

function selectedLine() {
  return state.cart.find((line) => line.id === state.selectedLineId) || null;
}

function resetModifiers() {
  state.modifiers = { size: 'Regular', ice: 'Normal Ice', sweet: '100% Sweet' };
}

/* ---------- Header ---------- */
function renderShop() {
  document.getElementById('display-shop-name').textContent = state.shop.name;
  document.getElementById('display-shop-sub').innerHTML =
    `${escapeHtml(state.shop.sub)} &bull; <span id="display-fx-header" class="text-amber-300 mono">$1 = ${Number(state.shop.fxRate).toLocaleString('en-US')} ៛</span>`;
  document.getElementById('order-type-pill').textContent = ORDER_TYPES[state.orderTypeIndex];
  document.getElementById('ticket-type-label').textContent = ORDER_TYPES[state.orderTypeIndex];
  document.getElementById('ticket-badge').textContent = '#' + nextTicketNumber();
  document.getElementById('header-sales-count').textContent = state.sales.length;
}

/* ---------- Menu grid ---------- */
function renderCategories() {
  document.getElementById('category-bar').innerHTML = CATEGORIES.map((cat) => {
    const active = state.activeCat === cat.key ? 'cat-active' : '';
    return `<button onclick="setCategory('${cat.key}')" class="pos-key ${CATEGORY_STYLES[cat.key]} ${active} py-2.5 px-2 rounded-xl font-black text-xs sm:text-sm">${cat.label}</button>`;
  }).join('');
}

function renderDrinks() {
  const grid = document.getElementById('drink-grid');
  const items = state.menu.filter((drink) => state.activeCat === 'ALL' || drink.cat === state.activeCat);

  if (!items.length) {
    grid.innerHTML = `<div class="col-span-full text-center text-slate-400 text-xs font-bold py-8">No drinks in this category — add some in Manager → Drinks.</div>`;
    return;
  }

  grid.innerHTML = items.map((drink) => {
    const [name, khmer] = splitDrinkName(drink.name);
    const style = DRINK_STYLES[drink.cat] || 'key-slate';
    return `<button onclick="addDrink('${drink.code}')" class="pos-key ${style} rounded-xl px-2 py-2 text-left min-h-[76px] flex flex-col justify-between">
      <span class="flex items-start justify-between gap-1">
        <span class="font-black text-xs sm:text-sm leading-tight">${escapeHtml(name)}</span>
        <span class="mono text-[9px] font-bold bg-black/15 px-1 py-0.5 rounded shrink-0">${escapeHtml(drink.code)}</span>
      </span>
      <span class="flex items-end justify-between gap-1 mt-1.5">
        <span class="text-[10px] font-semibold opacity-80 truncate">${escapeHtml(khmer)}</span>
        <span class="mono font-black text-xs sm:text-sm shrink-0">${usd(drink.price)}</span>
      </span>
    </button>`;
  }).join('');
}

function setCategory(key) {
  state.activeCat = key;
  renderCategories();
  renderDrinks();
}

/* ---------- Modifiers ---------- */
function renderModifiers() {
  Object.keys(MODIFIER_OPTIONS).forEach((type) => {
    MODIFIER_OPTIONS[type].forEach((value) => {
      const btn = document.getElementById(`mod-btn-${type}-${value}`);
      if (btn) btn.classList.toggle('mod-pill-active', state.modifiers[type] === value);
    });
  });

  const line = selectedLine();
  document.getElementById('modifier-target-label').textContent = line
    ? `Editing: ${line.name}`
    : `Next: ${state.modifiers.size} • ${state.modifiers.ice} • ${state.modifiers.sweet}`;
}

function setActiveModifier(type, value) {
  state.modifiers[type] = value;
  const line = selectedLine();
  if (line) line[type] = value;
  renderModifiers();
  renderOrderLines();
  renderTotals();
}

/* ---------- Order lines ---------- */
function renderOrderLines() {
  const list = document.getElementById('order-lines-list');

  if (!state.cart.length) {
    list.innerHTML = `<div class="h-[168px] flex flex-col items-center justify-center text-slate-400 text-xs font-bold gap-1">
      <span class="text-2xl">🧾</span>
      <span>No items yet — tap a drink to start</span>
    </div>`;
  } else {
    list.innerHTML = state.cart.map((line) => {
      const selected = line.id === state.selectedLineId ? 'selected' : '';
      const mods = [line.size, line.ice, line.sweet].join(' • ');
      return `<button onclick="selectLine('${line.id}')" class="order-line ${selected} w-full text-left px-2.5 py-2 flex items-center gap-2">
        <span class="flex-1 min-w-0">
          <span class="block font-black text-xs text-slate-900 truncate">${line.qty}× ${escapeHtml(splitDrinkName(line.name)[0])}</span>
          <span class="block text-[10px] text-slate-500 font-semibold truncate">${escapeHtml(mods)}</span>
        </span>
        <span class="mono font-black text-xs text-slate-900 shrink-0">${usd(lineUnitPrice(line) * line.qty)}</span>
      </button>`;
    }).join('');
  }

  const line = selectedLine();
  document.getElementById('ticket-item-count').textContent = state.cart.reduce((n, item) => n + item.qty, 0);
  document.getElementById('selected-line-summary').textContent = line
    ? `${line.qty}× ${splitDrinkName(line.name)[0]} • ${line.size}`
    : 'Tap any line to adjust';
}

function addDrink(code) {
  const drink = state.menu.find((item) => item.code === code);
  if (!drink) return;
  const line = {
    id: 'L' + Date.now() + Math.random().toString(16).slice(2, 6),
    code: drink.code,
    name: drink.name,
    price: drink.price,
    qty: 1,
    size: state.modifiers.size,
    ice: state.modifiers.ice,
    sweet: state.modifiers.sweet,
  };
  state.cart.push(line);
  state.selectedLineId = line.id;
  renderOrderLines();
  renderTotals();
  renderModifiers();
}

function selectLine(id) {
  state.selectedLineId = state.selectedLineId === id ? null : id;
  renderOrderLines();
  renderModifiers();
}

function changeSelectedQty(delta) {
  const line = selectedLine();
  if (!line) {
    toast('Tap a line first');
    return;
  }
  line.qty += delta;
  if (line.qty <= 0) {
    state.cart = state.cart.filter((item) => item.id !== line.id);
    state.selectedLineId = null;
  }
  renderOrderLines();
  renderTotals();
  renderModifiers();
}

function removeSelectedLine() {
  const line = selectedLine();
  if (!line) {
    toast('Tap a line first');
    return;
  }
  state.cart = state.cart.filter((item) => item.id !== line.id);
  state.selectedLineId = null;
  renderOrderLines();
  renderTotals();
  renderModifiers();
}

function clearOrderLines() {
  state.cart = [];
  state.selectedLineId = null;
  state.discountValue = 0;
  renderOrderLines();
  renderDiscount();
  renderModifiers();
  toast('Ticket cleared');
}

function resetCurrentTicket() {
  state.cart = [];
  state.selectedLineId = null;
  state.discountValue = 0;
  state.channel = 'CASH';
  resetModifiers();
  renderAll();
  toast('New ticket ready');
}

/* ---------- Totals & discount ---------- */
function renderTotals() {
  const subtotal = cartSubtotal();
  const discount = discountAmount();
  const total = Math.max(0, subtotal - discount);

  document.getElementById('total-subtotal-usd').textContent = usd(subtotal);
  document.getElementById('total-discount-display').textContent =
    `-${usd(discount)} (${khr(discount * state.shop.fxRate)})`;
  document.getElementById('total-grand-usd').textContent = usd(total);
  document.getElementById('total-grand-khr').textContent = khr(total * state.shop.fxRate);

  const input = document.getElementById('discount-value-input');
  if (input && document.activeElement !== input) input.value = state.discountValue;
}

function renderDiscountPresets() {
  const bar = document.getElementById('discount-presets-bar');
  bar.innerHTML = DISCOUNT_PRESETS[state.discountMode].map((value) => {
    const active = Number(state.discountValue) === value;
    const label = state.discountMode === 'pct' ? `${value}%` : `$${value}`;
    return `<button type="button" onclick="applyDiscountPreset(${value})" class="pos-key ${active ? 'key-amber' : 'key-slate'} py-1.5 rounded-lg font-black text-[11px]">${label}</button>`;
  }).join('');
}

function renderDiscount() {
  const pctActive = state.discountMode === 'pct';
  document.getElementById('disc-mode-pct').className =
    `px-2.5 py-1 text-xs font-black ${pctActive ? 'bg-amber-400 text-slate-950' : 'bg-slate-700 text-slate-200'}`;
  document.getElementById('disc-mode-usd').className =
    `px-2.5 py-1 text-xs font-black ${!pctActive ? 'bg-amber-400 text-slate-950' : 'bg-slate-700 text-slate-200'}`;
  renderDiscountPresets();
  renderTotals();
}

function setDiscountMode(mode) {
  state.discountMode = mode;
  renderDiscount();
}

function applyDiscountPreset(value) {
  state.discountValue = value;
  renderDiscount();
}

function handleDiscountInput(raw) {
  state.discountValue = Math.max(0, Number(raw) || 0);
  renderDiscountPresets();
  renderTotals();
}

/* ---------- Payment ---------- */
function renderChannels() {
  document.querySelectorAll('.channel-btn').forEach((btn) => {
    btn.classList.toggle('channel-active', btn.dataset.channel === state.channel);
  });
}

function selectChannel(channel) {
  state.channel = channel;
  renderChannels();
}

function cycleOrderType() {
  state.orderTypeIndex = (state.orderTypeIndex + 1) % ORDER_TYPES.length;
  saveState();
  renderShop();
}

/* ---------- Sale & receipt ---------- */
function processSale(withPrint) {
  if (!state.cart.length) {
    toast('Add a drink first');
    return;
  }

  const subtotal = cartSubtotal();
  const discount = discountAmount();
  const total = Math.max(0, subtotal - discount);
  const order = {
    id: 'ORD' + Date.now(),
    ticket: nextTicketNumber(),
    time: new Date().toISOString(),
    orderType: ORDER_TYPES[state.orderTypeIndex],
    channel: state.channel,
    items: state.cart.map((line) => ({
      ...line,
      unit: lineUnitPrice(line),
      lineTotal: lineUnitPrice(line) * line.qty,
    })),
    subtotal,
    discount,
    totalUsd: total,
    totalKhr: Math.round(total * state.shop.fxRate),
    fxRate: Number(state.shop.fxRate),
  };

  state.sales.unshift(order);
  state.lastTicket = order.ticket;
  state.cart = [];
  state.selectedLineId = null;
  state.discountValue = 0;
  resetModifiers();
  saveState();
  renderAll();

  if (withPrint) {
    buildReceipt(order);
    openModal('receipt-modal');
  } else {
    toast(`Sale #${order.ticket} charged • ${usd(order.totalUsd)} (${khr(order.totalKhr)})`);
  }
}

function buildReceipt(order) {
  const logo = state.shop.logo
    ? `<img src="${state.shop.logo}" alt="logo" class="h-12 mx-auto mb-1 object-contain" />`
    : '';
  const rows = order.items.map((item) => {
    const mods = [item.size, item.ice, item.sweet].filter(Boolean).join(' • ');
    return `<div class="flex justify-between gap-2">
        <span class="truncate">${item.qty}× ${escapeHtml(splitDrinkName(item.name)[0])}</span>
        <span class="shrink-0">${usd(item.lineTotal)}</span>
      </div>
      <div class="text-[10px] text-slate-600 pl-3">${escapeHtml(mods)}</div>`;
  }).join('');

  document.getElementById('receipt-print-sheet').innerHTML = `
    <div class="text-center">
      ${logo}
      <div class="font-black text-base tracking-wide">${escapeHtml(state.shop.name)}</div>
      <div class="text-[11px]">${escapeHtml(state.shop.sub)}</div>
      <div class="text-[11px]">${escapeHtml(state.shop.phone)}</div>
    </div>
    <div class="border-t border-dashed border-slate-400 my-2"></div>
    <div class="flex justify-between text-[11px]"><span>Ticket</span><span class="font-black">#${order.ticket}</span></div>
    <div class="flex justify-between text-[11px]"><span>Date</span><span>${formatStamp(order.time)}</span></div>
    <div class="flex justify-between text-[11px]"><span>Type</span><span>${order.orderType}</span></div>
    <div class="flex justify-between text-[11px]"><span>Payment</span><span>${escapeHtml(order.channel)}</span></div>
    <div class="border-t border-dashed border-slate-400 my-2"></div>
    ${rows}
    <div class="border-t border-dashed border-slate-400 my-2"></div>
    <div class="flex justify-between text-[11px]"><span>Subtotal</span><span>${usd(order.subtotal)}</span></div>
    ${order.discount > 0 ? `<div class="flex justify-between text-[11px]"><span>Discount</span><span>-${usd(order.discount)}</span></div>` : ''}
    <div class="flex justify-between font-black text-sm mt-1"><span>TOTAL USD</span><span>${usd(order.totalUsd)}</span></div>
    <div class="flex justify-between font-black text-[12px]"><span>TOTAL KHR</span><span>${khr(order.totalKhr)}</span></div>
    <div class="flex justify-between text-[10px] text-slate-600 mt-1"><span>Exchange</span><span>$1 = ${Number(order.fxRate).toLocaleString('en-US')} ៛</span></div>
    <div class="text-center text-[11px] mt-3 font-bold">Thank you! អរគុណ</div>
  `;
}

/* ---------- Shared UI ---------- */
function renderAll() {
  renderShop();
  renderCategories();
  renderDrinks();
  renderModifiers();
  renderOrderLines();
  renderDiscount();
  renderChannels();
}

let toastTimer = null;

function toast(message) {
  const el = document.getElementById('toast');
  el.textContent = message;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2200);
}

document.addEventListener('DOMContentLoaded', renderAll);
