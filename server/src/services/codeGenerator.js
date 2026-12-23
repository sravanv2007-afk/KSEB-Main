/**
 * Generates the next unique complaint code in format: KSEB-YYYY-NNNN
 * Must be called inside a DB transaction using FOR UPDATE lock on the latest row.
 */
async function generateComplaintCode(connection, year = new Date().getFullYear()) {
  const prefix = `KSEB-${year}-`;
  const [rows] = await connection.query(
    `SELECT code
     FROM complaints
     WHERE code LIKE ?
     ORDER BY code DESC
     LIMIT 1
     FOR UPDATE`,
    [`${prefix}%`]
  );

  let nextSeq = 1;
  if (rows.length > 0 && typeof rows[0].code === 'string') {
    const suffix = rows[0].code.slice(prefix.length);
    const parsed = Number.parseInt(suffix, 10);
    if (Number.isFinite(parsed) && parsed > 0) {
      nextSeq = parsed + 1;
    }
  }

  return `${prefix}${String(nextSeq).padStart(4, '0')}`;
}

module.exports = {
  generateComplaintCode,
};
