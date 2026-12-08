// Shop page and collection pages: filters, sorting and pages of results. Everything lives in the URL,
// e.g. shop.html?cat=Networking&type=Switches&brand=Ruijie&min=1000&max=20000&sort=low or shop.html?c=offers
window.MansaPage = (M) => {
  const { $, el, money, PRODUCTS, CATS, BRANDS } = M;
  const PAGE = 24;
  const SORTS = ["featured", "discount", "low", "high", "name"];
  const u = new URLSearchParams(location.search);
  const num = (v) => { const n = parseInt(v, 10); return n > 0 ? n : 0; };
  const state = {
    c: M.collection(u.get("c")) ? u.get("c") : u.get("deals") === "1" ? "offers" : "",
    category: CATS.includes(u.get("cat")) ? u.get("cat") : "",
    type: u.get("type") || "",
    brands: new Set((u.get("brand") || "").split(",").filter((b) => BRANDS.includes(b))),
    query: (u.get("q") || "").slice(0, 80),
    min: num(u.get("min")), max: num(u.get("max")),
    sale: u.get("sale") === "1",
    sort: SORTS.includes(u.get("sort")) ? u.get("sort") : "featured",
    page: num(u.get("page")) || 1,
  };
  const col = () => (state.c ? M.collection(state.c) : null);
  const base = () => (state.c === "budget" ? PRODUCTS.filter((p) => p.price > 0 && (state.max || p.price <= 5000)) : col() ? col().items : PRODUCTS);
  const typeRe = () => (M.subsFor(state.category).find((s) => s.name === state.type) || {}).re;

  // `skip` leaves one filter out, so each filter's counts show what choosing it would give.
  function filtered(skip) {
    const re = skip === "category" ? null : typeRe();
    return base().filter((p) =>
      (skip === "category" || !state.category || p.category === state.category) &&
      (!re || re.test(p.name)) &&
      (skip === "brand" || !state.brands.size || state.brands.has(p.brand)) &&
      (!state.query.trim() || M.matches(p, state.query)) &&
      (!state.min || p.price >= state.min) && (!state.max || p.price <= state.max) &&
      (!state.sale || p.discount > 0));
  }
  function results() {
    const items = filtered();
    const by = { discount: (a, b) => b.discount - a.discount, low: (a, b) => a.price - b.price, high: (a, b) => b.price - a.price, name: (a, b) => a.name.localeCompare(b.name) }[state.sort];
    return by ? [...items].sort(by) : items;
  }

  function syncUrl() {
    const q = new URLSearchParams();
    if (state.c) q.set("c", state.c);
    if (state.category) q.set("cat", state.category);
    if (state.type) q.set("type", state.type);
    if (state.brands.size) q.set("brand", [...state.brands].join(","));
    if (state.query.trim()) q.set("q", state.query.trim());
    if (state.min) q.set("min", state.min);
    if (state.max) q.set("max", state.max);
    if (state.sale) q.set("sale", "1");
    if (state.sort !== "featured") q.set("sort", state.sort);
    if (state.page > 1) q.set("page", state.page);
    const s = q.toString();
    history.replaceState(null, "", location.pathname + (s ? `?${s}` : ""));
  }
  const change = (patch) => { Object.assign(state, { page: 1 }, patch); render(); };

  function heading() {
    const c = col();
    const title = c ? c.title : state.query.trim() ? `Results for “${state.query.trim()}”` : state.category || "All Products";
    $("page-title").textContent = title;
    $("page-blurb").textContent = c ? c.blurb : state.category ? `${state.category} from Mansa Technology, Jorpati.` : "Computers, CCTV, networking, printers and more.";
    $("crumb").textContent = title;
    document.querySelectorAll("#catnav .wrap > a").forEach((a) => {
      const on = a.dataset.menu === (state.category || (state.c ? "" : "all"));
      if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    document.title = `${title} — Mansa Technology, Kathmandu`;
    const live = M.COLLECTIONS.filter((x) => x.items.length);
    $("collections").replaceChildren(...[{ key: "", title: "Shop all" }, ...live].map((x) => {
      const b = el("button", { type: "button", textContent: x.title });
      b.setAttribute("aria-pressed", String(x.key === state.c));
      b.onclick = () => change({ c: x.key, category: "", type: "", brands: new Set(), query: "", min: 0, max: 0, sale: false });
      return b;
    }));
  }

  function filters() {
    const pool = filtered("category");
    const count = pool.reduce((m, p) => m.set(p.category, (m.get(p.category) || 0) + 1), new Map());
    const catBtn = (name, label, n) => {
      const b = el("button", { type: "button", className: "f-opt" }, el("span", { textContent: label }), el("small", { textContent: n }));
      b.setAttribute("aria-pressed", String(state.category === name));
      b.onclick = () => change({ category: name, type: "" });
      return b;
    };
    $("f-cats").replaceChildren(catBtn("", "All categories", pool.length), ...CATS.filter((c) => count.get(c) || c === state.category).map((c) => catBtn(c, c, count.get(c) || 0)));

    const types = M.subsFor(state.category);
    $("types").hidden = !types.length;
    $("types").replaceChildren(...[{ name: "", label: "All types" }, ...types].map((t) => {
      const b = el("button", { type: "button", textContent: t.label || t.name });
      b.setAttribute("aria-pressed", String(state.type === t.name));
      b.onclick = () => change({ type: t.name });
      return b;
    }));

    const bpool = filtered("brand");
    const bcount = bpool.reduce((m, p) => (p.brand ? m.set(p.brand, (m.get(p.brand) || 0) + 1) : m), new Map());
    const find = $("f-brand-find").value.trim().toLowerCase();
    const names = [...new Set([...state.brands, ...[...bcount.keys()].sort((a, b) => bcount.get(b) - bcount.get(a))])]
      .filter((b) => !find || b.toLowerCase().includes(find));
    $("f-brands").replaceChildren(...names.map((name) => {
      const box = el("input", { type: "checkbox", checked: state.brands.has(name) });
      box.onchange = () => { const next = new Set(state.brands); if (box.checked) next.add(name); else next.delete(name); change({ brands: next }); };
      return el("label", { className: "f-check" }, box, el("span", { textContent: name }), el("small", { textContent: bcount.get(name) || 0 }));
    }));
    $("f-min").value = state.min || "";
    $("f-max").value = state.max || "";
    $("f-sale").checked = state.sale;
  }

  function chips() {
    const out = [];
    const chip = (label, patch) => {
      const b = el("button", { type: "button", textContent: `${label} ×`, ariaLabel: `Remove filter ${label}` });
      b.onclick = () => change(patch);
      out.push(b);
    };
    if (state.query.trim()) chip(`“${state.query.trim()}”`, { query: "" });
    if (state.category) chip(state.category, { category: "", type: "" });
    if (state.type) chip(state.type, { type: "" });
    state.brands.forEach((name) => chip(name, { brands: new Set([...state.brands].filter((b) => b !== name)) }));
    if (state.min) chip(`From ${money(state.min)}`, { min: 0 });
    if (state.max) chip(`Up to ${money(state.max)}`, { max: 0 });
    if (state.sale) chip("On sale", { sale: false });
    if (out.length > 1) {
      const all = el("button", { type: "button", className: "link", textContent: "Clear all" });
      all.onclick = clear;
      out.push(all);
    }
    $("active").replaceChildren(...out);
    $("filter-btn").dataset.n = out.filter((b) => b.className !== "link").length || "";
  }
  const clear = () => change({ category: "", type: "", brands: new Set(), query: "", min: 0, max: 0, sale: false });

  function pager(pages) {
    const nav = $("pager");
    nav.hidden = pages <= 1;
    if (pages <= 1) return nav.replaceChildren();
    const p = state.page;
    const nums = [...new Set([1, p - 1, p, p + 1, pages].filter((n) => n >= 1 && n <= pages))].sort((a, b) => a - b);
    const btn = (label, n, aria, disabled) => {
      const b = el("button", { type: "button", className: "pg", textContent: label, disabled: Boolean(disabled), ariaLabel: aria });
      if (n === p && aria.startsWith("Page")) b.setAttribute("aria-current", "page");
      b.onclick = () => { state.page = n; render(); $("results-top").scrollIntoView({ behavior: "smooth" }); };
      return b;
    };
    const parts = [btn("‹", p - 1, "Previous page", p === 1)];
    nums.forEach((n, i) => {
      if (i && n - nums[i - 1] > 1) parts.push(el("span", { className: "pg-gap", textContent: "…" }));
      parts.push(btn(String(n), n, `Page ${n}`));
    });
    parts.push(btn("›", p + 1, "Next page", p === pages));
    nav.replaceChildren(...parts);
  }

  function render() {
    heading();
    filters();
    chips();
    const items = results();
    const pages = Math.max(1, Math.ceil(items.length / PAGE));
    state.page = Math.min(state.page, pages);
    const start = (state.page - 1) * PAGE;
    M.fill($("grid"), items.slice(start, start + PAGE));
    const n = (x) => x.toLocaleString("en-IN");
    $("result-count").textContent = pages > 1 ? `Showing ${n(start + 1)}–${n(Math.min(start + PAGE, items.length))} of ${n(items.length)}` : `${n(items.length)} ${items.length === 1 ? "product" : "products"}`;
    $("filter-done").textContent = `Show ${n(items.length)} results`;
    $("none").hidden = items.length > 0;
    $("none-text").textContent = !PRODUCTS.length ? "Products could not be loaded. Check your connection and reload."
      : col() && !col().items.length ? "There is nothing in this collection right now." : "No products match these filters.";
    $("sort").value = state.sort;
    pager(pages);
    syncUrl();
  }

  $("sort").onchange = (e) => change({ sort: e.target.value });
  $("f-sale").onchange = (e) => change({ sale: e.target.checked });
  $("f-brand-find").oninput = filters;
  $("f-price").onsubmit = (e) => { e.preventDefault(); change({ min: num($("f-min").value), max: num($("f-max").value) }); };
  $("f-ranges").replaceChildren(...[[0, 5000], [5000, 20000], [20000, 60000], [60000, 120000], [120000, 0]].map(([min, max]) => {
    const b = el("button", { type: "button", textContent: !min ? `Under ${max / 1000}k` : !max ? `${min / 1000}k+` : `${min / 1000}k–${max / 1000}k` });
    b.onclick = () => change({ min, max });
    return b;
  }));
  $("none-clear").onclick = () => change({ c: "", category: "", type: "", brands: new Set(), query: "", min: 0, max: 0, sale: false });

  // Filters slide in on phones
  const panel = $("filters");
  const open = (yes) => { panel.classList.toggle("open", yes); document.documentElement.classList.toggle("bag-open", yes); };
  $("filter-btn").onclick = () => open(true);
  $("filter-close").onclick = () => open(false);
  $("filter-done").onclick = () => open(false);

  // Header search updates the results without leaving the page
  $("q").value = state.query;
  $("search-form").addEventListener("submit", (e) => {
    e.preventDefault();
    $("ac").hidden = true;
    $("q").blur();
    change({ c: "", category: "", type: "", brands: new Set(), min: 0, max: 0, sale: false, query: $("q").value });
  });
  if (location.hash === "#search") requestAnimationFrame(() => $("q").focus());

  render();
};
