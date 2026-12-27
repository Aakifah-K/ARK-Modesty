// ARK Modesty shop logic: loads the catalogue and settings, then runs filters, cart and WhatsApp checkout.
// The shop owner edits data/products.json and data/settings.json through the /admin page.
// Nothing in this file needs to change for everyday updates.

(function () {
  // Fabric and shade groups used for filtering. The /admin product form offers the same choices
  // (see admin/config.yml). Add a new group in both places if you ever need one.
  const FABRICS = [
    { id: 'chiffon', label: 'Chiffon' },
    { id: 'jersey',  label: 'Jersey' },
    { id: 'modal',   label: 'Modal' },
    { id: 'silk',    label: 'Silk satin' }
  ];
  const SHADES = [
    { id: 'blush',   label: 'Blush',   hex: '#D4A8AE' },
    { id: 'earth',   label: 'Earth',   hex: '#8C5A45' },
    { id: 'green',   label: 'Green',   hex: '#5E7A5C' },
    { id: 'blue',    label: 'Blue',    hex: '#6F8EA8' },
    { id: 'neutral', label: 'Neutral', hex: '#CFC3B2' },
    { id: 'deep',    label: 'Deep',    hex: '#2E2A40' }
  ];

  const STORE_KEY = 'ark-cart-v2';
  const $ = (id) => document.getElementById(id);
  const money = (n) => 'R' + Number(n).toLocaleString('en-ZA');
  const fabricLabel = (id) => (FABRICS.find((f) => f.id === id) || {}).label || id;
  const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const paragraphs = (text) => String(text || '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
    .map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('');

  let PRODUCTS = [];
  let SETTINGS = {};
  const state = { fabric: 'all', shade: 'all', cart: {} };
  const byId = (id) => PRODUCTS.find((p) => p.id === id);
  const yocoOn = () => !!SETTINGS.yoco_enabled && /^https:\/\/\S+$/.test(String(SETTINGS.yoco_link || '').trim());

  // ---- Loading -------------------------------------------------------------
  async function loadData() {
    if (window.ARK_DATA) return window.ARK_DATA; // used by the single-file preview
    const get = (path) => fetch(path, { cache: 'no-cache' }).then((r) => {
      if (!r.ok) throw new Error(path + ' ' + r.status);
      return r.json();
    });
    const [products, settings] = await Promise.all([get('data/products.json'), get('data/settings.json')]);
    return { products, settings };
  }

  function prepareProducts(list) {
    const seen = {};
    return (list || []).filter((p) => p && p.name && p.price != null).map((p) => {
      let id = slug(p.name + '-' + (p.colour || ''));
      seen[id] = (seen[id] || 0) + 1;
      if (seen[id] > 1) id += '-' + seen[id];
      return {
        id,
        name: p.name,
        colour: p.colour || '',
        hex: p.swatch_colour || '#D4A0A0',
        shade: p.shade || '',
        fabric: p.fabric || 'modal',
        size: p.size || '',
        price: Number(p.price) || 0,
        photo: p.photo || '',
        inStock: p.in_stock !== false,
        featured: !!p.featured
      };
    });
  }

  // ---- Settings: colours and text ------------------------------------------
  function applySettings(s) {
    const root = document.documentElement.style;
    if (s.colour_background && s.colour_text && s.colour_accent) {
      // Set on the page itself, so the owner's colours win over the built-in light and dark themes.
      root.setProperty('--bg', s.colour_background);
      root.setProperty('--ink', s.colour_text);
      root.setProperty('--rose', s.colour_accent);
      root.setProperty('--surface', `color-mix(in srgb, ${s.colour_background} 55%, white)`);
      root.setProperty('--muted', `color-mix(in srgb, ${s.colour_text} 68%, ${s.colour_background})`);
      root.setProperty('--line', `color-mix(in srgb, ${s.colour_accent} 30%, ${s.colour_background})`);
      root.setProperty('--rose-soft', `color-mix(in srgb, ${s.colour_accent} 25%, ${s.colour_background})`);
      root.setProperty('--accent', `color-mix(in srgb, ${s.colour_accent} 65%, ${s.colour_text})`);
      root.setProperty('--accent-ink', s.colour_background);
    }

    const setText = (id, value) => { if (value && $(id)) $(id).textContent = value; };
    setText('siteTagline', s.tagline);
    setText('footerTagline', s.tagline);
    setText('heroHeading', s.hero_heading);
    setText('heroText', s.hero_text);
    if (s.delivery_text != null) $('deliveryText').innerHTML = paragraphs(s.delivery_text);
    if (s.about_text != null) $('aboutText').innerHTML = paragraphs(s.about_text);

    const fee = Number(s.delivery_fee) || 0;
    const free = Number(s.free_delivery_from) || 0;
    $('deliveryFees').textContent = fee === 0
      ? 'Delivery is free on every order.'
      : `Delivery is ${money(fee)}` + (free > 0 ? `, and free on orders over ${money(free)}.` : '.');

    if (s.email) {
      $('footerEmail').textContent = s.email;
      $('footerEmail').href = 'mailto:' + s.email;
    }
    if (s.instagram) {
      const handle = String(s.instagram).replace(/^@/, '');
      $('footerInstagram').textContent = 'Instagram @' + handle;
      $('footerInstagram').href = 'https://instagram.com/' + encodeURIComponent(handle);
    }
    $('payChoice').hidden = !yocoOn();

    if (s.logo) {
      $('siteLogo').src = s.logo;
      $('siteLogo').hidden = false;
      $('siteMonogram').style.display = 'none';
    }
  }

  // ---- Filters -------------------------------------------------------------
  function matches(p) {
    return (state.fabric === 'all' || p.fabric === state.fabric) &&
           (state.shade === 'all' || p.shade === state.shade);
  }

  function buttonHTML(cls, attr, value, label, pressed, dot) {
    const dotHTML = dot ? `<span class="dot" style="--dot:${dot}" aria-hidden="true"></span>` : '';
    return `<button type="button" class="${cls}" data-${attr}="${value}" aria-pressed="${pressed}">${dotHTML}${label}</button>`;
  }

  function renderFilters() {
    const fabricsInUse = FABRICS.filter((f) => PRODUCTS.some((p) => p.fabric === f.id));
    const shadesInUse = SHADES.filter((s) => PRODUCTS.some((p) => p.shade === s.id));

    $('fabricFilters').innerHTML =
      buttonHTML('chip', 'fabric', 'all', 'All fabrics', state.fabric === 'all') +
      fabricsInUse.map((f) => buttonHTML('chip', 'fabric', f.id, f.label, state.fabric === f.id)).join('');

    $('shadeFilters').innerHTML =
      buttonHTML('chip', 'shade', 'all', 'All shades', state.shade === 'all') +
      shadesInUse.map((s) => buttonHTML('chip', 'shade', s.id, s.label, state.shade === s.id, s.hex)).join('');

    $('heroShades').innerHTML =
      shadesInUse.map((s) => buttonHTML('shade-btn', 'shade', s.id, s.label, state.shade === s.id, s.hex)).join('') +
      buttonHTML('shade-btn', 'shade', 'all', 'All', state.shade === 'all',
        'conic-gradient(' + (shadesInUse.length ? shadesInUse : SHADES).map((s) => s.hex).join(',') + ')');
  }

  function picture(p, cls) {
    return p.photo
      ? `<img class="${cls === 'thumb' ? 'thumb' : 'photo'}" src="${esc(p.photo)}" alt="${esc(p.name)} in ${esc(p.colour)}" loading="lazy">`
      : `<div class="cloth" data-fabric="${esc(p.fabric)}" style="--c:${esc(p.hex)}" role="img" aria-label="${esc(p.name)} in ${esc(p.colour)}"></div>`;
  }

  function renderGrid() {
    const list = PRODUCTS.filter(matches);
    $('productGrid').innerHTML = list.map((p) => `
      <li class="card${p.inStock ? '' : ' sold-out'}">
        ${picture(p)}
        <h3>${esc(p.name)}</h3>
        <p class="card-meta">${[esc(p.colour), esc(fabricLabel(p.fabric)).toLowerCase(), esc(p.size)].filter(Boolean).join(', ')}</p>
        <div class="card-foot">
          <span class="price">${money(p.price)}</span>
          ${p.inStock
            ? `<button type="button" class="add-btn" data-add="${p.id}" aria-label="Add ${esc(p.name)} in ${esc(p.colour)} to cart">Add to cart</button>`
            : `<button type="button" class="add-btn" disabled>Sold out</button>`}
        </div>
      </li>`).join('');

    $('emptyState').hidden = list.length > 0 || PRODUCTS.length === 0;
    $('resultCount').textContent = list.length === 1 ? '1 hijab' : `${list.length} hijabs`;
  }

  function renderHero() {
    const fallback = PRODUCTS.find((p) => p.featured) || PRODUCTS[0];
    if (!fallback) return;
    const pick = state.shade === 'all'
      ? fallback
      : PRODUCTS.find((p) => p.shade === state.shade && p.featured) || PRODUCTS.find((p) => p.shade === state.shade) || fallback;

    const drape = $('heroDrape');
    const photo = $('heroPhoto');
    if (pick.photo) {
      photo.src = pick.photo;
      photo.alt = `${pick.name} hijab in ${pick.colour}`;
      photo.hidden = false;
      drape.hidden = true;
    } else {
      photo.hidden = true;
      drape.hidden = false;
      drape.style.setProperty('--c', pick.hex);
      drape.dataset.fabric = pick.fabric;
      drape.setAttribute('aria-label', `${pick.name} hijab in ${pick.colour}`);
    }
    $('heroCaption').textContent = `${pick.name} in ${pick.colour}`;

    const link = $('heroLink');
    if (state.shade === 'all') {
      link.textContent = `Shop all ${PRODUCTS.length} hijabs`;
    } else {
      const n = PRODUCTS.filter((p) => p.shade === state.shade).length;
      const label = SHADES.find((s) => s.id === state.shade).label.toLowerCase();
      link.textContent = `Shop ${n} ${label} ${n === 1 ? 'hijab' : 'hijabs'}`;
    }
  }

  function renderShop() {
    renderFilters();
    renderGrid();
    renderHero();
  }

  document.addEventListener('click', (e) => {
    const shadeBtn = e.target.closest('[data-shade]');
    if (shadeBtn) {
      state.shade = shadeBtn.dataset.shade;
      if (shadeBtn.classList.contains('shade-btn')) state.fabric = 'all';
      renderShop();
      return;
    }
    const fabricBtn = e.target.closest('[data-fabric].chip');
    if (fabricBtn) {
      state.fabric = fabricBtn.dataset.fabric;
      renderShop();
      return;
    }
    const addBtn = e.target.closest('[data-add]');
    if (addBtn) {
      addToCart(addBtn.dataset.add);
      addBtn.textContent = 'Added';
      addBtn.classList.add('added');
      setTimeout(() => {
        addBtn.textContent = 'Add to cart';
        addBtn.classList.remove('added');
      }, 1200);
    }
  });

  $('clearFilters').addEventListener('click', () => {
    state.fabric = 'all';
    state.shade = 'all';
    renderShop();
  });

  // ---- Cart ----------------------------------------------------------------
  function loadCart() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
      const clean = {};
      Object.keys(saved).forEach((id) => {
        const p = byId(id);
        if (p && p.inStock && saved[id] > 0) clean[id] = saved[id];
      });
      return clean;
    } catch (e) {
      return {};
    }
  }
  function saveCart() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state.cart)); } catch (e) { /* storage unavailable */ }
  }

  function addToCart(id) {
    state.cart[id] = (state.cart[id] || 0) + 1;
    saveCart();
    renderCart();
  }
  function changeQty(id, delta) {
    const next = (state.cart[id] || 0) + delta;
    if (next <= 0) delete state.cart[id];
    else state.cart[id] = next;
    saveCart();
    renderCart();
  }

  function totals() {
    const fee = Number(SETTINGS.delivery_fee) || 0;
    const free = Number(SETTINGS.free_delivery_from) || 0;
    const subtotal = Object.keys(state.cart).reduce((sum, id) => sum + byId(id).price * state.cart[id], 0);
    const delivery = subtotal === 0 || (free > 0 && subtotal >= free) ? 0 : fee;
    return { subtotal, delivery, total: subtotal + delivery };
  }

  function renderCart() {
    const ids = Object.keys(state.cart);
    const count = ids.reduce((n, id) => n + state.cart[id], 0);
    $('cartCount').textContent = count;

    $('cartItems').innerHTML = ids.map((id) => {
      const p = byId(id);
      const q = state.cart[id];
      return `
        <li class="cart-item">
          ${p.photo ? picture(p, 'thumb') : `<div class="cloth" data-fabric="${esc(p.fabric)}" style="--c:${esc(p.hex)}" aria-hidden="true"></div>`}
          <div>
            <h3>${esc(p.name)}</h3>
            <p>${esc(p.colour)}</p>
            <div class="qty">
              <button type="button" data-qty="${id}" data-delta="-1" aria-label="Remove one ${esc(p.colour)}">&minus;</button>
              <span aria-label="Quantity">${q}</span>
              <button type="button" data-qty="${id}" data-delta="1" aria-label="Add one more ${esc(p.colour)}">+</button>
              <button type="button" class="link-btn remove" data-remove="${id}">Remove</button>
            </div>
          </div>
          <span class="line-total">${money(p.price * q)}</span>
        </li>`;
    }).join('');

    const t = totals();
    $('subtotal').textContent = money(t.subtotal);
    $('delivery-fee').textContent = t.subtotal === 0 ? money(0) : (t.delivery === 0 ? 'Free' : money(t.delivery));
    $('total').textContent = money(t.total);

    // The total may have changed, so hide any pay button shown for an earlier total.
    $('payPanel').hidden = true;

    const empty = ids.length === 0;
    $('cartEmpty').hidden = !empty;
    $('cartTotals').hidden = empty;
    $('checkoutForm').hidden = empty;
  }

  $('cartItems').addEventListener('click', (e) => {
    const q = e.target.closest('[data-qty]');
    if (q) { changeQty(q.dataset.qty, Number(q.dataset.delta)); return; }
    const r = e.target.closest('[data-remove]');
    if (r) { delete state.cart[r.dataset.remove]; saveCart(); renderCart(); }
  });

  // ---- Drawer --------------------------------------------------------------
  const drawer = $('cart');
  const backdrop = $('backdrop');
  const openBtn = $('cartOpen');

  function openCart() {
    drawer.inert = false;
    backdrop.hidden = false;
    drawer.classList.add('open');
    openBtn.setAttribute('aria-expanded', 'true');
    $('cartClose').focus();
  }
  function closeCart() {
    drawer.classList.remove('open');
    drawer.inert = true;
    backdrop.hidden = true;
    openBtn.setAttribute('aria-expanded', 'false');
    openBtn.focus();
  }

  openBtn.addEventListener('click', openCart);
  $('cartClose').addEventListener('click', closeCart);
  backdrop.addEventListener('click', closeCart);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawer.classList.contains('open')) closeCart();
  });

  // ---- Checkout via WhatsApp ----------------------------------------------
  $('checkoutForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const fields = ['fName', 'fPhone', 'fAddress', 'fCity'].map($);
    const missing = fields.filter((f) => !f.value.trim());
    fields.forEach((f) => f.setAttribute('aria-invalid', missing.includes(f) ? 'true' : 'false'));

    const err = $('formError');
    if (missing.length) {
      err.textContent = 'Fill in your name, phone number and full address so we can deliver your order.';
      err.hidden = false;
      missing[0].focus();
      return;
    }
    err.hidden = true;

    const t = totals();
    const lines = Object.keys(state.cart).map((id) => {
      const p = byId(id);
      const q = state.cart[id];
      return `- ${q} x ${p.name}, ${p.colour} (${money(p.price * q)})`;
    });

    const payByCard = yocoOn() && (form.querySelector('input[name="payment"]:checked') || {}).value === 'card';
    const payLine = yocoOn() ? [`Payment: ${payByCard ? 'Card (Yoco)' : 'EFT'}`] : [];

    const message = [
      'Hello ARK Modesty, I would like to order:',
      ...lines,
      '',
      `Subtotal: ${money(t.subtotal)}`,
      `Delivery: ${t.delivery === 0 ? 'Free' : money(t.delivery)}`,
      `Total: ${money(t.total)}`,
      ...payLine,
      '',
      `Name: ${form.name.value.trim()}`,
      `Phone: ${form.phone.value.trim()}`,
      `Address: ${form.address.value.trim()}, ${form.city.value.trim()}`
    ].join('\n');

    const number = String(SETTINGS.whatsapp_number || '').replace(/\D/g, '');
    window.open(`https://wa.me/${number}?text=${encodeURIComponent(message)}`, '_blank', 'noopener');
    if (payByCard) {
      $('payAmount').textContent = money(t.total);
      $('payAmount2').textContent = money(t.total);
      $('payLink').href = String(SETTINGS.yoco_link).trim();
      $('payPanel').hidden = false;
      $('formNote').textContent = 'WhatsApp has opened with your order. Tap send to place it, then pay below.';
      $('payPanel').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } else {
      $('payPanel').hidden = true;
      $('formNote').textContent = 'WhatsApp has opened with your order. Tap send to place it, and we will reply to confirm payment.';
    }
  });

  // ---- Start ---------------------------------------------------------------
  const year = $('year');
  if (year) year.textContent = new Date().getFullYear();

  loadData().then((data) => {
    SETTINGS = data.settings || {};
    PRODUCTS = prepareProducts(data.products && data.products.products);
    applySettings(SETTINGS);
    state.cart = loadCart();
    renderShop();
    renderCart();
  }).catch(() => {
    $('loadError').hidden = false;
    renderCart();
  });
})();
