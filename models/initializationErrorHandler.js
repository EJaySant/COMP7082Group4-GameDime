const { Genre } = require('./genreEnum.js');
const { Platform } = require('./platformEnum.js');
const { ISOCountryCode } = require('./isoCountryCodeEnum.js');

function isNonNegativeNumber(value) {
    return typeof value === 'number' && value >= 0;
}

function isNumberBetween(value, min, max) {
    return typeof value === 'number' && value >= min && value <= max;
}

function isGenreEnum(value) {
    return Object.values(Genre).includes(value);
}

function isPlatformEnum(value) {
    return Object.values(Platform).includes(value);
}

function isValidISOCountryCode(value) {
    return Object.values(ISOCountryCode).includes(value);
}

module.exports = {
    isNonNegativeNumber, 
    isNumberBetween, 
    isGenreEnum, 
    isPlatformEnum, 
    isValidISOCountryCode
};