const bcrypt = require('bcryptjs');
const { pool } = require('../db/pool');
const { isNonEmptyString, isValidPhone } = require('../utils/validators');

const BCRYPT_ROUNDS = 10;
const ALLOWED_ROLES = new Set(['consumer', 'section_office', 'technician', 'admin']);
const SECTION_OFFICE_EDITABLE_ROLES = new Set(['consumer', 'technician']);

const USER_SELECT = `
  SELECT
    u.id, u.username, u.name, u.phone, u.role,
    u.section_office_id,
    so.name AS section_office_name,
    u.created_at
  FROM users u
  LEFT JOIN section_offices so ON so.id = u.section_office_id
`;

function sanitizeUser(row) {
  return {
    id: row.id,
    username: row.username,
    name: row.name,
    phone: row.phone,
    role: row.role,
    section_office_id: row.section_office_id || null,
    section_office_name: row.section_office_name || null,
    created_at: row.created_at,
  };
}

async function resolveSectionOfficeId(role, rawId) {
  if (role === 'admin') return { value: null };
  if (rawId === undefined || rawId === null || rawId === '') {
    return { error: `A section office is required for ${role.replace(/_/g, ' ')} accounts.` };
  }
  const parsed = Number(rawId);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    return { error: 'Invalid section office ID.' };
  }
  const [rows] = await pool.query('SELECT id FROM section_offices WHERE id = ? LIMIT 1', [parsed]);
  if (rows.length === 0) {
    return { error: 'Selected section office does not exist.' };
  }
  return { value: parsed };
}

async function listUsers(req, res, next) {
  try {
    const { role } = req.query;
    const conditions = [];
    const params = [];

    if (req.user.role === 'section_office') {
      if (!req.user.section_office_id) {
        return res.status(403).json({ error: 'Your account is not assigned to a section office.' });
      }
      conditions.push('u.section_office_id = ?');
      params.push(req.user.section_office_id);
      if (role && SECTION_OFFICE_EDITABLE_ROLES.has(role)) {
        conditions.push('u.role = ?');
        params.push(role);
      } else {
        conditions.push("u.role IN ('consumer', 'technician')");
      }
    } else if (role && ALLOWED_ROLES.has(role)) {
      conditions.push('u.role = ?');
      params.push(role);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await pool.query(
      `${USER_SELECT}
       ${where}
       ORDER BY FIELD(u.role, 'admin', 'section_office', 'technician', 'consumer'), u.name ASC`,
      params
    );

    return res.json({ users: rows.map(sanitizeUser) });
  } catch (err) {
    return next(err);
  }
}

async function createUser(req, res, next) {
  try {
    const { username, name, phone, role, password, section_office_id } = req.body || {};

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

    let officeId = null;

    if (req.user.role === 'section_office') {
      if (!req.user.section_office_id) {
        return res.status(403).json({ error: 'Your account is not assigned to a section office.' });
      }
      if (!SECTION_OFFICE_EDITABLE_ROLES.has(role)) {
        return res.status(403).json({
          error: 'Forbidden: section office can only create consumer or technician accounts.',
        });
      }
      // Strictly bind to the officer's own section office
      officeId = Number(req.user.section_office_id);
    } else if (role !== 'admin') {
      const officeRes = await resolveSectionOfficeId(role, section_office_id);
      if (officeRes.error) return res.status(400).json({ error: officeRes.error });
      officeId = officeRes.value;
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
      `INSERT INTO users (username, name, phone, password_hash, role, section_office_id)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [cleanUsername, name.trim(), phone.trim(), passwordHash, role, officeId]
    );

    const [rows] = await pool.query(`${USER_SELECT} WHERE u.id = ?`, [result.insertId]);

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
      'SELECT id, username, name, phone, role, section_office_id, created_at FROM users WHERE id = ? LIMIT 1',
      [userId]
    );
    if (existingRows.length === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }

    const current = existingRows[0];

    // Strict jurisdiction & role guard for section_office officers
    if (req.user.role === 'section_office') {
      if (!req.user.section_office_id) {
        return res.status(403).json({ error: 'Your account is not assigned to a section office.' });
      }
      if (!SECTION_OFFICE_EDITABLE_ROLES.has(current.role)) {
        return res.status(403).json({
          error: 'Forbidden: section office can only edit consumers and technicians.',
        });
      }
      if (Number(current.section_office_id) !== Number(req.user.section_office_id)) {
        return res.status(403).json({
          error: 'Forbidden: this user belongs to a different section office.',
        });
      }
    }

    const { username, name, phone, password, section_office_id } = req.body || {};

    const nextName = name !== undefined ? String(name).trim() : current.name;
    const nextUsername = username !== undefined ? String(username).trim() : current.username;
    const nextPhone = phone !== undefined ? String(phone).trim() : current.phone;

    let nextOfficeId = current.section_office_id;
    if (req.user.role === 'section_office') {
      // Prevent moving a user out of the officer's own section office
      nextOfficeId = Number(req.user.section_office_id);
    } else if (current.role !== 'admin' && section_office_id !== undefined) {
      const officeRes = await resolveSectionOfficeId(current.role, section_office_id);
      if (officeRes.error) return res.status(400).json({ error: officeRes.error });
      nextOfficeId = officeRes.value;
    }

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
         SET username = ?, name = ?, phone = ?, section_office_id = ?, password_hash = ?
         WHERE id = ?`,
        [nextUsername, nextName, nextPhone, nextOfficeId, passwordHash, userId]
      );
    } else {
      await pool.query(
        `UPDATE users
         SET username = ?, name = ?, phone = ?, section_office_id = ?
         WHERE id = ?`,
        [nextUsername, nextName, nextPhone, nextOfficeId, userId]
      );
    }

    const [updatedRows] = await pool.query(`${USER_SELECT} WHERE u.id = ?`, [userId]);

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
