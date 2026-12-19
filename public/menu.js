// Basil and Broth — full menu, descriptions as before, prices per Viet Munchies menu.
// Prices are in cents. priceCents: null = "Ask us" (no price yet).
// This copy is for DISPLAY only. The server (api/_lib.js) holds its own copy
// and recomputes every order total — a customer cannot change a price by
// editing this file in their browser.
// Optional fields:
//   choices: [{ id, label, required, options: [{ label, delta }] }] — only on
//     dishes whose description genuinely offers a choice (protein / sauce /
//     noodle type). Deltas in cents; +$3 seafood / +$2 seafood come from the
//     dish descriptions themselves. Do not add choices to other dishes.
//   badges: ["GF", "VG", "SPICY", "MOST POPULAR", "NEW", "MUST TRY"] — the
//     card renderer shows them when present. NONE are assigned yet: the menu
//     data has no GF/VG/spicy flags, so do not guess them. "Best Seller"
//     (best: true) is the existing equivalent of MOST POPULAR.
window.BB_MENU = {
  categories: [
    { id: "all", label: "All", note: "Prices as listed" },
    { id: "pho", label: "Phở", note: "Prices as listed" },
    { id: "khaivi", label: "Starters", note: "Prices as listed" },
    { id: "bun", label: "Vermicelli", note: "Prices as listed" },
    { id: "com", label: "Rice & Mains", note: "Prices as listed" },
    { id: "mi", label: "Noodles", note: "Prices as listed" },
    { id: "chay", label: "Vegetarian", note: "Prices as listed" },
    { id: "drinks", label: "Drinks", note: "Prices as listed" }
  ],
  dishes: [
    { id: "pho-bo-tai", cat: "pho", name: "Rare Beef Phở", priceCents: 1980, best: true, img: "images/pho-bo-tai.jpg", desc: "Slow-simmered beef broth, silky rice noodles and tender rare beef, finished with fresh herbs and onion." },
    { id: "pho-bo-dac-biet", cat: "pho", name: "Special Beef Phở", priceCents: 2080, best: false, img: "images/pho-cac-loai.jpg", desc: "Our richest bowl: rare beef, brisket and beef balls in aromatic broth, with herbs and rice noodles." },
    { id: "pho-ga", cat: "pho", name: "Chicken Phở", priceCents: 1980, best: false, img: "images/pho-ga.jpg", desc: "Clear, fragrant chicken broth, shredded chicken and rice noodles, with fresh herbs and a squeeze of lemon." },
    { id: "pho-nam", cat: "pho", name: "Beef Brisket Phở", priceCents: 1980, best: false, img: "images/pho-nam.jpg", desc: "Tender beef brisket in aromatic beef broth with rice noodles, herbs and onion." },
    { id: "pho-bo-vien", cat: "pho", name: "Beef Balls Phở", priceCents: 1980, best: false, img: "images/pho-bo-vien.jpg", desc: "Springy beef balls in fragrant beef broth with silky rice noodles and fresh herbs." },
    { id: "pho-tai-lan", cat: "pho", name: "Hanoi Stir-Fried Beef Phở", priceCents: 2080, best: false, img: "images/pho-tai-lan.jpg", desc: "Hanoi-style stir-fried beef over rice noodles in hot beef broth, with herbs and chilli." },
    { id: "goi-cuon", cat: "khaivi", name: "Fresh Rice Paper Rolls", priceCents: 980, best: false, img: "images/combo-goi-cuon-bun-ga.jpg", badges: ["I"], desc: "Fresh rice paper rolls with prawn, pork, vermicelli and herbs, served with peanut sauce." },
    { id: "cha-gio", cat: "khaivi", name: "Crispy Net Spring Rolls", priceCents: 1180, best: false, img: "images/cha-gio-luoi.jpg", desc: "Crisp golden spring rolls, crunchy outside and savoury inside, with fish sauce dip." },
    { id: "net-seafood-rolls", cat: "khaivi", name: "Net Seafood Rolls (6pcs)", priceCents: 1380, best: false, img: "images/net-seafood-rolls.jpg", badges: ["I"], desc: "Crisp net rolls filled with seafood, golden and crunchy, with fish sauce dip." },
    { id: "crispy-wings", cat: "khaivi", name: "Crispy Chicken Wings (6pcs)", priceCents: 1380, best: false, img: "images/crispy-wings.jpg", desc: "Golden fried chicken wings, crisp outside and juicy inside, with fresh salad." },
    { id: "wontons", cat: "khaivi", name: "Deep Fried Wontons (6pcs)", priceCents: 1380, best: false, img: "images/wontons.jpg", desc: "Crisp deep-fried wontons, savoury and golden, with sweet chilli dip." },
    { id: "bun-thit-nuong-cha-gio", cat: "bun", name: "Vermicelli with Grilled Pork & Spring Rolls", priceCents: 2080, best: true, img: "images/bun-thit-nuong-cha-gio.jpg", desc: "Char-grilled pork and a crisp spring roll over vermicelli, herbs and sweet fish sauce." },
    { id: "bun-ga-nuong", cat: "bun", name: "Vermicelli with Grilled Chicken", priceCents: 2080, best: false, img: "images/bun-ga-nuong-lemongrass.jpg", desc: "Fragrant grilled chicken over vermicelli, herbs and our house fish sauce." },
    { id: "bun-suon-nuong", cat: "bun", name: "Vermicelli with Grilled Pork Chop", priceCents: 1980, best: false, img: "images/bun-suon-nuong.jpg", desc: "Smoky grilled pork chop over cool vermicelli, fresh herbs and crunchy pickles." },
    { id: "bun-ga-suon", cat: "bun", name: "Vermicelli with Grilled Chicken & Pork Chop", priceCents: null, best: false, img: "images/bun-ga-suon-spread.jpg", wide: true, desc: "Grilled chicken and grilled pork chop vermicelli bowls — perfect for sharing across the table." },
    { id: "bun-crispy-chicken", cat: "bun", name: "Crispy Skin Chicken Vermicelli", priceCents: 1980, best: false, img: "images/bun-crispy-chicken.jpg", desc: "Crackling crispy skin chicken over vermicelli, herbs and house fish sauce." },
    { id: "com-chien-bo", cat: "com", name: "Beef Fried Rice", priceCents: 2080, best: false, img: "images/com-chien-bo.jpg", desc: "Wok-fried rice with tender beef, egg and spring onion, smoky and savoury." },
    { id: "com-chien-dac-biet", cat: "com", name: "House Special Fried Rice", priceCents: 2080, best: true, img: "images/com-chien-dac-biet.jpg", badges: ["I"], desc: "Our house special: prawn, char siu pork, Vietnamese sausage and egg, wok-fried with rice and vegetables." },
    { id: "com-chien-toi-trung", cat: "com", name: "Garlic & Egg Fried Rice", priceCents: 1680, best: false, img: "images/com-chien-toi-trung.jpg", desc: "Simple and fragrant wok-fried rice with garlic, egg and spring onion." },
    { id: "bo-luc-lac", cat: "com", name: "Shaking Beef", priceCents: 2280, best: true, img: "images/bo-luc-lac.jpg", desc: "Tender shaking beef, seared with capsicum and onion, rich and peppery." },
    { id: "com-suon", cat: "com", name: "Grilled Pork Chop Rice", priceCents: 1980, best: false, img: "images/com-suon.jpg", desc: "Char-grilled pork chop over broken rice, with pickled vegetables and fish sauce." },
    { id: "com-ga-da-gion", cat: "com", name: "Crispy Skin Chicken with Tomato Rice", priceCents: 1980, best: true, img: "images/com-ga-da-gion.jpg", desc: "Crackling crispy skin chicken with fragrant tomato rice, salad and fish sauce." },
    { id: "com-bo-luc-lac", cat: "com", name: "Shaking Beef Cubes with Tomato Rice", priceCents: 2080, best: false, img: "images/com-bo-luc-lac.jpg", desc: "Tender shaking beef cubes with tomato rice, crisp salad and fish sauce." },
    { id: "com-bo-xa-ot", cat: "com", name: "Lemongrass Chilli Chicken or Beef Rice", priceCents: 2080, best: false, img: "images/com-bo-xa-ot.jpg", badges: ["SPICY"], desc: "Fragrant lemongrass chilli chicken or beef with jasmine rice, salad and fish sauce.",
      choices: [{ id: "protein", label: "Chicken or beef", required: true, options: [{ label: "Chicken", delta: 0 }, { label: "Beef", delta: 0 }] }] },
    { id: "ga-xao-la-que", cat: "com", name: "Chilli Basil Stir-Fry (Beef or Chicken)", priceCents: 2280, best: false, img: "images/ga-xao-la-que.jpg", badges: ["SPICY"], desc: "Wok stir-fried beef or chicken with seasonal vegetables, chilli, garlic and fresh basil.",
      choices: [{ id: "protein", label: "Beef or chicken", required: true, options: [{ label: "Beef", delta: 0 }, { label: "Chicken", delta: 0 }] }] },
    { id: "xao-sot-chef", cat: "com", name: "Stir-Fry with Chef's Sauce", priceCents: 2280, best: false, img: "images/xao-sot-chef.jpg", badges: ["I", "SPICY"], desc: "Wok stir-fried beef, chicken or seafood with seasonal vegetables in your choice of Mongolian, oyster or satay sauce — seafood +$3.",
      choices: [
        { id: "protein", label: "Protein", required: true, options: [{ label: "Beef", delta: 0 }, { label: "Chicken", delta: 0 }, { label: "Seafood", delta: 300 }] },
        { id: "sauce", label: "Sauce", required: true, options: [{ label: "Mongolian", delta: 0 }, { label: "Oyster", delta: 0 }, { label: "Satay", delta: 0 }] }
      ] },
    { id: "muc-rang-muoi", cat: "com", name: "Salt & Pepper Calamari", priceCents: 2280, best: false, img: "images/muc-rang-muoi.jpg", badges: ["I"], desc: "Crunchy calamari tossed with housemade salt and pepper, fresh leaves and crispy noodle garnish." },
    { id: "tom-rang-muoi", cat: "com", name: "Salt & Pepper Prawn", priceCents: 2380, best: false, img: "images/tom-rang-muoi.jpg", badges: ["I"], desc: "Juicy prawns tossed with housemade salt and pepper, fresh leaves and crispy noodle garnish." },
    { id: "suon-rang-muoi", cat: "com", name: "Salt & Pepper Pork", priceCents: 2180, best: false, img: "images/suon-rang-muoi.jpg", desc: "Crunchy pork tossed with housemade salt and pepper, fresh leaves and crispy noodle garnish." },
    { id: "suon-ga-rang-muoi", cat: "com", name: "Salt & Pepper Chicken Ribs", priceCents: 2180, best: false, img: "images/suon-ga-rang-muoi.jpg", desc: "Crunchy chicken ribs tossed with housemade salt and pepper, fresh leaves and crispy noodle garnish." },
    { id: "noodle-soup-crispy-chicken", cat: "mi", name: "Crispy Skin Chicken Noodle Soup", priceCents: 1980, best: false, img: "images/noodle-soup-crispy-chicken.jpg", desc: "Delicate chicken broth with crispy skin chicken, tender noodles, bean sprouts and lemon." },
    { id: "noodle-soup-pork-chop", cat: "mi", name: "Grilled Pork Chop Noodle Soup", priceCents: 1980, best: false, img: "images/noodle-soup-pork-chop.jpg", desc: "Delicate chicken broth with smoky grilled pork chop, tender noodles, bean sprouts and lemon." },
    { id: "noodle-soup-wonton-charsiu", cat: "mi", name: "Char Siu Pork & Wontons Noodle Soup", priceCents: 2080, best: false, img: "images/noodle-soup-wonton-charsiu.jpg", desc: "Delicate chicken broth with char siu pork and wontons, tender noodles, bean sprouts and lemon." },
    { id: "noodle-soup-seafood", cat: "mi", name: "Combination Seafood Noodle Soup", priceCents: 2080, best: false, img: "images/noodle-soup-seafood.jpg", badges: ["I"], desc: "Delicate chicken broth with calamari, basa fillet, prawn and fish cake, tender noodles and lemon." },
    { id: "mi-kho", cat: "mi", name: "Dry Noodles (Egg or Flat Rice)", priceCents: 2080, best: false, img: "images/mi-kho.jpg", desc: "Steamed egg or flat rice noodles with your choice of beef or chicken, bean sprouts, chive and our signature chef's sauce.",
      choices: [
        { id: "noodle", label: "Noodles", required: true, options: [{ label: "Egg noodles", delta: 0 }, { label: "Flat rice noodles", delta: 0 }] },
        { id: "protein", label: "Beef or chicken", required: true, options: [{ label: "Beef", delta: 0 }, { label: "Chicken", delta: 0 }] }
      ] },
    { id: "mi-kho-ga-rang-muoi", cat: "mi", name: "Salt & Pepper Chicken Dry Noodle", priceCents: 2080, best: false, img: "images/mi-kho-ga-rang-muoi.jpg", desc: "Steamed egg noodles with crunchy salt and pepper chicken, bean sprouts, chive and chef's sauce." },
    { id: "mi-xao-hu-tieu", cat: "mi", name: "Flat Rice Noodles in Oyster Sauce", priceCents: 2080, best: false, img: "images/mi-xao-hu-tieu.jpg", badges: ["I"], desc: "Wok stir-fried flat rice noodles with seasonal vegetables in oyster sauce — beef or chicken, seafood +$2.",
      choices: [{ id: "protein", label: "Beef or chicken", required: true, options: [{ label: "Beef", delta: 0 }, { label: "Chicken", delta: 0 }, { label: "Seafood", delta: 200 }] }] },
    { id: "mi-xao-trung", cat: "mi", name: "Crispy or Soft Egg Noodles in Oyster Sauce", priceCents: 2080, best: false, img: "images/mi-xao-trung.jpg", badges: ["I"], desc: "Crispy or soft egg noodles wok-tossed with seasonal vegetables in oyster sauce — beef or chicken, seafood +$2.",
      choices: [{ id: "protein", label: "Beef or chicken", required: true, options: [{ label: "Beef", delta: 0 }, { label: "Chicken", delta: 0 }, { label: "Seafood", delta: 200 }] }] },
    { id: "goi-cuon-dau-hu", cat: "chay", name: "Vietnamese Tofu Summer Rolls (2pcs)", priceCents: 980, best: false, img: "images/goi-cuon-dau-hu.jpg", badges: ["V"], desc: "Fresh rice paper rolls with tofu, vermicelli and herbs, served with peanut sauce." },
    { id: "dau-hu-satay", cat: "chay", name: "Wok Stir-Fried Tofu in Satay Sauce", priceCents: 2180, best: false, img: "images/dau-hu-satay.jpg", badges: ["V"], desc: "Wok stir-fried tofu with seasonal vegetables in rich satay sauce, light and wholesome." },
    { id: "dau-hu-rang-muoi", cat: "chay", name: "Salt & Pepper Tofu", priceCents: 2080, best: false, img: "images/dau-hu-rang-muoi.jpg", badges: ["V"], desc: "Crunchy tofu tossed with housemade salt and pepper, fresh and vibrant." },
    { id: "bun-chay-spring-rolls", cat: "chay", name: "Vegetarian Spring Roll Vermicelli Bowl", priceCents: 1980, best: false, img: "images/bun-chay-spring-rolls.jpg", badges: ["V"], desc: "Crisp vegetarian spring rolls over vermicelli with herbs, peanuts and sweet fish sauce." },
    { id: "bun-dau-hu-bo", cat: "chay", name: "Crispy Tofu & Avocado Vermicelli Bowl", priceCents: 1980, best: false, img: "images/bun-dau-hu-bo.jpg", badges: ["V"], desc: "Crispy tofu and creamy avocado over vermicelli with fresh herbs and fish sauce." },
    { id: "com-dau-hu-xa-ot", cat: "chay", name: "Lemongrass Chilli Tofu with Jasmine Rice", priceCents: 1980, best: false, img: "images/com-dau-hu-xa-ot.jpg", badges: ["V"], desc: "Fragrant lemongrass chilli tofu with jasmine rice, fresh and wholesome." },
    { id: "soda-chanh-bac-ha", cat: "drinks", name: "Fresh Lemon & Mint Soda", priceCents: 700, best: false, img: "images/soda-chanh-bac-ha.jpg", desc: "Fresh lemon and mint over sparkling soda, cool and refreshing." },
    { id: "soda-vai-bac-ha", cat: "drinks", name: "Lychee & Mint Soda", priceCents: 800, best: false, img: "images/soda-vai-bac-ha.jpg", desc: "Sweet lychee and fresh mint over sparkling soda, cool and refreshing." },
    { id: "tra-dao", cat: "drinks", name: "Peach Iced Tea", priceCents: 800, best: false, img: "images/tra-dao.jpg", desc: "House-made peach iced tea, light and fragrant." },
    { id: "tra-vai", cat: "drinks", name: "Lychee Iced Tea", priceCents: 800, best: false, img: "images/tra-vai.jpg", desc: "House-made lychee iced tea, sweet and refreshing." },
    { id: "tra-chanh", cat: "drinks", name: "Lemon Iced Tea", priceCents: 700, best: false, img: "images/tra-chanh.jpg", desc: "House-made lemon iced tea, bright and refreshing." }
  ],
  // Price-list only — no photo yet. Add a real photo to move a dish into a photo card.
  priceList: [
    { id: "pho-chay", cat: "pho", name: "Vegetarian Phở", priceCents: 1600, badges: ["V"], desc: "Light vegetable broth, tofu and mushrooms over rice noodles, fresh and comforting." },
    { id: "banh-mi-thit", cat: "com", name: "Pork Banh Mi", priceCents: 1200, desc: "Crusty baguette, savoury pork, pâté, pickled carrot and fresh coriander." },
    { id: "com-chien-tom", cat: "com", name: "Prawn Fried Rice", priceCents: 2280, badges: ["I"], desc: "Wok-fried rice with juicy prawns, egg and spring onion, light and fragrant." },
    { id: "com-chien-ga", cat: "com", name: "Chicken Fried Rice", priceCents: 2080, desc: "Wok-fried rice with tender chicken, egg and spring onion, smoky and savoury." },
    { id: "mi-kho-bo-luc-lac", cat: "mi", name: "Shaking Beef Cubes Dry Noodle", priceCents: 2080, desc: "Steamed egg noodles with shaking beef cubes, bean sprouts, chive and chef's sauce." },
    { id: "mi-kho-ga-da-gion", cat: "mi", name: "Crispy Skin Chicken Dry Noodle", priceCents: 1980, desc: "Steamed egg noodles with crispy skin chicken, bean sprouts, chive and chef's sauce." },
    { id: "bun-cha-gio-thit", cat: "bun", name: "Meat Spring Rolls Vermicelli", priceCents: 1980, desc: "Crisp meat spring rolls over vermicelli, herbs and house fish sauce." },
    { id: "cha-gio-chay", cat: "chay", name: "Vegetarian Spring Rolls (4pcs)", priceCents: 1180, badges: ["V"], desc: "Crisp golden vegetarian spring rolls, crunchy outside and savoury inside, with fish sauce dip." },
    { id: "tra-oi-thao-moc", cat: "drinks", name: "Guava Herbal Iced Tea", priceCents: 800, desc: "House-made guava herbal iced tea, light and fragrant." },
    { id: "chanh-lime-bitters", cat: "drinks", name: "Lemon, Lime & Bitters", priceCents: 700, desc: "Classic lemon, lime and bitters over ice, bright and refreshing." },
    { id: "nuoc-dua", cat: "drinks", name: "Coconut Water", priceCents: 700, desc: "Fresh coconut water, naturally sweet and cool." },
    { id: "nuoc-suoi", cat: "drinks", name: "Bottled Water", priceCents: 400, desc: "Chilled bottled water." },
    { id: "nuoc-ngot", cat: "drinks", name: "Soft Drinks", priceCents: 400, desc: "Coke, Coke No Sugar, Sprite or Fanta, chilled." },
    { id: "ca-phe-sua-da", cat: "drinks", name: "Vietnamese Iced Coffee", priceCents: 700, desc: "Strong Vietnamese coffee with condensed milk over ice." },
    { id: "ca-phe-den-da", cat: "drinks", name: "Vietnamese Iced Long Black", priceCents: 700, desc: "Strong Vietnamese long black over ice, bold and smooth." },
    { id: "bac-xiu", cat: "drinks", name: "Sai Gon Style Coffee", priceCents: 700, desc: "Sai Gon style milky coffee, sweet and smooth over ice." },
    { id: "ca-phe-dua", cat: "drinks", name: "Coconut Coffee", priceCents: 800, desc: "Vietnamese coffee with creamy coconut, rich and smooth." },
    { id: "sinh-to-bo", cat: "drinks", name: "Avocado Smoothie", priceCents: 900, desc: "Thick and creamy avocado smoothie, naturally sweet." },
    { id: "vai-dam-da", cat: "drinks", name: "Lychee Crushed", priceCents: 800, desc: "Crushed lychee over ice, sweet and refreshing." },
    { id: "vai-dau", cat: "drinks", name: "Lychee & Strawberry", priceCents: 800, desc: "Lychee and strawberry smoothie, sweet and refreshing." },
    { id: "xoai-dua", cat: "drinks", name: "Mango Coconut", priceCents: 800, desc: "Mango and coconut smoothie, tropical and creamy." },
    { id: "mang-cau", cat: "drinks", name: "Soursop Shake", priceCents: 800, desc: "Creamy soursop shake, tangy and refreshing." },
    { id: "mit", cat: "drinks", name: "Jackfruit Shake", priceCents: 800, desc: "Creamy jackfruit shake, sweet and fragrant." }
  ]
};
window.BB_MENU.allDishes = window.BB_MENU.dishes.concat(window.BB_MENU.priceList);
