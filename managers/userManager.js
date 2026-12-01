/**
 * Manager for user registration, credential hashing/verification, authentication, and genre-view tracking.
 *
 * Responsibilities:
 * - Generates salted `scrypt` password hashes and verifies plaintext passwords against stored hashes.
 * - Creates user accounts with duplicate-email checks and authenticates users during login via `userRepository`.
 * - Updates and persists `viewedGenres` timestamps when users view games.
 *
 * Dependencies: crypto, ../repositories/userRepository
 * Used by: ../controllers/userController, ../controllers/gameController, ../managers/gameManager
 */
const crypto = require('crypto');
const userRepository = require('../repositories/userRepository');

class UserManager {
    createHashedPassword(password) {
        const salt = crypto.randomBytes(16).toString('hex');
        const hash = crypto.scryptSync(password, salt, 64).toString('hex');
        return `${salt}:${hash}`;
    }

    verifyPassword(password, storedHash) {
        const [salt, key] = storedHash.split(':');
        const hash = crypto.scryptSync(password, salt, 64).toString('hex');
        return hash === key;
    }

    async createUser(newUserDTO) {
        const existingUser = await userRepository.findByEmail(newUserDTO.email);
        if (existingUser) {
            throw new Error('User with this email already exists.');
        }

        const hashedPassword = this.createHashedPassword(newUserDTO.password);
        const userData = {
            username: newUserDTO.username,
            email: newUserDTO.email,
            hashedPassword: hashedPassword,
            wishlist: []
        };
        return await userRepository.createUser(userData);
    }

    async login(email, password) {
        const user = await userRepository.findByEmail(email);
        if (!user) {
            throw new Error('User not found');
        }
        const isValid = this.verifyPassword(password, user.hashedPassword);
        if (!isValid) {
            throw new Error('Invalid password');
        }
        return user;
    }

    async updateUserViewedGenres(userId, game) {
        const user = await userRepository.findById(userId);
        const viewedGenres = user.viewedGenres || [];
        const lastViewed = new Date().toISOString();

        for (const genre of game.genres) {
            const viewedGenre = viewedGenres.find(g => g.genre === genre);

            if (viewedGenre) {
                viewedGenre.lastViewed = lastViewed;
            } else {
                viewedGenres.push({ genre: genre, lastViewed: lastViewed });
            }
        }

        user.viewedGenres = viewedGenres;
        await userRepository.update(user);
    }
}

module.exports = new UserManager();