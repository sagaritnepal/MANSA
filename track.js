// Page visits and form enquiries, sent to Mansa's AIBIZTECH account (Website > Visits and Marketing > Leads).
// Passwords and card fields are never read.
(() => {
  const API = "https://app.attendance-nepal.com/api/public/";
  const KEY = "527b7c3cee3142a58af470d6202fdb3d"; // says which website this is; public, not a password
  if (!/(^|\.)mansa\.com\.np$/.test(location.hostname)) return; // previews and test copies are not counted

  const post = (path, body) => {
    try { fetch(`${API}${path}/${KEY}`, { method: "POST", keepalive: true, body: JSON.stringify(body) }).catch(() => {}); } catch {}
  };

  let visitor = "";
  try {
    visitor = localStorage.getItem("mansa-visitor") || "";
    if (!visitor) { visitor = Date.now().toString(36) + "-" + Math.random().toString(36).slice(2); localStorage.setItem("mansa-visitor", visitor); }
  } catch { visitor = Date.now().toString(36); }

  // product.html?id=p123 is reported as /product.html/p123, so Visits shows which products people open
  const id = location.pathname.endsWith("product.html") && new URLSearchParams(location.search).get("id");
  post("visit", { visitor_id: visitor, path: id ? `${location.pathname}/${id}` : location.pathname, referrer: document.referrer });

  document.addEventListener("submit", (e) => {
    const data = new FormData(e.target);
    const get = (name) => String(data.get(name) || "").trim();
    const name = get("name"), phone = get("phone"), email = get("email");
    if (!phone && !email) return; // the search box and the like
    const message = [
      get("service") && `Service: ${get("service")}`,
      get("method") && `Order (${get("method")}): ${get("order_items")}`,
      get("address") && `Address: ${get("address")}`,
      get("message"),
      `Sent from ${location.pathname}`,
    ].filter(Boolean).join(" | ");
    post("site-lead", { type: phone ? "service" : "signup", name, phone, email, message });
  }, true);
})();
