const { pool } = require('../db/pool');

async function getAdminSummaryReport(_req, res, next) {
  try {
    const [[kpiRow]] = await pool.query(
      `SELECT
         COUNT(*) AS total_complaints,
         SUM(CASE WHEN status <> 'resolved' THEN 1 ELSE 0 END) AS open_complaints,
         SUM(CASE WHEN status = 'resolved' THEN 1 ELSE 0 END) AS resolved_complaints,
         AVG(
           CASE
             WHEN status = 'resolved' AND resolved_at IS NOT NULL
             THEN TIMESTAMPDIFF(MINUTE, created_at, resolved_at) / 60.0
             ELSE NULL
           END
         ) AS avg_resolution_hours
       FROM complaints`
    );

    const [areaRows] = await pool.query(
      `SELECT
         area,
         COUNT(*) AS total,
         SUM(CASE WHEN status <> 'resolved' THEN 1 ELSE 0 END) AS open_count,
         SUM(CASE WHEN status = 'resolved' THEN 1 ELSE 0 END) AS resolved_count
       FROM complaints
       GROUP BY area
       ORDER BY total DESC, area ASC`
    );

    const [faultTypeRows] = await pool.query(
      `SELECT fault_type, COUNT(*) AS total
       FROM complaints
       GROUP BY fault_type
       ORDER BY total DESC`
    );

    const [statusRows] = await pool.query(
      `SELECT status, COUNT(*) AS total
       FROM complaints
       GROUP BY status`
    );

    const [techRows] = await pool.query(
      `SELECT
         u.id,
         u.username,
         u.name,
         u.phone,
         so.name AS section_office_name,
         COUNT(c.id) AS assigned_count,
         SUM(CASE WHEN c.status IN ('assigned', 'on_the_way', 'work_in_progress') THEN 1 ELSE 0 END) AS open_count,
         SUM(CASE WHEN c.status = 'resolved' THEN 1 ELSE 0 END) AS resolved_count,
         AVG(
           CASE
             WHEN c.status = 'resolved' AND c.resolved_at IS NOT NULL
             THEN TIMESTAMPDIFF(MINUTE, c.created_at, c.resolved_at) / 60.0
             ELSE NULL
           END
         ) AS avg_turnaround_hours
       FROM users u
       LEFT JOIN section_offices so ON so.id = u.section_office_id
       LEFT JOIN complaints c ON c.technician_id = u.id
       WHERE u.role = 'technician'
       GROUP BY u.id, u.username, u.name, u.phone, so.name
       ORDER BY resolved_count DESC, assigned_count DESC, u.name ASC`
    );

    return res.json({
      summary: {
        total_complaints: Number(kpiRow.total_complaints) || 0,
        open_complaints: Number(kpiRow.open_complaints) || 0,
        resolved_complaints: Number(kpiRow.resolved_complaints) || 0,
        avg_resolution_hours:
          kpiRow.avg_resolution_hours !== null
            ? Number(Number(kpiRow.avg_resolution_hours).toFixed(2))
            : null,
      },
      area_wise_faults: areaRows.map((r) => ({
        area: r.area,
        total: Number(r.total) || 0,
        open_count: Number(r.open_count) || 0,
        resolved_count: Number(r.resolved_count) || 0,
      })),
      fault_type_breakdown: faultTypeRows.map((r) => ({
        fault_type: r.fault_type,
        total: Number(r.total) || 0,
      })),
      status_breakdown: statusRows.map((r) => ({
        status: r.status,
        total: Number(r.total) || 0,
      })),
      technician_performance: techRows.map((t) => ({
        id: t.id,
        username: t.username,
        name: t.name,
        phone: t.phone,
        section_office_name: t.section_office_name || '—',
        assigned_count: Number(t.assigned_count) || 0,
        open_count: Number(t.open_count) || 0,
        resolved_count: Number(t.resolved_count) || 0,
        avg_turnaround_hours:
          t.avg_turnaround_hours !== null
            ? Number(Number(t.avg_turnaround_hours).toFixed(2))
            : null,
      })),
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getAdminSummaryReport,
};
