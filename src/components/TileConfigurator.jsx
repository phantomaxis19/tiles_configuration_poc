import React, { useState } from 'react';

// ── Tile Size Presets (mm display → meter values) ──
const TILE_SIZES = [
  { label: '600 × 600',  w: 0.6, h: 0.6  },
  { label: '600 × 1200', w: 0.6, h: 1.2  },
  { label: '800 × 800',  w: 0.8, h: 0.8  },
  { label: '300 × 600',  w: 0.3, h: 0.6  },
];

// ── Grout Color Swatches ──
const GROUT_COLORS = [
  { label: 'Ivory',    rgb: [0.95, 0.95, 0.93] },
  { label: 'Cream',    rgb: [0.85, 0.82, 0.76] },
  { label: 'Charcoal', rgb: [0.29, 0.29, 0.29] },
  { label: 'Gold',     rgb: [0.65, 0.55, 0.35] },
];

// ── Material Texture Presets ──
const MATERIALS = [
  { key: 'white',  label: 'White',  color: '#E8E4DE' },
  { key: 'brown',  label: 'Brown',  color: '#8B7355' },
  { key: 'mosaic', label: 'Mosaic', color: '#9CA5A8' },
];

// ── Wall Target Presets ──
const WALL_TARGETS = [
  { key: 'all',       label: 'All' },
  { key: 'left',      label: 'Left' },
  { key: 'backLeft',  label: 'B-Left' },
  { key: 'backRight', label: 'B-Right' },
];

// ── Shared style constants ──
const EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';
const GOLD = '#C5A059';

