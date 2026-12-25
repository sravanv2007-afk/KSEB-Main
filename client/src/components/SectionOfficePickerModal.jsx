import { useEffect, useMemo, useState } from 'react';
import { Building2, Check, ChevronRight, MapPin, Phone, Search, X } from 'lucide-react';

/**
 * Liquid Glass modal window showing Kerala Districts on the left
 * and KSEB Section Offices under the selected District on the right.
 */
export default function SectionOfficePickerModal({
  open,
  offices = [],
  selectedId = '',
  onSelect,
  onClose,
}) {
  const [search, setSearch] = useState('');
  const [activeDistrict, setActiveDistrict] = useState('');

  // Group offices by district
  const districtGroups = useMemo(() => {
    const map = new Map();
    offices.forEach((office) => {
      const dist = office.district || 'Other';
      if (!map.has(dist)) map.set(dist, []);
      map.get(dist).push(office);
    });
    return Array.from(map.entries())
      .map(([district, items]) => ({ district, items }))
      .sort((a, b) => a.district.localeCompare(b.district));
  }, [offices]);

  useEffect(() => {
    if (!open) return;
    setSearch('');
    const current = offices.find((o) => String(o.id) === String(selectedId));
    if (current?.district) {
      setActiveDistrict(current.district);
    } else if (districtGroups.length > 0) {
      setActiveDistrict(districtGroups[0].district);
    }
  }, [open, selectedId, offices, districtGroups]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const query = search.trim().toLowerCase();

  const visibleOffices = useMemo(() => {
    if (query) {
      return offices.filter(
        (o) =>
          o.name.toLowerCase().includes(query) ||
          (o.district || '').toLowerCase().includes(query) ||
          (o.areas || '').toLowerCase().includes(query) ||
          (o.code || '').toLowerCase().includes(query)
      );
    }
    const group = districtGroups.find((g) => g.district === activeDistrict);
    return group ? group.items : [];
  }, [offices, districtGroups, activeDistrict, query]);

  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="office-picker-title"
      onClick={onClose}
    >
      <div className="office-picker-modal" onClick={(e) => e.stopPropagation()}>
        <div className="card-header">
          <div>
            <h2 id="office-picker-title" className="card-title">
              <Building2 size={18} />
              Select District &amp; Section Office
            </h2>
            <span className="muted" style={{ fontSize: '0.78rem' }}>
              Choose a Kerala district to view KSEB section offices under it.
            </span>
          </div>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={onClose}
            aria-label="Close office picker"
          >
            <X size={16} />
          </button>
        </div>

        <div className="office-picker-search">
          <Search size={15} className="office-picker-search-icon" aria-hidden="true" />
          <input
            type="search"
            placeholder="Search district, section office, or area (e.g. Edappally, Pattom, Kozhikode)…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            autoFocus
          />
        </div>

        <div className="office-picker-body">
          {/* Left: Districts list */}
          <aside className="district-sidebar" aria-label="Kerala Districts">
            <div className="district-sidebar-title">Districts ({districtGroups.length})</div>
            {districtGroups.map(({ district, items }) => {
              const isSelected = !query && activeDistrict === district;
              return (
                <button
                  key={district}
                  type="button"
                  className={`district-item ${isSelected ? 'active' : ''}`}
                  onClick={() => {
                    setSearch('');
                    setActiveDistrict(district);
                  }}
                >
                  <span>{district}</span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <span className="district-count">{items.length}</span>
                    <ChevronRight size={13} />
                  </span>
                </button>
              );
            })}
          </aside>

          {/* Right: Section Offices under selected district */}
          <div className="office-list-pane">
            <div className="district-sidebar-title">
              {query
                ? `Search results (${visibleOffices.length})`
                : `${activeDistrict} — Section Offices (${visibleOffices.length})`}
            </div>

            {visibleOffices.length === 0 ? (
              <div className="empty-state">No section offices match your search.</div>
            ) : (
              <div className="office-cards-grid">
                {visibleOffices.map((office) => {
                  const isCurrent = String(office.id) === String(selectedId);
                  return (
                    <button
                      key={office.id}
                      type="button"
                      className={`office-card-btn ${isCurrent ? 'selected' : ''}`}
                      onClick={() => {
                        onSelect?.(office);
                        onClose?.();
                      }}
                    >
                      <div className="office-card-top">
                        <div>
                          <strong>{office.name}</strong>
                          <div className="office-card-district">
                            {office.district} · <span className="code-pill" style={{ fontSize: '0.68rem', padding: '1px 5px' }}>{office.code}</span>
                          </div>
                        </div>
                        {isCurrent && (
                          <span className="office-selected-badge">
                            <Check size={12} /> Selected
                          </span>
                        )}
                      </div>
                      <div className="office-card-meta">
                        <MapPin size={12} style={{ flexShrink: 0 }} />
                        <span>{office.areas}</span>
                      </div>
                      <div className="office-card-meta">
                        <Phone size={12} style={{ flexShrink: 0 }} />
                        <span>{office.phone}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
