/* ============================================
   Cart Drawer Component
   ============================================ */

class CartDrawerComponent extends HTMLElement {
  constructor() {
    super();
    this.addEventListener('click', this.onClick.bind(this));
  }

  onClick(e) {
    const removeBtn = e.target.closest('[data-remove-item]');
    if (removeBtn) {
      e.preventDefault();
      const key = removeBtn.dataset.removeItem;
      window.cart?.updateItem(key, 0);
    }

    const qtyBtn = e.target.closest('[data-qty-change]');
    if (qtyBtn) {
      e.preventDefault();
      const key = qtyBtn.dataset.lineKey;
      const direction = qtyBtn.dataset.qtyChange;
      const currentQty = parseInt(qtyBtn.closest('.cart-item__qty').querySelector('span').textContent);
      const newQty = direction === 'up' ? currentQty + 1 : Math.max(0, currentQty - 1);
      window.cart?.updateItem(key, newQty);
    }
  }
}

if (!customElements.get('cart-drawer')) {
  customElements.define('cart-drawer', CartDrawerComponent);
}
