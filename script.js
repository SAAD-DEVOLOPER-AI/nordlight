/* ==========================================================
   Nordlight Supply: catalogue, cart, checkout via WhatsApp
   ========================================================== */

// CHANGE THIS to the store's WhatsApp number (country code, digits only)
const WHATSAPP_NUMBER = "923001234567";
const FREE_SHIPPING_OVER = 80;
const SHIPPING_FEE = 6;

const products = [
  { id: "p1", name: "Ridge Field Bag", category: "bags", price: 89, desc: "Waxed canvas, leather straps, fits a 14\" laptop.", visual: "v-teal", shape: "shape--arch" },
  { id: "p2", name: "Commuter Tote", category: "bags", price: 64, desc: "Recycled nylon tote with a hidden zip pocket.", visual: "v-sand", shape: "shape--square" },
  { id: "p3", name: "Ceramic Pour-Over Set", category: "home", price: 48, desc: "Matte stoneware dripper and carafe, hand-glazed.", visual: "v-bone", shape: "shape--circle" },
  { id: "p4", name: "Linen Table Runner", category: "home", price: 32, desc: "Stonewashed European linen in a warm natural tone.", visual: "v-sand", shape: "shape--square" },
  { id: "p5", name: "Steel Field Knife", category: "tools", price: 56, desc: "Full-tang carbon steel blade with a walnut handle.", visual: "v-ink", shape: "shape--arch" },
  { id: "p6", name: "Brass Desk Lamp", category: "tools", price: 120, desc: "Adjustable arm, warm LED, solid brass finish.", visual: "v-orange", shape: "shape--circle" }
];

const cart = new Map(); // productId -> quantity

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);
const money = (n) => `$${n.toLocaleString()}`;
const findProduct = (id) => products.find((p) => p.id === id);

/* ---------- Catalogue ---------- */
function renderProducts() {
  $("#productGrid").innerHTML = products.map((p, i) => `
    <article class="product" data-category="${p.category}" style="transition-delay:${i * 90}ms">
      <div class="product__visual ${p.visual}"><div class="shape ${p.shape}"></div></div>
      <div class="product__body">
        <span class="product__cat">${p.category}</span>
        <h3 class="product__name">${p.name}</h3>
        <p class="product__desc">${p.desc}</p>
        <div class="product__foot">
          <span class="price">${money(p.price)}</span>
          <button class="add" data-id="${p.id}">Add to cart</button>
        </div>
      </div>
    </article>
  `).join("");
  observe($$(".product"), "in-view");
}

function setupFilters() {
  $("#chips").addEventListener("click", (e) => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    $$(".chip").forEach((c) => c.classList.remove("active"));
    chip.classList.add("active");
    const filter = chip.dataset.filter;
    $$(".product").forEach((card) => {
      card.classList.toggle("hidden", filter !== "all" && card.dataset.category !== filter);
    });
  });
}

/* ---------- Cart ---------- */
function addToCart(id, btn) {
  cart.set(id, (cart.get(id) || 0) + 1);
  if (btn) {
    btn.textContent = "Added";
    btn.classList.add("done");
    setTimeout(() => {
      btn.textContent = "Add to cart";
      btn.classList.remove("done");
    }, 1000);
  }
  renderCart();
  bumpBadge();
  showToast(`${findProduct(id).name} added`);
}

function changeQty(id, delta) {
  const next = (cart.get(id) || 0) + delta;
  if (next <= 0) cart.delete(id);
  else cart.set(id, next);
  renderCart();
}

function subtotal() {
  let total = 0;
  cart.forEach((qty, id) => (total += findProduct(id).price * qty));
  return total;
}

function shippingFee() {
  return cart.size === 0 || subtotal() >= FREE_SHIPPING_OVER ? 0 : SHIPPING_FEE;
}

function cartLineHTML(id, qty) {
  const p = findProduct(id);
  return `
    <li>
      <div>
        <div class="name">${p.name}</div>
        <div class="meta">${money(p.price)} each</div>
      </div>
      <div class="ctrl">
        <button class="qty-btn" data-id="${id}" data-delta="-1" aria-label="Decrease">&minus;</button>
        <span>${qty}</span>
        <button class="qty-btn" data-id="${id}" data-delta="1" aria-label="Increase">+</button>
      </div>
    </li>`;
}

