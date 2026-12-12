import { randomBytes, scrypt as deriveKey, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
const scrypt = promisify(deriveKey);
export const hashPassword = async password => {
    const salt = randomBytes(16).toString('hex');
    const key = await scrypt(password, salt, 64);
    return `scrypt:${salt}:${key.toString('hex')}`;
};
export const verifyPassword = async (password, hash) => {
    const [algorithm, salt, encoded] = hash.split(':');
    if (algorithm !== 'scrypt' || !salt || !encoded) return false;
    const expected = Buffer.from(encoded, 'hex');
    const actual = await scrypt(password, salt, 64);
    return expected.length === actual.length && timingSafeEqual(expected, actual);
};
