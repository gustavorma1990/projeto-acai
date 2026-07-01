const defaultProducts = [
    { id: "p1", name: "Açaí Tradicional", basePrice: 15.00 },
    { id: "p2", name: "Açaí Premium", basePrice: 19.50 },
    { id: "p3", name: "Sorvete de Baunilha", basePrice: 12.00 },
    { id: "p4", name: "Sorvete de Chocolate Ninho", basePrice: 14.00 }
];

const sizeModifiers = {
    "300ml": 0,
    "500ml": 5.00,
    "1L": 12.00
};

const extraModifiers = {
    "Leite em pó": 2.00,
    "Nutella": 4.50,
    "Granola": 1.50,
    "Morango": 3.00
};

let appState = {
    user: null,
    cart: [],
    couponApplied: false,
    discountRate: 0.10,
    couponCode: "ACAIMANIA10"
};

function getStoredProducts() {
    const stored = localStorage.getItem("acai_mania_products");
    if (!stored) {
        localStorage.setItem("acai_mania_products", JSON.stringify(defaultProducts));
        return defaultProducts;
    }
    return JSON.parse(stored);
}

function saveProduct(product) {
    const products = getStoredProducts();
    products.push(product);
    localStorage.setItem("acai_mania_products", JSON.stringify(products));
}

function getStoredOrders() {
    const stored = localStorage.getItem("acai_mania_orders");
    return stored ? JSON.parse(stored) : [];
}

function saveOrder(order) {
    const orders = getStoredOrders();
    orders.push(order);
    localStorage.setItem("acai_mania_orders", JSON.stringify(orders));
}

function init() {
    setupNavigation();
    setupAuthForm();
    setupCartForm();
    setupAdminForm();
    applyPhoneMask(document.getElementById("auth-phone"));
    applyPhoneMask(document.getElementById("checkout-phone"));
    renderCatalog();
    renderOrders();
    switchScreen("screen-auth");
}

function switchScreen(screenId) {
    document.querySelectorAll(".screen").forEach(screen => {
        screen.classList.add("hidden");
    });
    document.getElementById(screenId).classList.remove("hidden");
    window.scrollTo(0, 0);
}

function setupNavigation() {
    document.getElementById("btn-home").addEventListener("click", () => {
        if (appState.user) switchScreen("screen-catalog");
        else switchScreen("screen-auth");
    });
    document.getElementById("nav-catalog").addEventListener("click", () => switchScreen("screen-catalog"));
    document.getElementById("nav-cart").addEventListener("click", () => {
        renderCart();
        switchScreen("screen-cart");
    });
    document.getElementById("nav-admin").addEventListener("click", () => {
        renderOrders();
        switchScreen("screen-admin");
    });
    document.getElementById("nav-logout").addEventListener("click", () => {
        appState.user = null;
        appState.cart = [];
        updateCartCount();
        document.getElementById("nav-catalog").classList.add("hidden");
        document.getElementById("nav-cart").classList.add("hidden");
        document.getElementById("nav-logout").classList.add("hidden");
        document.getElementById("form-auth").reset();
        switchScreen("screen-auth");
    });
}

function applyPhoneMask(inputElement) {
    inputElement.addEventListener("input", (e) => {
        let value = e.target.value.replace(/\D/g, "");
        if (value.length > 11) value = value.slice(0, 11);
        
        if (value.length > 6) {
            value = `(${value.slice(0, 2)}) ${value.slice(2, 7)}-${value.slice(7)}`;
        } else if (value.length > 2) {
            value = `(${value.slice(0, 2)}) ${value.slice(2)}`;
        } else if (value.length > 0) {
            value = `(${value}`;
        }
        e.target.value = value;
    });
}

function setupAuthForm() {
    document.getElementById("form-auth").addEventListener("submit", (e) => {
        e.preventDefault();
        const name = document.getElementById("auth-name").value.trim();
        const phone = document.getElementById("auth-phone").value.trim();
        const address = document.getElementById("auth-address").value.trim();
        const password = document.getElementById("auth-password").value.trim();

        if (!name || phone.length < 14 || !address || !password) {
            alert("Por favor, preencha todos os campos corretamente.");
            return;
        }

        appState.user = { name, phone, address };
        
        document.getElementById("checkout-phone").value = phone;
        document.getElementById("checkout-address").value = address;

        document.getElementById("nav-catalog").classList.remove("hidden");
        document.getElementById("nav-cart").classList.remove("hidden");
        document.getElementById("nav-logout").classList.remove("hidden");

        switchScreen("screen-catalog");
    });
}

