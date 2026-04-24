import { createRoot } from 'react-dom/client';
import maplibregl from 'maplibre-gl';
import { CATEGORY_EMOJI } from '../utils/constants';

const HEAT_COLORS = ['#ffd166', '#ff9d4d', '#f67321', '#f1457d'];

function QuestPinVisual({ color, size, collected, onClick, icon, heatIndex }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative flex items-center justify-center transition duration-150 hover:-translate-y-1 ${
        collected ? 'scale-90 opacity-60' : ''
      }`}
      style={{
        width: size,
        height: size + 12,
        imageRendering: 'pixelated',
      }}
    >
      <span
        className="absolute left-1/2 top-[2px] -translate-x-1/2"
        style={{
          width: 0,
          height: 0,
          borderLeft: `${Math.max(8, Math.floor(size / 4))}px solid transparent`,
          borderRight: `${Math.max(8, Math.floor(size / 4))}px solid transparent`,
          borderTop: `${Math.max(12, Math.floor(size / 2.6))}px solid #18c37e`,
          filter: `drop-shadow(0 0 10px ${color}40)`,
        }}
      />
      <span
        className="absolute left-1/2 top-0 -translate-x-1/2"
        style={{
          width: 0,
          height: 0,
          borderLeft: `${Math.max(6, Math.floor(size / 5))}px solid transparent`,
          borderRight: `${Math.max(6, Math.floor(size / 5))}px solid transparent`,
          borderTop: `${Math.max(9, Math.floor(size / 3.2))}px solid white`,
        }}
      />
      <span
        className="absolute left-1/2 top-0 -translate-x-1/2 rounded-full"
        style={{
          width: size,
          height: size,
          background: 'white',
          border: '4px solid #18c37e',
          boxShadow: `0 0 18px ${color}35`,
        }}
      />
      {!collected && (
        <span
          className="absolute left-1/2 top-0 -translate-x-1/2"
          style={{ width: size, height: size }}
        >
          <span
            className="quest-pulse block h-full w-full rounded-full"
            style={{ backgroundColor: `${color}28` }}
          />
        </span>
      )}
      <span className="relative z-10 -translate-y-1 text-lg leading-none" style={{ imageRendering: 'pixelated' }}>
        {collected ? '✓' : icon}
      </span>
      {!collected && heatIndex >= 2 ? (
        <span className="absolute -right-2 top-0 rounded-full border-2 border-[#18c37e] bg-white px-1 text-[10px] leading-4 text-slate-950 shadow-sm">
          {heatIndex === 3 ? '🔥' : '⭐'}
        </span>
      ) : null}
    </button>
  );
}

export default function createQuestMarker({ map, poi, collected, onCollect }) {
  const element = document.createElement('div');
  element.className = 'quest-marker-hitbox';
  element.style.cursor = 'pointer';
  element.style.pointerEvents = 'auto';

  const marker = new maplibregl.Marker({
    element,
    anchor: 'bottom',
  });

  const root = createRoot(marker.getElement());
  const heatIndex = Math.min(3, Math.floor((poi.popularityScore ?? 0.5) * 4));
  const color = HEAT_COLORS[heatIndex];
  const size = 30 + heatIndex * 7;
  const icon = CATEGORY_EMOJI[poi.category] ?? '⭐';
  const popup = new maplibregl.Popup({
    closeButton: false,
    closeOnClick: false,
    offset: 56,
    maxWidth: '220px',
    className: 'map-hover-popup',
  }).setHTML(`
    <div style="padding:10px 12px; min-width:180px;">
      <div style="font-size:10px; letter-spacing:.16em; text-transform:uppercase; color:#18c37e; margin-bottom:6px;">${poi.category}</div>
      <div style="font-size:15px; font-weight:700; color:#f2e8d0; margin-bottom:4px;">${escapeHtml(poi.name)}</div>
      <div style="font-size:12px; color:#e7bf4f; margin-bottom:6px;">${renderStars(poi.popularityScore)}</div>
      <div style="font-size:11px; color:#a89f8c;">${escapeHtml(poi.address || 'Quest hotspot')}</div>
    </div>
  `);
  let currentOnCollect = onCollect;

  const handleClick = () => {
    popup.remove();
    currentOnCollect?.();
  };

  function render(collectedState) {
    root.render(
      <QuestPinVisual
        color={color}
        size={size}
        collected={collectedState}
        onClick={handleClick}
        icon={icon}
        heatIndex={heatIndex}
      />
    );
  }

  render(collected);
  marker.setLngLat([poi.lng, poi.lat]).addTo(map);

  const markerElement = marker.getElement();
  const showPopup = () => {
    popup.setLngLat([poi.lng, poi.lat]).addTo(map);
  };
  const hidePopup = () => {
    popup.remove();
  };

  markerElement.addEventListener('mouseenter', showPopup);
  markerElement.addEventListener('mouseleave', hidePopup);
  markerElement.addEventListener('click', hidePopup);
  map.on('movestart', hidePopup);

  return {
    marker,
    update(nextCollected, nextOnCollect = currentOnCollect) {
      currentOnCollect = nextOnCollect;
      render(nextCollected);
    },
    remove() {
      popup.remove();
      map.off('movestart', hidePopup);
      root.unmount();
      marker.remove();
    },
  };
}

function renderStars(score = 0.5) {
  const rating = Math.max(3.5, Math.min(5, 3.5 + score * 1.5));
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
