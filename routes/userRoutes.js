const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');

router.get('/register', (req, res) => userController.getRegister(req, res));
router.post('/register', (req, res) => userController.postRegister(req, res));

router.get('/login', (req, res) => userController.getLogin(req, res));
router.post('/login', (req, res) => userController.postLogin(req, res));

router.get('/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) console.error("Error destroying session:", err);
        res.redirect('/');
    });
});

module.exports = router;