const { pool } = require('../db/pool');

async function listTechnicians(req, res, next) {
  try {
    const params = [];
    let officeFilter = '';

    // Strict jurisdiction: Section Office ONLY sees workers inside its own limit
    if (req.user.role === 'section_office') {
      if (!req.user.section_office_id) {
        return res.json({ technicians: [] });
      }
      officeFilter = 'AND u.section_office_id = ?';
      params.push(req.user.section_office_id);
    } else if (req.user.role === 'admin' && req.query.section_office_id) {
      const officeId = Number(req.query.section_office_id);
      if (Number.isInteger(officeId) && officeId > 0) {
        officeFilter = 'AND u.section_office_id = ?';
        params.push(officeId);
      }
    }

    const [rows] = await pool.query(
      `SELECT
         u.id,
         u.username,
         u.name,
         u.phone,
         u.section_office_id,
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

    const technicians = rows.map((row) => ({
      ...row,
      active_jobs: Number(row.active_jobs) || 0,
      resolved_jobs: Number(row.resolved_jobs) || 0,
    }));

    return res.json({ technicians });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listTechnicians,
};
