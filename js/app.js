const state = {
  category: "all",
  search: "",
  sort: "featured",
  onlyNew: false,
  onlyWishlist: false,
  cart: JSON.parse(localStorage.getItem("st_cart") || "[]"),
  wishlist: JSON.parse(localStorage.getItem("st_wishlist") || "[]")
};

const formatIDR = (num) => "Rp " + num.toLocaleString("id-ID");

function showToast(msg) {
  const toast = document.getElementById("toast");
  toast.textContent = msg;
  toast.classList.add("show");
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.remove("show"), 2600);
}

function bumpBadge(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.remove("bump");
  void el.offsetWidth;
  el.classList.add("bump");
  setTimeout(() => el.classList.remove("bump"), 280);
}

function saveStorage() {
  localStorage.setItem("st_cart", JSON.stringify(state.cart));
  localStorage.setItem("st_wishlist", JSON.stringify(state.wishlist));
}

function getFilteredProducts() {
  let list = [...PRODUCTS];
  if (state.onlyWishlist) {
    list = list.filter((p) => state.wishlist.includes(p.id));
  } else {
    if (state.category !== "all") list = list.filter((p) => p.category === state.category);
    if (state.onlyNew) list = list.filter((p) => p.year >= 2025);
  }
  if (state.search.trim() !== "") {
    const q = state.search.toLowerCase();
    list = list.filter((p) => p.name.toLowerCase().includes(q) || p.colorway.toLowerCase().includes(q) || p.category.toLowerCase().includes(q));
  }
  if (state.sort === "price-asc") list.sort((a, b) => a.price - b.price);
  if (state.sort === "price-desc") list.sort((a, b) => b.price - a.price);
  if (state.sort === "newest") list.sort((a, b) => b.year - a.year);
  return list;
}

function renderProducts() {
  const grid = document.getElementById("productGrid");
  const items = getFilteredProducts();
  document.getElementById("resultCount").textContent = items.length;

  if (items.length === 0) {
    grid.innerHTML = `<p style="grid-column:1/-1;text-align:center;padding:48px 0;color:#666;">Tidak ada sepatu yang cocok dengan filter Anda.</p>`;
    return;
  }

  grid.innerHTML = items.map((p, idx) => {
    const wished = state.wishlist.includes(p.id);
    const isNew = p.year >= 2025;
    return `
      <article class="product-card" style="--i:${idx}">
        <div class="card-media" onclick="openQuickView('${p.id}')">
          <span class="card-badge ${isNew ? "badge-new" : ""}">${p.badge}</span>
          <button class="wish-btn ${wished ? "active" : ""}" onclick="event.stopPropagation(); toggleWishlist('${p.id}')" title="Wishlist">${wished ? "♥" : "♡"}</button>
          <img src="${p.image}" alt="${p.name}" loading="lazy" />
        </div>
        <div class="card-body">
          <span class="card-cat">${p.category} • ${p.year}</span>
          <h3 class="card-title" onclick="openQuickView('${p.id}')">${p.name}</h3>
          <p class="card-colorway">${p.colorway}</p>
          <div class="card-footer">
            <span class="card-price">${formatIDR(p.price)}</span>
            <button class="btn btn-sm btn-primary btn-shine" onclick="openQuickView('${p.id}')">Pilih Size</button>
          </div>
        </div>
      </article>
    `;
  }).join("");
}

function toggleWishlist(id) {
  const idx = state.wishlist.indexOf(id);
  if (idx > -1) { state.wishlist.splice(idx, 1); showToast("Dihapus dari wishlist"); }
  else { state.wishlist.push(id); showToast("Disimpan ke wishlist"); }
  saveStorage();
  updateBadges();
  bumpBadge("wishlistCount");
  renderProducts();
}

