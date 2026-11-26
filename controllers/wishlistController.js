const wishlistManager = require("../managers/wishlistManager");

class WishlistController {
    getWishlistPage(req, res) {
    const isLoggedIn = Boolean(req.session && (req.session.userId || req.session.username));
    res.render("wishlist", { isLoggedIn, signedin: isLoggedIn });
}

    async getWishlist(req, res) {
        const userId = req.session && req.session.userId;
        if (!userId) {
            return res.status(401).json({ message: "You need to log in to view your wishlist." });
        }

        try {
            const wishlist = await wishlistManager.getWishlist(userId);
            return res.status(200).json({ wishlist });
        } catch (err) {
            console.error("Error fetching wishlist:", err);
            return res.status(500).json({ message: "Failed to load wishlist." });
        }
    }

    async toggleWishlistItem(req, res) {
        const userId = req.session && req.session.userId;
        if (!userId) {
            return res.status(401).json({ message: "You need to log in to manage your wishlist." });
        }

        try {
            const result = await wishlistManager.toggleItem(userId, req.body);
            return res.status(200).json(result);
        } catch (err) {
            if (err.message === "Game ID is required." || err.message === "Valid game data is required.") {
                return res.status(400).json({ message: err.message });
            }
            console.error("Error toggling wishlist item:", err);
            return res.status(500).json({ message: "Failed to update wishlist." });
        }
    }
}

module.exports = new WishlistController();