require('dotenv').config();
const emailManager = require('./managers/emailManager');

async function runEmailTest() {
    // Add User _id and Game _id(s) for testing purposes
    const testUserId = '6afc93f82e20255e2dce07ce';
    const testGameIds = [
        '6af12a2acbbdf5221febffe1', // lego batman
        '6af13ee7cbbdf5221fec0378', //garfield
        '6af13fcecbbdf5221fec03bf' // ore factory
    ];

    try {
        console.log('Sending test wishlist sale email...');
        await emailManager.sendWishlistSaleEmail(testUserId, testGameIds);
        console.log('Test passed! Check the recipient inbox.');
        process.exit(0);
    } catch (error) {
        console.error('Test failed:', error);
        process.exit(1);
    }
}

runEmailTest();