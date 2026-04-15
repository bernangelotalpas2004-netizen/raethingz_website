/**
 * Raethingz Handicrafts — Main JavaScript
 * All interactive functionality lives here.
 * Organized into modules with init functions per page.
 */

/* ============================================================
   CART MODULE
   Uses localStorage to persist cart data across pages.
   ============================================================ */

const Cart = {

  /** Get cart from localStorage */
  get() {
    try {
      return JSON.parse(localStorage.getItem('raethingz_cart')) || [];
    } catch {
      return [];
    }
  },

  /** Save cart to localStorage */
  save(cartData) {
    localStorage.setItem('raethingz_cart', JSON.stringify(cartData));
  },

  /** Add item to cart or increase quantity */
  add(product) {
    const cart = this.get();
    const existing = cart.find(item => item.id === product.id);
    if (existing) {
      existing.qty += 1;
    } else {
      cart.push({ ...product, qty: 1 });
    }
    this.save(cart);
    this.updateBadge();
  },

  /** Remove item from cart by id */
  remove(id) {
    const cart = this.get().filter(item => item.id !== id);
    this.save(cart);
    this.updateBadge();
  },

  /** Change item quantity; removes if qty reaches 0 */
  setQty(id, qty) {
    const cart = this.get();
    const item = cart.find(i => i.id === id);
    if (!item) return;
    if (qty <= 0) {
      this.remove(id);
    } else {
      item.qty = qty;
      this.save(cart);
    }
    this.updateBadge();
  },

  /** Clear all items */
  clear() {
    this.save([]);
    this.updateBadge();
  },

  /** Get total number of items */
  totalItems() {
    return this.get().reduce((sum, item) => sum + item.qty, 0);
  },

  /** Get total price */
  totalPrice() {
    return this.get().reduce((sum, item) => sum + item.price * item.qty, 0);
  },

  /** Update all cart count badges on the page */
  updateBadge() {
    const count = this.totalItems();
    document.querySelectorAll('.cart-count').forEach(el => {
      el.textContent = count;
      el.style.display = count > 0 ? 'flex' : 'none';
    });
  }
};

/* ============================================================
   TOAST MODULE
   Shows brief non-blocking notification messages.
   ============================================================ */

const Toast = {
  timer: null,

  show(message, type = 'success', duration = 3000) {
    // Reuse or create toast element
    let toast = document.getElementById('toast-notification');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'toast-notification';
      toast.className = 'toast';
      document.body.appendChild(toast);
    }

    // Set content
    const icons = { success: '✅', error: '❌', info: 'ℹ️' };
    toast.className = `toast ${type}`;
    toast.innerHTML = `<span>${icons[type] || '✅'}</span><span>${message}</span>`;

    // Show
    requestAnimationFrame(() => {
      requestAnimationFrame(() => { toast.classList.add('show'); });
    });

    // Auto-hide
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      toast.classList.remove('show');
    }, duration);
  }
};

/* ============================================================
   NAVBAR MODULE
   Hamburger menu toggle, active link highlighting.
   ============================================================ */

function initNavbar() {
  const hamburger = document.querySelector('.hamburger');
  const mobileNav = document.querySelector('.mobile-nav');

  if (hamburger && mobileNav) {
    hamburger.addEventListener('click', () => {
      hamburger.classList.toggle('open');
      mobileNav.classList.toggle('open');
    });

    // Close mobile menu when a link is clicked
    mobileNav.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        hamburger.classList.remove('open');
        mobileNav.classList.remove('open');
      });
    });
  }

  // Highlight active page link
  const currentPage = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-links a, .mobile-nav a').forEach(link => {
    const href = link.getAttribute('href');
    if (href === currentPage || (currentPage === '' && href === 'index.html')) {
      link.classList.add('active');
    }
  });

  // Update cart badge on load
  Cart.updateBadge();
}

/* ============================================================
   CART SIDEBAR MODULE
   Open/close cart drawer, render items, handle checkout flow.
   ============================================================ */