function openQuickView(id) {
  const p = PRODUCTS.find((item) => item.id === id);
  if (!p) return;
  let selectedSize = p.sizes[0];
  const modal = document.getElementById("quickViewModal");
  const content = document.getElementById("quickViewContent");

  content.innerHTML = `
    <div class="qv-img-box">
      <img src="${p.image}" alt="${p.name}" />
    </div>
    <div class="qv-details">
      <span class="eyebrow">${p.category} • KOLEKSI ${p.year}</span>
      <h2>${p.name}</h2>
      <p style="font-size:0.85rem;color:#666;">Colorway: ${p.colorway}</p>
      <div class="qv-price">${formatIDR(p.price)}</div>
      <p class="qv-desc">${p.description}</p>
      <span class="size-label">Pilih Ukuran (EU):</span>
      <div class="size-grid" id="qvSizeGrid">
        ${p.sizes.map((s, i) => `<button type="button" class="size-btn ${i === 0 ? "selected" : ""}" data-size="${s}">${s}</button>`).join("")}
      </div>
      <button class="btn btn-primary btn-block btn-shine" id="qvAddToCartBtn">+ Tambah ke Keranjang</button>
    </div>
  `;

  content.querySelectorAll(".size-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      content.querySelectorAll(".size-btn").forEach((b) => b.classList.remove("selected"));
      btn.classList.add("selected");
      selectedSize = btn.dataset.size;
    });
  });

  document.getElementById("qvAddToCartBtn").addEventListener("click", () => {
    addToCart(p.id, selectedSize);
    modal.classList.remove("open");
  });

  modal.classList.add("open");
}

function addToCart(productId, size) {
  const existing = state.cart.find((c) => c.id === productId && c.size === size);
  if (existing) existing.qty += 1;
  else state.cart.push({ id: productId, size, qty: 1 });
  saveStorage();
  updateBadges();
  bumpBadge("cartCount");
  renderCart();
  showToast(`Ditambahkan ke keranjang (EU ${size})`);
}

function updateCartQty(index, delta) {
  state.cart[index].qty += delta;
  if (state.cart[index].qty <= 0) state.cart.splice(index, 1);
  saveStorage();
  updateBadges();
  bumpBadge("cartCount");
  renderCart();
}

function updateBadges() {
  document.getElementById("cartCount").textContent = state.cart.reduce((sum, item) => sum + item.qty, 0);
  document.getElementById("wishlistCount").textContent = state.wishlist.length;
}

function renderCart() {
  const container = document.getElementById("cartItemsContainer");
  const subtotalEl = document.getElementById("cartSubtotal");
  const shippingEl = document.getElementById("shippingNote");

  if (state.cart.length === 0) {
    container.innerHTML = `<p style="text-align:center;color:#666;padding:48px 0;">Keranjang belanja masih kosong.</p>`;
    subtotalEl.textContent = "Rp 0";
    shippingEl.textContent = "Gratis ongkir untuk belanja min. Rp 1.500.000";
    return;
  }

  let subtotal = 0;
  container.innerHTML = state.cart.map((item, idx) => {
    const p = PRODUCTS.find((prod) => prod.id === item.id);
    if (!p) return "";
    subtotal += p.price * item.qty;
    return `
      <div class="cart-item">
        <img src="${p.image}" alt="${p.name}" />
        <div class="cart-item-info">
          <h4>${p.name}</h4>
          <div class="cart-item-meta">Ukuran: EU ${item.size} • ${formatIDR(p.price)}</div>
          <div class="qty-controls">
            <button onclick="updateCartQty(${idx}, -1)">-</button>
            <span>${item.qty}</span>
            <button onclick="updateCartQty(${idx}, 1)">+</button>
          </div>
        </div>
      </div>
    `;
  }).join("");

  subtotalEl.textContent = formatIDR(subtotal);
  shippingEl.textContent = subtotal >= 1500000
    ? "Selamat! Pesanan Anda mendapatkan GRATIS ONGKIR."
    : `Tambah ${formatIDR(1500000 - subtotal)} lagi untuk gratis ongkir.`;
}

function toggleCart(open) {
  document.getElementById("cartDrawer").classList.toggle("open", open);
  document.getElementById("cartBackdrop").classList.toggle("open", open);
}

function initScrollAnimations() {
  const navbar = document.getElementById("navbar");
  window.addEventListener("scroll", () => {
    navbar.classList.toggle("scrolled", window.scrollY > 12);
  }, { passive: true });

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry, idx) => {
      if (entry.isIntersecting) {
        setTimeout(() => entry.target.classList.add("visible"), idx * 80);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));
}


function applyTheme(theme, notify = false) {
  const isDark = theme === "dark";
  if (isDark) {
    document.documentElement.setAttribute("data-theme", "dark");
  } else {
    document.documentElement.removeAttribute("data-theme");
  }
  localStorage.setItem("st_theme", isDark ? "dark" : "light");
  if (notify) {
    showToast(isDark ? "Mode Gelap aktif" : "Mode Terang aktif");
  }
}

