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

            // ---> ADD THIS LINE TO INSPECT THE OBJECT <---
            console.log("DEBUG: Retrieved user from DB:", user);
            
            // Save basic session data
            req.session.userId = user.id;
            req.session.userEmail = user.email;
            req.session.username = user.username; // Saved for display & notifications
            
            // Return JSON response for the frontend fetch() call
            return res.status(200).json({ message: "Login successful", username: user.username });
        } catch (err) {
            return res.status(400).json({ message: err.message });
        }
    }
}

module.exports = new UserController();