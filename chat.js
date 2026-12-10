// The shop's chat button: Hanuman, the company's AI assistant. The window itself is the one every company on
// AIBIZTECH uses (app.attendance-nepal.com/hanuman-chat.js); only Mansa's own words are set here.
(() => {
  const s = document.createElement("script");
  s.src = "https://app.attendance-nepal.com/hanuman-chat.js";
  Object.assign(s.dataset, {
    site: "mansa.com.np",
    name: "Mansa Technology",
    phone: "9841834789",
    avatar: new URL("images/hanuman.png", location.href).href,
    hint: "ल्यापटप, CCTV वा मर्मत खोज्दै हुनुहुन्छ? मलाई सोध्नुहोस् 👋",
    suggestions: "८०,००० मुनिको ल्यापटप|CCTV लगाउनु छ|ल्यापटप मर्मत|पसल कहाँ छ?",
  });
  document.body.appendChild(s);
})();
