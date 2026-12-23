const { pool } = require('../db/pool');

async function listTechnicians(_req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT
         u.id,
         u.username,
         u.name,
         u.phone,
         SUM(CASE WHEN c.status IN ('assigned', 'on_the_way', 'work_in_progress') THEN 1 ELSE 0 END) AS active_jobs,
         SUM(CASE WHEN c.status = 'resolved' THEN 1 ELSE 0 END) AS resolved_jobs
       FROM users u
       LEFT JOIN complaints c ON c.technician_id = u.id
       WHERE u.role = 'technician'
       GROUP BY u.id, u.username, u.name, u.phone
       ORDER BY active_jobs ASC, u.name ASC`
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
