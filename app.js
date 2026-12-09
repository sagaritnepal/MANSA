// Storefront core: catalogue, product cards, search, menus, wishlist, compare, cart and WhatsApp checkout.
// Each page adds its own script (home.js, catalog.js, …) that sets window.MansaPage = (M) => {…}.
(async () => {
  const { STORE } = window;
  const I = window.MansaIcons;
  window.MansaData.logVisit().catch(() => {});  // for the admin "Marketing" tab; never blocks the page

  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const $ = (id) => document.getElementById(id);
  const el = (tag, props = {}, ...kids) => {
    const n = Object.assign(document.createElement(tag), props);
    kids.flat().forEach((k) => k != null && k !== false && n.append(k));
    return n;
  };
  const html = (n, markup) => { n.innerHTML = markup; return n; };
  const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch { return fallback; } };
  const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} };

  // The catalogue comes from Supabase, or store.json (see data.js). collections.json holds the hand-picked lists.
  const [data, company, lists] = await Promise.all([
    window.MansaData.loadStore().catch((e) => { console.warn("Could not load products:", e.message); return {}; }),
    window.MansaData.loadCompany().catch(() => ({})),
    fetch("collections.json", { cache: "no-cache" }).then((r) => (r.ok ? r.json() : {})).catch(() => ({})),
  ]);
  // Company details from admin override the defaults in products.js (empty fields keep the default).
  for (const [k, v] of Object.entries(company || {})) {
    if (k === "schedule" ? v && Array.isArray(v.days) && v.days.length : v !== "" && v != null) STORE[k] = v;
  }
  const money = (n) => `${STORE.currency} ${n.toLocaleString("en-IN")}`;

  // A product's `price` is its regular price; `discount` (percent) lowers it. After this,
  // `price` is what the customer pays and `was` the struck-through regular price.
  const PRODUCTS = (Array.isArray(data.products) ? data.products : []).map((p) => {
    const d = Number(p.discount) || 0;
    if (d <= 0 || d >= 100) return { ...p, discount: 0 };
    return { ...p, discount: d, was: p.price, price: Math.round(p.price * (1 - d / 100)) };
  });
  const byId = new Map(PRODUCTS.map((p) => [p.id, p]));
  const find = (id) => byId.get(id);
  const pickIds = (ids) => [...new Set(Array.isArray(ids) ? ids : [])].map((id) => find(String(id).trim())).filter(Boolean);
  const off = (p) => Math.max(1, Math.round(p.discount));

  // ---------- Line illustrations (inherit text colour) ----------
  const S = 'fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"';
  const F = 'fill="currentColor"';
  const ART = {
    Cameras: `<svg viewBox="0 0 200 200" ${S}><rect x="28" y="62" width="144" height="92" rx="20"/><rect x="72" y="46" width="56" height="18" rx="6"/><circle cx="100" cy="108" r="36"/><circle cx="100" cy="108" r="22" ${F} opacity=".14"/><circle cx="100" cy="108" r="8" ${F} stroke="none"/><circle cx="150" cy="82" r="4" ${F} stroke="none"/></svg>`,
    Printers: `<svg viewBox="0 0 200 200" ${S}><rect x="56" y="30" width="88" height="52" rx="6"/><rect x="26" y="78" width="148" height="70" rx="16"/><rect x="54" y="122" width="92" height="52" rx="5" ${F} opacity=".1"/><rect x="54" y="122" width="92" height="52" rx="5"/><path d="M70 140h60M70 154h40"/><circle cx="150" cy="98" r="4" ${F} stroke="none"/></svg>`,
    "Toner & Ink": `<svg viewBox="0 0 200 200" ${S}><rect x="22" y="70" width="156" height="70" rx="35"/><path d="M62 70v70M138 70v70"/><rect x="82" y="52" width="36" height="18" rx="5"/><circle cx="100" cy="105" r="14" ${F} opacity=".14"/><path d="M100 96c5 6 8 10 8 14a8 8 0 0 1-16 0c0-4 3-8 8-14Z" ${F} stroke="none"/></svg>`,
    "Computer Hardware": `<svg viewBox="0 0 200 200" ${S}><rect x="54" y="54" width="92" height="92" rx="14"/><rect x="78" y="78" width="44" height="44" rx="8" ${F} opacity=".14"/><rect x="78" y="78" width="44" height="44" rx="8"/><path d="M78 54V32M100 54V32M122 54V32M78 146v22M100 146v22M122 146v22M54 78H32M54 100H32M54 122H32M146 78h22M146 100h22M146 122h22"/></svg>`,
  };
  const artFor = (category) => ART[category] || ART[{ "CCTV & Security": "Cameras", Cameras: "Cameras" }[category]] || ART["Computer Hardware"];

  // Products without a photo get a matching illustration (first rule that fits wins).
  const PLACEHOLDERS = [
    [/\b(dvr|nvr|xvr)\b/i, "hik-dvr"],
    [/\b(dome|turret|eyeball)\b/i, "hik-dome", /CCTV/],
    [/\b(bullet|ptz|ip camera|cctv|camera)\b/i, "hik-bullet", /CCTV/],
    [/webcam/i, "cam4"],
    [/\b(toner|cartridge|drum unit)\b/i, "ton1"],
    [/\b(ink bottle|ink refill|refill ink|\bink\b)/i, "ton3"],
    [/\b(receipt|thermal|barcode|label) printer|pos printer/i, "prn3"],
    [/\b(ink ?tank|inkjet|all[- ]in[- ]one printer)/i, "prn2"],
    [/printer|laserjet|\bmfp\b/i, "prn1"],
    [/\b(macbook|laptop|notebook|chromebook|vivobook|zenbook|ideapad|thinkpad|inspiron|vostro|latitude|pavilion|aspire|nitro|predator|swift|rog|tuf|legion|yoga)\b/i, "laptop", /Laptops|Apple/],
    [/\b(iphone|ipad|phone|tablet|\btab\b|galaxy tab)\b/i, "phone"],
    [/\b(smart ?watch|watch|fitness band)\b/i, "watch"],
    [/\b(imac|desktop|all[- ]in[- ]one|aio|mini pc|tower)\b/i, "desktop", /Desktops|Apple/],
    [/\b(keyboard|mouse|combo)\b/i, "hw4"],
    [/\b(monitor|display)\b/i, "hw3", /Monitors/],
    [/\b(router|switch|access point|wi-?fi|poe|lan|ethernet|rj45|cat ?6|fiber|ont|onu)\b/i, "hw5", /Networking/],
    [/\b(ram|ddr\d|so-?dimm)\b/i, "hw2"],
    [/\b(ssd|hdd|nvme|hard (disk|drive)|pen ?drive|flash drive|memory card|micro ?sd|sd card|storage)\b/i, "hw1"],
    [/\b(ups|inverter|battery|stabili[sz]er|surge|power strip)\b/i, "hw6"],
    [/\b(headphones?|headset|earbuds?|earphones?|speakers?|soundbar|microphone|\bmic\b|airpods|tws)\b/i, "audio"],
    [/\b(charger|adapter|cable|hub|dock|power ?bank|converter|usb)\b/i, "charger"],
  ];
  // Used when nothing in the name matches.
  const CATEGORY_PLACEHOLDER = { Laptops: "laptop", Monitors: "hw3", Networking: "hw5", Storage: "hw1", "Power & UPS": "hw6",
    Audio: "audio", Desktops: "desktop", "Chargers & Adapters": "charger" };
  const phCache = new Map();
  const placeholderFor = (p) => {
    if (!phCache.has(p.id)) {
      const hit = PLACEHOLDERS.find(([re, , cat]) => re.test(p.name) && (!cat || cat.test(p.category)));
      const img = hit ? hit[1] : CATEGORY_PLACEHOLDER[p.category];
      phCache.set(p.id, img ? `images/${img}.svg` : null);
    }
    return phCache.get(p.id);
  };

  // ---------- Categories, subcategories, brands ----------
  const countBy = (items, key) => items.reduce((m, p) => (key(p) ? m.set(key(p), (m.get(key(p)) || 0) + 1) : m), new Map());
  const catSize = countBy(PRODUCTS, (p) => p.category);
  const CATS = [...catSize.keys()].sort((a, b) => (a === "Other") - (b === "Other") || catSize.get(b) - catSize.get(a));
  const BRANDS = [...countBy(PRODUCTS, (p) => p.brand).keys()].sort((a, b) => a.localeCompare(b));
  // Subcategories are worked out from product names.
  const SUBS = {
    Laptops: { Gaming: /gaming|nitro|predator|\brog\b|\btuf\b|legion|victus|\bloq\b|katana/i, Business: /thinkpad|latitude|expertbook|vostro|probook|travelmate/i },
    Desktops: { "All-in-One": /all[- ]in[- ]one|\baio\b/i, "Towers & mini PCs": /tower|mini pc|veriton|optiplex/i },
    Monitors: { Gaming: /gaming/i, Curved: /curved/i, "Interactive displays": /interactive/i },
    "CCTV & Security": { "Dome cameras": /dome|turret/i, "Bullet cameras": /bullet/i, Recorders: /\b(nvr|dvr|xvr)\b/i, "Wi-Fi cameras": /ezviz|wi-?fi/i, "Access & attendance": /attendance|access (control|terminal)|intercom/i },
    Networking: { Switches: /switch/i, Routers: /router/i, "Access points": /access point/i, Cables: /cable|cat ?[5-8]\b/i, "Adapters & hubs": /adapter|\bhub\b/i },
    "PC Components": { "Graphics cards": /graphics? card|geforce|\brtx\b|\bgtx\b/i, Motherboards: /motherboard/i, Memory: /\bram\b|ddr\d/i, "Cases": /\bcase\b|casing|cabinet/i, "Power supplies": /power supply|\bpsu\b/i, Cooling: /cooler|\bfan\b/i },
    Storage: { SSD: /\bssd\b|nvme/i, "Hard disks": /\bhdd\b|hard (disk|drive)/i, "Pen drives": /pen ?drive|flash drive/i, "Memory cards": /memory card|micro ?sd|sdxc|sdhc/i },
    Accessories: { Mice: /\bmouse\b/i, Keyboards: /keyboard/i, Combos: /combo/i, "Bags & sleeves": /\bbag\b|backpack|sleeve/i },
    Audio: { Speakers: /speaker|soundbar/i, Headphones: /headphone|headset/i, Earbuds: /earbud|earphone|airpods/i, Microphones: /microphone|\bmic\b/i },
    Peripherals: { Printers: /printer/i, Projectors: /projector/i, Scanners: /scanner/i, "Ink & toner": /\bink\b|toner|cartridge/i },
  };
  const subsFor = (cat) => Object.entries(SUBS[cat] || {})
    .map(([name, re]) => ({ name, re, n: PRODUCTS.filter((p) => p.category === cat && re.test(p.name)).length }))
    .filter((s) => s.n);

  // ---------- Collections (only real data: nothing is guessed) ----------
  const featIds = Array.isArray(data.featured) ? data.featured : String(data.featured || STORE.featured || "").split(",");
  const featured = pickIds(featIds.map((x) => String(x).trim()));
  const condition = lists.condition || {};
  const byCondition = (type) => PRODUCTS.filter((p) => condition[p.id] && condition[p.id].type === type);
  const COLLECTIONS = [
    { key: "offers", title: "Special Offers", blurb: "Products with a discount on their regular price.", items: PRODUCTS.filter((p) => p.discount).sort((a, b) => b.discount - a.discount) },
    { key: "featured", title: "Featured Products", blurb: "Hand-picked by our team.", items: featured },
    { key: "budget", title: "Budget-Friendly", blurb: "Useful tech at easy prices.", items: PRODUCTS.filter((p) => p.price > 0 && p.price <= 5000) },
    { key: "combos", title: "Combos & Bundles", blurb: "Sets sold together.", items: PRODUCTS.filter((p) => /\b(combo|bundle)\b/i.test(p.name)) },
    { key: "bestsellers", title: "Best Sellers", blurb: "What our customers buy most.", items: pickIds(lists.bestSellers) },
    { key: "new", title: "New Arrivals", blurb: "Recently added to our shelves.", items: pickIds(lists.newArrivals) },
    { key: "trending", title: "Trending Now", blurb: "Getting the most interest right now.", items: pickIds(lists.trending) },
    { key: "staff", title: "Staff Picks", blurb: "What our technicians recommend.", items: pickIds(lists.staffPicks) },
    { key: "clearance", title: "Clearance Sale", blurb: "Last pieces at reduced prices.", items: pickIds(lists.clearance) },
    { key: "refurbished", title: "Refurbished", blurb: "Tested and restored, with the condition stated.", items: byCondition("refurbished") },
    { key: "openbox", title: "Open-Box", blurb: "Opened packaging, with the condition stated.", items: byCondition("open-box") },
  ];
  const collection = (key) => COLLECTIONS.find((c) => c.key === key);
  const listed = (key) => new Set(((collection(key) || {}).items || []).map((p) => p.id));
  const BADGE_SETS = [["bestsellers", "BEST SELLER"], ["new", "NEW ARRIVAL"], ["trending", "TRENDING"]].map(([k, label]) => [listed(k), label]);
  function badgesFor(p) {
    const out = [];
    if (p.discount) out.push([`-${off(p)}%`, "sale"]);
    const c = condition[p.id];
    if (c) out.push([c.type === "open-box" ? "OPEN BOX" : "REFURBISHED", "cond"]);
    if (p.badge === "New") out.push(["NEW ARRIVAL", ""]);
    if (p.badge === "Best seller") out.push(["BEST SELLER", ""]);
    BADGE_SETS.forEach(([set, label]) => { if (set.has(p.id) && !out.some(([t]) => t === label)) out.push([label, ""]); });
    return out.slice(0, 2);
  }

  // ---------- Descriptions: "Key: value" lines become specifications ----------
  function details(p) {
    const specs = (p.specs || []).map(([k, v]) => [k, v]);
    const bullets = [];
    String(p.description || "").split("\n").map((l) => l.trim()).filter(Boolean).forEach((line) => {
      const m = line.match(/^([A-Za-z][^:]{1,30}?)\s*:\s*(.+)$/);
      if (m && !/^https?$/i.test(m[1])) specs.push([m[1].trim(), m[2].trim()]);
      else if (!/^(key )?(specifications?|features?)\s*:?$/i.test(line)) bullets.push(line);
    });
    const warranty = [...bullets, ...specs.map(([k, v]) => `${k}: ${v}`)].filter((l) => /warranty/i.test(l));
    return { specs, bullets, warranty };
  }

  // ---------- Saved lists ----------
  const WISH_KEY = "mansa-wishlist", CMP_KEY = "mansa-compare", SEEN_KEY = "mansa-recent", CART_KEY = "mansa-cart";
  let wish = read(WISH_KEY, []).filter(find);
  let compare = read(CMP_KEY, []).filter(find).slice(0, 4);
  let cart = read(CART_KEY, {});
  const save = () => write(CART_KEY, cart);
  const listeners = [];
  const recent = () => pickIds(read(SEEN_KEY, []));
  const markSeen = (id) => write(SEEN_KEY, [id, ...read(SEEN_KEY, []).filter((x) => x !== id)].slice(0, 12));

  function syncSaved() {
    for (const [badge, n] of [["wish-count", wish.length], ["cmp-count", compare.length]]) {
      $(badge).textContent = n; $(badge).hidden = !n;
    }
    document.querySelectorAll("[data-wish]").forEach((b) => b.setAttribute("aria-pressed", String(wish.includes(b.dataset.wish))));
    document.querySelectorAll("[data-cmp]").forEach((b) => b.setAttribute("aria-pressed", String(compare.includes(b.dataset.cmp))));
    renderTray();
  }
  function toggleWish(id) {
    const had = wish.includes(id);
    wish = had ? wish.filter((x) => x !== id) : [id, ...wish];
    write(WISH_KEY, wish);
    syncSaved(); listeners.forEach((fn) => fn("wish"));
    toast(had ? "Removed from wishlist" : "Saved to wishlist");
  }
  function toggleCompare(id) {
    if (compare.includes(id)) compare = compare.filter((x) => x !== id);
    else if (compare.length >= 4) { toast("You can compare up to 4 products"); return; }
    else compare = [...compare, id];
    write(CMP_KEY, compare);
    syncSaved(); listeners.forEach((fn) => fn("compare"));
  }
  function renderTray() {
    const t = $("tray");
    const show = compare.length > 0 && !document.body.hasAttribute("data-no-tray");
    t.hidden = !show;
    document.body.classList.toggle("has-tray", show);
    if (!show) return;
    const clear = el("button", { type: "button", className: "link", textContent: "Clear" });
    clear.onclick = () => { compare = []; write(CMP_KEY, compare); syncSaved(); listeners.forEach((fn) => fn("compare")); };
    t.replaceChildren(
      el("div", { className: "tray-items" }, ...compare.map((id) => {
        const p = find(id);
        const x = el("button", { type: "button", textContent: "×", ariaLabel: `Remove ${p.name} from compare` });
        x.onclick = () => toggleCompare(id);
        return el("span", { className: "tray-item", title: p.name }, thumbFor(p), x);
      })),
      el("span", { className: "tray-n", textContent: `${compare.length} of 4` }),
      clear,
      el("a", { className: "btn sm", href: "compare.html", textContent: "Compare" }));
  }

  // ---------- Product cards ----------
  const link = (p) => `product.html?id=${encodeURIComponent(p.id)}`;

  // Per-product image size, orientation and fit, set in the admin panel.
  function applyImgStyle(img, p) {
    const z = (p.imgScale || 100) / 100;
    if (p.imgRotate) img.style.rotate = `${p.imgRotate}deg`;
    if (z !== 1 || p.imgFlip) img.style.scale = `${p.imgFlip ? -z : z} ${z}`;
    if (p.imgFit) img.style.objectFit = p.imgFit;
  }
  function mediaFor(p, { eager = false } = {}) {
    const m = el("div", { className: "media" });
    const src = p.image || placeholderFor(p);
    if (!src) return html(m, artFor(p.category));
    const img = el("img", { alt: p.image ? p.name : "", loading: eager ? "eager" : "lazy", decoding: "async", width: 512, height: 512 });
    m.classList.add(p.image ? "photo" : "ph", "loading");
    img.onload = img.onerror = () => m.classList.remove("loading");
    img.src = src;
    if (p.image) applyImgStyle(img, p);
    m.append(img);
    return m;
  }
  function priceEl(p) {
    const s = el("div", { className: "price" + (p.was ? " sale" : "") }, el("b", { textContent: money(p.price) }));
    if (p.was) s.append(el("s", { textContent: money(p.was) }));
    return s;
  }
  const badgeEls = (p) => el("div", { className: "badges" }, ...badgesFor(p).map(([t, cls]) => el("span", { className: `badge ${cls}`.trim(), textContent: t })));
  function iconToggle(kind, p) {
    const wishing = kind === "wish";
    const b = html(el("button", { type: "button", className: `round ${kind}`, title: wishing ? "Wishlist" : "Compare" }), wishing ? I.heart : I.compare);
    b.dataset[kind === "wish" ? "wish" : "cmp"] = p.id;
    b.setAttribute("aria-label", wishing ? `Save ${p.name} to wishlist` : `Compare ${p.name}`);
    b.setAttribute("aria-pressed", String((wishing ? wish : compare).includes(p.id)));
    b.onclick = (e) => { e.preventDefault(); (wishing ? toggleWish : toggleCompare)(p.id); };
    return b;
  }
  function card(p) {
    const d = details(p);
    const model = (d.specs.find(([k]) => /^model( no\.?| number)?$/i.test(k)) || [])[1];
    const quick = el("button", { type: "button", className: "qv-btn", textContent: "Quick view" });
    quick.onclick = () => openQuick(p);
    const add = el("button", { type: "button", className: "btn sm add", textContent: "Add to cart" });
    add.onclick = () => addToCart(p.id, 1);
    const shot = el("a", { className: "shot", href: link(p), tabIndex: -1 }, mediaFor(p));
    shot.setAttribute("aria-hidden", "true");
    return el("article", { className: "card" },
      el("div", { className: "card-top" }, shot, badgeEls(p), el("div", { className: "card-tools" }, iconToggle("wish", p), iconToggle("cmp", p)), quick),
      el("div", { className: "info" },
        el("div", { className: "brand", textContent: p.brand || (p.category === "Other" ? "" : p.category) }),
        el("h3", {}, el("a", { href: link(p), textContent: p.name })),
        model ? el("div", { className: "model", textContent: `Model: ${model}` }) : null,
        priceEl(p),
        add));
  }
  const skeletons = (n) => Array.from({ length: n }, () => html(el("div", { className: "card skel" }), "<i></i><b></b><b></b>"));
  const fill = (node, items) => { node.replaceChildren(...items.map(card)); syncSaved(); };

  // ---------- Quick view ----------
  function openQuick(p) {
    let qty = 1;
    const dlg = $("quick");
    const d = details(p);
    const qtyEl = el("span", { textContent: "1" });
    const minus = el("button", { type: "button", textContent: "−", ariaLabel: "Decrease" });
    const plus = el("button", { type: "button", textContent: "+", ariaLabel: "Increase" });
    minus.onclick = () => { qty = Math.max(1, qty - 1); qtyEl.textContent = qty; };
    plus.onclick = () => { qty += 1; qtyEl.textContent = qty; };
    const add = el("button", { className: "btn", type: "button", textContent: "Add to cart" });
    add.onclick = () => { addToCart(p.id, qty); dlg.close(); };
    const close = el("button", { className: "icon qv-close", type: "button", textContent: "×", ariaLabel: "Close" });
    close.onclick = () => dlg.close();
    const points = [...d.specs.map(([k, v]) => `${k}: ${v}`), ...d.bullets].slice(0, 6);
    dlg.replaceChildren(el("div", { className: "qv" },
      el("div", { className: "qv-media" }, mediaFor(p, { eager: true }), badgeEls(p)),
      el("div", { className: "qv-body" },
        close,
        el("div", { className: "brand", textContent: p.brand ? `${p.brand} · ${p.category}` : p.category }),
        el("h3", { textContent: p.name }),
        priceEl(p),
        el("ul", { className: "ticks" }, ...points.map((t) => el("li", { textContent: t }))),
        el("a", { className: "more", href: link(p), textContent: "View full details →" }),
        el("div", { className: "qv-actions" }, el("div", { className: "qty" }, minus, qtyEl, plus), add))));
    if (!dlg.open) {
      try { dlg.showModal(); } catch { return; }  // e.g. another popup is still open
      quickLocked = true;
      lockScroll();
    }
  }
  $("quick").addEventListener("click", (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); });
  // Release the page when the popup closes, however it closes (×, backdrop, Esc, Add to cart).
  let quickLocked = false;
  const releaseQuick = () => { if (quickLocked && !$("quick").open) { quickLocked = false; unlockScroll(); } };
  $("quick").addEventListener("close", releaseQuick);
  new MutationObserver(releaseQuick).observe($("quick"), { attributes: true, attributeFilter: ["open"] });

  // ---------- Search (all words must match) and autocomplete ----------
  const hay = new Map();
  const textOf = (p) => {
    if (!hay.has(p.id)) hay.set(p.id, { top: `${p.name} ${p.brand || ""} ${p.category}`.toLowerCase(), all: `${p.name} ${p.brand || ""} ${p.category} ${p.description}`.toLowerCase() });
    return hay.get(p.id);
  };
  const words = (q) => q.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = (p, q) => words(q).every((w) => textOf(p).all.includes(w));

  const input = $("q"), box = $("ac");
  let active = -1;
  const closeAc = () => { box.hidden = true; active = -1; };
  function suggest() {
    const q = input.value.trim();
    if (q.length < 2) return closeAc();
    const w = words(q);
    const top = PRODUCTS.filter((p) => w.every((x) => textOf(p).top.includes(x)));
    const hits = (top.length ? top : PRODUCTS.filter((p) => matches(p, q))).slice(0, 6);
    const cats = CATS.filter((c) => c.toLowerCase().includes(q.toLowerCase())).slice(0, 2)
      .map((c) => el("a", { className: "ac-tag", href: `shop.html?cat=${encodeURIComponent(c)}`, textContent: c }));
    const brands = BRANDS.filter((b) => b.toLowerCase().startsWith(q.toLowerCase())).slice(0, 3)
      .map((b) => el("a", { className: "ac-tag", href: `shop.html?brand=${encodeURIComponent(b)}`, textContent: b }));
    box.replaceChildren(
      cats.length || brands.length ? el("div", { className: "ac-tags" }, ...cats, ...brands) : "",
      ...hits.map((p) => el("a", { className: "ac-row", href: link(p) }, thumbFor(p),
        el("span", {}, el("b", { textContent: p.name }), el("small", { textContent: money(p.price) })))),
      hits.length ? el("a", { className: "ac-all", href: `shop.html?q=${encodeURIComponent(q)}`, textContent: `See all results for “${q}” →` })
        : el("p", { className: "ac-none", textContent: `No products match “${q}”.` }));
    box.hidden = false;
    active = -1;
  }
  input.addEventListener("input", suggest);
  input.addEventListener("focus", suggest);
  input.addEventListener("keydown", (e) => {
    const rows = [...box.querySelectorAll("a")];
    if (e.key === "Escape") return closeAc();
    if (box.hidden || !rows.length) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      active = (active + (e.key === "ArrowDown" ? 1 : -1) + rows.length) % rows.length;
      rows.forEach((r, i) => r.classList.toggle("on", i === active));
      rows[active].scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter" && active >= 0) { e.preventDefault(); location.href = rows[active].href; }
  });
  $("search-form").addEventListener("submit", (e) => { if (!input.value.trim()) { e.preventDefault(); input.focus(); } });
  document.addEventListener("click", (e) => { if (!e.target.closest("#search-form")) closeAc(); });

  // ---------- Mega menu (desktop) ----------
  const mega = $("mega");
  const catUrl = (cat, extra = "") => `shop.html?cat=${encodeURIComponent(cat)}${extra}`;
  const withPhoto = (items) => items.filter((p) => p.image);
  const col = (title, links) => (links.length ? el("div", { className: "mega-col" }, el("h4", { textContent: title }), ...links) : null);
  const a = (href, textContent) => el("a", { href, textContent });
  function megaFor(key) {
    let cols, shots, allHref, allText;
    if (key === "all") {
      cols = [col("Categories", CATS.slice(0, 10).map((c) => a(catUrl(c), c))),
        col("More", CATS.slice(10).map((c) => a(catUrl(c), c))),
        col("Collections", COLLECTIONS.filter((c) => c.items.length).map((c) => a(`shop.html?c=${c.key}`, c.title)))];
      shots = withPhoto(featured.concat(collection("offers").items)).slice(0, 2);
      allHref = "shop.html"; allText = `All ${PRODUCTS.length.toLocaleString("en-IN")} products →`;
    } else {
      const items = PRODUCTS.filter((p) => p.category === key);
      if (!items.length) return null;
      const brands = [...countBy(items, (p) => p.brand)].sort((x, y) => y[1] - x[1]).slice(0, 7);
      cols = [col("Shop by type", subsFor(key).map((s) => a(catUrl(key, `&type=${encodeURIComponent(s.name)}`), s.name))),
        col("Popular brands", brands.map(([b]) => a(catUrl(key, `&brand=${encodeURIComponent(b)}`), b)))];
      // one mid-priced product from each of the first types, else from the category
      const middle = (list) => { const s = withPhoto(list).sort((x, y) => x.price - y.price); return s[Math.floor(s.length / 2)]; };
      shots = [...new Set([...subsFor(key).map((s) => middle(items.filter((p) => s.re.test(p.name)))), middle(items)].filter(Boolean))].slice(0, 3);
      allHref = catUrl(key); allText = `All ${key} (${items.length}) →`;
    }
    return el("div", { className: "wrap mega-in" }, ...cols,
      el("div", { className: "mega-shots" }, ...shots.map((p) => el("a", { href: link(p) }, mediaFor(p), el("span", { textContent: p.name })))),
      el("a", { className: "mega-all", href: allHref, textContent: allText }));
  }
  let megaTimer = 0, megaKey = "";
  const closeMega = () => { mega.hidden = true; megaKey = ""; };
  function openMega(key) {
    if (!matchMedia("(hover: hover) and (min-width: 1000px)").matches) return;
    if (!key) return closeMega();
    if (key !== megaKey) {
      const content = megaFor(key);
      if (!content) return closeMega();
      mega.replaceChildren(content);
      megaKey = key;
    }
    mega.hidden = false;
  }
  const catnav = $("catnav");
  catnav.addEventListener("mouseover", (e) => {
    const t = e.target.closest(".catnav > .wrap > a");
    clearTimeout(megaTimer);  // moving within the menu keeps it open
    if (t) megaTimer = setTimeout(() => openMega(t.dataset.menu), megaKey ? 60 : 160);
  });
  catnav.addEventListener("mouseleave", () => { clearTimeout(megaTimer); megaTimer = setTimeout(closeMega, 200); });
  catnav.addEventListener("focusin", (e) => { const t = e.target.closest(".catnav > .wrap > a"); if (t) openMega(t.dataset.menu); });
  catnav.addEventListener("focusout", (e) => { if (!catnav.contains(e.relatedTarget)) closeMega(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeMega(); });
  const here = new URLSearchParams(location.search).get("cat");
  catnav.querySelectorAll(".wrap > a").forEach((n) => {
    const u = new URL(n.href);
    const isHere = (n.dataset.menu && n.dataset.menu === here) || (u.pathname === location.pathname && !location.search && !u.hash);
    if (isHere && !/index\.html$|\/$/.test(u.pathname)) n.setAttribute("aria-current", "page");
  });

  // ---------- Mobile menu ----------
  const mnav = $("mnav");
  const group = (title, links, open) => el("details", { open }, el("summary", { textContent: title }), ...links);
  const mclose = el("button", { type: "button", className: "icon", textContent: "×", ariaLabel: "Close menu" });
  mnav.append(
    el("div", { className: "mnav-head" }, el("strong", { textContent: "Menu" }), mclose),
    el("div", { className: "mnav-body" },
      group("Categories", [a("shop.html", "All products"), ...CATS.map((c) => a(catUrl(c), c))], true),
      group("Collections", COLLECTIONS.filter((c) => c.items.length).map((c) => a(`shop.html?c=${c.key}`, c.title))),
      a("services.html", "IT services"), a("index.html#about", "About us"),
      a("wishlist.html", "Wishlist"), a("compare.html", "Compare products")));
  function setMenu(open) {
    if (open === mnav.classList.contains("open")) return;
    mnav.classList.toggle("open", open);
    mnav.setAttribute("aria-hidden", String(!open));
    $("menu-btn").setAttribute("aria-expanded", String(open));
    $("overlay").classList.toggle("open", open);
    if (open) { lockScroll(); mclose.focus({ preventScroll: true }); } else unlockScroll();
  }
  $("menu-btn").onclick = () => setMenu(true);
  mclose.onclick = () => setMenu(false);
  mnav.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });

  // ---------- Account (Google sign-in, see auth.js) ----------
  if (window.MANSA_GOOGLE_CLIENT_ID) {
    $("acct").hidden = false;
    const menu = $("acct-menu"), btn = $("account-btn");
    const user = () => (window.MansaUser ? window.MansaUser() : null);
    const label = () => { const u = user(); $("account-label").textContent = u ? String(u.name || "Account").split(" ")[0] : "Sign in"; btn.classList.toggle("signed", Boolean(u)); };
    btn.addEventListener("click", () => {
      const u = user();  // guests are stopped by auth.js first, which signs them in and clicks again
      if (!u) return;
      label();
      const out = el("button", { type: "button", className: "link", textContent: "Sign out" });
      out.onclick = () => { try { localStorage.removeItem("mansa-google-user"); } catch {} menu.hidden = true; label(); };
      menu.replaceChildren(el("b", { textContent: u.name || "" }), el("small", { textContent: u.email || "" }), a("wishlist.html", "My wishlist"), out);
      menu.hidden = !menu.hidden;
    });
    document.addEventListener("click", (e) => { if (!e.target.closest("#acct")) menu.hidden = true; });
    setTimeout(label, 0);  // auth.js loads after this file
  }

  // ---------- Company details in the top bar and footer ----------
  const tel = `tel:${STORE.phone.replace(/[^+\d]/g, "")}`;
  const waLink = (text) => `https://wa.me/${STORE.whatsapp}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
  const offers = collection("offers").items.length;
  const messages = [
    offers ? `<a href="shop.html?c=offers">Special offers on ${offers.toLocaleString("en-IN")} products →</a>` : "",
    `<span>Order on WhatsApp: delivery or pick-up in ${esc(STORE.area || "store")}</span>`,
    `<a href="services.html">CCTV, networking and repair: ask for a quote →</a>`,
  ].filter(Boolean);
  $("announce").innerHTML = `<div class="wrap">
      <span class="tb-side">${esc(STORE.hours)}</span>
      <span class="tb-msg" id="tb-msg">${messages[0]}</span>
      <a class="tb-side" href="${tel}">${esc(STORE.phone)}</a></div>`;
  if (messages.length > 1) {
    let m = 0;
    setInterval(() => { if (document.hidden) return; m = (m + 1) % messages.length; $("tb-msg").innerHTML = messages[m]; }, 5000);
  }
  $("hdr-call").href = tel;
  $("legal").textContent = `© ${new Date().getFullYear()} ${STORE.legalName}`;
  $("foot-legal").textContent = STORE.legalName;
  $("foot-tagline").textContent = STORE.tagline || "";
  $("pickup-label").textContent = `Pick up in ${STORE.area || "store"}`;
  // Placeholder addresses (name@something.test) are never shown to customers.
  if (STORE.email && !/\.(test|example|invalid|local)$/i.test(STORE.email)) {
    $("email-link").hidden = false;
    $("email-link").href = `mailto:${STORE.email}`;
    $("email-link").textContent = STORE.email;
  }
  const socials = [["facebook", "Facebook"], ["instagram", "Instagram"]].filter(([k]) => STORE[k]);
  $("socials").hidden = !socials.length;
  $("socials").replaceChildren(...socials.map(([k, text]) => el("a", { href: STORE[k], target: "_blank", rel: "noopener", textContent: `${text} ↗` })));
  $("wa-link").href = waLink();
  $("phone").href = tel;
  $("phone").textContent = STORE.phone;
  $("address").textContent = STORE.address;
  $("hours").textContent = STORE.closedDay ? `${STORE.hours} (closed ${STORE.closedDay})` : STORE.hours;
  $("directions").href = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${STORE.legalName || STORE.name} ${STORE.address}`)}`;
  // Open / closed indicator, evaluated in Nepal time
  (() => {
    const parts = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Kathmandu", weekday: "short", hour: "numeric", hour12: false })
      .formatToParts(new Date()).reduce((o, x) => (o[x.type] = x.value, o), {});
    const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(parts.weekday);
    const hour = Number(parts.hour) % 24;
    const { days, open, close } = STORE.schedule;
    const isOpen = days.includes(day) && hour >= open && hour < close;
    $("open-status").textContent = isOpen ? "Open now" : "Closed now";
    $("open-status").classList.add(isOpen ? "open" : "closed");
  })();
  const hdr = $("hdr");
  const onScroll = () => hdr.classList.toggle("scrolled", scrollY > 8);
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- Bag ----------
  const EASE_OUT = "cubic-bezier(.22, 1, .36, 1)";
  const WA_ICON = '<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8h14l-1 12H6L5 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>';
  const entries = () => Object.entries(cart).map(([id, qty]) => ({ p: find(id), qty })).filter((e) => e.p);
  const total = () => entries().reduce((s, e) => s + e.p.price * e.qty, 0);
  const lineEls = new Map();
  let orderNote = "";

  function addToCart(id, n, { silent = false } = {}) {
    cart[id] = (cart[id] || 0) + n;
    save(); renderCart();
    if (!silent) toast(`Added to cart: ${find(id).name}`);
  }
  function setQty(id, q) {
    if (q <= 0) delete cart[id]; else cart[id] = q;
    save(); renderCart();
  }

  function thumbFor(p) {
    const t = el("div", { className: "thumb" });
    if (p.image || placeholderFor(p)) t.append(el("img", { src: p.image || placeholderFor(p), alt: "" }));
    else t.innerHTML = artFor(p.category);
    return t;
  }

  function buildLine(p) {
    const minus = el("button", { type: "button", textContent: "−", ariaLabel: "Decrease quantity" });
    const plus = el("button", { type: "button", textContent: "+", ariaLabel: "Increase quantity" });
    const rm = el("button", { className: "remove", type: "button", textContent: "×", ariaLabel: `Remove ${p.name}` });
    const qtyEl = el("span");
    const amount = el("div", { className: "amount" });
    minus.onclick = () => setQty(p.id, (cart[p.id] || 0) - 1);
    plus.onclick = () => setQty(p.id, (cart[p.id] || 0) + 1);
    rm.onclick = () => setQty(p.id, 0);
    const node = el("div", { className: "line" },
      thumbFor(p),
      el("div", { className: "meta" },
        el("div", { className: "top" },
          el("div", {}, el("a", { className: "name", href: link(p), textContent: p.name }), el("div", { className: "cat", textContent: p.category })),
          rm),
        el("div", { className: "bottom" },
          el("div", { className: "qty" }, minus, qtyEl, plus),
          amount)));
    node._qty = qtyEl;
    node._amount = amount;
    return node;
  }

  // Browsers may never start an animation on a hidden element (the closed bag), which would leave
  // the row stuck at its first keyframe: invisible. So only animate visible rows, and force any
  // animation that hasn't finished in time to its end.
  const settle = (a, ms, done) => setTimeout(() => {
    if (a.playState === "finished") return;
    try { a.finish(); } catch { a.cancel(); }
    if (done) done();
  }, ms);
  function enterLine(node, delay = 0) {
    if (reduceMotion || !node.animate || !$("drawer").classList.contains("open")) return;
    node.getAnimations().forEach((a) => a.cancel());
    const h = node.offsetHeight;
    if (!h) return;
    const a = node.animate(
      [{ height: "0px", opacity: 0, transform: "translateX(28px)", paddingTop: 0, paddingBottom: 0 },
       { height: `${h}px`, opacity: 1, transform: "none" }],
      { duration: 520, delay, easing: EASE_OUT, fill: "backwards" });
    settle(a, delay + 900);
  }
  function leaveLine(node, delay = 0) {
    if (reduceMotion || !node.animate) { node.remove(); return; }
    const h = node.offsetHeight;
    const a = node.animate(
      [{ height: `${h}px`, opacity: 1, transform: "none" },
       { height: "0px", opacity: 0, transform: "translateX(-28px)", paddingTop: 0, paddingBottom: 0 }],
      { duration: 380, delay, easing: EASE_OUT, fill: "both" });
    a.onfinish = () => node.remove();
    settle(a, delay + 800, () => node.remove());
  }

  // Count the subtotal up/down instead of snapping
  let shownTotal = 0;
  let totalRaf = 0;
  let totalTimer = 0;
  function animateTotal(to) {
    cancelAnimationFrame(totalRaf);
    clearTimeout(totalTimer);
    // Safety net: whatever the frame timer does, the real total is shown shortly after.
    totalTimer = setTimeout(() => { cancelAnimationFrame(totalRaf); shownTotal = to; $("cart-total").textContent = money(to); }, 600);
    const from = shownTotal;
    const out = $("cart-total");
    if (reduceMotion || from === to) { shownTotal = to; out.textContent = money(to); return; }
    const t0 = performance.now();
    const step = (now) => {
      const t = Math.max(0, Math.min(1, (now - t0) / 450));  // frame time can be slightly before t0
      shownTotal = Math.round(from + (to - from) * (1 - (1 - t) ** 3));
      out.textContent = money(shownTotal);
      if (t < 1) totalRaf = requestAnimationFrame(step);
    };
    totalRaf = requestAnimationFrame(step);
  }

  // Compact product row with an "Add" button, used in suggestions
  function miniRow(p) {
    const add = el("button", { className: "btn sm ghost", type: "button", textContent: "Add" });
    add.onclick = () => {
      addToCart(p.id, 1, { silent: true });
      add.textContent = "Added";
      add.disabled = true;
    };
    return el("div", { className: "mini" },
      thumbFor(p),
      el("div", {}, el("div", { className: "nm", textContent: p.name }), el("div", { className: "pr", textContent: money(p.price) })),
      add);
  }

  // Installation kit: what else is needed to install what's in the bag, with suggested quantities.
  function installSection(groups) {
    const items = groups.flatMap((g) => g.items);
    const kitTotal = items.reduce((s, i) => s + i.product.price * i.qty, 0);
    const addAll = el("button", { className: "btn sm block kit-all", type: "button",
      textContent: `Add everything · ${money(kitTotal)}` });
    addAll.onclick = () => {
      items.forEach((i) => addToCart(i.product.id, i.qty, { silent: true }));
      toast(`Added ${items.length} installation item${items.length > 1 ? "s" : ""}`);
    };
    const row = (i) => {
      const p = i.product;
      const add = el("button", { className: "btn sm ghost", type: "button", textContent: "Add" });
      add.onclick = () => { addToCart(p.id, i.qty, { silent: true }); toast(`${i.label} added`); };
      const qty = i.unit ? `${i.qty} ${i.unit} × ${money(p.price)}` : i.qty > 1 ? `${i.qty} × ${money(p.price)}` : money(p.price);
      return el("div", { className: "mini kit" },
        thumbFor(p),
        el("div", {},
          el("div", { className: "kit-need", textContent: i.label }),
          el("div", { className: "nm", textContent: p.name }),
          el("div", { className: "why", textContent: i.why }),
          el("div", { className: "pr", textContent: qty })),
        add);
    };
    return [
      el("h4", { textContent: "Complete your installation" }),
      el("p", { className: "kit-sub", textContent: "Everything else you'll need, picked to fit what's in your cart. We'll double-check it before installing." }),
      ...groups.flatMap((g) => [el("div", { className: "kit-group", textContent: g.title }), ...g.items.map(row)]),
      addAll,
    ];
  }

  const COMPLEMENT = { Laptops: "Peripherals", Desktops: "Monitors", Monitors: "Peripherals", Apple: "Accessories",
    "CCTV & Security": "Storage", Cameras: "Storage", Networking: "Power & UPS", "PC Components": "Power & UPS", Peripherals: "Audio" };
  const topDeals = () => [...PRODUCTS].filter((p) => p.discount).sort((a, b) => b.discount - a.discount);
  function suggestions(inCart) {
    const have = new Set(inCart.map((e) => e.p.id));
    const wanted = [...new Set(inCart.map((e) => COMPLEMENT[e.p.category]).filter(Boolean))];
    const pool = PRODUCTS.filter((p) => !have.has(p.id));
    const first = pool.filter((p) => wanted.includes(p.category));
    const rest = topDeals().filter((p) => !have.has(p.id) && !wanted.includes(p.category));
    return [...first, ...rest].slice(0, 3);
  }

  function renderEmpty() {
    const picks = topDeals().slice(0, 3);
    const shopBtn = el("button", { className: "btn", type: "button", textContent: "Browse the shop" });
    shopBtn.onclick = () => { location.href = "shop.html"; };
    const sg = el("section", { className: "suggest" }, el("h4", { textContent: "Deals you might like" }), ...picks.map(miniRow));
    const art = el("div", { className: "bag-art" });
    art.innerHTML = WA_ICON;
    $("bag-empty").replaceChildren(art, el("h3", { textContent: "Your cart is empty" }),
      el("p", { textContent: "Add something and it will show up here." }), shopBtn, sg);
  }

  function renderCart() {
    const list = entries();
    const count = list.reduce((s, e) => s + e.qty, 0);

    // header badge
    const badge = $("cart-count");
    const prev = Number(badge.textContent) || 0;
    badge.textContent = count;
    badge.hidden = count === 0;
    if (count > prev && !reduceMotion) {
      badge.classList.remove("bump");
      void badge.offsetWidth;
      badge.classList.add("bump");
    }
    $("bag-sub").textContent = count ? `${count} ${count === 1 ? "item" : "items"}` : "";
    animateTotal(total());
    $("drawer").classList.toggle("is-empty", list.length === 0);

    // reconcile lines in place so adds/removes/quantity changes can animate
    const ids = new Set(list.map((e) => e.p.id));
    let out = 0;
    lineEls.forEach((node, id) => { if (!ids.has(id)) { leaveLine(node, out++ * 60); lineEls.delete(id); } });
    list.forEach(({ p, qty }) => {
      let node = lineEls.get(p.id);
      const isNew = !node;
      if (isNew) { node = buildLine(p); lineEls.set(p.id, node); $("cart-items").append(node); }
      const qtyChanged = node._qty.textContent !== String(qty);
      node._qty.textContent = qty;
      node._amount.textContent = money(p.price * qty);
      if (isNew) enterLine(node);
      else if (qtyChanged && !reduceMotion) {
        node._qty.animate([{ transform: "translateY(-8px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 260, easing: EASE_OUT });
        node._amount.animate([{ opacity: .3 }, { opacity: 1 }], { duration: 260 });
      }
    });

    // "Complete your installation" (install.js), else general "You may also need"
    const sg = $("suggest");
    const kit = list.length && window.MansaInstall ? window.MansaInstall.plan(list, PRODUCTS) : [];
    if (kit.length) {
      sg.hidden = false;
      sg.replaceChildren(...installSection(kit));
    } else {
      const picks = list.length ? suggestions(list) : [];
      sg.hidden = picks.length === 0;
      sg.replaceChildren(...(picks.length ? [el("h4", { textContent: "You may also need" }), ...picks.map(miniRow)] : []));
    }
    if (!list.length) renderEmpty();
  }

  // Freeze the page behind popups and the bag, so scrolling them never scrolls the site.
  let lockCount = 0, lockY = 0;
  function lockScroll() {
    if (lockCount++) return;
    lockY = scrollY;
    Object.assign(document.body.style, { position: "fixed", top: `-${lockY}px`, left: "0", right: "0", width: "100%" });
  }
  function unlockScroll() {
    if (!lockCount || --lockCount) return;
    Object.assign(document.body.style, { position: "", top: "", left: "", right: "", width: "" });
    scrollTo({ top: lockY, behavior: "instant" });
  }

  let lastFocus = null;
  function openCart() {
    if (!$("drawer").classList.contains("open")) lockScroll();
    lastFocus = document.activeElement;
    document.documentElement.classList.add("bag-open");
    $("drawer").classList.add("open");
    $("drawer").setAttribute("aria-hidden", "false");
    $("overlay").classList.add("open");
    $("note-wrap").querySelector("textarea").value = orderNote;
    if (!reduceMotion) [...$("cart-items").children].forEach((n, i) => enterLine(n, 120 + i * 60));
    setTimeout(() => $("close-cart").focus({ preventScroll: true }), 50);
  }
  function closeCart() {
    if ($("drawer").classList.contains("open")) unlockScroll();
    document.documentElement.classList.remove("bag-open");
    $("drawer").classList.remove("open");
    $("drawer").setAttribute("aria-hidden", "true");
    $("overlay").classList.remove("open");
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  $("open-cart").onclick = openCart;
  $("close-cart").onclick = closeCart;
  $("overlay").onclick = () => { closeCart(); setMenu(false); };
  $("order-note").addEventListener("input", (e) => { orderNote = e.target.value; });
  document.addEventListener("keydown", (e) => { if (e.key !== "Escape") return; if ($("drawer").classList.contains("open")) closeCart(); setMenu(false); });

  let toastTimer;
  function toast(msg, action) {
    const t = $("toast");
    t.replaceChildren(el("span", { textContent: msg }));
    t.classList.toggle("has-action", Boolean(action));
    if (action) {
      const b = el("button", { className: "undo", type: "button", textContent: action.label });
      b.onclick = () => { t.classList.remove("show"); action.onClick(); };
      t.append(b);
    }
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), action ? 6000 : 1800);
  }

  // Clear the bag: each visible item tips over and falls into the dustbin.
  let clearing = false;

  function fallIntoBin(done) {
    const bin = $("clear-bag");
    const view = $("drawer-body").getBoundingClientRect();
    const br = bin.getBoundingClientRect();
    const tx = br.left + br.width / 2;
    const ty = br.top + br.height * 0.3;
    const layer = el("div", { className: "fall-layer" });
    document.body.append(layer);
    bin.classList.add("open");

    const nodes = [...lineEls.values()];
    let pending = 0;
    const settle = () => {
      layer.remove();
      bin.classList.remove("open");
      done();
    };
    const gulp = () => {
      const icon = bin.firstElementChild;
      icon.animate([{ transform: "scale(1)" }, { transform: "scale(1.3)" }, { transform: "scale(1)" }],
        { duration: 240, easing: EASE_OUT });
    };

    nodes.forEach((node) => {
      const r = node.getBoundingClientRect();
      const offscreen = r.bottom < view.top || r.top > view.bottom;
      if (!offscreen) {
        const i = pending++;
        const ghost = node.cloneNode(true);
        Object.assign(ghost.style, {
          position: "fixed", left: `${r.left}px`, top: `${r.top}px`,
          width: `${r.width}px`, height: `${r.height}px`, margin: "0", boxSizing: "border-box",
        });
        layer.append(ghost);
        const dx = tx - (r.left + r.width / 2);
        const dy = ty - (r.top + r.height / 2);
        const rot = (i % 2 ? 1 : -1) * (14 + Math.random() * 16);
        const a = ghost.animate([
          { transform: "translate(0, 0) rotate(0deg) scale(1)", opacity: 1, offset: 0, easing: "cubic-bezier(.2, .8, .3, 1)" },
          { transform: `translate(${dx * 0.1}px, -12px) rotate(${rot * 0.35}deg) scale(1.03)`, opacity: 1, offset: 0.2, easing: "cubic-bezier(.55, 0, .9, .45)" },
          { transform: `translate(${dx}px, ${dy}px) rotate(${rot}deg) scale(.08)`, opacity: 0.2, offset: 1 },
        ], { duration: 760, delay: i * 110, easing: "linear", fill: "both" });
        a.onfinish = () => { gulp(); if (--pending === 0) setTimeout(settle, 160); };
      }
      node.style.visibility = "hidden";
    });
    if (pending === 0) setTimeout(settle, 0);
  }

  $("clear-bag").onclick = () => {
    if (clearing) return;
    const snapshot = { cart: { ...cart }, note: orderNote };
    if (!Object.keys(snapshot.cart).length) return;
    clearing = true;
    $("clear-bag").disabled = true;

    const commit = () => {
      lineEls.forEach((n) => n.remove());
      lineEls.clear();
      cart = {}; orderNote = "";
      $("order-note").value = "";
      save(); renderCart();
      clearing = false;
      $("clear-bag").disabled = false;
      toast("Cart cleared", {
        label: "Undo",
        onClick: () => { cart = snapshot.cart; orderNote = snapshot.note; $("order-note").value = orderNote; save(); renderCart(); },
      });
    };

    if (reduceMotion) commit(); else fallIntoBin(commit);
  };

  // ---------- Checkout: sends the order to WhatsApp ----------
  const dialog = $("checkout");
  const form = $("checkout-form");
  let waUrl = "";

  const showStep = (done) => { $("co-form").hidden = done; $("co-done").hidden = !done; };
  const syncMethod = () => {
    const pickup = form.elements.method.value === "pickup";
    $("addr-wrap").classList.toggle("off", pickup);
    form.elements.address.required = !pickup;
  };
  form.querySelectorAll('input[name="method"]').forEach((r) => r.addEventListener("change", syncMethod));

  $("checkout-btn").onclick = () => {
    // What is in the cart goes with the form, so the order shows as a lead in Jageer's Website page.
    form.elements.order_items.value =
      entries().map(({ p, qty }) => `${qty} x ${p.name} (${money(p.price * qty)})`).join(", ") + ` - Total ${money(total())}`;
    closeCart(); showStep(false); syncMethod(); dialog.showModal();
  };
  $("cancel-checkout").onclick = () => dialog.close();
  dialog.addEventListener("click", (e) => { if (e.target === dialog && !$("co-form").hidden) dialog.close(); });

  function orderMessage(f) {
    const pickup = f.get("method") === "pickup";
    const lines = entries().map(({ p, qty }) => `• ${qty} x ${p.name} — ${money(p.price * qty)}`);
    return [
      `New order from the ${STORE.name} website`,
      "",
      `Name: ${f.get("name")}`,
      `Phone: ${f.get("phone")}`,
      pickup ? `Pick up at: ${STORE.address}` : `Deliver to: ${f.get("address")}`,
      "",
      "Items:", ...lines,
      "",
      `Subtotal: ${money(total())}`,
      ...(orderNote.trim() ? ["", `Note: ${orderNote.trim()}`] : []),
    ].join("\n");
  }
  const openWhatsApp = () => {
    const w = window.open(waUrl, "_blank");
    if (w) w.opener = null; else location.href = waUrl;
  };

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!entries().length) return;
    const fd = new FormData(form);
    waUrl = `https://wa.me/${STORE.whatsapp}?text=${encodeURIComponent(orderMessage(fd))}`;
    showStep(true);
    openWhatsApp();
    // Also keep a copy of the order in Supabase (no-op on the local server).
    window.MansaData.saveOrder({
      name: fd.get("name"), phone: fd.get("phone"), method: fd.get("method"),
      address: fd.get("method") === "pickup" ? "" : fd.get("address"), note: orderNote,
      items: entries().map(({ p, qty }) => ({ id: p.id, name: p.name, qty, price: p.price })),
      total: total(),
    });
  });
  $("wa-again").onclick = openWhatsApp;
  $("co-done-btn").onclick = () => {
    cart = {}; orderNote = ""; save(); renderCart();
    form.reset(); dialog.close();
  };

  // ---------- Start the page ----------
  const M = {
    STORE, PRODUCTS, CATS, BRANDS, COLLECTIONS, collection, featured, condition, data,
    $, el, html, money, esc, find, off, details, link, matches, subsFor, waLink, tel,
    card, fill, skeletons, mediaFor, thumbFor, priceEl, badgeEls, iconToggle, openQuick,
    addToCart, openCart, toast, recent, markSeen, syncSaved, toggleCompare, toggleWish,
    wishlist: () => wish.map(find), compareList: () => compare.map(find), onSaved: (fn) => listeners.push(fn),
    checkout: () => $("checkout-btn").click(),  // goes through the same sign-in check as the cart button
    heroImage: data.heroImage || "",
  };
  renderCart();
  syncSaved();
  if (window.MansaPage) window.MansaPage(M);
  // Content is drawn after loading, so jump to #section links once it is there.
  if (location.hash.length > 1) {
    const target = document.getElementById(location.hash.slice(1));
    if (target) requestAnimationFrame(() => target.scrollIntoView({ behavior: "instant" }));
  }
})();