function renderCatalog() {
    const container = document.getElementById("catalog-products");
    container.innerHTML = "";
    const products = getStoredProducts();

    products.forEach(product => {
        const card = document.createElement("article");
        card.className = "product-card";
        card.setAttribute("data-product-id", product.id);

        let sizesHtml = "";
        Object.keys(sizeModifiers).forEach((size, idx) => {
            sizesHtml += `
                <label class="option-label">
                    <input type="radio" name="size-${product.id}" value="${size}" ${idx === 0 ? "checked" : ""}>
                    <span>${size} (${sizeModifiers[size] === 0 ? "Preço Base" : "+ R$ " + sizeModifiers[size].toFixed(2)})</span>
                </label>
            `;
        });

        let extrasHtml = "";
        Object.keys(extraModifiers).forEach(extra => {
            extrasHtml += `
                <label class="option-label">
                    <input type="checkbox" name="extra-${product.id}" value="${extra}">
                    <span>${extra} (+ R$ ${extraModifiers[extra].toFixed(2)})</span>
                </label>
            `;
        });

        card.innerHTML = `
            <div>
                <h3 class="product-title">${product.name}</h3>
                <div class="modifier-group">
                    <div class="modifier-title">Tamanho</div>
                    <div class="options-stack">${sizesHtml}</div>
                </div>
                <div class="modifier-group">
                    <div class="modifier-title">Adicionais</div>
                    <div class="options-stack">${extrasHtml}</div>
                </div>
            </div>
            <div class="product-footer">
                <span class="product-price" id="price-${product.id}">R$ ${product.basePrice.toFixed(2)}</span>
                <button class="btn-primary btn-add-cart">Adicionar</button>
            </div>
        `;

        const updatePrice = () => {
            const selectedSize = card.querySelector(`input[name="size-${product.id}"]:checked`).value;
            let currentPrice = product.basePrice + sizeModifiers[selectedSize];

            card.querySelectorAll(`input[name="extra-${product.id}"]:checked`).forEach(checkbox => {
                currentPrice += extraModifiers[checkbox.value];
            });

            card.querySelector(`#price-${product.id}`).textContent = `R$ ${currentPrice.toFixed(2)}`;
            return currentPrice;
        };

        card.querySelectorAll("input").forEach(input => {
            input.addEventListener("change", updatePrice);
        });

        card.querySelector(".btn-add-cart").addEventListener("click", () => {
            if (!appState.user) {
                alert("Por favor, faça login para adicionar itens ao carrinho.");
                switchScreen("screen-auth");
                return;
            }
            const finalPrice = updatePrice();
            const selectedSize = card.querySelector(`input[name="size-${product.id}"]:checked`).value;
            const selectedExtras = [];
            card.querySelectorAll(`input[name="extra-${product.id}"]:checked`).forEach(cb => {
                selectedExtras.push(cb.value);
            });

            appState.cart.push({
                uniqueId: Date.now() + Math.random().toString(36).substr(2, 5),
                id: product.id,
                name: product.name,
                size: selectedSize,
                extras: selectedExtras,
                price: finalPrice
            });

            updateCartCount();
            alert("Produto adicionado ao carrinho!");
        });

        container.appendChild(card);
        updatePrice();
    });
}

function updateCartCount() {
    document.getElementById("cart-count").textContent = appState.cart.length;
}

function renderCart() {
    const listContainer = document.getElementById("cart-items");
    listContainer.innerHTML = "";

    if (appState.cart.length === 0) {
        listContainer.innerHTML = "<p>Seu carrinho está vazio.</p>";
        calculateCartTotals();
        return;
    }

    appState.cart.forEach(item => {
        const itemRow = document.createElement("div");
        itemRow.className = "cart-item";
        
        const extrasText = item.extras.length > 0 ? item.extras.join(", ") : "Nenhum adicional";

        itemRow.innerHTML = `
            <div class="cart-item-details">
                <h4>${item.name}</h4>
                <p>Tamanho: ${item.size} | Adicionais: ${extrasText}</p>
            </div>
            <div style="display: flex; align-items: center; gap: 1rem;">
                <span class="cart-item-price">R$ ${item.price.toFixed(2)}</span>
                <button class="btn-danger" data-id="${item.uniqueId}">Remover</button>
            </div>
        `;

        itemRow.querySelector(".btn-danger").addEventListener("click", () => {
            appState.cart = appState.cart.filter(cartItem => cartItem.uniqueId !== item.uniqueId);
            updateCartCount();
            renderCart();
        });

        listContainer.appendChild(itemRow);
    });

    calculateCartTotals();
}

function calculateCartTotals() {
    let subtotal = 0;
    appState.cart.forEach(item => subtotal += item.price);

    let discount = 0;
    if (appState.couponApplied) {
        discount = subtotal * appState.discountRate;
    }

    let total = subtotal - discount;

    document.getElementById("summary-subtotal").