function rgbToHex(r, g, b) {
  const toHex = (v) => Math.round(v * 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function arraysEqual(a, b) {
  return a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
}

export default function TileConfigurator({
  wallTileConfig,
  onWallConfigChange,
  floorTileConfig,
  onFloorConfigChange,
  isNightMode,
  onExportClick
}) {
  const [activeTab, setActiveTab] = useState('wall'); // 'wall' or 'floor'
  const [hoveredSize, setHoveredSize] = useState(null);
  const [hoveredLayout, setHoveredLayout] = useState(null);
  const [hoveredMat, setHoveredMat] = useState(null);
  const [hoveredTab, setHoveredTab] = useState(null);
  const [wallTarget, setWallTarget] = useState('all'); // 'all' | 'left' | 'backLeft' | 'backRight'
  const [hoveredTarget, setHoveredTarget] = useState(null);

  const dark = isNightMode;

  // ── Tab specific resolution ──
  const tileConfig = activeTab === 'wall' ? wallTileConfig : floorTileConfig;
  const onConfigChange = activeTab === 'wall' ? onWallConfigChange : onFloorConfigChange;

  // ── Adaptive color tokens ──
  const panelBg    = dark ? 'rgba(18, 18, 20, 0.78)' : 'rgba(253, 251, 247, 0.78)';
  const panelBorder = dark ? 'rgba(255,255,255,0.07)' : 'rgba(197,160,89,0.15)';
  const panelShadow = dark ? '0 16px 56px rgba(0,0,0,0.55)' : '0 16px 56px rgba(197,160,89,0.08)';
  const textPrimary = dark ? 'rgba(255,255,255,0.88)' : '#2C2520';
  const textMuted   = dark ? 'rgba(255,255,255,0.40)' : '#7E7368';
  const btnInactiveBg = dark ? 'rgba(255,255,255,0.04)' : 'rgba(197,160,89,0.04)';
  const btnInactiveBorder = dark ? 'rgba(255,255,255,0.08)' : 'rgba(197,160,89,0.12)';
  const dividerColor = dark ? 'rgba(255,255,255,0.06)' : 'rgba(197,160,89,0.12)';

  const update = (patch) => onConfigChange({ ...tileConfig, ...patch });

  const isActiveSize = (s) => tileConfig.tileWidth === s.w && tileConfig.tileHeight === s.h;

  const SectionLabel = ({ children }) => (
    <div style={{
      fontFamily: '"Outfit", sans-serif',
      fontSize: '9px',
      fontWeight: 600,
      letterSpacing: '0.18em',
      textTransform: 'uppercase',
      color: textMuted,
      marginBottom: '8px',
    }}>
      {children}
    </div>
  );

  return (
    <div style={{
      position: 'absolute',
      left: '24px',
      top: '50%',
      transform: 'translateY(-50%)',
      zIndex: 10,
      width: '210px',
      background: panelBg,
      backdropFilter: 'blur(28px) saturate(1.8)',
      WebkitBackdropFilter: 'blur(28px) saturate(1.8)',
      border: `1px solid ${panelBorder}`,
      borderRadius: '16px',
      padding: '20px 18px',
      display: 'flex',
      flexDirection: 'column',
      gap: '18px',
      boxShadow: panelShadow,
      transition: `all 0.5s ${EASE}`,
      userSelect: 'none',
    }}>
      {/* ── Panel Header & Title ── */}
      <div>
        <div style={{
          fontFamily: '"Outfit", sans-serif',
          fontSize: '10px',
          fontWeight: 700,
          letterSpacing: '0.22em',
          textTransform: 'uppercase',
          color: GOLD,
          marginBottom: '10px',
        }}>
          Tile Studio
        </div>
        <div style={{ height: '1px', background: dividerColor }} />
      </div>

      {/* ── Tab Selector: Wall vs Floor ── */}
      <div style={{
        display: 'flex',
        gap: '2px',
        background: dark ? 'rgba(255,255,255,0.03)' : 'rgba(197,160,89,0.04)',
        borderRadius: '100px',
        padding: '3px',
        border: `1px solid ${btnInactiveBorder}`
      }}>
        {['wall', 'floor'].map((tab) => {
          const active = activeTab === tab;
          const hovered = hoveredTab === tab;
          return (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              onMouseEnter={() => setHoveredTab(tab)}
              onMouseLeave={() => setHoveredTab(null)}
              style={{
                flex: 1,
                fontFamily: '"Outfit", sans-serif',
                fontSize: '9px',
                fontWeight: 700,
                letterSpacing: '0.15em',
                textTransform: 'uppercase',
                color: active ? (dark ? '#101011' : '#FAF8F5') : (hovered ? textPrimary : textMuted),
                background: active ? GOLD : 'transparent',
                border: 'none',
                borderRadius: '100px',
                padding: '8px 10px',
                cursor: 'pointer',
                transition: `all 0.3s ${EASE}`,
                outline: 'none',
              }}
            >
              {tab}
            </button>
          );
        })}
      </div>

      {/* ── Wall Target Sub-Selector (Only for Walls) ── */}
      {activeTab === 'wall' && (
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <SectionLabel>Wall Target</SectionLabel>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: '2px',
            background: dark ? 'rgba(255,255,255,0.03)' : 'rgba(197,160,89,0.04)',
            borderRadius: '100px',
            padding: '3px',
            border: `1px solid ${btnInactiveBorder}`
          }}>
            {WALL_TARGETS.map((t) => {
              const active = wallTarget === t.key;
              const hovered = hoveredTarget === t.key;
              return (
                <button
                  key={t.key}
                  onClick={() => setWallTarget(t.key)}
                  onMouseEnter={() => setHoveredTarget(t.key)}
                  onMouseLeave={() => setHoveredTarget(null)}
                  style={{
                    fontFamily: '"Outfit", sans-serif',
                    fontSize: '8px',
                    fontWeight: 700,
                    letterSpacing: '0.04em',
                    textTransform: 'uppercase',
                    color: active ? (dark ? '#101011' : '#FAF8F5') : (hovered ? textPrimary : textMuted),
                    background: active ? GOLD : 'transparent',
                    border: 'none',
                    borderRadius: '100px',
                    padding: '6px 2px',
                    cursor: 'pointer',
                    transition: `all 0.3s ${EASE}`,
                    outline: 'none',
                  }}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Tile Size ── */}
      <div>
        <SectionLabel>Size</SectionLabel>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
          {TILE_SIZES.map((s, i) => {
            const active = isActiveSize(s);
            const hovered = hoveredSize === i;
            return (
              <button
                key={s.label}
                onClick={() => update({ tileWidth: s.w, tileHeight: s.h })}
                onMouseEnter={() => setHoveredSize(i)}
                onMouseLeave={() => setHoveredSize(null)}
                style={{
                  fontFamily: '"Outfit", sans-serif',
                  fontSize: '10px',
                  fontWeight: active ? 600 : 500,
                  letterSpacing: '0.04em',
                  color: active ? (dark ? '#101011' : '#FAF8F5') : (hovered ? textPrimary : textMuted),
                  background: active ? GOLD : (hovered ? btnInactiveBg : 'transparent'),
                  border: active ? 'none' : `1px solid ${btnInactiveBorder}`,
                  borderRadius: '8px',
                  padding: '8px 4px',
                  cursor: 'pointer',
                  transition: `all 0.3s ${EASE}`,
                  outline: 'none',
                }}
              >
                {s.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Grout Width ── */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <SectionLabel>Grout</SectionLabel>
          <span style={{
            fontFamily: '"Outfit", sans-serif',
            fontSize: '10px',
            fontWeight: 600,
            color: GOLD,
            letterSpacing: '0.06em',
          }}>
            {Math.round(tileConfig.groutWidth * 1000)}mm
          </span>
        </div>
        <input
          type="range"
          min={1}
          max={6}
          step={0.5}
          value={tileConfig.groutWidth * 1000}
          onChange={(e) => update({ groutWidth: parseFloat(e.target.value) / 1000 })}
          style={{
            width: '100%',
            height: '4px',
            appearance: 'none',
            WebkitAppearance: 'none',
            background: `linear-gradient(to right, ${GOLD} ${((tileConfig.groutWidth * 1000 - 1) / 5) * 100}%, ${dividerColor} ${((tileConfig.groutWidth * 1000 - 1) / 5) * 100}%)`,
            borderRadius: '2px',
            outline: 'none',
            cursor: 'pointer',
            marginTop: '4px',
          }}
        />
      </div>

      {/* ── Grout Color ── */}
      <div>
        <SectionLabel>Grout Color</SectionLabel>
        <div style={{ display: 'flex', gap: '10px' }}>
          {GROUT_COLORS.map((gc) => {
            const active = arraysEqual(tileConfig.groutColor, gc.rgb);
            return (
              <button
                key={gc.label}
                title={gc.label}
                onClick={() => update({ groutColor: gc.rgb })}
                style={{
                  width: '22px',
                  height: '22px',
                  borderRadius: '50%',
                  background: rgbToHex(gc.rgb[0], gc.rgb[1], gc.rgb[2]),
                  border: active ? `2px solid ${GOLD}` : `1px solid ${btnInactiveBorder}`,
                  boxShadow: active ? `0 0 0 2px ${dark ? 'rgba(18,18,20,0.9)' : '#FAF8F5'}, 0 0 0 4px ${GOLD}` : 'none',
                  cursor: 'pointer',
                  transition: `all 0.25s ${EASE}`,
                  outline: 'none',
                  padding: 0,
                  flexShrink: 0,
                }}
              />
            );
          })}
        </div>
      </div>

      {/* ── Layout Toggle ── */}
      <div>
        <SectionLabel>Layout</SectionLabel>
        <div style={{
          display: 'flex',
          gap: '2px',
          background: dark ? 'rgba(255,255,255,0.03)' : 'rgba(197,160,89,0.04)',
          borderRadius: '100px',
          padding: '3px',
          border: `1px solid ${btnInactiveBorder}`
        }}>
          {['grid', 'brick'].map((l) => {
            const active = tileConfig.layout === l;
            const hovered = hoveredLayout === l;
            return (
              <button
                key={l}
                onClick={() => update({ layout: l })}
                onMouseEnter={() => setHoveredLayout(l)}
                onMouseLeave={() => setHoveredLayout(null)}
                style={{
                  flex: 1,
                  fontFamily: '"Outfit", sans-serif',
                  fontSize: '9px',
                  fontWeight: 600,
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  color: active ? (dark ? '#101011' : '#FAF8F5') : (hovered ? textPrimary : textMuted),
                  background: active ? GOLD : 'transparent',
                  border: 'none',
                  borderRadius: '100px',
                  padding: '7px 12px',
                  cursor: 'pointer',
                  transition: `all 0.3s ${EASE}`,
                  outline: 'none',
                }}
              >
                {l === 'grid' ? 'Stacked' : 'Brick'}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Material / Texture ── */}
      <div>
        <SectionLabel>Material</SectionLabel>
        <div style={{ display: 'flex', gap: '8px' }}>
          {MATERIALS.map((m) => {
            // Determine active status dynamically
            let active = false;
            if (activeTab === 'floor') {
              active = floorTileConfig.textureSet === m.key;
            } else {
              // activeTab === 'wall'
              if (wallTarget === 'all') {
                active = wallTileConfig.textureLeft === m.key &&
                         wallTileConfig.textureBackLeft === m.key &&
                         wallTileConfig.textureBackRight === m.key;
              } else if (wallTarget === 'left') {
                active = wallTileConfig.textureLeft === m.key;
              } else if (wallTarget === 'backLeft') {
                active = wallTileConfig.textureBackLeft === m.key;
              } else if (wallTarget === 'backRight') {
                active = wallTileConfig.textureBackRight === m.key;
              }
            }

            const hovered = hoveredMat === m.key;

            // Handle material selection dynamically
            const handleSelect = () => {
              if (activeTab === 'floor') {
                onFloorConfigChange({ ...floorTileConfig, textureSet: m.key });
              } else {
                // activeTab === 'wall'
                if (wallTarget === 'all') {
                  onWallConfigChange({
                    ...wallTileConfig,
                    textureLeft: m.key,
                    textureBackLeft: m.key,
                    textureBackRight: m.key,
                    textureSet: m.key, // fallback
                  });
                } else if (wallTarget === 'left') {
                  onWallConfigChange({
                    ...wallTileConfig,
                    textureLeft: m.key,
                    textureSet: (m.key === wallTileConfig.textureBackLeft && m.key === wallTileConfig.textureBackRight) ? m.key : wallTileConfig.textureSet,
                  });
                } else if (wallTarget === 'backLeft') {
                  onWallConfigChange({
                    ...wallTileConfig,
                    textureBackLeft: m.key,
                    textureSet: (wallTileConfig.textureLeft === m.key && m.key === wallTileConfig.textureBackRight) ? m.key : wallTileConfig.textureSet,
                  });
                } else if (wallTarget === 'backRight') {
                  onWallConfigChange({
                    ...wallTileConfig,
                    textureBackRight: m.key,
                    textureSet: (wallTileConfig.textureLeft === wallTileConfig.textureBackLeft && wallTileConfig.textureBackLeft === m.key) ? m.key : wallTileConfig.textureSet,
                  });
                }
              }
            };

            return (
              <div
                key={m.key}
                onClick={handleSelect}
                onMouseEnter={() => setHoveredMat(m.key)}
                onMouseLeave={() => setHoveredMat(null)}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '5px',
                  cursor: 'pointer',
                }}
              >
                <div style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '10px',
                  background: m.color,
                  border: active ? `2px solid ${GOLD}` : `1px solid ${btnInactiveBorder}`,
                  boxShadow: active ? `0 0 0 2px ${dark ? 'rgba(18,18,20,0.9)' : '#FAF8F5'}, 0 0 0 4px ${GOLD}` : 'none',
                  transition: `all 0.3s ${EASE}`,
                  transform: hovered ? 'scale(1.06)' : 'scale(1)',
                }} />
                <span style={{
                  fontFamily: '"Outfit", sans-serif',
                  fontSize: '8px',
                  fontWeight: 500,
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                  color: active ? GOLD : textMuted,
                  transition: `color 0.3s ${EASE}`,
                }}>
                  {m.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Divider ── */}
      <div style={{ height: '1px', background: dividerColor, margin: '4px 0' }} />

      {/* ── Export Action Button ── */}
      <div>
        <button
          onClick={onExportClick}
          style={{
            width: '100%',
            fontFamily: '"Outfit", sans-serif',
            fontSize: '10px',
            fontWeight: 700,
            letterSpacing: '0.15em',
            textTransform: 'uppercase',
            color: dark ? '#101011' : '#FAF8F5',
            background: GOLD,
            border: 'none',
            borderRadius: '8px',
            padding: '11px 10px',
            cursor: 'pointer',
            boxShadow: dark ? 'none' : '0 4px 12px rgba(197, 160, 89, 0.2)',
            transition: `all 0.3s ${EASE}`,
            outline: 'none',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px'
          }}
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>
          </svg>
          Export Design
        </button>
      </div>
    </div>
  );
}
