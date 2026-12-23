const { pool } = require('../db/pool');

async function listNotifications(req, res, next) {
  try {
    const rawLimit = Number(req.query.limit);
    const limit = Number.isInteger(rawLimit) && rawLimit > 0 && rawLimit <= 100 ? rawLimit : 30;

    const [rows] = await pool.query(
      `SELECT
         n.id,
         n.user_id,
         n.complaint_id,
         c.code AS complaint_code,
         n.channel,
         n.message,
         n.at
       FROM notifications n
       LEFT JOIN complaints c ON c.id = n.complaint_id
       WHERE n.user_id = ?
       ORDER BY n.at DESC, n.id DESC
       LIMIT ?`,
      [req.user.id, limit]
    );

    return res.json({ notifications: rows });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listNotifications,
};
