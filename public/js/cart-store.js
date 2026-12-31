const CART_STORAGE_KEY = 'rawq_cart_v1';

export function loadCart() {
try {
const raw = localStorage.getItem(CART_STORAGE_KEY);
const parsed = raw ? JSON.parse(raw) : [];
return Array.isArray(parsed) ? parsed : [];
} catch {
return [];
}
}

export function saveCart(items) {
localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
}

export function upsertCartItem(item, editItemId = null) {
const cart = loadCart();
if (editItemId) {
const idx = cart.findIndex((x) => x.cartItemId === editItemId);
if (idx !== -1) {
    cart[idx] = { ...item, cartItemId: editItemId, updatedAt: Date.now() };
    saveCart(cart);
    return cart[idx];
}
}
const newItem = {
...item,
cartItemId: `item_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
createdAt: Date.now()
};
cart.push(newItem);
saveCart(cart);
return newItem;
}

export function removeCartItem(cartItemId) {
const next = loadCart().filter((x) => x.cartItemId !== cartItemId);
saveCart(next);
return next;
}

export function getCartTotals(items = loadCart()) {
const subtotal = items.reduce((sum, item) => sum + Number(item.totalPrice || 0), 0);
const count = items.reduce((sum, item) => sum + Number(item.quantity || 1), 0);
return { count, subtotal, deposit50: subtotal * 0.5 };
}