function initThemeToggle() {
  const saved = localStorage.getItem("st_theme");
  const current = saved || "dark";
  applyTheme(current, false);

  const btn = document.getElementById("themeToggleBtn");
  if (btn) {
    btn.addEventListener("click", () => {
      const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      applyTheme(next, true);
    });
  }
}

document.addEventListener("DOMContentLoaded", () => {
  initThemeToggle();
  renderProducts();
  renderCart();
  updateBadges();
  initScrollAnimations();

  document.querySelectorAll("#categoryFilters .pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      document.querySelectorAll("#categoryFilters .pill").forEach((p) => p.classList.remove("active"));
      pill.classList.add("active");
      state.category = pill.dataset.category;
      state.onlyNew = false;
      state.onlyWishlist = false;
      renderProducts();
    });
  });

  document.querySelectorAll("[data-filter-nav]").forEach((link) => {
    link.addEventListener("click", () => {
      const cat = link.dataset.filterNav;
      state.category = cat;
      state.onlyNew = false;
      state.onlyWishlist = false;
      document.querySelectorAll("#categoryFilters .pill").forEach((p) => p.classList.toggle("active", p.dataset.category === cat));
      renderProducts();
    });
  });

  document.getElementById("btnNewArrivals").addEventListener("click", () => {
    state.category = "all";
    state.onlyNew = true;
    state.onlyWishlist = false;
    document.querySelectorAll("#categoryFilters .pill").forEach((p) => p.classList.remove("active"));
    document.getElementById("catalog").scrollIntoView({ behavior: "smooth" });
    renderProducts();
  });

  document.getElementById("wishlistNavBtn").addEventListener("click", () => {
    state.onlyWishlist = !state.onlyWishlist;
    document.getElementById("catalog").scrollIntoView({ behavior: "smooth" });
    showToast(state.onlyWishlist ? "Menampilkan Wishlist" : "Menampilkan Semua Produk");
    renderProducts();
  });

  document.getElementById("searchInput").addEventListener("input", (e) => { state.search = e.target.value; renderProducts(); });
  document.getElementById("sortSelect").addEventListener("change", (e) => { state.sort = e.target.value; renderProducts(); });
  document.getElementById("closeQuickView").addEventListener("click", () => document.getElementById("quickViewModal").classList.remove("open"));
  document.getElementById("cartNavBtn").addEventListener("click", () => toggleCart(true));
  document.getElementById("closeCartBtn").addEventListener("click", () => toggleCart(false));
  document.getElementById("cartBackdrop").addEventListener("click", () => toggleCart(false));

  document.getElementById("openCheckoutBtn").addEventListener("click", () => {
    if (state.cart.length === 0) { showToast("Keranjang masih kosong"); return; }
    toggleCart(false);
    const total = state.cart.reduce((sum, item) => {
      const p = PRODUCTS.find((prod) => prod.id === item.id);
      return sum + (p ? p.price * item.qty : 0);
    }, 0);
    document.getElementById("checkoutSummaryMini").innerHTML = `<strong>Ringkasan (${state.cart.reduce((s, i) => s + i.qty, 0)} item):</strong><br/>Total Pembayaran: <strong>${formatIDR(total)}</strong>`;
    document.getElementById("checkoutModal").classList.add("open");
  });

  document.getElementById("closeCheckoutBtn").addEventListener("click", () => document.getElementById("checkoutModal").classList.remove("open"));

  document.getElementById("checkoutForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("custName").value;
    const phone = document.getElementById("custPhone").value;
    const address = document.getElementById("custAddress").value;
    const payment = document.getElementById("custPayment").value;

    let lines = [`Halo STREETTREAD, saya ingin memesan:%0A`];
    let total = 0;
    state.cart.forEach((item, i) => {
      const p = PRODUCTS.find((prod) => prod.id === item.id);
      if (p) {
        const sub = p.price * item.qty;
        total += sub;
        lines.push(`${i + 1}. ${p.name} (EU ${item.size}) x${item.qty} = ${formatIDR(sub)}`);
      }
    });
    lines.push(`%0A*Total:* ${formatIDR(total)}`);
    lines.push(`*Nama:* ${name}`);
    lines.push(`*No. WA:* ${phone}`);
    lines.push(`*Alamat:* ${address}`);
    lines.push(`*Pembayaran:* ${payment}`);

    window.open(`https://wa.me/6281234567890?text=${lines.join("%0A")}`, "_blank");
  });
});
