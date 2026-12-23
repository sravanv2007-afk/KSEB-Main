export const FAULT_TYPE_LABELS = {
  no_power: 'No Power Supply',
  voltage_fluctuation: 'Voltage Fluctuation',
  transformer_fault: 'Transformer Fault',
  line_breakdown: 'Line Breakdown',
};

export const STATUS_LABELS = {
  registered: 'Registered',
  assigned: 'Assigned',
  on_the_way: 'On the Way',
  work_in_progress: 'Work in Progress',
  resolved: 'Resolved',
};

export const ROLE_LABELS = {
  consumer: 'Consumer',
  section_office: 'Section Office',
  technician: 'Technician',
  admin: 'Admin',
};

export const STATUS_COLORS = {
  registered: '#3b82f6',
  assigned: '#6366f1',
  on_the_way: '#d97706',
  work_in_progress: '#ea580c',
  resolved: '#059669',
};

export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function toDateTimeLocalInput(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function formatHours(hours) {
  if (hours === null || hours === undefined || Number.isNaN(Number(hours))) return '—';
  const h = Number(hours);
  if (h < 1) return `${Math.round(h * 60)} min`;
  return `${h.toFixed(1)} hrs`;
}
