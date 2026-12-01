/**
 * Manager for composing and sending wishlist sale alert emails via Nodemailer.
 *
 * Responsibilities:
 * - Looks up the target user and resolves one or more wishlisted game records by ID.
 * - Formats plain-text and HTML email bodies containing links to `/game-deals/:id` pages.
 * - Sends sale alert emails through a Gmail Nodemailer transporter configured via environment variables.
 *
 * Dependencies: dotenv, nodemailer, ../repositories/userRepository, ./gameManager
 * Used by: ./wishlistManager, ../testEmail.js, ../tests/wishlist/wishlistSaleEmail.test.js
 */
require('dotenv').config();
const nodemailer = require('nodemailer');
const userRepository = require('../repositories/userRepository');
const gameManager = require('./gameManager');

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

/**
 * Looks up a user and their discounted wishlisted game(s) by ID,
 * then sends a sale notification email.
 *
 * @param {string} userId - MongoDB _id of the User
 * @param {string|string[]} gameIds - Single Game _id or array of Game _ids
 */
async function sendWishlistSaleEmail(userId, gameIds) {
    const user = await userRepository.findById(userId);
    if (!user) {
        throw new Error(`Cannot send email: User not found for ID ${userId}`);
    }

    const ids = Array.isArray(gameIds) ? gameIds : [gameIds];
    const gameResults = await Promise.all(
        ids.map(id => gameManager.getGameById(id))
    );
    const games = gameResults.filter(Boolean);

    if (games.length === 0) {
        throw new Error('Cannot send email: No valid games found for the provided IDs.');
    }

    const baseUrl = process.env.BASE_URL || 'http://localhost:8000';
    const username = user.username || 'User';

    const textGameList = games
        .map(game => `- ${game.title}: ${baseUrl}/game-deals/${game.id}`)
        .join('\n');

    const htmlGameList = games
        .map(game => `<li><a href="${baseUrl}/game-deals/${game.id}">${game.title}</a></li>`)
        .join('');

    const mailOptions = {
        from: `"GameDime" <${process.env.EMAIL_USER}>`,
        to: user.email,
        subject: 'GameDime Wishlist Sale Alert!',
        text: `Hello ${username}!\n\nThese games from your wishlist are on sale:\n${textGameList}`,
        html: `
            <p>Hello ${username}!</p>
            <p>These games from your wishlist are on sale:</p>
            <ul>
                ${htmlGameList}
            </ul>
        `
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`Sale alert email sent to ${user.email} (Message ID: ${info.messageId})`);
    return info;
}

module.exports = {
    sendWishlistSaleEmail
};