const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../db/pool');
const config = require('../config/env');
const { isNonEmptyString, isValidPhone } = require('../utils/validators');

const BCRYPT_ROUNDS = 10;

const USER_SELECT = `
  SELECT
    u.id,
    u.username,
    u.name,
    u.phone,
    u.role,
    u.section_office_id,
    so.code AS section_office_code,
    so.district AS section_office_district,
    so.name AS section_office_name,
    so.areas AS section_office_areas,
    so.phone AS section_office_phone,
    u.created_at
  FROM users u
  LEFT JOIN section_offices so ON so.id = u.section_office_id
`;

function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      username: user.username,
      name: user.name,
      role: user.role,
      section_office_id: user.section_office_id || null,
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
    section_office_id: row.section_office_id || null,
    section_office_code: row.section_office_code || null,
    section_office_district: row.section_office_district || null,
    section_office_name: row.section_office_name || null,
    section_office_areas: row.section_office_areas || null,
    section_office_phone: row.section_office_phone || null,
    created_at: row.created_at,
  };
}

async function verifySectionOfficeExists(id) {
  const parsed = Number(id);
  if (!Number.isInteger(parsed) || parsed <= 0) return null;
  const [rows] = await pool.query('SELECT id, name FROM section_offices WHERE id = ? LIMIT 1', [
    parsed,
  ]);
  return rows.length > 0 ? rows[0] : null;
}

async function registerConsumer(req, res, next) {
  try {
    const { username, name, phone, password, section_office_id } = req.body || {};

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

    const office = await verifySectionOfficeExists(section_office_id);
    if (!office) {
      return res.status(400).json({ error: 'Please select a valid KSEB Section Office.' });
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
      `INSERT INTO users (username, name, phone, password_hash, role, section_office_id)
       VALUES (?, ?, ?, ?, 'consumer', ?)`,
      [cleanUsername, name.trim(), phone.trim(), passwordHash, office.id]
    );

    const [createdRows] = await pool.query(`${USER_SELECT} WHERE u.id = ?`, [result.insertId]);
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
    const { username, password, section_office_id } = req.body || {};
    if (!isNonEmptyString(username) || typeof password !== 'string' || password.length === 0) {
      return res.status(400).json({ error: 'Username/consumer number and password are required.' });
    }

    const [rows] = await pool.query(
      `SELECT u.*, so.code AS section_office_code, so.district AS section_office_district,
              so.name AS section_office_name,
              so.areas AS section_office_areas, so.phone AS section_office_phone
       FROM users u
       LEFT JOIN section_offices so ON so.id = u.section_office_id
       WHERE u.username = ?
       LIMIT 1`,
      [username.trim()]
    );

    if (rows.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }

    let userRow = rows[0];
    const match = await bcrypt.compare(password, userRow.password_hash);
    if (!match) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }

    // If a section office was selected at login:
    if (section_office_id !== undefined && section_office_id !== null && section_office_id !== '') {
      const office = await verifySectionOfficeExists(section_office_id);
      if (!office) {
        return res.status(400).json({ error: 'Selected KSEB Section Office was not found.' });
      }

      if (userRow.role === 'consumer') {
        // Bind/switch the consumer's active section office on login
        await pool.query('UPDATE users SET section_office_id = ? WHERE id = ?', [
          office.id,
          userRow.id,
        ]);
        const [refreshed] = await pool.query(`${USER_SELECT} WHERE u.id = ? LIMIT 1`, [userRow.id]);
        userRow = refreshed[0];
      } else if (userRow.role === 'section_office' && Number(userRow.section_office_id) !== office.id) {
        return res.status(403).json({
          error: `This officer account belongs to ${userRow.section_office_name || 'another section office'}. Please select the matching Section Office.`,
        });
      }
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
    const [rows] = await pool.query(`${USER_SELECT} WHERE u.id = ? LIMIT 1`, [req.user.id]);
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
