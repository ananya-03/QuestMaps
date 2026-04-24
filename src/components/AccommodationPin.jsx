import { createRoot } from 'react-dom/client';
import maplibregl from 'maplibre-gl';

function StayZoneVisual() {
  return (
    <div className="stay-ring relative flex h-24 w-24 items-center justify-center">
      <div className="relative flex items-center justify-center">
        <span
          className="absolute left-1/2 top-[34px] -translate-x-1/2"
          style={{
            width: 0,
            height: 0,
            borderLeft: '14px solid transparent',
            borderRight: '14px solid transparent',
            borderTop: '24px solid #18c37e',
            filter: 'drop-shadow(0 0 12px rgba(24,195,126,.28))',
          }}
        />
        <span
          className="absolute left-1/2 top-[34px] -translate-x-1/2"
          style={{
            width: 0,
            height: 0,
            borderLeft: '10px solid transparent',
            borderRight: '10px solid transparent',
            borderTop: '17px solid white',
          }}
        />
        <div className="relative z-10 flex h-14 w-14 items-center justify-center rounded-full border-[4px] border-[#18c37e] bg-white text-xl shadow-[0_0_16px_rgba(24,195,126,.24)]">
          🏨
        </div>
      </div>
      <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border-2 border-[#18c37e] bg-white px-2 py-1 text-[10px] uppercase tracking-[0.14em] text-slate-950">
        Stay Zone
      </div>
    </div>
  );
}

export default function createAccommodationMarker({ map, accommodation }) {
  const element = document.createElement('div');
  element.className = 'quest-marker-hitbox';
  element.style.cursor = 'pointer';
  element.style.pointerEvents = 'auto';
  const root = createRoot(element);
  root.render(<StayZoneVisual />);
  const popup = new maplibregl.Popup({
    closeButton: false,
    closeOnClick: false,
    offset: 56,
    maxWidth: '220px',
    className: 'map-hover-popup',
  }).setHTML(`
    <div style="padding:10px 12px; min-width:180px;">
      <div style="font-size:10px; letter-spacing:.16em; text-transform:uppercase; color:#18c37e; margin-bottom:6px;">Stay pick</div>
      <div style="font-size:15px; font-weight:700; color:#f2e8d0; margin-bottom:4px;">${escapeHtml(accommodation.label || 'Stay Zone')}</div>
      <div style="font-size:12px; color:#e7bf4f; margin-bottom:6px;">${renderStars(accommodation.rating ?? 4.4)}</div>
      <div style="font-size:11px; color:#a89f8c;">${escapeHtml(accommodation.address || 'Recommended base for your route')}</div>
    </div>
  `);

  const marker = new maplibregl.Marker({ element, anchor: 'center' })
    .setLngLat([accommodation.lng, accommodation.lat])
    .addTo(map);
  marker.getElement().addEventListener('mouseenter', () => {
    popup.setLngLat([accommodation.lng, accommodation.lat]).addTo(map);
  });
  marker.getElement().addEventListener('mouseleave', () => {
    popup.remove();
  });

  return {
    remove() {
      popup.remove();
      root.unmount();
      marker.remove();
    },
  };
}

function renderStars(rating = 4.4) {
  const full = Math.round(rating);
  return `${'★'.repeat(full)}${'☆'.repeat(5 - full)} · ${rating.toFixed(1)}`;
}

function escapeHtml(text) {
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
