import StatusBadge from './StatusBadge';
import { formatDateTime, ROLE_LABELS } from '../utils/format';

export default function ComplaintTimeline({ history = [] }) {
  if (history.length === 0) {
    return <p className="muted" style={{ margin: 0, fontSize: '0.86rem' }}>No status updates recorded yet.</p>;
  }

  return (
    <ol className="timeline">
      {history.map((entry) => (
        <li key={entry.id} className="timeline-item">
          <span
            className={`timeline-dot ${entry.status === 'resolved' ? 'resolved' : ''}`}
            aria-hidden="true"
          />
          <div className="timeline-header">
            <StatusBadge status={entry.status} />
            <span className="timeline-time">{formatDateTime(entry.at)}</span>
            {entry.changed_by_name && (
              <span className="timeline-time">
                · {entry.changed_by_name} ({ROLE_LABELS[entry.changed_by_role] || entry.changed_by_role})
              </span>
            )}
          </div>
          {entry.remark && <p className="timeline-remark">{entry.remark}</p>}
        </li>
      ))}
    </ol>
  );
}
