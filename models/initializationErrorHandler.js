import Genre from './genreEnum.js';
import Platform from './platformEnum.js';
import ISOCountryCode from './isoCountryCodeEnum.js';

export function isNonNegativeNumber(value) {
    return typeof value === 'number' && value >= 0;
}

export function isNumberBetween(value, min, max) {
    return typeof value === 'number' && value >= min && value <= max;
}

export function isGenreEnum(value) {
    return Object.values(Genre).includes(value);
}

export function isPlatformEnum(value) {
    return Object.values(Platform).includes(value);
}

export function isValidISOCountryCode(value) {
    return Object.values(ISOCountryCode).includes(value);
}