function renderCart() {
  const count = [...cart.values()].reduce((a, b) => a + b, 0);
  const sub = subtotal();
  const ship = shippingFee();
  const grand = sub + ship;

  // Drawer
  const drawerItems = $("#drawerItems");
  drawerItems.innerHTML = cart.size
    ? [...cart.entries()].map(([id, qty]) => cartLineHTML(id, qty)).join("")
    : `<p class="drawer__empty">Your cart is empty.</p>`;
  $("#drawerTotal").textContent = money(grand);

  // Checkout summary
  const summary = $("#summaryList");
  summary.innerHTML = cart.size
    ? [...cart.entries()].map(([id, qty]) => {
        const p = findProduct(id);
        return `<li>
          <span class="summary__name">${p.name}</span>
          <span class="summary__qty">× ${qty}</span>
          <span class="summary__price">${money(p.price * qty)}</span>
        </li>`;
      }).join("")
    : `<li class="summary__empty">Your cart is empty.</li>`;

  $("#subtotal").textContent = money(sub);
  $("#shipping").textContent = ship === 0 && cart.size ? "Free" : money(ship);
  $("#grandTotal").textContent = money(grand);
  $("#cartCount").textContent = count;
}

function bumpBadge() {
  const el = $("#cartCount");
  el.classList.add("bump");
  setTimeout(() => el.classList.remove("bump"), 350);
}

/* ---------- Drawer ---------- */
function openDrawer() {
  $("#drawer").classList.add("open");
  $("#overlay").classList.add("show");
  document.body.classList.add("lock");
}
function closeDrawer() {
  $("#drawer").classList.remove("open");
  $("#overlay").classList.remove("show");
  document.body.classList.remove("lock");
}

/* ---------- Validation ---------- */
function validateForm() {
  const rules = [
    { key: "name", test: (v) => v.trim().length >= 3, msg: "Please enter your name." },
    { key: "phone", test: (v) => /^[+\d][\d\s-]{7,}$/.test(v.trim()), msg: "Enter a valid WhatsApp number." },
    { key: "address", test: (v) => v.trim().length >= 10, msg: "Please add a shipping address." }
  ];
  let valid = true;
  rules.forEach((rule) => {
    const input = $(`#${rule.key}`);
    const ok = rule.test(input.value);
    input.closest(".field").classList.toggle("invalid", !ok);
    $(`#${rule.key}Error`).textContent = ok ? "" : rule.msg;
    if (!ok) valid = false;
  });
  return valid;
}

/* ---------- WhatsApp checkout ---------- */
function buildMessage(details) {
  const lines = [...cart.entries()].map(([id, qty]) => {
    const p = findProduct(id);
    return `• ${qty} x ${p.name} (${money(p.price * qty)})`;
  });
  const ship = shippingFee();
  return [
    "Hi Nordlight Supply, I'd like to place an order:",
    "",
    ...lines,
    "",
    `Subtotal: ${money(subtotal())}`,
    `Shipping: ${ship ? money(ship) : "Free"}`,
    `*Total: ${money(subtotal() + ship)}*`,
    "",
    `Name: ${details.name}`,
    `WhatsApp: ${details.phone}`,
    `Shipping address: ${details.address}`
  ].join("\n");
}

function submitCheckout(e) {
  e.preventDefault();
  if (cart.size === 0) {
    showToast("Your cart is empty.");
    return;
  }
  if (!validateForm()) {
    showToast("Please check the highlighted fields.");
    return;
  }
  const details = {
    name: $("#name").value,
    phone: $("#phone").value,
    address: $("#address").value
  };
  window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(buildMessage(details))}`, "_blank", "noopener");
}

/* ---------- Toast ---------- */
let toastTimer;
function showToast(text) {
  const toast = $("#toast");
  toast.textContent = text;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2400);
}

/* ---------- Animations ---------- */
function observe(elements, className, threshold = 0.15) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add(className);
        io.unobserve(entry.target);
      }
    });
  }, { threshold });
  elements.forEach((el) => io.observe(el));
}

function setupNavShadow() {
  const nav = $("#nav");
  const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > 10);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
}

/* ---------- Init ---------- */
document.addEventListener("DOMContentLoaded", () => {
  renderProducts();
  renderCart();
  setupFilters();
  setupNavShadow();
  observe($$(".reveal"), "in-view");

  // Add to cart (delegated)
  $("#productGrid").addEventListener("click", (e) => {
    const btn = e.target.closest(".add");
    if (btn) addToCart(btn.dataset.id, btn);
  });

  // Quantity controls in drawer
  $("#drawerItems").addEventListener("click", (e) => {
    const btn = e.target.closest(".qty-btn");
    if (btn) changeQty(btn.dataset.id, Number(btn.dataset.delta));
  });

  // Drawer open/close
  $("#cartOpen").addEventListener("click", openDrawer);
  $("#cartClose").addEventListener("click", closeDrawer);
  $("#overlay").addEventListener("click", closeDrawer);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeDrawer();
  });

  // Drawer CTA jumps to checkout
  $("#goCheckout").addEventListener("click", () => {
    closeDrawer();
    $("#checkout").scrollIntoView({ behavior: "smooth" });
  });

  // Clear error styling on typing
  ["name", "phone", "address"].forEach((id) => {
    $(`#${id}`).addEventListener("input", (e) => {
      e.target.closest(".field").classList.remove("invalid");
    });
  });

  $("#checkoutForm").addEventListener("submit", submitCheckout);
});
