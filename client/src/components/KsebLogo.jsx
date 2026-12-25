/**
 * Renders the official uploaded KSEB logo (`client/public/kseb-logo.png`).
 * - surface="badge": wraps the logo in a crisp white rounded pill (for dark headers/hero).
 * - surface="plain": renders directly on light backgrounds.
 */
export default function KsebLogo({ height = 36, surface = 'badge' }) {
  const img = (
    <img
      src="/kseb-logo.png"
      alt="KSEB — കേരളത്തിന്റെ ഊർജ്ജം"
      style={{
        height: `${height}px`,
        width: 'auto',
        objectFit: 'contain',
        display: 'block',
      }}
    />
  );

  if (surface === 'plain') {
    return img;
  }

  return (
    <span className="kseb-logo-badge">
      {img}
    </span>
  );
}
