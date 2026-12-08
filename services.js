// Services page: quotation requests open in WhatsApp.
window.MansaPage = (M) => {
  const { $ } = M;
  $("svc-call").href = M.tel;
  document.querySelectorAll("[data-service]").forEach((b) => {
    b.onclick = () => {
      $("svc-select").value = b.dataset.service;
      $("enquiry").scrollIntoView({ behavior: "smooth" });
      $("svc-form").elements.name.focus({ preventScroll: true });
    };
  });
  $("svc-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const text = [`Quotation request from the ${M.STORE.name} website`, "", `Service: ${f.get("service")}`,
      `Name: ${f.get("name")}`, `Phone: ${f.get("phone")}`, ...(String(f.get("message")).trim() ? ["", String(f.get("message")).trim()] : [])].join("\n");
    const url = M.waLink(text);
    const w = window.open(url, "_blank");
    if (w) w.opener = null; else location.href = url;
  });
};
