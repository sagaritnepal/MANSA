// Home page: hero showcase, categories and product sections.
window.MansaPage = (M) => {
  const { $, el, html, money, PRODUCTS, collection, featured, link } = M;
  const photo = (items) => items.filter((p) => p.image);

  if (!PRODUCTS.length) {
    $("hero-show").remove();
    $("home-sections").replaceChildren(el("div", { className: "wrap empty-state" },
      el("h2", { textContent: "Products could not be loaded" }),
      el("p", { textContent: "Check your connection and reload the page, or call us." }),
      el("a", { className: "btn", href: M.tel, textContent: M.STORE.phone })));
    $("cat-section").remove();
    return;
  }

  // ---------- Hero: the featured product(s) chosen in admin, with two companions ----------
  // A mid-to-upper priced product of a kind, so the picture is a typical one rather than an extreme.
  const pick = (cat, re) => {
    const items = photo(PRODUCTS.filter((p) => p.category === cat && (!re || re.test(p.name)))).sort((a, b) => a.price - b.price);
    return items[Math.floor(items.length * 0.7)];
  };
  const slides = featured.length ? featured : [pick("Laptops") || PRODUCTS[0]];
  const side = [pick("Laptops"), pick("CCTV & Security", /dome|bullet/i), pick("Monitors")].filter((p) => p && !slides.includes(p)).slice(0, 2);
  const main = el("a", { className: "hero-main" });
  const dots = el("div", { className: "dots" });
  let current = 0;
  const show = (i) => {
    current = (i + slides.length) % slides.length;
    const p = slides[current];
    const media = M.mediaFor(p, { eager: true });
    if (current === 0 && M.heroImage) { const img = media.querySelector("img"); if (img) img.src = M.heroImage; }
    main.href = link(p);
    main.replaceChildren(media, el("span", { className: "hero-cap" },
      el("small", { textContent: featured.length ? "Featured" : p.category }),
      el("b", { textContent: p.name }),
      el("span", { textContent: money(p.price) })));
    [...dots.children].forEach((d, k) => d.setAttribute("aria-current", String(k === current)));
  };
  if (slides.length > 1) {
    dots.append(...slides.map((p, i) => {
      const d = el("button", { type: "button", ariaLabel: p.name });
      d.onclick = () => show(i);
      return d;
    }));
    setInterval(() => { if (!document.hidden && !$("hero-show").matches(":hover") && !matchMedia("(prefers-reduced-motion: reduce)").matches) show(current + 1); }, 5000);
  }
  $("hero-show").replaceChildren(main, el("div", { className: "hero-side" }, ...side.map((p) =>
    el("a", { className: "hero-tile", href: link(p) }, M.mediaFor(p, { eager: true }),
      el("span", { textContent: `${p.category} · ${money(p.price)}` })))), dots);
  show(0);

  // ---------- Shop by category ----------
  const CARDS = [["Laptops", "Laptops"], ["Desktops", "Desktops"], ["Monitors", "Monitors"], ["CCTV & Security", "CCTV"],
    ["Networking", "Networking"], ["PC Components", "PC Components"], ["Storage", "Storage"], ["Accessories", "Accessories"]];
  $("cat-cards").replaceChildren(...CARDS.map(([cat, label]) => {
    const items = PRODUCTS.filter((p) => p.category === cat);
    if (!items.length) return null;
    const face = photo(items).sort((a, b) => b.price - a.price)[1] || items[0];
    return el("a", { className: "cat-card", href: `shop.html?cat=${encodeURIComponent(cat)}` },
      M.mediaFor(face),
      el("span", {}, el("b", { textContent: label }), el("small", { textContent: `${items.length} products` })));
  }).filter(Boolean));

  // ---------- Product sections ----------
  const section = (title, sub, href, linkText, body, cls = "") => el("section", { className: `band ${cls}`.trim() },
    el("div", { className: "wrap" },
      el("div", { className: "head" },
        el("div", {}, el("h2", { textContent: title }), sub ? el("p", { textContent: sub }) : null),
        href ? el("a", { className: "more", href, textContent: linkText }) : null),
      ...body));
  const rail = (items) => { const g = el("div", { className: "rail" }); M.fill(g, items); return g; };
  // At most `per` products from one category, so a row is never all of one kind.
  const spread = (items, n, per = 2) => {
    const seen = new Map();
    return items.filter((p) => {
      const k = seen.get(p.category) || 0;
      seen.set(p.category, k + 1);
      return k < per;
    }).slice(0, n);
  };
  const fromList = (key, min = 1) => {
    const c = collection(key);
    if (c.items.length < min) return null;
    return section(c.title, c.blurb, `shop.html?c=${key}`, "View all →", [rail(c.items.slice(0, 8))]);
  };

  const deals = photo(collection("offers").items);
  const offers = deals.length ? section("Special Offers", "Discounts on the regular price, shown with what you save.",
    "shop.html?c=offers", "See all offers →", [rail(spread(deals, 8))], "tint") : null;

  const TIERS = [1000, 5000, 20000, 50000];
  const tabs = el("div", { className: "tabs", role: "tablist" });
  const budgetRail = el("div", { className: "rail" });
  const budgetMore = el("a", { className: "more" });
  const setTier = (max) => {
    const items = photo(PRODUCTS).filter((p) => p.price > 0 && p.price <= max).sort((a, b) => b.price - a.price);
    M.fill(budgetRail, spread(items, 8));
    budgetMore.href = `shop.html?c=budget&max=${max}`;
    budgetMore.textContent = `Everything under ${money(max)} →`;
    [...tabs.children].forEach((b) => b.setAttribute("aria-selected", String(Number(b.dataset.max) === max)));
  };
  TIERS.forEach((max) => {
    const b = el("button", { type: "button", role: "tab", textContent: `Under ${money(max)}` });
    b.dataset.max = max;
    b.onclick = () => setTier(max);
    tabs.append(b);
  });
  const budget = section("Budget-Friendly", "Pick a price range.", "", "", [tabs, budgetRail, budgetMore]);

  const brandCount = PRODUCTS.reduce((m, p) => (p.brand ? m.set(p.brand, (m.get(p.brand) || 0) + 1) : m), new Map());
  const brands = section("Featured Brands", "", "", "", [el("div", { className: "brands" },
    ...[...brandCount].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([b, n]) =>
      el("a", { href: `shop.html?brand=${encodeURIComponent(b)}` }, el("b", { textContent: b }), el("small", { textContent: `${n} products` }))))]);

  // Recommended: from the categories you looked at last, else one from each large category.
  const seen = M.recent();
  const cats = [...new Set(seen.map((p) => p.category))];
  const pool = cats.length ? photo(PRODUCTS).filter((p) => cats.includes(p.category) && !seen.includes(p))
    : M.CATS.filter((c) => c !== "Other").flatMap((c) => photo(PRODUCTS.filter((p) => p.category === c)).slice(0, 1));
  const recommended = pool.length ? section(cats.length ? "Recommended for You" : "Explore More",
    cats.length ? "Based on what you viewed on this device." : "A look across the shop.",
    "shop.html", "Browse all →", [rail(spread(pool, 8, cats.length ? 4 : 1))]) : null;

  const refurbished = collection("refurbished").items.concat(collection("openbox").items);
  $("home-sections").replaceChildren(...[
    fromList("bestsellers"),
    fromList("featured", 4),
    fromList("new"),
    refurbished.length ? section("Refurbished & Open-Box Deals", "Condition, testing and warranty are shown on each product.",
      "shop.html?c=refurbished", "View all →", [rail(refurbished.slice(0, 8))]) : null,
    offers,
    fromList("trending"),
    budget,
    brands,
    recommended,
  ].filter(Boolean));
  setTier(5000);
  M.syncSaved();

  // ---------- Newsletter: the sign-up reaches the company through the website's lead tracking ----------
  $("news-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    form.reset();
    html($("news-note"), "Thank you. We've noted your email and will send you our offers.");
  });
};
