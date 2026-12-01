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