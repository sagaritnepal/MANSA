// Google sign-in before the Hanuman chat or an order. Browsing the shop stays open (so Google can index it).
// Needs window.MANSA_GOOGLE_CLIENT_ID (config.js); without it nothing is asked.
(() => {
  const ID = window.MANSA_GOOGLE_CLIENT_ID;
  if (!ID) return;
  const KEY = "mansa-google-user";
  const GATED = "#checkout-btn, #account-btn, .hc-btn, .hc-hint";
  const read = () => { try { const u = JSON.parse(localStorage.getItem(KEY)); return u && u.exp * 1000 > Date.now() ? u : null; } catch { return null; } };
  const jwt = (t) => JSON.parse(decodeURIComponent(atob(t.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")).split("").map((c) => "%" + c.charCodeAt(0).toString(16).padStart(2, "0")).join("")));
  window.MansaUser = read;

  const css = document.createElement("style");
  css.textContent = ".ga-wrap{position:fixed;inset:0;z-index:100;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;padding:16px}.ga-card{background:#fff;color:#111;border-radius:16px;padding:26px 24px;width:min(380px,100%);text-align:center;box-shadow:0 18px 50px rgba(0,0,0,.3)}.ga-card h2{font-size:20px;margin:0 0 6px}.ga-card p{color:#666;font-size:14px;margin:0 0 18px}.ga-btn{display:flex;justify-content:center;min-height:44px}.ga-x{margin-top:14px;background:none;border:0;color:#666;cursor:pointer;text-decoration:underline;font-size:14px}";
  document.head.appendChild(css);

  let gsi;
  const loadGsi = () => gsi || (gsi = new Promise((res, rej) => {
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client"; s.async = true; s.onload = res; s.onerror = rej;
    document.head.appendChild(s);
  }));

  function ask(after) {
    const wrap = document.createElement("div"); wrap.className = "ga-wrap";
    const card = document.createElement("div"); card.className = "ga-card";
    card.setAttribute("role", "dialog"); card.setAttribute("aria-label", "Sign in");
    const h = document.createElement("h2"); h.textContent = "Sign in to continue";
    const p = document.createElement("p"); p.textContent = "Please sign in with Google to continue: for your account, the chat or an order.";
    const slot = document.createElement("div"); slot.className = "ga-btn";
    const x = document.createElement("button"); x.type = "button"; x.className = "ga-x"; x.textContent = "Not now";
    card.append(h, p, slot, x); wrap.appendChild(card); document.body.appendChild(wrap);
    x.onclick = () => wrap.remove();
    wrap.addEventListener("click", (e) => { if (e.target === wrap) wrap.remove(); });
    loadGsi().then(() => {
      google.accounts.id.initialize({
        client_id: ID,
        callback: (r) => {
          try {
            const c = jwt(r.credential);
            localStorage.setItem(KEY, JSON.stringify({ name: c.name, email: c.email, picture: c.picture, exp: c.exp }));
            wrap.remove();
            const f = document.querySelector("#checkout-form [name=name]");
            if (f && !f.value) f.value = c.name || "";
            after();
          } catch { p.textContent = "Sign-in failed. Please try again."; }
        },
      });
      google.accounts.id.renderButton(slot, { theme: "outline", size: "large", text: "continue_with", width: 280 });
    }).catch(() => { p.textContent = "Google sign-in could not load. Check your connection and try again."; });
  }

  // runs before the page's own click handlers: a guest is stopped, signs in, then the click is repeated
  let replay = false;
  document.addEventListener("click", (e) => {
    const t = !replay && e.target.closest && e.target.closest(GATED);
    if (!t || read()) return;
    e.preventDefault(); e.stopImmediatePropagation();
    ask(() => { replay = true; t.click(); replay = false; });
  }, true);
})();
