// Product page: product.html?id=…
window.MansaPage = (M) => {
  const { $, el, html, money, PRODUCTS, STORE } = M;
  const I = window.MansaIcons;
  const p = M.find(new URLSearchParams(location.search).get("id"));
  const root = $("product");

  if (!p) {
    root.replaceChildren(el("div", { className: "empty-state" },
      el("h1", { textContent: PRODUCTS.length ? "Product not found" : "Products could not be loaded" }),
      el("p", { textContent: PRODUCTS.length ? "It may have been removed from the shop." : "Check your connection and reload the page." }),
      el("a", { className: "btn", href: "shop.html", textContent: "Browse the shop" })));
    return;
  }
  M.markSeen(p.id);
  if (!document.querySelector('link[rel="canonical"]')) document.head.append(el("link", { rel: "canonical", href: `https://mansa.com.np/product.html?id=${encodeURIComponent(p.id)}` }));
  const d = M.details(p);
  const cond = M.condition[p.id];
  document.title = `${p.name} — Mansa Technology`;
  const meta = document.querySelector('meta[name="description"]');
  meta.content = `${p.name} for ${money(p.price)} from Mansa Technology, Jorpati, Kathmandu. Order on WhatsApp.`;
  document.head.append(el("script", { type: "application/ld+json", textContent: JSON.stringify({
    "@context": "https://schema.org", "@type": "Product", name: p.name, category: p.category,
    ...(p.brand ? { brand: { "@type": "Brand", name: p.brand } } : {}),
    ...(p.image ? { image: new URL(p.image, location.href).href } : {}),
    offers: { "@type": "Offer", priceCurrency: "NPR", price: p.price, url: location.href },
  }) }));

  // ---------- Gallery with zoom ----------
  const stage = el("button", { type: "button", className: "stage", ariaLabel: "Enlarge photo" }, M.mediaFor(p, { eager: true }));
  const img = stage.querySelector("img");
  stage.addEventListener("pointermove", (e) => {
    if (!img || e.pointerType !== "mouse") return;
    const r = stage.getBoundingClientRect();
    img.style.transformOrigin = `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`;
    stage.classList.add("zoom");
  });
  stage.addEventListener("pointerleave", () => stage.classList.remove("zoom"));
  stage.onclick = () => {
    if (!img) return;
    const dlg = el("dialog", { className: "lightbox" });
    const close = el("button", { type: "button", className: "icon", textContent: "×", ariaLabel: "Close" });
    const big = el("img", { src: img.src, alt: p.name });
    big.onclick = () => big.classList.toggle("big");
    close.onclick = () => dlg.close();
    dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener("close", () => dlg.remove());
    dlg.append(close, el("div", {}, big));
    document.body.append(dlg);
    dlg.showModal();
  };

  // ---------- Buy box ----------
  let qty = 1;
  const qtyEl = el("span", { textContent: "1" });
  const minus = el("button", { type: "button", textContent: "−", ariaLabel: "Decrease quantity" });
  const plus = el("button", { type: "button", textContent: "+", ariaLabel: "Increase quantity" });
  minus.onclick = () => { qty = Math.max(1, qty - 1); qtyEl.textContent = qty; };
  plus.onclick = () => { qty += 1; qtyEl.textContent = qty; };
  const add = el("button", { type: "button", className: "btn lg", textContent: "Add to cart" });
  add.onclick = () => M.addToCart(p.id, qty);
  const buy = el("button", { type: "button", className: "btn lg dark", textContent: "Buy now" });
  buy.onclick = () => { M.addToCart(p.id, qty, { silent: true }); M.checkout(); };
  const enquiry = html(el("a", { className: "btn lg whatsapp", target: "_blank", rel: "noopener",
    href: M.waLink(`Hello, I'd like to know about: ${p.name} (${money(p.price)})\n${location.href}`) }), `${I.wa} Ask on WhatsApp`);

  const info = el("div", { className: "buy" },
    el("a", { className: "brand", href: p.brand ? `shop.html?brand=${encodeURIComponent(p.brand)}` : `shop.html?cat=${encodeURIComponent(p.category)}`, textContent: p.brand || p.category }),
    el("h1", { textContent: p.name }),
    M.badgeEls(p),
    M.priceEl(p),
    p.was ? el("p", { className: "save", textContent: `You save ${money(p.was - p.price)} (${M.off(p)}% off the regular price)` }) : null,
    el("p", { className: "stock", textContent: "Availability is confirmed with you when you order." }),
    d.bullets.length ? el("ul", { className: "ticks" }, ...d.bullets.slice(0, 4).map((t) => el("li", { textContent: t }))) : null,
    el("div", { className: "buy-row" }, el("div", { className: "qty" }, minus, qtyEl, plus), add, buy),
    el("div", { className: "buy-row" }, enquiry,
      html(M.iconToggle("wish", p), `${I.heart}<span>Wishlist</span>`),
      html(M.iconToggle("cmp", p), `${I.compare}<span>Compare</span>`)),
    el("ul", { className: "promises" },
      el("li", {}, el("b", { textContent: "Delivery or pick-up" }), el("span", { textContent: `Delivery cost is confirmed on WhatsApp, or collect it in ${STORE.area || "our shop"}.` })),
      el("li", {}, el("b", { textContent: "Warranty" }), el("span", { textContent: d.warranty[0] || "Ask us for the warranty period of this item." })),
      el("li", {}, el("b", { textContent: "Installation & service" }), el("span", { textContent: "Our technicians can install and look after what you buy." }))));

  // ---------- Details ----------
  const block = (title, ...kids) => el("section", { className: "detail" }, el("h2", { textContent: title }), ...kids);
  const table = (rows) => el("table", { className: "spec-table" }, el("tbody", {}, ...rows.map(([k, v]) =>
    el("tr", {}, el("th", { scope: "row", textContent: k }), el("td", { textContent: v })))));
  const COND = [["grade", "Condition grade"], ["tested", "Testing"], ["cosmetic", "Cosmetic condition"], ["warranty", "Warranty"], ["accessories", "Included accessories"]];
  const detail = el("div", { className: "details" },
    cond ? block(cond.type === "open-box" ? "Open-box condition" : "Refurbished condition",
      table(COND.map(([k, label]) => [label, cond[k] || "Ask us before you order"]))) : null,
    d.specs.length ? block("Specifications", table([...(p.brand ? [["Brand", p.brand]] : []), ...d.specs.filter(([k]) => !/^brand$/i.test(k))]))
      : block("Specifications", table([...(p.brand ? [["Brand", p.brand]] : []), ["Category", p.category]])),
    d.bullets.length ? block("Description", el("ul", { className: "ticks" }, ...d.bullets.map((t) => el("li", { textContent: t })))) : null);

  const gallery = el("div", { className: "gallery" }, stage, el("p", { className: "fine", textContent: "Hover to zoom, or tap to enlarge." }));
  root.replaceChildren(
    el("nav", { className: "crumbs", ariaLabel: "Breadcrumb" },
      el("a", { href: "index.html", textContent: "Home" }), " / ",
      el("a", { href: "shop.html", textContent: "Shop" }), " / ",
      el("a", { href: `shop.html?cat=${encodeURIComponent(p.category)}`, textContent: p.category })),
    el("div", { className: "pdp" }, gallery, info),
    detail);

  // ---------- Related and recently viewed ----------
  const sub = M.subsFor(p.category).find((s) => s.re.test(p.name));
  const near = (a, b) => Math.abs(a.price - p.price) - Math.abs(b.price - p.price);
  const same = PRODUCTS.filter((x) => x !== p && x.category === p.category);
  const related = [...(sub ? same.filter((x) => sub.re.test(x.name)).sort(near) : []), ...same.sort(near)]
    .filter((x, i, all) => all.indexOf(x) === i).slice(0, 8);
  const row = (title, items) => {
    const g = el("div", { className: "rail" });
    M.fill(g, items);
    return el("section", { className: "band" }, el("div", { className: "head" }, el("h2", { textContent: title })), g);
  };
  const seen = M.recent().filter((x) => x !== p).slice(0, 8);
  $("related").replaceChildren(...[related.length ? row("Related products", related) : null, seen.length ? row("Recently viewed", seen) : null].filter(Boolean));
  M.syncSaved();
};
