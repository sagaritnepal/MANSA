// Wishlist and compare pages. Both lists are kept in this browser.
window.MansaPage = (M) => {
  const { $, el, money } = M;
  const root = $("saved");
  const page = document.body.dataset.page;
  const empty = (title, text) => el("div", { className: "empty-state" }, el("h2", { textContent: title }), el("p", { textContent: text }),
    el("a", { className: "btn", href: "shop.html", textContent: "Browse the shop" }));

  function wishlist() {
    const items = M.wishlist();
    if (!items.length) return root.replaceChildren(empty("Your wishlist is empty", "Tap the heart on any product to save it here."));
    const grid = el("div", { className: "grid" });
    M.fill(grid, items);
    root.replaceChildren(grid);
  }

  function compare() {
    const items = M.compareList();
    if (!items.length) return root.replaceChildren(empty("Nothing to compare yet", "Tap the compare arrows on up to 4 products."));
    const info = items.map(M.details);
    const specMaps = info.map((d) => new Map(d.specs.map(([k, v]) => [k.toLowerCase(), [k, v]])));
    const keys = [...new Set(specMaps.flatMap((m) => [...m.keys()]))];
    const row = (label, cells) => el("tr", {}, el("th", { scope: "row", textContent: label }), ...cells.map((c) => el("td", {}, c)));
    const head = el("tr", {}, el("th", {}), ...items.map((p) => {
      const remove = el("button", { type: "button", className: "link", textContent: "Remove" });
      remove.onclick = () => M.toggleCompare(p.id);
      const add = el("button", { type: "button", className: "btn sm", textContent: "Add to cart" });
      add.onclick = () => M.addToCart(p.id, 1);
      return el("th", { scope: "col" }, M.mediaFor(p), el("a", { href: M.link(p), textContent: p.name }), add, remove);
    }));
    root.replaceChildren(el("div", { className: "table-scroll" }, el("table", { className: "cmp-table" }, el("thead", {}, head), el("tbody", {},
      row("Price", items.map((p) => M.priceEl(p))),
      row("You save", items.map((p) => (p.was ? money(p.was - p.price) : "—"))),
      row("Brand", items.map((p) => p.brand || "—")),
      row("Category", items.map((p) => p.category)),
      ...keys.map((k) => row(specMaps.find((m) => m.has(k)).get(k)[0], specMaps.map((m) => (m.has(k) ? m.get(k)[1] : "—")))),
      row("Features", info.map((d) => (d.bullets.length ? el("ul", { className: "ticks" }, ...d.bullets.slice(0, 8).map((t) => el("li", { textContent: t }))) : "—")))))));
  }

  const render = page === "compare" ? compare : wishlist;
  M.onSaved((kind) => { if (kind === (page === "compare" ? "compare" : "wish")) render(); });
  render();
};
