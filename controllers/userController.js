/**
 * Controller for handling user registration and session login views and form/API submissions.
 *
 * Responsibilities:
 * - Renders registration and login pages and handles account creation redirects or error re-renders.
 * - Authenticates user credentials via `userManager`, populates session identity fields, and returns JSON login status.
 *
 * Dependencies: ../managers/userManager
 * Used by: ../server.js (/register and /login GET/POST routes)
 */
const userManager = require('../managers/userManager');

class UserController {
    getRegister(req, res) {
        res.render('register', { error: null });
    }

    async postRegister(req, res) {
        try {
            const { username, email, password } = req.body;
            await userManager.createUser({ username, email, password });
            res.redirect('/login');
        } catch (err) {
            res.render('register', { error: err.message });
        }
    }

    getLogin(req, res) {
        res.render('login', { error: null });
    }

    async postLogin(req, res) {
        try {
            const { email, password } = req.body;
            const user = await userManager.login(email, password);

            console.log("DEBUG: Retrieved user from DB:", user);

            req.session.userId = user.id;
            req.session.userEmail = user.email;
            req.session.username = user.username;

            return res.status(200).json({ message: "Login successful", username: user.username });
        } catch (err) {
            return res.status(400).json({ message: err.message });
        }
    }
}

module.exports = new UserController();