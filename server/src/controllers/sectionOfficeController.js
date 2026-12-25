const { pool } = require('../db/pool');

async function listSectionOffices(req, res, next) {
  try {
    const params = [];
    let where = '';
    if (req.query.district && typeof req.query.district === 'string') {
      where = 'WHERE district = ?';
      params.push(req.query.district.trim());
    }
    const [rows] = await pool.query(
      `SELECT id, district, code, name, areas, phone, created_at
       FROM section_offices
       ${where}
       ORDER BY district ASC, name ASC`,
      params
    );
    return res.json({ section_offices: rows });
  } catch (err) {
    return next(err);
  }
}

/**
 * Returns consumers and technicians belonging ONLY to the requesting section office's limit.
 * Admin can optionally pass ?section_office_id= to inspect any office (or omit for all).
 */
async function listJurisdictionMembers(req, res, next) {
  try {
    let targetOfficeId = null;

    if (req.user.role === 'section_office') {
      if (!req.user.section_office_id) {
        return res.status(403).json({
          error: 'Your account is not assigned to a section office.',
        });
      }
      targetOfficeId = req.user.section_office_id;
    } else if (req.user.role === 'admin' && req.query.section_office_id) {
      const parsed = Number(req.query.section_office_id);
      if (Number.isInteger(parsed) && parsed > 0) {
        targetOfficeId = parsed;
      }
    }

    const params = [];
    const officeFilter = targetOfficeId ? 'AND u.section_office_id = ?' : '';
    if (targetOfficeId) params.push(targetOfficeId);

    const [consumers] = await pool.query(
      `SELECT
         u.id, u.username, u.name, u.phone, u.section_office_id,
         so.name AS section_office_name,
         COUNT(c.id) AS total_complaints,
         SUM(CASE WHEN c.status <> 'resolved' THEN 1 ELSE 0 END) AS open_complaints
       FROM users u
       LEFT JOIN section_offices so ON so.id = u.section_office_id
       LEFT JOIN complaints c ON c.consumer_id = u.id AND c.section_office_id = u.section_office_id
       WHERE u.role = 'consumer' ${officeFilter}
       GROUP BY u.id, u.username, u.name, u.phone, u.section_office_id, so.name
       ORDER BY u.name ASC`,
      params
    );

    const [technicians] = await pool.query(
      `SELECT
         u.id, u.username, u.name, u.phone, u.section_office_id,
         so.name AS section_office_name,
         SUM(CASE WHEN c.status IN ('assigned', 'on_the_way', 'work_in_progress') THEN 1 ELSE 0 END) AS active_jobs,
         SUM(CASE WHEN c.status = 'resolved' THEN 1 ELSE 0 END) AS resolved_jobs
       FROM users u
       LEFT JOIN section_offices so ON so.id = u.section_office_id
       LEFT JOIN complaints c ON c.technician_id = u.id
       WHERE u.role = 'technician' ${officeFilter}
       GROUP BY u.id, u.username, u.name, u.phone, u.section_office_id, so.name
       ORDER BY active_jobs ASC, u.name ASC`,
      params
    );

    return res.json({
      consumers: consumers.map((c) => ({
        ...c,
        total_complaints: Number(c.total_complaints) || 0,
        open_complaints: Number(c.open_complaints) || 0,
      })),
      technicians: technicians.map((t) => ({
        ...t,
        active_jobs: Number(t.active_jobs) || 0,
        resolved_jobs: Number(t.resolved_jobs) || 0,
      })),
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listSectionOffices,
  listJurisdictionMembers,
};