function initCartSidebar() {
  const cartOverlay = document.getElementById('cart-overlay');
  const cartSidebar = document.getElementById('cart-sidebar');
  const openCartBtns = document.querySelectorAll('.nav-cart-btn');
  const closeCartBtn = document.getElementById('close-cart');
  const checkoutModal = document.getElementById('checkout-modal');
  const closeModalBtn = document.getElementById('close-modal');
  const checkoutBtn = document.getElementById('cart-checkout-btn');
  const checkoutForm = document.getElementById('checkout-form');

  if (!cartSidebar) return; // Cart sidebar may not exist on login page

  /** Open cart */
  function openCart() {
    renderCartItems();
    cartSidebar.classList.add('open');
    if (cartOverlay) cartOverlay.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  /** Close cart */
  function closeCart() {
    cartSidebar.classList.remove('open');
    if (cartOverlay) cartOverlay.classList.remove('open');
    document.body.style.overflow = '';
  }

  // Event listeners for open/close
  openCartBtns.forEach(btn => btn.addEventListener('click', openCart));
  if (closeCartBtn) closeCartBtn.addEventListener('click', closeCart);
  if (cartOverlay) cartOverlay.addEventListener('click', closeCart);

  /** Render cart items inside sidebar */
  function renderCartItems() {
    const list = document.getElementById('cart-items-list');
    const totalEl = document.getElementById('cart-total-price');
    if (!list) return;

    const cart = Cart.get();
    list.innerHTML = '';

    if (cart.length === 0) {
      list.innerHTML = `
        <div class="cart-empty">
          <div class="empty-icon">🧺</div>
          <p>Your cart is empty.</p>
          <p style="font-size:0.85rem; margin-top:4px;">Add some handcrafted items!</p>
        </div>`;
    } else {
      cart.forEach(item => {
        const el = document.createElement('div');
        el.className = 'cart-item';
        el.innerHTML = `
          <div class="cart-item-image">${item.icon || '🎁'}</div>
          <div class="cart-item-details">
            <div class="cart-item-name">${escapeHTML(item.name)}</div>
            <div class="cart-item-price">₱${(item.price * item.qty).toLocaleString()}</div>
            <div class="cart-item-qty">
              <button class="qty-btn" data-action="dec" data-id="${item.id}">−</button>
              <span class="qty-display">${item.qty}</span>
              <button class="qty-btn" data-action="inc" data-id="${item.id}">+</button>
            </div>
          </div>
          <button class="remove-item" data-id="${item.id}" title="Remove">🗑</button>
        `;
        list.appendChild(el);
      });

      // Quantity & remove buttons
      list.querySelectorAll('.qty-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = parseInt(btn.dataset.id);
          const item = Cart.get().find(i => i.id === id);
          if (!item) return;
          Cart.setQty(id, item.qty + (btn.dataset.action === 'inc' ? 1 : -1));
          renderCartItems();
        });
      });

      list.querySelectorAll('.remove-item').forEach(btn => {
        btn.addEventListener('click', () => {
          Cart.remove(parseInt(btn.dataset.id));
          renderCartItems();
          Toast.show('Item removed from cart', 'info');
        });
      });
    }

    if (totalEl) totalEl.textContent = `₱${Cart.totalPrice().toLocaleString()}`;
  }

  // Open checkout modal from cart
  if (checkoutBtn) {
    checkoutBtn.addEventListener('click', () => {
      if (Cart.get().length === 0) {
        Toast.show('Your cart is empty!', 'error');
        return;
      }
      closeCart();
      if (checkoutModal) checkoutModal.classList.add('open');
    });
  }

  // Close checkout modal
  if (closeModalBtn) {
    closeModalBtn.addEventListener('click', () => {
      if (checkoutModal) checkoutModal.classList.remove('open');
    });
  }

  if (checkoutModal) {
    checkoutModal.addEventListener('click', (e) => {
      if (e.target === checkoutModal) checkoutModal.classList.remove('open');
    });
  }

  // Checkout form submission
  if (checkoutForm) {
    checkoutForm.addEventListener('submit', (e) => {
      e.preventDefault();

      const name = document.getElementById('checkout-name');
      const address = document.getElementById('checkout-address');
      const contact = document.getElementById('checkout-contact');

      let valid = true;

      [name, address, contact].forEach(field => {
        if (!field) return;
        const group = field.closest('.form-group');
        if (!field.value.trim()) {
          group.classList.add('error');
          valid = false;
        } else {
          group.classList.remove('error');
        }
      });

      if (!valid) return;

      // Save order to localStorage (simulated DB structure)
      const order = {
        id: Date.now(),
        customer: {
          name: name.value.trim(),
          address: address.value.trim(),
          contact: contact.value.trim()
        },
        items: Cart.get(),
        total: Cart.totalPrice(),
        status: 'pending',
        createdAt: new Date().toISOString()
      };

      // Retrieve existing orders or create empty array
      const orders = JSON.parse(localStorage.getItem('raethingz_orders') || '[]');
      orders.push(order);
      localStorage.setItem('raethingz_orders', JSON.stringify(orders));

      // Clear cart and close modal
      Cart.clear();
      checkoutModal.classList.remove('open');
      checkoutForm.reset();

      Toast.show(`Order placed! Thank you, ${order.customer.name}! 🎉`, 'success', 4000);
    });

    // Clear error state on input
    checkoutForm.querySelectorAll('input, textarea').forEach(field => {
      field.addEventListener('input', () => {
        field.closest('.form-group')?.classList.remove('error');
      });
    });
  }
}

