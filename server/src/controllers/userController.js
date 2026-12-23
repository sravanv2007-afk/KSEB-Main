const bcrypt = require('bcryptjs');
const { pool } = require('../db/pool');
const { isNonEmptyString, isValidPhone } = require('../utils/validators');

const BCRYPT_ROUNDS = 10;
const ALLOWED_ROLES = new Set(['consumer', 'section_office', 'technician', 'admin']);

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

async function listUsers(req, res, next) {
  try {
    const { role } = req.query;
    const params = [];
    let where = '';

    if (role && ALLOWED_ROLES.has(role)) {
      where = 'WHERE role = ?';
      params.push(role);
    }

    const [rows] = await pool.query(
      `SELECT id, username, name, phone, role, created_at
       FROM users
       ${where}
       ORDER BY FIELD(role, 'admin', 'section_office', 'technician', 'consumer'), name ASC`,
      params
    );

    return res.json({ users: rows.map(sanitizeUser) });
  } catch (err) {
    return next(err);
  }
}

async function createUser(req, res, next) {
  try {
    const { username, name, phone, role, password } = req.body || {};

    if (!isNonEmptyString(username) || username.trim().length < 4 || username.trim().length > 64) {
      return res.status(400).json({ error: 'Username must be 4 to 64 characters.' });
    }
    if (!isNonEmptyString(name) || name.trim().length < 2) {
      return res.status(400).json({ error: 'Name must be at least 2 characters.' });
    }
    if (!isValidPhone(phone)) {
      return res.status(400).json({ error: 'Please provide a valid phone number.' });
    }
    if (!ALLOWED_ROLES.has(role)) {
      return res.status(400).json({
        error: 'Invalid role. Allowed: admin, section_office, technician, consumer.',
      });
    }
    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    const cleanUsername = username.trim();
    const [existing] = await pool.query(
      'SELECT id FROM users WHERE username = ? LIMIT 1',
      [cleanUsername]
    );
    if (existing.length > 0) {
      return res.status(409).json({ error: 'That username is already in use.' });
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const [result] = await pool.query(
      `INSERT INTO users (username, name, phone, password_hash, role)
       VALUES (?, ?, ?, ?, ?)`,
      [cleanUsername, name.trim(), phone.trim(), passwordHash, role]
    );

    const [rows] = await pool.query(
      'SELECT id, username, name, phone, role, created_at FROM users WHERE id = ?',
      [result.insertId]
    );

    return res.status(201).json({
      message: 'User created successfully.',
      user: sanitizeUser(rows[0]),
    });
  } catch (err) {
    return next(err);
  }
}

async function updateUser(req, res, next) {
  try {
    const userId = Number(req.params.id);
    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({ error: 'Invalid user ID.' });
    }

    const [existingRows] = await pool.query(
      'SELECT id, username, name, phone, role, created_at FROM users WHERE id = ? LIMIT 1',
      [userId]
    );
    if (existingRows.length === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }

    const current = existingRows[0];
    const { username, name, phone, password } = req.body || {};

    const nextName = name !== undefined ? String(name).trim() : current.name;
    const nextUsername = username !== undefined ? String(username).trim() : current.username;
    const nextPhone = phone !== undefined ? String(phone).trim() : current.phone;

    if (!isNonEmptyString(nextName) || nextName.length < 2) {
      return res.status(400).json({ error: 'Name must be at least 2 characters.' });
    }
    if (!isNonEmptyString(nextUsername) || nextUsername.length < 4 || nextUsername.length > 64) {
      return res.status(400).json({ error: 'Username must be 4 to 64 characters.' });
    }
    if (!isValidPhone(nextPhone)) {
      return res.status(400).json({ error: 'Please provide a valid phone number.' });
    }

    if (nextUsername !== current.username) {
      const [dup] = await pool.query(
        'SELECT id FROM users WHERE username = ? AND id <> ? LIMIT 1',
        [nextUsername, userId]
      );
      if (dup.length > 0) {
        return res.status(409).json({ error: 'That username is already in use by another account.' });
      }
    }

    if (password !== undefined && password !== '') {
      if (typeof password !== 'string' || password.length < 6) {
        return res.status(400).json({ error: 'New password must be at least 6 characters.' });
      }
      const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
      await pool.query(
        `UPDATE users
         SET username = ?, name = ?, phone = ?, password_hash = ?
         WHERE id = ?`,
        [nextUsername, nextName, nextPhone, passwordHash, userId]
      );
    } else {
      await pool.query(
        `UPDATE users
         SET username = ?, name = ?, phone = ?
         WHERE id = ?`,
        [nextUsername, nextName, nextPhone, userId]
      );
    }

    const [updatedRows] = await pool.query(
      'SELECT id, username, name, phone, role, created_at FROM users WHERE id = ?',
      [userId]
    );

    return res.json({
      message: 'User updated successfully.',
      user: sanitizeUser(updatedRows[0]),
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listUsers,
  createUser,
  updateUser,
};
