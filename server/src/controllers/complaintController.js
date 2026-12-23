const { pool } = require('../db/pool');
const { generateComplaintCode } = require('../services/codeGenerator');
const { notifyUser, notifyRole } = require('../services/notificationService');
const {
  FAULT_TYPES,
  COMPLAINT_STATUSES,
  TECHNICIAN_ALLOWED_STATUSES,
  isNonEmptyString,
  parseOptionalCoord,
  parseOptionalEta,
} = require('../utils/validators');

const COMPLAINT_SELECT = `
  SELECT
    c.id,
    c.code,
    c.consumer_id,
    u_con.name AS consumer_name,
    u_con.username AS consumer_number,
    u_con.phone AS consumer_phone,
    c.technician_id,
    u_tech.name AS technician_name,
    u_tech.username AS technician_username,
    u_tech.phone AS technician_phone,
    c.fault_type,
    c.description,
    c.photo_path,
    c.lat,
    c.lng,
    c.area,
    c.status,
    c.eta,
    c.created_at,
    c.resolved_at
  FROM complaints c
  JOIN users u_con ON u_con.id = c.consumer_id
  LEFT JOIN users u_tech ON u_tech.id = c.technician_id
`;

function canAccessComplaint(user, complaint) {
  if (user.role === 'section_office' || user.role === 'admin') return true;
  if (user.role === 'consumer') return complaint.consumer_id === user.id;
  if (user.role === 'technician') return complaint.technician_id === user.id;
  return false;
}

async function createComplaint(req, res, next) {
  const connection = await pool.getConnection();
  try {
    const { fault_type, description, area, lat, lng } = req.body || {};

    if (!FAULT_TYPES.has(fault_type)) {
      return res.status(400).json({
        error: 'Invalid fault_type. Allowed: no_power, voltage_fluctuation, transformer_fault, line_breakdown.',
      });
    }
    if (!isNonEmptyString(area) || area.trim().length > 120) {
      return res.status(400).json({ error: 'Area / locality is required (max 120 characters).' });
    }
    if (!isNonEmptyString(description) || description.trim().length < 5) {
      return res.status(400).json({ error: 'Please provide a brief fault description (at least 5 characters).' });
    }

    const parsedLat = parseOptionalCoord(lat, -90, 90, 'Latitude');
    if (parsedLat.error) return res.status(400).json({ error: parsedLat.error });

    const parsedLng = parseOptionalCoord(lng, -180, 180, 'Longitude');
    if (parsedLng.error) return res.status(400).json({ error: parsedLng.error });

    const photoPath = req.file ? `/uploads/${req.file.filename}` : null;

    await connection.beginTransaction();

    const code = await generateComplaintCode(connection);
    const [result] = await connection.query(
      `INSERT INTO complaints
        (code, consumer_id, fault_type, description, photo_path, lat, lng, area, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'registered')`,
      [
        code,
        req.user.id,
        fault_type,
        description.trim(),
        photoPath,
        parsedLat.value,
        parsedLng.value,
        area.trim(),
      ]
    );

    const complaintId = result.insertId;

    await connection.query(
      `INSERT INTO status_history (complaint_id, status, remark, changed_by)
       VALUES (?, 'registered', ?, ?)`,
      [complaintId, `Complaint registered by consumer (${area.trim()}).`, req.user.id]
    );

    const [[consumerRow]] = await connection.query(
      'SELECT phone FROM users WHERE id = ?',
      [req.user.id]
    );

    await notifyUser({
      userId: req.user.id,
      phone: consumerRow?.phone,
      complaintId,
      message: `Your KSEB complaint ${code} (${area.trim()}) has been registered. We will assign a technician shortly.`,
      channels: ['in_app', 'fcm', 'sms'],
      connection,
    });

    await notifyRole({
      role: 'section_office',
      complaintId,
      message: `New complaint ${code} reported in ${area.trim()} (${fault_type.replace(/_/g, ' ')}).`,
      channels: ['in_app'],
      connection,
    });

    await connection.commit();

    const [rows] = await pool.query(`${COMPLAINT_SELECT} WHERE c.id = ?`, [complaintId]);
    return res.status(201).json({
      message: 'Complaint registered successfully.',
      complaint: rows[0],
    });
  } catch (err) {
    await connection.rollback();
    return next(err);
  } finally {
    connection.release();
  }
}

