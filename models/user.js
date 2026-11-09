class User {
    constructor(data) {
        this.id = data._id || data.id;
        this.username = data.username;
        this.email = data.email;
        this.hashedPassword = data.hashedPassword;
    }
}

module.exports = { User };