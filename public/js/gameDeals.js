"use strict";

const storefronts = {
    steam: {
        name: "Steam",
        logo: "S",
        price: "$29.99",
        regularPrice: "$29.99",
        discount: "No discount",
        expires: "—",
        url: "https://store.steampowered.com/"
    },
    epic: {
        name: "Epic Games Store",
        logo: "E",
        price: "$26.99",
        regularPrice: "$29.99",
        discount: "10% off",
        expires: "Oct 17, 2026",
        url: "https://store.epicgames.com/"
    },
    gog: {
        name: "GOG",
        logo: "G",
        price: "$23.99",
        regularPrice: "$29.99",
        discount: "20% off",
        expires: "Oct 14, 2026",
        url: "https://www.gog.com/"
    },
    humble: {
        name: "Humble Store",
        logo: "H",
        price: "$25.49",
        regularPrice: "$29.99",
        discount: "15% off",
        expires: "Oct 20, 2026",
        url: "https://www.humblebundle.com/store"
    },
    greenman: {
        name: "Green Man Gaming",
        logo: "GMG",
        price: "$24.59",
        regularPrice: "$29.99",
        discount: "18% off",
        expires: "Oct 16, 2026",
        url: "https://www.greenmangaming.com/"
    }
};

const dealsGrid = document.getElementById("deals-grid");
const emptyMessage = document.getElementById("deals-empty");
const dealCount = document.getElementById("deal-count");

function renderDeals() {
    const availableStorefronts = Object.keys(storefronts);

    dealCount.textContent = `${availableStorefronts.length} storefront${availableStorefronts.length === 1 ? "" : "s"} shown`;
    emptyMessage.hidden = availableStorefronts.length > 0;
    dealsGrid.innerHTML = availableStorefronts.map(storefront => {
        const deal = storefronts[storefront];
        const hasDiscount = deal.discount !== "No discount";
        const discountClass = deal.discount === "No discount" ? "" : " discount";

        return `
            <article class="deal-card">
                <div class="storefront-heading">
                    <span class="storefront-logo ${storefront}"
                        role="img" aria-label="${deal.name} logo">${deal.logo}</span>
                    <h3>${deal.name}</h3>
                </div>
                <div class="deal-price">
                    ${hasDiscount
                        ? `<strong>${deal.price}</strong>
                           <span class="regular-price">${deal.regularPrice}</span>`
                        : `<strong>${deal.regularPrice}</strong>`}
                </div>
                <dl class="deal-details">
                    <div>
                        <dt>Discount</dt>
                        <dd class="${discountClass}">${deal.discount}</dd>
                    </div>
                    <div>
                        <dt>Ends</dt>
                        <dd>${deal.expires}</dd>
                    </div>
                </dl>
                <a class="deal-link" href="${deal.url}" target="_blank"
                    rel="noopener noreferrer">View on ${deal.name}</a>
            </article>
        `;
    }).join("");
}

renderDeals();