/* ============================================================
   HOME PAGE MODULE
   ============================================================ */

function initHome() {
  // Nothing special needed — navbar + cart handles it.
  // Animate hero on load
  const heroContent = document.querySelector('.hero-content');
  if (heroContent) {
    heroContent.style.opacity = '0';
    heroContent.style.transform = 'translateY(20px)';
    heroContent.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
    setTimeout(() => {
      heroContent.style.opacity = '1';
      heroContent.style.transform = 'translateY(0)';
    }, 100);
  }
}

/* ============================================================
   PRODUCTS PAGE MODULE
   ============================================================ */

function initProducts() {
  // Product data — in a real app this would come from an API/database
  const products = [
    { id: 1, name: 'Snickers Bouquet', category: 'Bouquet', price: 450, image: 'assets/raethingz_item20.jpg', badge: 'Bestseller', desc: 'A handmade bouquet with snickers chocolate as flowers.' },
    { id: 2, name: 'Roses', category: 'Flower', price: 350, image: 'assets/raethingz_item17.jpg', badge: null, desc: 'A handmade rose flower that can either be a single stem or bouqeut' },
    { id: 3, name: 'Tulips', category: 'Flower', price: 350, image: 'assets/raethingz_item3.jpg', badge: 'New', desc: 'A handmade tulip flower that can either be a single stem or bouquet' },
    { id: 4, name: 'Sneakers Bouquet', category: 'Bouquet', price: 1900, image: 'assets/raethingz_item25.png', badge: null, desc: 'A bouquet with shoes on top. (Shoes to be provided by buyer)' },
    { id: 5, name: 'Carrot Keychain', category: 'Keychain', price: 50, image: 'assets/raethingz_item22.jpg', badge: null, desc: 'A carrot keychain' },
    { id: 6, name: 'Sushi Keychain', category: 'Keychain', price: 50, image: 'assets/raethingz_item23.jpg', badge: null, desc: 'A sushi keychain' },
    { id: 7, name: 'Flower Hairclip', category: 'Hairclip', price: 30, image: 'assets/raethingz_item26.jpg', badge: 'Limited', desc: 'A hairclip with a cute handicrafted flower' },
    { id: 8, name: 'Plushie Bouquet', category: 'Bouquet', price: 600, image: 'assets/raethingz_item24.png', badge: null, desc: 'A bouquet with a plushie (Plushie to be provided by buyer.)' },
  ];

  const grid = document.getElementById('products-grid');
  if (!grid) return;

  // Render all products
  function renderProducts(data) {
    grid.innerHTML = '';
    data.forEach(product => {
      const card = document.createElement('div');
      card.className = 'product-card';
      card.innerHTML = `
        <div class="product-image">
          ${product.badge ? `<span class="product-badge">${product.badge}</span>` : ''}
          <img src="${product.image}" alt="${product.name}" class="product-img">
        </div>
        <div class="product-info">
          <span class="product-category">${product.category}</span>
          <h3 class="product-name">${product.name}</h3>
          <p class="product-desc">${product.desc}</p>
          <div class="product-footer">
            <div class="product-price">₱${product.price.toLocaleString()} <span>each</span></div>
            <button class="add-to-cart-btn" data-id="${product.id}">Add to Cart</button>
          </div>
        </div>
      `;
      grid.appendChild(card);
    });

    // Attach add-to-cart listeners
    grid.querySelectorAll('.add-to-cart-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = parseInt(btn.dataset.id);
        const product = products.find(p => p.id === id);
        if (!product) return;
        Cart.add(product);
        Toast.show(`"${product.name}" added to cart 🛒`, 'success');
        btn.textContent = 'Added!';
        btn.classList.add('added');
        setTimeout(() => {
          btn.textContent = 'Add to Cart';
          btn.classList.remove('added');
        }, 1500);
      });
    });
  }

  renderProducts(products);

  // Search / filter
  const searchInput = document.getElementById('product-search');
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      const q = searchInput.value.trim().toLowerCase();
      const filtered = products.filter(p =>
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.desc.toLowerCase().includes(q)
      );
      renderProducts(filtered);
      if (filtered.length === 0) {
        grid.innerHTML = '<p style="text-align:center; color:var(--text-muted); padding:40px 0; grid-column:1/-1;">No products found. Try a different search.</p>';
      }
    });
  }

  // Category filter buttons
  const filterBtns = document.querySelectorAll('.filter-btn');
  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active-filter'));
      btn.classList.add('active-filter');

      const category = btn.dataset.category;
      const filtered = category === 'all' ? products : products.filter(p => p.category === category);
      renderProducts(filtered);
    });
  });
}

