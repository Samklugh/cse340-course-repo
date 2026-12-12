import db from './db.js';

export const getAllUsers = async () => (await db.query(
    'SELECT user_id, name, email, role FROM app_user ORDER BY name, email'
)).rows;
export const getUserByEmail = async email => (await db.query(
    'SELECT * FROM app_user WHERE email = $1', [email]
)).rows[0];
export const getUserById = async id => (await db.query(
    'SELECT user_id, name, email, role FROM app_user WHERE user_id = $1', [id]
)).rows[0];
export const createUser = async (name, email, passwordHash) => (await db.query(
    'INSERT INTO app_user (name, email, password_hash) VALUES ($1, $2, $3) RETURNING user_id',
    [name, email, passwordHash]
)).rows[0];
