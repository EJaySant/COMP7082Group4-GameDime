document.addEventListener("DOMContentLoaded", () => {
    // Demo static data for wishlist items
    let wishlistItems = [
        {
            id: 1,
            title: "Monster Hunter Wilds",
            platform: "PC game",
            store: "Humble Store",
            price: 29.99,
            originalPrice: 59.99,
            discount: "-50%",
            dateAdded: "2026-03-01",
            imageText: "MHW"
        },
        {
            id: 2,
            title: "Kingdom Come: Deliverance II",
            platform: "PC game",
            store: "WinGameStore",
            price: 23.89,
            originalPrice: 49.99,
            discount: "-52%",
            dateAdded: "2026-02-15",
            imageText: "KCD2"
        },
        {
            id: 3,
            title: "DOOM: The Dark Ages",
            platform: "PC game",
            store: "Fanatical",
            price: 22.49,
            originalPrice: 69.99,
            discount: "-68%",
            dateAdded: "2026-03-10",
            imageText: "DOOM"
        },
        {
            id: 4,
            title: "Split Fiction",
            platform: "PC game",
            store: "Epic Games Store",
            price: 49.99,
            originalPrice: 49.99,
            discount: null,
            dateAdded: "2026-03-05",
            imageText: "SF"
        }
    ];

    const listContainer = document.getElementById("wishlist-game-list");
    const emptyMessage = document.getElementById("wishlist-empty");
    const filterInput = document.getElementById("wishlist-filter-input");
    const sortSelect = document.getElementById("wishlist-sort-select");
    
    const statTotal = document.getElementById("stat-total");
    const statOnSale = document.getElementById("stat-on-sale");
    const statTotalValue = document.getElementById("stat-total-value");
    const resultsCount = document.getElementById("results-count");

    function renderWishlist() {
        const query = filterInput.value.toLowerCase();
        const sortType = sortSelect.value;

        // Filter items
        let filtered = wishlistItems.filter(item => 
            item.title.toLowerCase().includes(query) || 
            item.store.toLowerCase().includes(query)
        );

        // Sort items
        filtered.sort((a, b) => {
            if (sortType === "price-low") return a.price - b.price;
            if (sortType === "discount") {
                const discA = a.discount ? parseInt(a.discount) : 0;
                const discB = b.discount ? parseInt(b.discount) : 0;
                return discA - discB; // Most negative/highest discount first
            }
            if (sortType === "name") return a.title.localeCompare(b.title);
            return new Date(b.dateAdded) - new Date(a.dateAdded); // default date-added
        });

        // Update stats
        statTotal.textContent = wishlistItems.length;
        const onSaleCount = wishlistItems.filter(i => i.discount).length;
        statOnSale.textContent = onSaleCount;
        const totalVal = wishlistItems.reduce((acc, curr) => acc + curr.price, 0);
        statTotalValue.textContent = `$${totalVal.toFixed(2)}`;

        resultsCount.textContent = `Showing ${filtered.length} of ${wishlistItems.length} items`;

        // Render HTML
        if (filtered.length === 0) {
            listContainer.innerHTML = "";
            emptyMessage.style.display = "block";
            return;
        }

        emptyMessage.style.display = "none";
        listContainer.innerHTML = filtered.map(item => `
            <div class="game-row" data-id="${item.id}">
                <div class="game-art">
                    <span>${item.imageText}</span>
                </div>
                <div class="game-info">
                    <h3>${item.title}</h3>
                    <div class="game-meta">
                        <span class="game-tag">${item.platform}</span>
                        <span class="game-tag">Added ${item.dateAdded}</span>
                    </div>
                </div>
                ${item.discount ? `<div class="game-discount">${item.discount}</div>` : `<div></div>`}
                <div class="game-price">
                    ${item.originalPrice > item.price ? `<span class="original-price">$${item.originalPrice.toFixed(2)}</span>` : ''}
                    <strong>$${item.price.toFixed(2)} USD</strong>
                    <span>${item.store}</span>
                </div>
                <div class="wishlist-actions">
                    <a href="#" class="btn-deal">View deal</a>
                    <button class="btn-remove" onclick="window.removeWishlistItem(${item.id})">Remove</button>
                </div>
            </div>
        `).join("");
    }

    // Global helper for removing demo items
    window.removeWishlistItem = function(id) {
        wishlistItems = wishlistItems.filter(item => item.id !== id);
        renderWishlist();
    };

    // Event Listeners
    filterInput.addEventListener("input", renderWishlist);
    sortSelect.addEventListener("change", renderWishlist);

    // Initial render
    renderWishlist();
});