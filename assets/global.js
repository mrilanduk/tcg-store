/* ============================================
   TCG Store - Global JavaScript
   ============================================ */

// Cart functionality
class CartDrawer {
  constructor() {
    this.drawer = document.getElementById('cart-drawer');
    this.overlay = document.getElementById('cart-overlay');
    this.cartCount = document.querySelectorAll('.cart-count');
    this.cartTotal = document.querySelectorAll('.cart-total');

    this.bindEvents();
  }

  bindEvents() {
    document.querySelectorAll('[data-cart-toggle]').forEach(btn => {
      btn.addEventListener('click', () => this.toggle());
    });

    if (this.overlay) {
      this.overlay.addEventListener('click', () => this.close());
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.close();
    });
  }

  toggle() {
    if (this.drawer) {
      this.drawer.classList.toggle('is-open');
      this.overlay?.classList.toggle('is-visible');
      document.body.classList.toggle('overflow-hidden');
    }
  }

  close() {
    this.drawer?.classList.remove('is-open');
    this.overlay?.classList.remove('is-visible');
    document.body.classList.remove('overflow-hidden');
  }

  async addItem(variantId, quantity = 1) {
    try {
      const response = await fetch('/cart/add.js', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: variantId, quantity })
      });

      if (!response.ok) throw new Error('Failed to add item');

      const item = await response.json();
      await this.refreshCart();
      this.toggle();
      return item;
    } catch (error) {
      console.error('Error adding to cart:', error);
    }
  }

  async updateItem(key, quantity) {
    try {
      const response = await fetch('/cart/change.js', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: key, quantity })
      });

      if (!response.ok) throw new Error('Failed to update item');

      await this.refreshCart();
    } catch (error) {
      console.error('Error updating cart:', error);
    }
  }

  async refreshCart() {
    const response = await fetch('/cart.js');
    const cart = await response.json();

    this.cartCount.forEach(el => {
      el.textContent = cart.item_count;
      el.style.display = cart.item_count > 0 ? 'flex' : 'none';
    });

    this.cartTotal.forEach(el => {
      el.textContent = formatMoney(cart.total_price);
    });

    document.dispatchEvent(new CustomEvent('cart:updated', { detail: cart }));
  }
}

// Price formatting
function formatMoney(cents) {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP'
  }).format(cents / 100);
}

// Mobile menu
class MobileMenu {
  constructor() {
    this.toggle = document.querySelector('[data-mobile-menu-toggle]');
    this.menu = document.getElementById('mobile-menu');
    this.overlay = document.getElementById('mobile-overlay');

    if (this.toggle) {
      this.toggle.addEventListener('click', () => this.toggleMenu());
    }
    if (this.overlay) {
      this.overlay.addEventListener('click', () => this.close());
    }
  }

  toggleMenu() {
    this.menu?.classList.toggle('is-open');
    this.overlay?.classList.toggle('is-visible');
    this.toggle?.classList.toggle('is-active');
  }

  close() {
    this.menu?.classList.remove('is-open');
    this.overlay?.classList.remove('is-visible');
    this.toggle?.classList.remove('is-active');
  }
}

// Product filtering
class ProductFilter {
  constructor(container) {
    this.container = container;
    if (!container) return;

    this.form = container.querySelector('.filter-form');
    this.resultsContainer = document.getElementById('product-grid');

    this.form?.addEventListener('change', () => this.apply());
  }

  async apply() {
    const formData = new FormData(this.form);
    const params = new URLSearchParams(formData).toString();
    const url = `${window.location.pathname}?${params}`;

    window.history.pushState({}, '', url);

    try {
      const response = await fetch(url);
      const html = await response.text();
      const parser = new DOMParser();
      const doc = parser.parseFromString(html, 'text/html');
      const newGrid = doc.getElementById('product-grid');

      if (newGrid && this.resultsContainer) {
        this.resultsContainer.innerHTML = newGrid.innerHTML;
      }
    } catch (error) {
      console.error('Filter error:', error);
    }
  }
}

// Quick search
class QuickSearch {
  constructor() {
    this.input = document.getElementById('search-input');
    this.results = document.getElementById('search-results');
    this.debounceTimer = null;

    if (this.input) {
      this.input.addEventListener('input', (e) => this.onInput(e));
      this.input.addEventListener('focus', () => this.show());
      document.addEventListener('click', (e) => {
        if (!e.target.closest('.search-wrapper')) this.hide();
      });
    }
  }

  onInput(e) {
    clearTimeout(this.debounceTimer);
    const query = e.target.value.trim();

    if (query.length < 2) {
      this.hide();
      return;
    }

    this.debounceTimer = setTimeout(() => this.search(query), 300);
  }

  async search(query) {
    try {
      const response = await fetch(
        `/search/suggest.json?q=${encodeURIComponent(query)}&resources[type]=product&resources[limit]=6`
      );
      const data = await response.json();
      this.renderResults(data.resources.results.products);
    } catch (error) {
      console.error('Search error:', error);
    }
  }

  renderResults(products) {
    if (!this.results || !products?.length) {
      this.hide();
      return;
    }

    this.results.innerHTML = products.map(product => `
      <a href="${product.url}" class="search-result">
        <img src="${product.image}" alt="${product.title}" class="search-result__image" width="50" height="70">
        <div class="search-result__info">
          <span class="search-result__title">${product.title}</span>
          <span class="search-result__price">${formatMoney(product.price)}</span>
        </div>
      </a>
    `).join('');

    this.show();
  }

  show() {
    this.results?.classList.add('is-visible');
  }

  hide() {
    this.results?.classList.remove('is-visible');
  }
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  window.cart = new CartDrawer();
  new MobileMenu();
  new ProductFilter(document.querySelector('.collection-filters'));
  new QuickSearch();
});
