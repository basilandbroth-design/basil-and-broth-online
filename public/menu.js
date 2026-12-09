// Basil and Broth — menu, descriptions as before, prices per Viet Munchies menu.
// Prices are in cents. priceCents: null = "Ask us" (no price yet).
// This copy is for DISPLAY only. The server (api/_lib.js) holds its own copy
// and recomputes every order total — a customer cannot change a price by
// editing this file in their browser.
window.BB_MENU = {
  categories: [
    { id: "all", label: "All", note: "Prices as listed" },
    { id: "pho", label: "Phở", note: "Prices as listed" },
    { id: "khaivi", label: "Starters", note: "Prices as listed" },
    { id: "bun", label: "Vermicelli", note: "Prices as listed" },
    { id: "com", label: "Rice & Mains", note: "Prices as listed" }
  ],
  dishes: [
    { id: "pho-bo-tai", cat: "pho", name: "Rare Beef Phở", priceCents: 1980, best: true, img: "images/pho-bo-tai.jpg", desc: "Slow-simmered beef broth, silky rice noodles and tender rare beef, finished with fresh herbs and onion." },
    { id: "pho-bo-dac-biet", cat: "pho", name: "Special Beef Phở", priceCents: 2080, best: false, img: "images/pho-cac-loai.jpg", desc: "Our richest bowl: rare beef, brisket and beef balls in aromatic broth, with herbs and rice noodles." },
    { id: "pho-ga", cat: "pho", name: "Chicken Phở", priceCents: 1980, best: false, img: "images/pho-ga.jpg", desc: "Clear, fragrant chicken broth, shredded chicken and rice noodles, with fresh herbs and a squeeze of lemon." },
    { id: "goi-cuon", cat: "khaivi", name: "Fresh Rice Paper Rolls", priceCents: 980, best: false, img: "images/combo-goi-cuon-bun-ga.jpg", desc: "Fresh rice paper rolls with prawn, pork, vermicelli and herbs, served with peanut sauce." },
    { id: "cha-gio", cat: "khaivi", name: "Crispy Net Spring Rolls", priceCents: 1180, best: false, img: "images/cha-gio-luoi.jpg", desc: "Crisp golden spring rolls, crunchy outside and savoury inside, with fish sauce dip." },
    { id: "bun-thit-nuong-cha-gio", cat: "bun", name: "Vermicelli with Grilled Pork & Spring Rolls", priceCents: 2080, best: true, img: "images/bun-thit-nuong-cha-gio.jpg", desc: "Char-grilled pork and a crisp spring roll over vermicelli, herbs and sweet fish sauce." },
    { id: "bun-ga-nuong", cat: "bun", name: "Vermicelli with Grilled Chicken", priceCents: 2080, best: false, img: "images/bun-ga-nuong.jpg", desc: "Fragrant grilled chicken over vermicelli, herbs and our house fish sauce." },
    { id: "bun-suon-nuong", cat: "bun", name: "Vermicelli with Grilled Pork Chop", priceCents: 1980, best: false, img: "images/bun-suon-nuong.jpg", desc: "Smoky grilled pork chop over cool vermicelli, fresh herbs and crunchy pickles." },
    { id: "bun-ga-suon", cat: "bun", name: "Vermicelli with Grilled Chicken & Pork Chop", priceCents: null, best: false, img: "images/bun-ga-suon-spread.jpg", wide: true, desc: "Grilled chicken and grilled pork chop vermicelli bowls — perfect for sharing across the table." },
    { id: "com-chien-bo", cat: "com", name: "Beef Fried Rice", priceCents: 2080, best: false, img: "images/com-chien-bo.jpg", desc: "Wok-fried rice with tender beef, egg and spring onion, smoky and savoury." },
    { id: "com-chien-tom", cat: "com", name: "Prawn Fried Rice", priceCents: 2280, best: false, img: "images/com-chien-tom.jpg", desc: "Wok-fried rice with juicy prawns, egg and spring onion, light and fragrant." },
    { id: "bo-luc-lac", cat: "com", name: "Shaking Beef", priceCents: 2280, best: true, img: "images/bo-luc-lac.jpg", desc: "Tender shaking beef, seared with capsicum and onion, rich and peppery." },
    { id: "com-suon", cat: "com", name: "Grilled Pork Chop Rice", priceCents: 1980, best: false, img: "images/com-suon.jpg", desc: "Char-grilled pork chop over broken rice, with pickled vegetables and fish sauce." }
  ],
  // Price-list only — no photo yet. Add a real photo to move a dish into a photo card.
  priceList: [
    { id: "pho-chay", cat: "pho", name: "Vegetarian Phở", priceCents: 1600, desc: "Light vegetable broth, tofu and mushrooms over rice noodles, fresh and comforting." },
    { id: "banh-mi-thit", cat: "com", name: "Pork Banh Mi", priceCents: 1200, desc: "Crusty baguette, savoury pork, pâté, pickled carrot and fresh coriander." }
  ]
};
window.BB_MENU.allDishes = window.BB_MENU.dishes.concat(window.BB_MENU.priceList);
