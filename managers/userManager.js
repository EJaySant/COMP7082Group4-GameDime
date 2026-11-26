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
            email: newUserDTO.email, // Kept accessible for future email notifications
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
}

module.exports = new UserManager();