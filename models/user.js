/**
 * Domain model representing an application user account, credentials, wishlist, and viewed genre history.
 *
 * Responsibilities:
 * - Initializes user identity (`id`, `username`, `email`), password hash (`hashedPassword`), `wishlist` array, and `viewedGenres` array.
 * - Normalizes `_id` or `id` input fields and defaults `wishlist` and `viewedGenres` to empty arrays when not provided as arrays.
 *
 * Dependencies: None
 * Used by: ../repositories/userRepository, ../managers/userManager
 */
class User {
    constructor(data) {
        this.id = data._id || data.id;
        this.username = data.username;
        this.email = data.email;
        this.hashedPassword = data.hashedPassword;
        this.wishlist = Array.isArray(data.wishlist) ? data.wishlist : [];
        this.viewedGenres = Array.isArray(data.viewedGenres) ? data.viewedGenres : [];
    }
}

module.exports = { User };