/* ============================================================
   CUSTOMIZATION PAGE MODULE
   ============================================================ */

function initCustomization() {
  const form = document.getElementById('customization-form');
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const fields = ['custom-name', 'custom-description', 'custom-colors'];
    let valid = true;

    fields.forEach(id => {
      const field = document.getElementById(id);
      if (!field) return;
      const group = field.closest('.form-group');
      if (!field.value.trim()) {
        group.classList.add('error');
        valid = false;
      } else {
        group.classList.remove('error');
      }
    });

    if (!valid) return;

    // Collect data
    const request = {
      id: Date.now(),
      name: document.getElementById('custom-name').value.trim(),
      description: document.getElementById('custom-description').value.trim(),
      colors: document.getElementById('custom-colors').value.trim(),
      materials: document.getElementById('custom-materials')?.value || '',
      submittedAt: new Date().toISOString(),
      status: 'pending'
    };

    // Save to localStorage
    const requests = JSON.parse(localStorage.getItem('raethingz_custom_requests') || '[]');
    requests.push(request);
    localStorage.setItem('raethingz_custom_requests', JSON.stringify(requests));

    // Feedback
    Toast.show('Customization request submitted! We\'ll be in touch. ✨', 'success', 4000);
    form.reset();
  });

  // Clear errors on input
  form.querySelectorAll('input, textarea, select').forEach(field => {
    field.addEventListener('input', () => {
      field.closest('.form-group')?.classList.remove('error');
    });
  });

  // File upload label
  const fileInput = document.getElementById('custom-file');
  const fileLabel = document.getElementById('file-label-text');
  if (fileInput && fileLabel) {
    fileInput.addEventListener('change', () => {
      const file = fileInput.files[0];
      fileLabel.textContent = file ? `📎 ${file.name}` : 'Click to browse or drag file here';
    });
  }
}

