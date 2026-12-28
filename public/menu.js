// Basil and Broth — full menu, descriptions as before, prices per Viet Munchies menu.
// Prices are in cents. priceCents: null = "Ask us" (no price yet).
// This copy is for DISPLAY only. The server (api/_lib.js) holds its own copy
// and recomputes every order total — a customer cannot change a price by
// editing this file in their browser.
// Optional fields:
//   choices: [{ id, label, required, options: [{ label, delta }] }] — only on
//     dishes whose description genuinely offers a choice (protein / sauce /
//     noodle type). Deltas in cents; +$2 seafood come from the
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
    { id: "drinks", label: "Drinks", note: "Prices as listed" },
    { id: "addons", label: "Add On", note: "Extras & Sides · Prices as listed" }
  ],
  dishes: [
    { id: "pho-bo-tai", cat: "pho", name: "Premium Wagyu Pho", priceCents: 2080, best: true, badges: ["MUST TRY"], img: "images/hero-premium-wagyu-pho-20261227-v2.jpg", desc: "Slow-simmered beef broth, silky rice noodles and premium wagyu beef, finished with fresh herbs and onion.", choices: [{ id: "beef-doneness", label: "Beef", required: false, options: [{ label: "Rare beef", delta: 0 }, { label: "Well-done beef", delta: 0 }] }, { id: "greens", label: "Greens", required: false, options: [{ label: "With greens", delta: 0 }, { label: "No greens", delta: 0 }] }] },
    { id: "pho-bo-dac-biet", cat: "pho", name: "Special Beef Phở", priceCents: 2180, best: false, img: "images/pho-cac-loai.jpg", desc: "Our richest bowl: rare beef, Angus brisket and beef balls in aromatic broth, with herbs and rice noodles.", choices: [{ id: "beef-doneness", label: "Beef", required: false, options: [{ label: "Rare beef", delta: 0 }, { label: "Well-done beef", delta: 0 }] }, { id: "greens", label: "Greens", required: false, options: [{ label: "With greens", delta: 0 }, { label: "No greens", delta: 0 }] }] },
    { id: "pho-ga", cat: "pho", name: "Chicken Phở", priceCents: 1980, best: false, img: "images/pho-ga.jpg", desc: "Clear, fragrant chicken broth, shredded chicken and rice noodles, with fresh herbs and a squeeze of lemon.", choices: [{ id: "broth", label: "Broth", required: true, options: [{ label: "Chicken broth", delta: 0 }, { label: "Beef broth", delta: 0 }] }, { id: "greens", label: "Greens", required: false, options: [{ label: "With greens", delta: 0 }, { label: "No greens", delta: 0 }] }] },
    { id: "pho-nam", cat: "pho", name: "Beef Brisket Phở", priceCents: 1980, best: false, img: "images/pho-nam.jpg", desc: "Tender Angus brisket in aromatic beef broth with rice noodles, herbs and onion.", choices: [{ id: "greens", label: "Greens", required: false, options: [{ label: "With greens", delta: 0 }, { label: "No greens", delta: 0 }] }] },
    { id: "pho-bo-vien", cat: "pho", name: "Beef Balls Phở", priceCents: 1980, best: false, img: "images/pho-bo-vien.jpg", desc: "Springy beef balls in fragrant beef broth with silky rice noodles and fresh herbs.", choices: [{ id: "greens", label: "Greens", required: false, options: [{ label: "With greens", delta: 0 }, { label: "No greens", delta: 0 }] }] },
    { id: "pho-tai-lan", cat: "pho", name: "Hanoi Stir-Fried Beef Phở", priceCents: 2080, best: false, img: "images/pho-tai-lan.jpg", desc: "Hanoi-style stir-fried beef over rice noodles in hot beef broth, with herbs and chilli.", choices: [{ id: "greens", label: "Greens", required: false, options: [{ label: "With greens", delta: 0 }, { label: "No greens", delta: 0 }] }] },
    { id: "bun-bo-hue", cat: "pho", name: "Spicy Beef Soup (Bún Bò Huế)", priceCents: 2080, best: false, img: "images/hero-spicy-beef-soup-20261227-v3.jpg", badges: ["SPICY", "MUST TRY"], desc: "Spicy lemongrass broth with round rice noodles, sliced pork leg, tender beef brisket, Hue pork sausage and fresh herbs.", choices: [{ id: "spiciness", label: "Spiciness", required: false, options: [{ label: "Regular spicy", delta: 0 }, { label: "Less spicy", delta: 0 }] }, { id: "greens", label: "Greens", required: false, options: [{ label: "With greens", delta: 0 }, { label: "No greens", delta: 0 }] }] },
    { id: "crispy-wings", cat: "khaivi", name: "Crispy Chicken Wings (6pcs)", priceCents: 1380, best: false, wide: true, badges: ["MUST TRY"], img: "images/crispy-wings.jpg", desc: "Golden fried chicken wings, crisp outside and juicy inside, with fresh salad." },
    { id: "goi-cuon", cat: "khaivi", name: "Fresh Rice Paper Rolls", priceCents: 980, best: false, img: "images/combo-goi-cuon-bun-ga.jpg", badges: ["I"], desc: "Fresh rice paper rolls with vermicelli and herbs, served with peanut sauce — choose prawn, prawn and pork, or tofu.",
      choices: [{ id: "filling", label: "Filling", required: true, options: [{ label: "Prawn", delta: 0 }, { label: "Prawn and Pork", delta: 0 }, { label: "Tofu", delta: 0 }] }] },
    { id: "cha-gio", cat: "khaivi", name: "Crispy Net Spring Rolls", priceCents: 1180, best: false, img: "images/cha-gio-luoi.jpg", desc: "Crisp golden spring rolls, crunchy outside and savoury inside, with fish sauce dip." },
    { id: "net-seafood-rolls", cat: "khaivi", name: "Net Seafood Rolls (6pcs)", priceCents: 1380, best: false, img: "images/net-seafood-rolls.jpg", badges: ["I"], desc: "Crisp net rolls filled with seafood, golden and crunchy, with fish sauce dip." },
    { id: "wontons", cat: "khaivi", name: "Deep Fried Wontons (6pcs)", priceCents: 1380, best: false, img: "images/wontons.jpg", desc: "Crisp deep-fried wontons, savoury and golden, with sweet chilli dip." },
    { id: "bun-thit-nuong-cha-gio", cat: "bun", name: "Vermicelli with Grilled Pork & Spring Rolls", priceCents: 2080, best: true, badges: ["MUST TRY"], img: "images/hero-vermicelli-grilled-pork-spring-rolls-20261227.jpg", desc: "Char-grilled pork and a crisp spring roll over vermicelli, herbs and sweet fish sauce." },
    { id: "bun-suon-nuong", cat: "bun", name: "Vermicelli with Grilled Pork Chop", priceCents: 1980, best: false, img: "images/bun-suon-nuong.jpg", desc: "Smoky grilled pork chop over cool vermicelli, fresh herbs and crunchy pickles." },
    { id: "bun-crispy-chicken", cat: "bun", name: "Crispy Skin Chicken Vermicelli", priceCents: 1980, best: false, img: "images/bun-crispy-chicken.jpg", desc: "Crackling crispy skin chicken over vermicelli, herbs and house fish sauce." },
    { id: "bun-cha-gio-thit", cat: "bun", name: "Meat Spring Rolls Vermicelli", priceCents: 1980, best: false, img: "images/meat-spring-rolls-vermicelli-20261228.jpg", desc: "Crisp meat spring rolls over vermicelli, herbs and house fish sauce." },
    { id: "com-chien", cat: "com", name: "Combination Fried Rice", priceCents: 2080, best: true, img: "images/com-chien-dac-biet.jpg", badges: ["I"], desc: "Wok-fried rice with egg, vegetables, char siu pork, prawn and Vietnamese sausage. Choose chicken $20.80, Wagyu beef $22.80, seafood $22.80 or vegetarian ($19.50).",
      choices: [{ id: "style", label: "Fried rice style", required: true, options: [{ label: "Combination", delta: 0 }, { label: "Wagyu Beef", delta: 200 }, { label: "Chicken", delta: 0 }, { label: "Seafood", delta: 200 }, { label: "Vegetarian", delta: -130 }] }, { id: "fried-egg", label: "Fried egg", required: false, options: [{ label: "No fried egg", delta: 0 }, { label: "With fried egg", delta: 300 }] }] },
    { id: "bo-luc-lac", cat: "com", name: "Wok Pepper Cubed Wagyu", priceCents: 2680, best: true, badges: ["MUST TRY"], img: "images/hero-wagyu-wok-pepper-cubed-beef-20261227.jpg", desc: "Tender wok pepper cubed wagyu, seared with capsicum and onion, rich and peppery." },
    { id: "com-suon", cat: "com", name: "Grilled Pork Chop Rice", priceCents: 1980, best: false, img: "images/com-suon.jpg", desc: "Char-grilled pork chop with steamed rice, pickled vegetables and fish sauce.", choices: [{ id: "fried-egg", label: "Fried egg", required: false, options: [{ label: "No fried egg", delta: 0 }, { label: "With fried egg", delta: 300 }] }] },
    { id: "com-ga-da-gion", cat: "com", name: "Crispy Skin Chicken with Tomato Rice", priceCents: 1980, best: true, img: "images/com-ga-da-gion.jpg", desc: "Crackling crispy skin chicken with fragrant tomato rice, salad and fish sauce.", choices: [{ id: "fried-egg", label: "Fried egg", required: false, options: [{ label: "No fried egg", delta: 0 }, { label: "With fried egg", delta: 300 }] }] },
    { id: "com-bo-luc-lac", cat: "com", name: "Wok Pepper Cubed Wagyu with Tomato Rice", priceCents: 2380, best: false, img: "images/com-bo-luc-lac.jpg", desc: "Tender wok pepper cubed wagyu with tomato rice, crisp salad and a salt, pepper and lemon dip.", choices: [{ id: "fried-egg", label: "Fried egg", required: false, options: [{ label: "No fried egg", delta: 0 }, { label: "With fried egg", delta: 300 }] }] },
    { id: "com-bo-xa-ot", cat: "com", name: "Lemongrass Chilli Chicken or Wagyu Beef", priceCents: 2080, best: false, img: "images/com-bo-xa-ot.jpg", badges: ["SPICY"], desc: "Fragrant lemongrass chilli chicken ($20.80) or Wagyu beef ($22.80) with jasmine rice and salad.",
      choices: [{ id: "protein", label: "Chicken or Wagyu beef", required: true, options: [{ label: "Chicken", delta: 0 }, { label: "Wagyu Beef", delta: 200 }] }, { id: "fried-egg", label: "Fried egg", required: false, options: [{ label: "No fried egg", delta: 0 }, { label: "With fried egg", delta: 300 }] }] },
    { id: "ga-xao-la-que", cat: "com", name: "Chilli Basil Stir-Fry (Wagyu Beef or Chicken)", priceCents: 2080, best: false, img: "images/ga-xao-la-que.jpg", badges: ["SPICY"], desc: "Wok stir-fried chicken ($20.80) or Wagyu beef ($22.80) with seasonal vegetables, chilli, garlic and fresh basil.",
      choices: [{ id: "protein", label: "Wagyu beef or chicken", required: true, options: [{ label: "Chicken", delta: 0 }, { label: "Wagyu Beef", delta: 200 }] }] },
    { id: "mongolian-beef", cat: "com", name: "Mongolian Wagyu Beef", priceCents: 2280, best: false, img: "images/xao-sot-chef.jpg", badges: ["SPICY"], desc: "Wok stir-fried Wagyu beef with seasonal vegetables in rich Mongolian sauce." },
    { id: "satay-chicken", cat: "com", name: "Satay Chicken", priceCents: 2280, best: false, img: "images/satay-chicken.jpg", desc: "Wok stir-fried chicken with seasonal vegetables in rich satay sauce." },
    { id: "oyster-stir-fry", cat: "com", name: "Oyster Sauce Stir-Fry", priceCents: 2080, best: false, img: "images/oyster-sauce-stir-fry.jpg", badges: ["I"], desc: "Wok stir-fried chicken ($20.80) or Wagyu beef ($22.80) with seasonal vegetables in oyster sauce.",
      choices: [{ id: "protein", label: "Protein", required: true, options: [{ label: "Chicken", delta: 0 }, { label: "Wagyu Beef", delta: 200 }] }] },
    { id: "suon-ga-rang-muoi", cat: "com", name: "Salt & Pepper Chicken Ribs", priceCents: 2180, best: false, img: "images/suon-ga-rang-muoi.jpg", desc: "Crunchy chicken ribs tossed with housemade salt and pepper, fresh leaves and crispy noodle garnish." },
    { id: "muc-rang-muoi", cat: "com", name: "Salt & Pepper Calamari", priceCents: 2280, best: false, img: "images/muc-rang-muoi.jpg", badges: ["I"], desc: "Crunchy calamari tossed with housemade salt and pepper, fresh leaves and crispy noodle garnish." },
    { id: "tom-rang-muoi", cat: "com", name: "Salt & Pepper Prawn", priceCents: 2680, best: false, img: "images/tom-rang-muoi.jpg", badges: ["I"], desc: "Juicy prawns tossed with housemade salt and pepper, fresh leaves and crispy noodle garnish." },
    { id: "noodle-soup-crispy-chicken", cat: "mi", name: "Crispy Skin Chicken Noodle Soup", priceCents: 1980, best: false, img: "images/noodle-soup-crispy-chicken.jpg", desc: "Delicate chicken broth with crispy skin chicken, tender noodles, bean sprouts and lemon.", choices: [{ id: "greens", label: "Greens", required: false, options: [{ label: "With greens", delta: 0 }, { label: "No greens", delta: 0 }] }] },
    { id: "noodle-soup-pork-chop", cat: "mi", name: "Grilled Pork Chop Noodle Soup", priceCents: 1980, best: false, img: "images/noodle-soup-pork-chop.jpg", desc: "Delicate chicken broth with smoky grilled pork chop, tender noodles, bean sprouts and lemon.", choices: [{ id: "greens", label: "Greens", required: false, options: [{ label: "With greens", delta: 0 }, { label: "No greens", delta: 0 }] }] },
    { id: "noodle-soup-wonton-charsiu", cat: "mi", name: "Char Siu Pork & Wontons Noodle Soup", priceCents: 2080, best: false, img: "images/noodle-soup-wonton-charsiu.jpg", desc: "Delicate chicken broth with char siu pork and wontons, tender noodles, bean sprouts and lemon.", choices: [{ id: "greens", label: "Greens", required: false, options: [{ label: "With greens", delta: 0 }, { label: "No greens", delta: 0 }] }] },
    { id: "noodle-soup-seafood", cat: "mi", name: "Combination Seafood Noodle Soup", priceCents: 2280, best: false, img: "images/noodle-soup-seafood.jpg", badges: ["I"], desc: "Delicate chicken broth with calamari, basa fillet, prawn and fish cake, tender noodles and lemon.", choices: [{ id: "greens", label: "Greens", required: false, options: [{ label: "With greens", delta: 0 }, { label: "No greens", delta: 0 }] }] },
    { id: "mi-kho-ga-rang-muoi", cat: "mi", name: "Salt & Pepper Chicken Dry Noodle", priceCents: 2080, best: false, img: "images/mi-kho-ga-rang-muoi-20261228.jpg", desc: "Steamed egg noodles with crunchy salt and pepper chicken, bean sprouts, chive and chef's sauce." },
    { id: "mi-kho-suon-nuong", cat: "mi", name: "Grilled Pork Chop Dry Noodle", priceCents: 2080, best: false, img: "images/mi-kho-suon-20261228.jpg", desc: "Egg noodles with smoky grilled pork chop, bean sprouts, chive and chef's sauce." },
    { id: "mi-kho-bo-luc-lac", cat: "mi", name: "Wok Pepper Cubed Wagyu Dry Noodle", priceCents: 2500, best: false, img: "images/mi-kho-bo-luc-lac-20261228.jpg", desc: "Steamed egg noodles with wok pepper cubed wagyu, bean sprouts, chive and chef's sauce." },
    { id: "mi-kho-ga-da-gion", cat: "mi", name: "Crispy Skin Chicken Dry Noodle", priceCents: 1980, best: false, img: "images/mi-kho-ga-da-gion-20261228.jpg", desc: "Steamed egg noodles with crispy skin chicken, bean sprouts, chive and chef's sauce." },
    { id: "mi-xao-hu-tieu", cat: "mi", name: "Flat Rice Noodles in Oyster Sauce", priceCents: 2080, best: false, img: "images/hu-tieu-xao-kho-20261228.png", desc: "Wok stir-fried noodles with seasonal vegetables in oyster sauce — egg or flat rice noodles, chicken $20.80 or Wagyu beef $22.80.",
      choices: [{ id: "noodle", label: "Noodle", required: true, options: [{ label: "Egg Noodles", delta: 0 }, { label: "Flat Rice Noodles", delta: 0 }] }, { id: "protein", label: "Chicken or Wagyu beef", required: true, options: [{ label: "Chicken", delta: 0 }, { label: "Wagyu Beef", delta: 200 }] }] },
    { id: "mi-xao-trung", cat: "mi", name: "Crispy Noodle Stir-Fry", priceCents: 2080, best: false, img: "images/mi-xao-trung.jpg", badges: ["I"], desc: "Crispy noodles wok-tossed with seasonal vegetables in oyster sauce — soft egg or flat rice noodles, chicken $20.80, Wagyu beef $22.80 or seafood $22.80.",
      choices: [{ id: "noodle", label: "Noodle", required: true, options: [{ label: "Soft Egg Noodles", delta: 0 }, { label: "Flat Rice Noodles", delta: 0 }] }, { id: "protein", label: "Chicken, Wagyu beef or seafood", required: true, options: [{ label: "Chicken", delta: 0 }, { label: "Wagyu Beef", delta: 200 }, { label: "Seafood", delta: 200 }] }] },
    { id: "dau-hu-satay", cat: "chay", name: "Wok Stir-Fried Tofu in Satay Sauce", priceCents: 2180, best: false, img: "images/dau-hu-satay.jpg", badges: ["V"], desc: "Wok stir-fried tofu with seasonal vegetables in rich satay sauce, light and wholesome." },
    { id: "dau-hu-rang-muoi", cat: "chay", name: "Salt & Pepper Tofu", priceCents: 2080, best: false, img: "images/dau-hu-rang-muoi.jpg", badges: ["V"], desc: "Crunchy tofu tossed with housemade salt and pepper, fresh and vibrant." },
    { id: "bun-chay-spring-rolls", cat: "chay", name: "Vegetarian Spring Roll Vermicelli Bowl", priceCents: 1980, best: false, img: "images/bun-chay-spring-rolls.jpg", badges: ["V"], desc: "Crisp vegetarian spring rolls over vermicelli with herbs, peanuts and soy sauce." },
    { id: "com-dau-hu-xa-ot", cat: "chay", name: "Lemongrass Chilli Tofu with Jasmine Rice", priceCents: 1980, best: false, img: "images/com-dau-hu-xa-ot.jpg", badges: ["V"], desc: "Fragrant lemongrass chilli tofu with jasmine rice, fresh and wholesome." },
    { id: "veg-fried-rice", cat: "chay", name: "Veg Fried Rice", priceCents: 1950, best: false, img: "images/com-chien-toi-trung.jpg", badges: ["V"], desc: "Wok-fried rice with egg and seasonal vegetables, fresh and wholesome." },
    { id: "tofu-rolls", cat: "chay", name: "Tofu Rolls", priceCents: 980, best: false, img: "images/goi-cuon-dau-hu.jpg", badges: ["V"], desc: "Fresh tofu rolls with vermicelli and herbs, served with peanut sauce." },
    { id: "soda-chanh-bac-ha", cat: "drinks", name: "Fresh Lemon & Mint Soda", priceCents: 700, best: false, img: "images/soda-chanh-bac-ha.jpg", desc: "Fresh lemon and mint over sparkling soda, cool and refreshing." },
    { id: "soda-vai-bac-ha", cat: "drinks", name: "Lychee & Mint Soda", priceCents: 800, best: false, img: "images/soda-vai-bac-ha.jpg", desc: "Sweet lychee and fresh mint over sparkling soda, cool and refreshing." },
    { id: "tra-dao", cat: "drinks", name: "Peach Iced Tea", priceCents: 800, best: false, img: "images/tra-dao.jpg", desc: "House-made peach iced tea, light and fragrant." },
    { id: "tra-vai", cat: "drinks", name: "Lychee Iced Tea", priceCents: 800, best: false, img: "images/tra-vai.jpg", desc: "House-made lychee iced tea, sweet and refreshing." },
    { id: "tra-chanh", cat: "drinks", name: "Lemon Iced Tea", priceCents: 700, best: false, img: "images/tra-chanh.jpg", desc: "House-made lemon iced tea, bright and refreshing." }
  ],
  // Price-list only — no photo yet. Add a real photo to move a dish into a photo card.
  priceList: [
    { id: "cha-gio-chay", cat: "chay", name: "Vegetarian Spring Rolls (4pcs)", priceCents: 1180, badges: ["V"], desc: "Crisp golden vegetarian spring rolls, crunchy outside and savoury inside, with sweet chilli sauce." },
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
    { id: "addon-plain-pho", cat: "addons", name: "Plain Small Bowl Phở", priceCents: 800, desc: "Add on — plain small bowl of phở." },
    { id: "addon-jasmine-rice-small", cat: "addons", name: "Jasmine Steam Rice (Small)", priceCents: 300, desc: "Add on — small jasmine steam rice." },
    { id: "addon-jasmine-rice-large", cat: "addons", name: "Jasmine Steam Rice (Large)", priceCents: 500, desc: "Add on — large jasmine steam rice." },
    { id: "addon-tomato-rice-small", cat: "addons", name: "Tomato Rice (Small)", priceCents: 400, desc: "Add on — small tomato rice." },
    { id: "addon-tomato-rice-large", cat: "addons", name: "Tomato Rice (Large)", priceCents: 600, desc: "Add on — large tomato rice." },
    { id: "addon-fried-egg", cat: "addons", name: "Fried Egg", priceCents: 300, desc: "Add on — fried egg." },
    { id: "addon-pork-chop", cat: "addons", name: "Grilled Pork Chop (1 pc)", priceCents: 800, desc: "Add on — one grilled pork chop." },
    { id: "addon-crispy-chicken", cat: "addons", name: "Crispy Skin Chicken (1 pc)", priceCents: 1400, desc: "Add on — one piece of crispy skin chicken." },
    { id: "addon-extra-noodle", cat: "addons", name: "Extra Noodle to a Dish", priceCents: 200, desc: "Add on — extra noodle to a dish." },
    { id: "addon-extra-meat", cat: "addons", name: "Extra Meat to a Dish", priceCents: 400, desc: "Add on — extra meat to a dish." }
  ]
};
window.BB_MENU.allDishes = window.BB_MENU.dishes.concat(window.BB_MENU.priceList);