async function listComplaints(req, res, next) {
  try {
    const conditions = [];
    const params = [];

    // Strict role scoping
    if (req.user.role === 'consumer') {
      conditions.push('c.consumer_id = ?');
      params.push(req.user.id);
    } else if (req.user.role === 'technician') {
      conditions.push('c.technician_id = ?');
      params.push(req.user.id);
    }

    const { status, area, fault_type, search } = req.query;
    if (status && COMPLAINT_STATUSES.has(status)) {
      conditions.push('c.status = ?');
      params.push(status);
    }
    if (fault_type && FAULT_TYPES.has(fault_type)) {
      conditions.push('c.fault_type = ?');
      params.push(fault_type);
    }
    if (isNonEmptyString(area)) {
      conditions.push('c.area LIKE ?');
      params.push(`%${area.trim()}%`);
    }
    if (isNonEmptyString(search)) {
      const like = `%${search.trim()}%`;
      conditions.push('(c.code LIKE ? OR c.area LIKE ? OR c.description LIKE ? OR u_con.name LIKE ?)');
      params.push(like, like, like, like);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await pool.query(
      `${COMPLAINT_SELECT} ${whereClause} ORDER BY c.created_at DESC, c.id DESC`,
      params
    );

    return res.json({ complaints: rows });
  } catch (err) {
    return next(err);
  }
}

async function getComplaintById(req, res, next) {
  try {
    const complaintId = Number(req.params.id);
    if (!Number.isInteger(complaintId) || complaintId <= 0) {
      return res.status(400).json({ error: 'Invalid complaint ID.' });
    }

    const [rows] = await pool.query(`${COMPLAINT_SELECT} WHERE c.id = ? LIMIT 1`, [complaintId]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Complaint not found.' });
    }

    const complaint = rows[0];
    if (!canAccessComplaint(req.user, complaint)) {
      return res.status(403).json({ error: 'Forbidden: you do not have access to this complaint.' });
    }

    const [history] = await pool.query(
      `SELECT
         sh.id,
         sh.complaint_id,
         sh.status,
         sh.remark,
         sh.changed_by,
         u.name AS changed_by_name,
         u.role AS changed_by_role,
         sh.at
       FROM status_history sh
       JOIN users u ON u.id = sh.changed_by
       WHERE sh.complaint_id = ?
       ORDER BY sh.at ASC, sh.id ASC`,
      [complaintId]
    );

    const [notifications] = await pool.query(
      `SELECT id, user_id, complaint_id, channel, message, at
       FROM notifications
       WHERE complaint_id = ? AND user_id = ?
       ORDER BY at DESC, id DESC`,
      [complaintId, req.user.id]
    );

    return res.json({
      complaint,
      status_history: history,
      notifications,
    });
  } catch (err) {
    return next(err);
  }
}

async function assignTechnician(req, res, next) {
  const connection = await pool.getConnection();
  try {
    const complaintId = Number(req.params.id);
    if (!Number.isInteger(complaintId) || complaintId <= 0) {
      return res.status(400).json({ error: 'Invalid complaint ID.' });
    }

    const { technician_id, eta, remark } = req.body || {};
    const techId = Number(technician_id);
    if (!Number.isInteger(techId) || techId <= 0) {
      return res.status(400).json({ error: 'A valid technician_id is required.' });
    }

    const parsedEta = parseOptionalEta(eta);
    if (parsedEta.error) {
      return res.status(400).json({ error: parsedEta.error });
    }

    await connection.beginTransaction();

    const [complaintRows] = await connection.query(
      `SELECT c.*, u.phone AS consumer_phone
       FROM complaints c
       JOIN users u ON u.id = c.consumer_id
       WHERE c.id = ?
       FOR UPDATE`,
      [complaintId]
    );
    if (complaintRows.length === 0) {
      await connection.rollback();
      return res.status(404).json({ error: 'Complaint not found.' });
    }
    const complaint = complaintRows[0];
    if (complaint.status === 'resolved') {
      await connection.rollback();
      return res.status(400).json({ error: 'Cannot reassign a resolved complaint.' });
    }

    const [techRows] = await connection.query(
      `SELECT id, name, phone FROM users WHERE id = ? AND role = 'technician' LIMIT 1`,
      [techId]
    );
    if (techRows.length === 0) {
      await connection.rollback();
      return res.status(404).json({ error: 'Selected technician was not found.' });
    }
    const technician = techRows[0];

    const isSameTechnician = complaint.technician_id === techId;
    const nextStatus =
      complaint.status === 'registered' || !isSameTechnician ? 'assigned' : complaint.status;

    await connection.query(
      `UPDATE complaints
       SET technician_id = ?, status = ?, eta = ?
       WHERE id = ?`,
      [techId, nextStatus, parsedEta.value, complaintId]
    );

    const etaLabel = parsedEta.iso
      ? new Date(parsedEta.iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
      : 'Not specified';

    const historyRemark = isNonEmptyString(remark)
      ? remark.trim()
      : isSameTechnician
        ? `ETA updated to ${etaLabel} for technician ${technician.name}.`
        : `Assigned to technician ${technician.name} (${technician.phone}). ETA: ${etaLabel}.`;

    await connection.query(
      `INSERT INTO status_history (complaint_id, status, remark, changed_by)
       VALUES (?, ?, ?, ?)`,
      [complaintId, nextStatus, historyRemark, req.user.id]
    );

    await notifyUser({
      userId: complaint.consumer_id,
      phone: complaint.consumer_phone,
      complaintId,
      message: `Update on ${complaint.code}: Technician ${technician.name} (${technician.phone}) is assigned. ETA: ${etaLabel}.`,
      channels: ['in_app', 'fcm', 'sms'],
      connection,
    });

    await notifyUser({
      userId: technician.id,
      phone: technician.phone,
      complaintId,
      message: `Job assigned: ${complaint.code} at ${complaint.area}. Fault: ${complaint.fault_type.replace(/_/g, ' ')}. ETA: ${etaLabel}.`,
      channels: ['in_app', 'fcm', 'sms'],
      connection,
    });

    await connection.commit();

    const [updated] = await pool.query(`${COMPLAINT_SELECT} WHERE c.id = ?`, [complaintId]);
    return res.json({
      message: 'Technician and ETA updated successfully.',
      complaint: updated[0],
    });
  } catch (err) {
    await connection.rollback();
    return next(err);
  } finally {
    connection.release();
  }
}

async function acceptJob(req, res, next) {
  const connection = await pool.getConnection();
  try {
    const complaintId = Number(req.params.id);
    if (!Number.isInteger(complaintId) || complaintId <= 0) {
      return res.status(400).json({ error: 'Invalid complaint ID.' });
    }

    await connection.beginTransaction();

    const [rows] = await connection.query(
      `SELECT c.*, u.phone AS consumer_phone
       FROM complaints c
       JOIN users u ON u.id = c.consumer_id
       WHERE c.id = ?
       FOR UPDATE`,
      [complaintId]
    );
    if (rows.length === 0) {
      await connection.rollback();
      return res.status(404).json({ error: 'Complaint not found.' });
    }
    const complaint = rows[0];
    if (complaint.technician_id !== req.user.id) {
      await connection.rollback();
      return res.status(403).json({ error: 'Forbidden: this complaint is not assigned to you.' });
    }
    if (complaint.status === 'resolved') {
      await connection.rollback();
      return res.status(400).json({ error: 'This complaint is already resolved.' });
    }

    const remark = isNonEmptyString(req.body?.remark)
      ? req.body.remark.trim()
      : `Job accepted by technician ${req.user.name}.`;

    await connection.query(
      `INSERT INTO status_history (complaint_id, status, remark, changed_by)
       VALUES (?, ?, ?, ?)`,
      [complaintId, complaint.status, remark, req.user.id]
    );

    await notifyUser({
      userId: complaint.consumer_id,
      phone: complaint.consumer_phone,
      complaintId,
      message: `Technician ${req.user.name} accepted your complaint ${complaint.code} and is preparing to respond.`,
      channels: ['in_app', 'fcm', 'sms'],
      connection,
    });

    await notifyRole({
      role: 'section_office',
      complaintId,
      message: `${req.user.name} accepted complaint ${complaint.code} (${complaint.area}).`,
      channels: ['in_app'],
      connection,
    });

    await connection.commit();

    const [updated] = await pool.query(`${COMPLAINT_SELECT} WHERE c.id = ?`, [complaintId]);
    return res.json({
      message: 'Job accepted.',
      complaint: updated[0],
    });
  } catch (err) {
    await connection.rollback();
    return next(err);
  } finally {
    connection.release();
  }
}

async function updateStatus(req, res, next) {
  const connection = await pool.getConnection();
  try {
    const complaintId = Number(req.params.id);
    if (!Number.isInteger(complaintId) || complaintId <= 0) {
      return res.status(400).json({ error: 'Invalid complaint ID.' });
    }

    const { status, remark } = req.body || {};
    if (!TECHNICIAN_ALLOWED_STATUSES.has(status)) {
      return res.status(400).json({
        error: 'Invalid status. Technicians may set: on_the_way, work_in_progress, or resolved.',
      });
    }
    if (status === 'resolved' && !isNonEmptyString(remark)) {
      return res.status(400).json({
        error: 'A resolution remark is required when marking a complaint as resolved.',
      });
    }

    await connection.beginTransaction();

    const [rows] = await connection.query(
      `SELECT c.*, u.phone AS consumer_phone
       FROM complaints c
       JOIN users u ON u.id = c.consumer_id
       WHERE c.id = ?
       FOR UPDATE`,
      [complaintId]
    );
    if (rows.length === 0) {
      await connection.rollback();
      return res.status(404).json({ error: 'Complaint not found.' });
    }

    const complaint = rows[0];
    if (complaint.technician_id !== req.user.id) {
      await connection.rollback();
      return res.status(403).json({ error: 'Forbidden: this complaint is not assigned to you.' });
    }
    if (complaint.status === 'resolved') {
      await connection.rollback();
      return res.status(400).json({ error: 'Resolved complaints cannot be modified.' });
    }

    if (status === 'resolved') {
      await connection.query(
        `UPDATE complaints SET status = 'resolved', resolved_at = CURRENT_TIMESTAMP WHERE id = ?`,
        [complaintId]
      );
    } else {
      await connection.query(`UPDATE complaints SET status = ? WHERE id = ?`, [status, complaintId]);
    }

    const defaultRemarks = {
      on_the_way: `Technician ${req.user.name} is on the way to the fault site.`,
      work_in_progress: `Repair work is in progress at ${complaint.area}.`,
    };
    const finalRemark = isNonEmptyString(remark) ? remark.trim() : defaultRemarks[status];

    await connection.query(
      `INSERT INTO status_history (complaint_id, status, remark, changed_by)
       VALUES (?, ?, ?, ?)`,
      [complaintId, status, finalRemark, req.user.id]
    );

    const statusLabel = status.replace(/_/g, ' ');
    await notifyUser({
      userId: complaint.consumer_id,
      phone: complaint.consumer_phone,
      complaintId,
      message:
        status === 'resolved'
          ? `Your KSEB complaint ${complaint.code} has been resolved. Remark: ${finalRemark}`
          : `Status update for ${complaint.code}: now "${statusLabel}". ${finalRemark}`,
      channels: ['in_app', 'fcm', 'sms'],
      connection,
    });

    await notifyRole({
      role: 'section_office',
      complaintId,
      message: `${complaint.code} updated to "${statusLabel}" by ${req.user.name}.`,
      channels: ['in_app'],
      connection,
    });

    await connection.commit();

    const [updated] = await pool.query(`${COMPLAINT_SELECT} WHERE c.id = ?`, [complaintId]);
    return res.json({
      message: `Complaint status updated to ${statusLabel}.`,
      complaint: updated[0],
    });
  } catch (err) {
    await connection.rollback();
    return next(err);
  } finally {
    connection.release();
  }
}

module.exports = {
  createComplaint,
  listComplaints,
  getComplaintById,
  assignTechnician,
  acceptJob,
  updateStatus,
};
