// Header, footer, bag, checkout and pop-ups shared by every storefront page.
// Runs before app.js, so the frame of the page is there while the products load.
(() => {
  const ic = (d, size = 22) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const I = {
    menu: ic('<path d="M4 7h16M4 12h16M4 17h16"/>'),
    search: ic('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>', 19),
    phone: ic('<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>'),
    heart: ic('<path d="M12 20s-7.5-4.600-9.200-9.300C1.700 7.600 3.700 4.500 7 4.500c2 0 3.700 1.200 5 3 1.300-1.800 3-3 5-3 3.300 0 5.300 3.100 4.200 6.200C19.500 15.400 12 20 12 20z"/>'),
    compare: ic('<path d="M8 4 4 8l4 4M4 8h13M16 20l4-4-4-4M20 16H7"/>'),
    user: ic('<circle cx="12" cy="8" r="4"/><path d="M4.500 20c1.500-4 4.300-5.500 7.500-5.500s6 1.500 7.500 5.500"/>'),
    bag: ic('<path d="M5 8h14l-1 12H6L5 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>'),
  };
  window.MansaIcons = I;

  const NAV = [
    ["All Products", "shop.html", "all"],
    ["Laptops", "shop.html?cat=Laptops", "Laptops"],
    ["Desktops", "shop.html?cat=Desktops", "Desktops"],
    ["Monitors", "shop.html?cat=Monitors", "Monitors"],
    ["CCTV & Security", "shop.html?cat=CCTV+%26+Security", "CCTV & Security"],
    ["Networking", "shop.html?cat=Networking", "Networking"],
    ["PC Components", "shop.html?cat=PC+Components", "PC Components"],
    ["Accessories", "shop.html?cat=Accessories", "Accessories"],
    ["IT Services", "services.html"],
    ["About Us", "index.html#about"],
  ];
  window.MansaNav = NAV;
  const amp = (s) => s.replace(/&/g, "&amp;");

  document.getElementById("site-header").outerHTML = `
  <a class="skip" href="#main">Skip to content</a>
  <div class="topbar" id="announce"></div>
  <header class="hdr" id="hdr">
    <div class="wrap hdr-main">
      <button class="ib menu-btn" id="menu-btn" type="button" aria-label="Open menu" aria-expanded="false">${I.menu}</button>
      <a class="logo" href="index.html" aria-label="Mansa Technology home"><img src="images/logo.png" alt="Mansa Technology" width="700" height="303"></a>
      <form class="hsearch" id="search-form" role="search" action="shop.html">
        <input id="q" name="q" type="search" placeholder="Search laptops, cameras, printers, brands…" autocomplete="off" aria-label="Search products" aria-controls="ac">
        <button type="submit" aria-label="Search">${I.search}</button>
        <div class="ac" id="ac" role="listbox" hidden></div>
      </form>
      <div class="hdr-actions">
        <a class="ib call" id="hdr-call" href="#" aria-label="Call us">${I.phone}<span>Call us</span></a>
        <a class="ib hide-sm" href="wishlist.html" aria-label="Wishlist">${I.heart}<span>Wishlist</span><b class="count" id="wish-count" hidden></b></a>
        <a class="ib hide-sm" href="compare.html" aria-label="Compare products">${I.compare}<span>Compare</span><b class="count" id="cmp-count" hidden></b></a>
        <div class="acct" id="acct" hidden>
          <button class="ib" id="account-btn" type="button" aria-label="Your account">${I.user}<span id="account-label">Sign in</span></button>
          <div class="acct-menu" id="acct-menu" hidden></div>
        </div>
        <button class="ib" id="open-cart" type="button" aria-label="Open cart">${I.bag}<span>Cart</span><b class="count" id="cart-count" hidden>0</b></button>
      </div>
    </div>
    <nav class="catnav" id="catnav" aria-label="Categories">
      <div class="wrap">${NAV.map(([label, href, menu]) => `<a href="${href}"${menu ? ` data-menu="${amp(menu)}"` : ""}>${amp(label)}</a>`).join("")}</div>
      <div class="mega" id="mega" hidden></div>
    </nav>
  </header>`;

  const wa = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M12.040 2a9.900 9.900 0 0 0-8.480 14.980L2 22l5.170-1.510A9.900 9.900 0 1 0 12.040 2Zm0 1.800a8.100 8.100 0 1 1-4.270 15l-.31-.18-3.070.9.92-2.990-.2-.32A8.100 8.100 0 0 1 12.040 3.800Zm-3.200 3.700c-.17 0-.45.060-.69.320-.23.260-.9.880-.9 2.150s.92 2.490 1.050 2.660c.13.170 1.800 2.870 4.450 3.900 2.200.87 2.650.7 3.130.65.480-.04 1.540-.63 1.760-1.240.22-.6.220-1.130.15-1.240-.07-.1-.24-.17-.5-.3-.26-.13-1.540-.76-1.780-.85-.24-.09-.4-.13-.58.130-.17.260-.67.850-.82 1.020-.15.170-.3.200-.56.070-.26-.13-1.100-.4-2.090-1.290-.77-.69-1.290-1.540-1.440-1.800-.15-.26-.02-.4.110-.53.120-.12.260-.3.390-.45.130-.15.170-.26.260-.43.090-.17.040-.33-.02-.46-.07-.13-.58-1.400-.8-1.920-.2-.5-.42-.43-.58-.44h-.5Z"/></svg>';
  window.MansaIcons.wa = wa;

  document.getElementById("site-footer").outerHTML = `
  <footer class="footer" id="contact">
    <div class="wrap foot-grid">
      <div class="foot-brand">
        <a class="logo" href="index.html" aria-label="Mansa Technology home"><img src="images/logo.png" alt="Mansa Technology" width="700" height="303" loading="lazy"></a>
        <p><strong id="foot-legal">Mansa Technology Pvt. Ltd.</strong><span id="foot-tagline">IT solutions and service provider.</span></p>
        <div class="socials" id="socials" hidden></div>
      </div>
      <div><h4>Shop</h4>
        <a href="shop.html?cat=Laptops">Laptops</a>
        <a href="shop.html?cat=Monitors">Monitors</a>
        <a href="shop.html?cat=CCTV+%26+Security">CCTV &amp; Security</a>
        <a href="shop.html?cat=Networking">Networking</a>
        <a href="shop.html?cat=Storage">Storage</a>
        <a href="shop.html?c=offers">Special offers</a>
      </div>
      <div><h4>Services</h4>
        <a href="services.html#cctv">CCTV installation</a>
        <a href="services.html#networking">Networking</a>
        <a href="services.html#repair">Computer &amp; printer repair</a>
        <a href="services.html#corporate">Corporate IT</a>
        <a href="services.html#enquiry">Ask for a quote</a>
      </div>
      <div><h4>Help</h4>
        <a href="index.html#about">About us</a>
        <a href="index.html#faq">Common questions</a>
        <a href="wishlist.html">Wishlist</a>
        <a href="compare.html">Compare products</a>
        <a href="privacy.html">Privacy policy</a>
      </div>
      <div><h4>Visit &amp; contact</h4>
        <span id="open-status" class="open-status"></span>
        <span id="address"></span>
        <span id="hours"></span>
        <a id="directions" href="#" target="_blank" rel="noopener">Get directions ↗</a>
        <a id="phone" href="#"></a>
        <a id="wa-link" href="#" target="_blank" rel="noopener">Chat on WhatsApp</a>
        <a id="email-link" href="#" hidden></a>
      </div>
    </div>
    <div class="wrap legal" id="legal"></div>
  </footer>`;

  document.body.insertAdjacentHTML("beforeend", `
  <div class="overlay" id="overlay"></div>
  <aside class="mnav" id="mnav" aria-label="Menu" aria-hidden="true"></aside>

  <aside class="drawer is-empty" id="drawer" aria-label="Shopping cart" aria-hidden="true">
    <div class="drawer-head">
      <div><h2>Your cart</h2><span class="drawer-sub" id="bag-sub"></span></div>
      <button class="icon" id="close-cart" type="button" aria-label="Close cart">×</button>
    </div>
    <div class="drawer-body" id="drawer-body">
      <div class="empty" id="bag-empty"></div>
      <div id="cart-items"></div>
      <section class="suggest" id="suggest" aria-label="You may also need"></section>
      <label class="note-field" id="note-wrap">
        <span>Add a note <small>(optional)</small></span>
        <textarea id="order-note" rows="2" maxlength="300" placeholder="Colour, model, anything we should know"></textarea>
      </label>
    </div>
    <div class="drawer-foot" id="drawer-foot">
      <div class="sum">
        <span>Subtotal</span>
        <strong id="cart-total"></strong>
        <button type="button" class="trash-btn" id="clear-bag" aria-label="Clear cart" title="Clear cart">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g class="lid"><path d="M4 7h16"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></g><path d="M6 7l1 12a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-12"/><path d="M10 11v6M14 11v6"/></svg>
        </button>
      </div>
      <p class="fine">Delivery cost and payment are confirmed with you on WhatsApp.</p>
      <button class="btn block wa" id="checkout-btn" type="button">${wa} Order on WhatsApp</button>
    </div>
  </aside>

  <dialog id="quick" aria-label="Quick view"></dialog>

  <dialog id="checkout">
    <form id="checkout-form">
      <div id="co-form">
        <h2>Your details</h2>
        <div class="seg" role="radiogroup" aria-label="Delivery method">
          <label><input type="radio" name="method" value="delivery" checked><span>Delivery</span></label>
          <label><input type="radio" name="method" value="pickup"><span id="pickup-label">Pick up in Jorpati</span></label>
        </div>
        <label class="fld">Full name <input name="name" required autocomplete="name"></label>
        <label class="fld">Phone <input name="phone" type="tel" required autocomplete="tel"></label>
        <label class="fld" id="addr-wrap">Delivery address <textarea name="address" rows="3" autocomplete="street-address"></textarea></label>
        <textarea name="order_items" hidden aria-hidden="true" tabindex="-1"></textarea>
        <p class="fine">Next, WhatsApp opens with your order ready to send.</p>
        <div class="row">
          <button type="button" class="btn ghost" id="cancel-checkout">Cancel</button>
          <button type="submit" class="btn">Continue to WhatsApp</button>
        </div>
      </div>
      <div id="co-done" hidden>
        <div class="done-mark"><svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.500 4.500 4.500L19 7.500"/></svg></div>
        <h2>Almost done</h2>
        <p>WhatsApp should have opened with your order. Press <b>Send</b> there and we'll confirm it with you.</p>
        <div class="row">
          <button type="button" class="btn ghost" id="wa-again">Open WhatsApp again</button>
          <button type="button" class="btn" id="co-done-btn">Done</button>
        </div>
      </div>
    </form>
  </dialog>

  <div class="tray" id="tray" hidden></div>
  <div class="toast" id="toast" role="status" aria-live="polite"></div>`);
})();