/* ============================================================
   LOGIN PAGE MODULE
   ============================================================ */

function initLogin() {
  const form = document.getElementById('login-form');
  if (!form) return;

  const emailField = document.getElementById('login-email');
  const passwordField = document.getElementById('login-password');
  const togglePwBtn = document.getElementById('toggle-password');

  // Toggle password visibility
  if (togglePwBtn && passwordField) {
    togglePwBtn.addEventListener('click', () => {
      const isPassword = passwordField.type === 'password';
      passwordField.type = isPassword ? 'text' : 'password';
      togglePwBtn.textContent = isPassword ? '😵' : '👁';
    });
  }

  // Form submit
  form.addEventListener('submit', (e) => {
    e.preventDefault();

    let valid = true;

    // Validate email
    const emailGroup = emailField?.closest('.form-group');
    if (!emailField?.value.trim()) {
      emailGroup?.classList.add('error');
      valid = false;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailField.value.trim())) {
      emailGroup?.classList.add('error');
      const errEl = emailGroup?.querySelector('.form-error');
      if (errEl) errEl.textContent = 'Please enter a valid email address.';
      valid = false;
    } else {
      emailGroup?.classList.remove('error');
    }

    // Validate password
    const passGroup = passwordField?.closest('.form-group');
    if (!passwordField?.value.trim()) {
      passGroup?.classList.add('error');
      valid = false;
    } else if (passwordField.value.length < 6) {
      passGroup?.classList.add('error');
      const errEl = passGroup?.querySelector('.form-error');
      if (errEl) errEl.textContent = 'Password must be at least 6 characters.';
      valid = false;
    } else {
      passGroup?.classList.remove('error');
    }

    if (!valid) return;

    // Simulate login — in production, this would call a real auth API
    const userData = {
      email: emailField.value.trim(),
      loggedIn: true,
      loginAt: new Date().toISOString()
    };
    localStorage.setItem('raethingz_user', JSON.stringify(userData));

    Toast.show('Login successful! Redirecting... 🎉', 'success', 2000);
    setTimeout(() => {
      window.location.href = 'index.html';
    }, 1800);
  });

  // Clear errors on input
  form.querySelectorAll('input').forEach(field => {
    field.addEventListener('input', () => {
      const group = field.closest('.form-group');
      group?.classList.remove('error');
      const errEl = group?.querySelector('.form-error');
      if (errEl) errEl.textContent = 'This field is required.';
    });
  });
}

/* ============================================================
   UTILITY: Escape HTML to prevent XSS
   ============================================================ */

function escapeHTML(str) {
  const div = document.createElement('div');
  div.appendChild(document.createTextNode(str));
  return div.innerHTML;
}

/* ============================================================
   INIT — Run everything after DOM is ready
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
  initNavbar();
  initCartSidebar();

  // Detect current page and run its module
  const page = window.location.pathname.split('/').pop() || 'index.html';

  if (page === 'index.html' || page === '') {
    initHome();
  } else if (page === 'products.html') {
    initProducts();
  } else if (page === 'customization.html') {
    initCustomization();
  } else if (page === 'login.html') {
    initLogin();
  }
});

  const registerForm = document.getElementById("register-form");
 if (registerForm) {
  registerForm.addEventListener("submit", function(e) {
    e.preventDefault();

    const name = document.getElementById("name");
    const email = document.getElementById("email");
    const password = document.getElementById("password");
    const confirm = document.getElementById("confirm-password");

    // basic validation
    if (password.value !== confirm.value) {
      alert("Passwords do not match");
      return;
    }

    // save user (simple)
    const user = {
      name: name.value,
      email: email.value,
      password: password.value
    };

    localStorage.setItem("user", JSON.stringify(user));

    alert("Registered successfully!");
    window.location.href = "login.html";
  });
}