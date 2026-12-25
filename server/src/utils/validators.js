const FAULT_TYPES = new Set([
  'no_power',
  'voltage_fluctuation',
  'transformer_fault',
  'line_breakdown',
]);

const COMPLAINT_STATUSES = new Set([
  'registered',
  'assigned',
  'on_the_way',
  'work_in_progress',
  'resolved',
]);

const TECHNICIAN_ALLOWED_STATUSES = new Set([
  'on_the_way',
  'work_in_progress',
  'resolved',
]);

function isNonEmptyString(val) {
  return typeof val === 'string' && val.trim().length > 0;
}

function parseOptionalCoord(val, min, max, label) {
  if (val === undefined || val === null || val === '') {
    return { value: null };
  }
  const num = Number(val);
  if (!Number.isFinite(num) || num < min || num > max) {
    return { error: `${label} must be a valid number between ${min} and ${max}.` };
  }
  return { value: Number(num.toFixed(7)) };
}

function parseOptionalEta(val) {
  if (val === undefined || val === null || val === '') {
    return { value: null };
  }
  const date = new Date(val);
  if (Number.isNaN(date.getTime())) {
    return { error: 'ETA must be a valid date/time.' };
  }
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  if (date < todayStart) {
    return { error: 'ETA must be today or a future date.' };
  }
  // Format as MySQL DATETIME 'YYYY-MM-DD HH:MM:SS' in UTC
  const mysqlDateTime = date.toISOString().slice(0, 19).replace('T', ' ');
  return { value: mysqlDateTime, iso: date.toISOString() };
}

function isValidPhone(phone) {
  return typeof phone === 'string' && /^[+\d][\d\s-]{6,18}$/.test(phone.trim());
}

module.exports = {
  FAULT_TYPES,
  COMPLAINT_STATUSES,
  TECHNICIAN_ALLOWED_STATUSES,
  isNonEmptyString,
  parseOptionalCoord,
  parseOptionalEta,
  isValidPhone,
};
