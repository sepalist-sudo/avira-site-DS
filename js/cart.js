// js/cart.js
function getCart() { 
    var cart = localStorage.getItem('avira_cart'); 
    return cart ? JSON.parse(cart) : []; 
}

function saveCart(cart) {
    localStorage.setItem('avira_cart', JSON.stringify(cart));
    if (typeof renderCart === 'function') { renderCart(); }
    if (typeof updateCartCount === 'function') { updateCartCount(); }
}

function updateCartCount() { 
    var cart = getCart(); 
    var count = 0; 
    cart.forEach(function(item) { count += item.qty; }); 
    var badge = document.getElementById('cartCount');
    if (badge) badge.textContent = count; 
}

function showToast(productName) {
    var toast = document.getElementById('toast'); 
    var toastText = document.getElementById('toastText');
    if (!toast || !toastText) return;
    var displayName = productName.length > 30 ? productName.substring(0, 30) + '...' : productName;
    toastText.textContent = '"' + displayName + '" добавлен в корзину';
    toast.classList.add('show'); 
    setTimeout(function() { toast.classList.remove('show'); }, 3000);
}

function addToCartByArt(art, productsArray) {
    // Если массив товаров не передан, пытаемся взять глобальный allProducts
    var products = productsArray || window.allProducts || [];
    var product = products.find(function(item) { return item.art === art; });
    if (!product) return;
    
    var cart = getCart();
    var existingItem = cart.find(function(item) { return item.art === product.art; });
    if (existingItem) { 
        existingItem.qty += 1; 
    } else { 
        // Создаем копию объекта, чтобы не менять оригинал
        var newItem = Object.assign({}, product);
        newItem.qty = 1; 
        cart.push(newItem); 
    }
    saveCart(cart); 
    showToast(product.name);
}

// Для товаров БЕЗ артикула: берём товар по его индексу в allProducts,
// чтобы карточка и корзина работали корректно
function addToCartByIndex(idx) {
    var products = window.allProducts || [];
    var product = products[idx];
    if (!product) return;

    var key = product.art || ('ID' + idx);
    var cart = getCart();
    var existingItem = cart.find(function(item) { return (item.art || '') === key; });
    if (existingItem) {
        existingItem.qty += 1;
    } else {
        var newItem = Object.assign({}, product);
        if (!newItem.art) { newItem.art = key; }
        newItem.qty = 1;
        cart.push(newItem);
    }
    saveCart(cart);
    showToast(product.name);
}

function changeQty(art, delta) {
    var cart = getCart();
    var item = cart.find(function(i) { return i.art === art; });
    if (item) {
        item.qty += delta;
        if (item.qty <= 0) { cart = cart.filter(function(i) { return i.art !== art; }); }
        saveCart(cart);
    }
}

function removeItem(art) {
    var cart = getCart();
    cart = cart.filter(function(i) { return i.art !== art; });
    saveCart(cart);
}
