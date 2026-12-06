// The shop's chat button: typed questions answered by Hanuman (the company's AI assistant).
// Only typed text and a random browser id are sent. No keys live here: Hanuman accepts this website's own pages.
(() => {
  const API = "https://ais-mac-mini.tail8afa73.ts.net:8443/web";
  const SITE = "mansa.com.np";
  const PHONE = "9841834789";
  const $el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; } };

  let visitor = store("mansa-chat-id");
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(visitor || "")) {
    const b = crypto.getRandomValues(new Uint8Array(16));
    visitor = Array.from(b, (n) => n.toString(16).padStart(2, "0")).join("");
    store("mansa-chat-id", visitor);
  }
  let log = [];
  try { log = JSON.parse(store("mansa-chat-log")) || []; } catch { log = []; }
  let last = Number(store("mansa-chat-last")) || 0;

  const css = $el("style");
  css.textContent = `
.hc-btn{position:fixed;right:16px;bottom:16px;z-index:55;width:64px;height:64px;padding:0;border:0;border-radius:50%;background:#0b3d91;box-shadow:0 6px 20px rgba(0,0,0,.3),0 0 0 4px #fff;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:transform .15s}
.hc-btn:hover{transform:scale(1.05)}
.hc-btn .hc-av{width:56px;height:56px;border-radius:50%;background:#fff;object-fit:cover}
.hc-dot{position:absolute;right:-2px;top:-2px;width:20px;height:20px;border-radius:50%;background:#10b981;box-shadow:0 0 0 2px #fff;display:flex;align-items:center;justify-content:center}
.hc-hint{position:fixed;right:16px;bottom:94px;z-index:55;max-width:230px;border:1px solid #e3e7ef;border-radius:16px 16px 4px 16px;background:#fff;color:#111;padding:9px 14px;font:14px/1.4 inherit;text-align:left;box-shadow:0 6px 20px rgba(0,0,0,.18);cursor:pointer}
.hc-box{position:fixed;right:16px;bottom:16px;z-index:85;width:min(370px,calc(100vw - 24px));height:min(540px,calc(100dvh - 32px));display:none;flex-direction:column;background:#fff;color:#111;border-radius:16px;box-shadow:0 12px 40px rgba(0,0,0,.3);overflow:hidden;font-size:14px}
.hc-box.open{display:flex}
.hc-head{background:#0b3d91;color:#fff;padding:12px 14px;display:flex;justify-content:space-between;align-items:center;gap:8px}
.hc-head small{display:block;opacity:.8;font-size:11px}
.hc-logo{width:28px;height:28px;object-fit:contain;background:#fff;border-radius:50%;padding:2px}
.hc-who{display:flex;align-items:center;gap:10px}
.hc-x{background:none;border:0;color:#fff;font-size:22px;cursor:pointer;line-height:1}
.hc-msgs{flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:8px;background:#f4f6fa}
.hc-m{max-width:88%;padding:9px 12px;border-radius:14px;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.45}
.hc-m.me{align-self:flex-end;background:#0b3d91;color:#fff}
.hc-m.them{align-self:flex-start;background:#fff;border:1px solid #e3e7ef}
.hc-m a{color:inherit;text-decoration:underline}
.hc-form{display:flex;gap:8px;padding:10px;border-top:1px solid #e3e7ef}
.hc-form input{flex:1;min-width:0;border:1px solid #cfd6e3;border-radius:999px;padding:10px 14px;font-size:16px;color:#111;background:#fff}
.hc-form button{border:0;border-radius:999px;background:#b3132f;color:#fff;padding:0 16px;font-weight:600;cursor:pointer}`;
  document.head.appendChild(css);

  const btn = $el("button", "hc-btn");
  btn.type = "button";
  const logo = (cls) => { const i = $el("img", cls); i.src = "images/hanuman.png"; i.alt = ""; i.width = 28; i.height = 28; return i; };
  const av = logo("hc-av"); av.width = 56; av.height = 56; av.alt = "Hanuman";
  const dot = $el("span", "hc-dot");
  dot.innerHTML = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>';
  btn.append(av, dot);
  btn.title = "Ask us: chat with Hanuman";
  btn.setAttribute("aria-label", "Ask us: chat with Hanuman");
  const hint = $el("button", "hc-hint", "Looking for a laptop, CCTV or a repair? Ask us 👋");
  hint.type = "button";
  hint.hidden = true;
  const box = $el("div", "hc-box");
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-label", "Chat with Mansa Technology");
  const head = $el("div", "hc-head");
  const title = $el("div", "", "Hanuman AI");
  title.appendChild($el("small", "", "Mansa Technology's assistant · messages are saved so our team can follow up"));
  const x = $el("button", "hc-x", "×");
  x.type = "button";
  x.setAttribute("aria-label", "Close chat");
  const who = $el("div", "hc-who");
  who.append(logo("hc-logo"), title);
  head.append(who, x);
  const msgs = $el("div", "hc-msgs");
  msgs.setAttribute("aria-live", "polite");
  const form = $el("form", "hc-form");
  const input = $el("input");
  input.maxLength = 500;
  input.placeholder = "Laptop under 80000…";
  input.setAttribute("aria-label", "Your message");
  const send = $el("button", "", "Send");
  form.append(input, send);
  box.append(head, msgs, form);
  document.body.append(hint, btn, box);
  setTimeout(() => { if (!box.classList.contains("open") && !store("mansa-chat-hint")) { hint.hidden = false; } }, 5000);

  // text only ever goes in as text; web addresses become links
  const draw = (who, text) => {
    const m = $el("div", `hc-m ${who}`);
    String(text).split(/(https:\/\/\S+)/).forEach((part, i) => {
      if (i % 2) { const a = $el("a", "", part); a.href = part; a.target = "_blank"; a.rel = "noopener"; m.appendChild(a); }
      else if (part) m.appendChild(document.createTextNode(part));
    });
    msgs.appendChild(m);
    msgs.scrollTop = msgs.scrollHeight;
  };
  const add = (who, text) => { draw(who, text); log = [...log, [who, text]].slice(-40); store("mansa-chat-log", JSON.stringify(log)); };
  const post = async (path, body) => {
    const r = await fetch(`${API}/${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ site: SITE, visitor, ...body }), signal: AbortSignal.timeout(25000) });
    if (!r.ok) throw Object.assign(new Error("chat"), { status: r.status });
    return r.json();
  };

  let busy = false;
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text || busy) return;
    busy = true;
    input.value = "";
    add("me", text);
    try {
      const d = await post("chat", { text });
      (d.messages || []).forEach((m) => m.text && add("them", m.text));
      if (d.last) { last = d.last; store("mansa-chat-last", String(last)); }
    } catch (err) {
      draw("them", err.status === 429 ? "Too many messages. Please wait a little." : `The chat is not available just now. Please call or WhatsApp us on ${PHONE}.\nhttps://wa.me/977${PHONE}`);
    }
    busy = false;
  });

  // replies our staff write from the inbox
  let timer = 0;
  const poll = async () => {
    if (!last || document.hidden) return;
    try {
      const d = await post("replies", { after: last });
      (d.messages || []).forEach((m) => { if (m.id > last) { last = m.id; add("them", m.text); } });
      store("mansa-chat-last", String(last));
    } catch { /* the next round tries again */ }
  };
  const open = (yes) => {
    box.classList.toggle("open", yes);
    btn.style.display = yes ? "none" : "";
    hint.hidden = true;
    if (yes) store("mansa-chat-hint", "1");
    clearInterval(timer);
    if (yes) { timer = setInterval(poll, 20000); poll(); input.focus(); msgs.scrollTop = msgs.scrollHeight; }
  };
  btn.addEventListener("click", () => open(true));
  hint.addEventListener("click", () => open(true));
  x.addEventListener("click", () => open(false));

  draw("them", "Namaste! 🙏 I'm Hanuman, Mansa Technology's AI assistant. Ask about a product, price, repair or our location.");
  log.forEach(([who, text]) => draw(who, text));
})();
