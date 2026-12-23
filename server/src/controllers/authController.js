const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../db/pool');
const config = require('../config/env');
const { isNonEmptyString, isValidPhone } = require('../utils/validators');

const BCRYPT_ROUNDS = 10;

function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      username: user.username,
      name: user.name,
      role: user.role,
    },
    config.jwt.secret,
    { expiresIn: config.jwt.expiresIn }
  );
}

function sanitizeUser(row) {
  return {
    id: row.id,
    username: row.username,
    name: row.name,
    phone: row.phone,
    role: row.role,
    created_at: row.created_at,
  };
}

async function registerConsumer(req, res, next) {
  try {
    const { username, name, phone, password } = req.body || {};

    if (!isNonEmptyString(username) || username.trim().length < 4 || username.trim().length > 64) {
      return res.status(400).json({ error: 'Consumer number must be 4 to 64 characters.' });
    }
    if (!isNonEmptyString(name) || name.trim().length < 2) {
      return res.status(400).json({ error: 'Full name is required.' });
    }
    if (!isValidPhone(phone)) {
      return res.status(400).json({ error: 'Please provide a valid phone number.' });
    }
    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    const cleanUsername = username.trim();
    const [existing] = await pool.query('SELECT id FROM users WHERE username = ? LIMIT 1', [
      cleanUsername,
    ]);
    if (existing.length > 0) {
      return res.status(409).json({ error: 'Consumer number is already registered.' });
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const [result] = await pool.query(
      `INSERT INTO users (username, name, phone, password_hash, role)
       VALUES (?, ?, ?, ?, 'consumer')`,
      [cleanUsername, name.trim(), phone.trim(), passwordHash]
    );

    const [createdRows] = await pool.query(
      `SELECT id, username, name, phone, role, created_at FROM users WHERE id = ?`,
      [result.insertId]
    );
    const user = sanitizeUser(createdRows[0]);
    const token = signToken(user);

    return res.status(201).json({
      message: 'Consumer account registered successfully.',
      token,
      user,
    });
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const { username, password } = req.body || {};
    if (!isNonEmptyString(username) || typeof password !== 'string' || password.length === 0) {
      return res.status(400).json({ error: 'Username/consumer number and password are required.' });
    }

    const [rows] = await pool.query(
      `SELECT id, username, name, phone, password_hash, role, created_at
       FROM users
       WHERE username = ?
       LIMIT 1`,
      [username.trim()]
    );

    if (rows.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }

    const userRow = rows[0];
    const match = await bcrypt.compare(password, userRow.password_hash);
    if (!match) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }

    const user = sanitizeUser(userRow);
    const token = signToken(user);

    return res.json({
      token,
      user,
    });
  } catch (err) {
    return next(err);
  }
}

async function me(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT id, username, name, phone, role, created_at
       FROM users
       WHERE id = ?
       LIMIT 1`,
      [req.user.id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }
    return res.json({ user: sanitizeUser(rows[0]) });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  registerConsumer,
  login,
  me,
};
