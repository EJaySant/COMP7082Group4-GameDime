const { test, expect } = require("@playwright/test");

test.describe("Home, Browse, Search, and Filter Flows", () => {
    test("clicking a category on Home presets genre filter on Browse", async ({ page }) => {
        await page.goto("/");
        const categoryLink = page.locator('#category-track a[href*="/browse?genre="]').first();
        const href = await categoryLink.getAttribute("href");
        const expectedGenre = new URL(href, "http://localhost:8000").searchParams.get("genre");

        await Promise.all([
            page.waitForResponse((res) => res.url().includes("/api/filter-options") && res.ok()),
            categoryLink.click()
        ]);

        await expect(page).toHaveURL(new RegExp(`[?&]genre=${encodeURIComponent(expectedGenre)}`, "i"));
        await expect(page.locator("#genreFilter")).toHaveValue(new RegExp(`^${expectedGenre}$`, "i"));
    });

    test("clicking a price option on Home presets price slider and label on Browse", async ({ page }) => {
        await page.goto("/");
        const priceLink = page.locator('#price-options a[href*="/browse?maxPrice="]').first();
        const href = await priceLink.getAttribute("href");
        const expectedPrice = new URL(href, "http://localhost:8000").searchParams.get("maxPrice");

        await priceLink.click();
        await expect(page).toHaveURL(new RegExp(`[?&]maxPrice=${expectedPrice}(&|$)`));
        await expect(page.locator("#priceSlider")).toHaveValue(expectedPrice);
        await expect(page.locator("#priceDisplay")).toHaveText(new RegExp(`\\$${expectedPrice}`));
    });

    test("clicking a game card on Home navigates to its game deal page", async ({ page }) => {
        await page.goto("/");
        const gameCard = page.locator('#game-list article.game-row[data-game-url]').first();
        await expect(gameCard).toBeVisible();

        const targetUrl = await gameCard.getAttribute("data-game-url");
        expect(targetUrl).toMatch(/^\/game-deals\/.+/);

        await gameCard.click();
        await expect(page).toHaveURL(
            new RegExp(`${targetUrl.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`)
        );
    });

    test("submitting search navigates to /browse?search= and keeps query in search input", async ({ page }) => {
        await page.goto("/");
        const searchInput = page.locator("#search-input");
        await searchInput.fill("quest");
        await searchInput.press("Enter");

        await expect(page).toHaveURL(/\/browse\?search=quest/);
        await expect(page.locator("#search-input")).toHaveValue("quest");
        await expect(page.locator("#genreFilter")).toHaveValue("");
        await expect(page.locator("#platformFilter")).toHaveValue("");
    });

    test("reset button clears filters and browser back/forward restores state", async ({ page }) => {
        await page.goto("/browse?genre=adventure&maxPrice=20");
        await page.waitForResponse((res) => res.url().includes("/api/filter-options") && res.ok());

        await page.locator("#resetFilters").click();
        await expect(page).toHaveURL("/browse");
        await expect(page.locator("#genreFilter")).toHaveValue("");
        await expect(page.locator("#priceSlider")).toHaveValue("100");

        await page.goBack();
        await expect(page).toHaveURL(/genre=adventure.*maxPrice=20|maxPrice=20.*genre=adventure/);
        await expect(page.locator("#priceSlider")).toHaveValue("20");

        await page.goForward();
        await expect(page).toHaveURL("/browse");
        await expect(page.locator("#priceSlider")).toHaveValue("100");
    });
});