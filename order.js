import { supabase } from "./supabase.js";
// Load products from Supabase
async function loadProducts() {
    const productContainer = document.getElementById("product-container");

    const { data: products, error } = await supabase
        .from("products")
        .select("*")
        .eq("is_available", true);

    if (error) {
        console.error("Error loading products:", error.message);
        productContainer.innerHTML = "<p>Unable to load products. Please try again.</p>";
        return;
    }

    if (!products || products.length === 0) {
        productContainer.innerHTML = "<p>No products available yet.</p>";
        return;
    }

    productContainer.innerHTML = products.map(product => `
        <div class="product-card">
            <img src="${product.image_url || 'images/placeholder.jpg'}" alt="${product.name}">
            
            <div class="product-info">
                <h3>${product.name}</h3>
                <p>${product.description || ''}</p>
                <p class="price">${formatPrice(Number(product.price))}</p>
                <button  class="add-to-cart"
                data-id="${product.id}"
                data-name="${product.name}"
                data-price="${product.price}">
                  Add to Cart
                 </button>
            </div>
        </div>
    `).join("");
}
// ==============================
// SHOPPING CART
// ==============================

// Load saved cart or start with an empty cart
let cart = JSON.parse(localStorage.getItem("splashCart")) || [];


// Format prices in Nigerian Naira
function formatPrice(amount) {
    return "₦" + amount.toLocaleString("en-NG", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}


// Save cart
function saveCart() {
    localStorage.setItem("splashCart", JSON.stringify(cart));
}


// Update product prices
document.querySelectorAll(".product-card").forEach(card => {

    const button = card.querySelector(".add-to-cart");
    const price = Number(button.dataset.price);

    card.querySelector(".price").textContent = formatPrice(price);

});


// ==============================
// ADD TO CART
// ==============================

// Add products to cart
document.getElementById("product-container").addEventListener("click", function(event) {

    const button = event.target.closest(".add-to-cart");

    if (!button) return;

    const id = button.dataset.id;
    const name = button.dataset.name;
    const price = Number(button.dataset.price);

    
    if (!id || !Number.isFinite(price) || price <= 0) {
        alert("Unable to add this product. Please try again.");
        return;
    }

    const existingItem = cart.find(item => item.id === id);

    if (existingItem) {
        existingItem.quantity++;
    } else {
        cart.push({
            id: id,
            name: name,
            price: price,
            quantity: 1
        });
    }

    saveCart();
    displayCart();

    alert(name + " added to your cart!");

});

// ==============================
// DISPLAY CART
// ==============================

function displayCart() {

    const cartItems = document.getElementById("cart-items");
    const cartTotal = document.getElementById("cart-total");
    const cartCount = document.getElementById("cart-count");

    cartItems.innerHTML = "";

    let total = 0;
    let count = 0;

    if (cart.length === 0) {

        cartItems.innerHTML = "<p>Your cart is currently empty.</p>";

    }

    cart.forEach((item, index) => {

        const itemTotal = item.price * item.quantity;

        total += itemTotal;
        count += item.quantity;

        const div = document.createElement("div");

        div.className = "cart-item";

        const name = document.createElement("h4");
        name.textContent = item.name;

        const details = document.createElement("p");
        details.textContent =
            `${formatPrice(item.price)} × ${item.quantity} = ${formatPrice(itemTotal)}`;

        const decrease = document.createElement("button");
        decrease.textContent = "−";
        decrease.type = "button";
        decrease.addEventListener("click", () => {
            changeQuantity(index, -1);
        });

        const increase = document.createElement("button");
        increase.textContent = "+";
        increase.type = "button";
        increase.addEventListener("click", () => {
            changeQuantity(index, 1);
        });

        const remove = document.createElement("button");
        remove.textContent = "Remove";
        remove.type = "button";
        remove.addEventListener("click", () => {
            removeItem(index);
        });

        div.append(name, details, decrease, increase, remove);

        cartItems.appendChild(div);

    });

    cartTotal.textContent = formatPrice(total);
    cartCount.textContent = count;

}


// ==============================
// CHANGE QUANTITY
// ==============================

function changeQuantity(index, amount) {

    cart[index].quantity += amount;

    if (cart[index].quantity <= 0) {
        cart.splice(index, 1);
    }

    saveCart();
    displayCart();

}


// ==============================
// REMOVE ITEM
// ==============================

function removeItem(index) {

    cart.splice(index, 1);

    saveCart();
    displayCart();

}


// ==============================
// CHECKOUT BUTTON
// ==============================

document.getElementById("checkout-button")
    .addEventListener("click", function () {

        if (cart.length === 0) {
            alert("Your cart is empty. Please add some treats first!");
            return;
        }

        document.getElementById("checkout")
            .scrollIntoView({ behavior: "smooth" });

    });


// ==============================
// CHECKOUT AND ORDER SUBMISSION
// ==============================

document.getElementById("checkout-form")
    .addEventListener("submit", async function (event) {

        event.preventDefault();

        if (cart.length === 0) {
            alert("Please add products to your cart first.");
            return;
        }

        const customerName =
            document.getElementById("customer-name").value.trim();

        const customerEmail =
            document.getElementById("customer-email").value.trim();

        const customerPhone =
            document.getElementById("customer-phone").value.trim();

        const deliveryAddress =
            document.getElementById("delivery-address").value.trim();

        const notes =
            document.getElementById("order-notes").value.trim();

        const submitButton = this.querySelector('button[type="submit"]');

        submitButton.disabled = true;
        submitButton.textContent = "Submitting order...";

        try {

            const response = await fetch(
                "/.netlify/functions/create-payment",
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify({
                        customerName,
                        customerEmail,
                        customerPhone,
                        deliveryAddress,
                        notes,
                        items: cart
                    })
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || "Unable to submit order.");
            }

            alert(
                "Your order has been saved successfully!\n" +
                "Order ID: " + result.orderId + "\n" +
                "Total: ₦" + Number(result.total).toLocaleString("en-NG") +
                "\n\nPayment will be available after Paystack integration."
            );

            console.log("Order created:", result);

        } catch (error) {

            console.error("Checkout error:", error);

            alert("Sorry, we couldn't submit your order. Please try again.");

        } finally {

            submitButton.disabled = false;
            submitButton.textContent = "Place Order & Pay";

        }

    });
    // ==============================
// LOAD PRODUCTS WHEN PAGE OPENS
// ==============================

loadProducts();
displayCart();