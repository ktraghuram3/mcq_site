import { useMemo, useState } from 'react';
import { Download, ImageOff, Maximize2, X, ZoomIn, ZoomOut } from 'lucide-react';
import type { McqDiagramId, McqMedia } from '../types/portal';

function sanitizeInlineSvg(rawSvg: string): string {
  return String(rawSvg || '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/\son[a-z]+\s*=\s*"[^"]*"/gi, '')
    .replace(/\son[a-z]+\s*=\s*'[^']*'/gi, '')
    .replace(/\son[a-z]+\s*=\s*[^\s>]+/gi, '')
    .replace(/javascript:/gi, '');
}

function downloadSvgBlob(svgMarkup: string, fileStem: string): void {
  const safeName = fileStem.replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 64) || 'classturn_diagram';
  const payload = svgMarkup.trim().startsWith('<?xml')
    ? svgMarkup
    : `<?xml version="1.0" encoding="UTF-8"?>\n${svgMarkup}`;
  const blob = new Blob([payload], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeName}.svg`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

interface McqVisualMediaProps {
  media: McqMedia;
  compact?: boolean;
}

function ScientificDiagramSvg({ diagramId, compact }: { diagramId: McqDiagramId; compact?: boolean }) {
  const cls = compact ? 'w-full h-28' : 'w-full max-h-60';

  switch (diagramId) {
    /* ===== Velocity-Time Graphs (Options A-D) ===== */
    case 'vt-uniform-accel':
      return (
        <svg viewBox="0 0 220 130" className={cls} role="img" aria-label="Uniform positive acceleration v-t graph">
          <rect width="220" height="130" fill="#FFFFFF" rx="8" />
          <line x1="36" y1="108" x2="200" y2="108" stroke="#1C1E21" strokeWidth="2" />
          <line x1="36" y1="108" x2="36" y2="18" stroke="#1C1E21" strokeWidth="2" />
          <line x1="36" y1="108" x2="182" y2="26" stroke="#167C73" strokeWidth="3.5" />
          <circle cx="36" cy="108" r="3.5" fill="#167C73" />
          <text x="16" y="24" fontSize="12" fontWeight="700" fill="#1C1E21">v</text>
          <text x="192" y="124" fontSize="12" fontWeight="700" fill="#1C1E21">t</text>
          <text x="20" y="120" fontSize="11" fill="#5A6570">0</text>
          <text x="108" y="48" fontSize="11" fontWeight="600" fill="#167C73">a &gt; 0</text>
        </svg>
      );

    case 'vt-constant-vel':
      return (
        <svg viewBox="0 0 220 130" className={cls} role="img" aria-label="Constant velocity v-t graph">
          <rect width="220" height="130" fill="#FFFFFF" rx="8" />
          <line x1="36" y1="108" x2="200" y2="108" stroke="#1C1E21" strokeWidth="2" />
          <line x1="36" y1="108" x2="36" y2="18" stroke="#1C1E21" strokeWidth="2" />
          <line x1="36" y1="54" x2="186" y2="54" stroke="#167C73" strokeWidth="3.5" />
          <text x="16" y="24" fontSize="12" fontWeight="700" fill="#1C1E21">v</text>
          <text x="192" y="124" fontSize="12" fontWeight="700" fill="#1C1E21">t</text>
          <text x="20" y="120" fontSize="11" fill="#5A6570">0</text>
          <text x="92" y="44" fontSize="11" fontWeight="600" fill="#167C73">v = const</text>
        </svg>
      );

    case 'vt-retardation':
      return (
        <svg viewBox="0 0 220 130" className={cls} role="img" aria-label="Uniform retardation v-t graph">
          <rect width="220" height="130" fill="#FFFFFF" rx="8" />
          <line x1="36" y1="108" x2="200" y2="108" stroke="#1C1E21" strokeWidth="2" />
          <line x1="36" y1="108" x2="36" y2="18" stroke="#1C1E21" strokeWidth="2" />
          <line x1="36" y1="28" x2="178" y2="108" stroke="#167C73" strokeWidth="3.5" />
          <text x="16" y="24" fontSize="12" fontWeight="700" fill="#1C1E21">v</text>
          <text x="192" y="124" fontSize="12" fontWeight="700" fill="#1C1E21">t</text>
          <text x="20" y="120" fontSize="11" fill="#5A6570">0</text>
          <text x="108" y="60" fontSize="11" fontWeight="600" fill="#167C73">a &lt; 0</text>
        </svg>
      );

    case 'vt-at-rest':
      return (
        <svg viewBox="0 0 220 130" className={cls} role="img" aria-label="Particle at rest v-t graph">
          <rect width="220" height="130" fill="#FFFFFF" rx="8" />
          <line x1="36" y1="108" x2="200" y2="108" stroke="#1C1E21" strokeWidth="2" />
          <line x1="36" y1="108" x2="36" y2="18" stroke="#1C1E21" strokeWidth="2" />
          <line x1="36" y1="106" x2="186" y2="106" stroke="#167C73" strokeWidth="4" />
          <text x="16" y="24" fontSize="12" fontWeight="700" fill="#1C1E21">v</text>
          <text x="192" y="124" fontSize="12" fontWeight="700" fill="#1C1E21">t</text>
          <text x="20" y="120" fontSize="11" fill="#5A6570">0</text>
          <text x="96" y="94" fontSize="11" fontWeight="600" fill="#167C73">v = 0</text>
        </svg>
      );

    /* ===== IEEE Digital Logic Gates (Options A-D) ===== */
    case 'gate-and':
      return (
        <svg viewBox="0 0 220 110" className={cls} role="img" aria-label="AND logic gate symbol">
          <rect width="220" height="110" fill="#FFFFFF" rx="8" />
          <line x1="28" y1="38" x2="72" y2="38" stroke="#1C1E21" strokeWidth="2.5" />
          <line x1="28" y1="72" x2="72" y2="72" stroke="#1C1E21" strokeWidth="2.5" />
          <path d="M72 24 L112 24 A31 31 0 0 1 112 86 L72 86 Z" fill="#EEF7F6" stroke="#167C73" strokeWidth="2.5" />
          <line x1="143" y1="55" x2="192" y2="55" stroke="#1C1E21" strokeWidth="2.5" />
          <text x="14" y="42" fontSize="12" fontWeight="700" fill="#1C1E21">A</text>
          <text x="14" y="76" fontSize="12" fontWeight="700" fill="#1C1E21">B</text>
          <text x="198" y="59" fontSize="12" fontWeight="700" fill="#167C73">Y</text>
        </svg>
      );

    case 'gate-or':
      return (
        <svg viewBox="0 0 220 110" className={cls} role="img" aria-label="OR logic gate symbol">
          <rect width="220" height="110" fill="#FFFFFF" rx="8" />
          <line x1="28" y1="38" x2="76" y2="38" stroke="#1C1E21" strokeWidth="2.5" />
          <line x1="28" y1="72" x2="76" y2="72" stroke="#1C1E21" strokeWidth="2.5" />
          <path d="M68 24 Q88 55 68 86 L104 86 Q134 86 150 55 Q134 24 104 24 Z" fill="#EEF7F6" stroke="#167C73" strokeWidth="2.5" />
          <line x1="150" y1="55" x2="192" y2="55" stroke="#1C1E21" strokeWidth="2.5" />
          <text x="14" y="42" fontSize="12" fontWeight="700" fill="#1C1E21">A</text>
          <text x="14" y="76" fontSize="12" fontWeight="700" fill="#1C1E21">B</text>
          <text x="198" y="59" fontSize="12" fontWeight="700" fill="#167C73">Y</text>
        </svg>
      );

    case 'gate-nand':
      return (
        <svg viewBox="0 0 220 110" className={cls} role="img" aria-label="NAND logic gate symbol">
          <rect width="220" height="110" fill="#FFFFFF" rx="8" />
          <line x1="28" y1="38" x2="70" y2="38" stroke="#1C1E21" strokeWidth="2.5" />
          <line x1="28" y1="72" x2="70" y2="72" stroke="#1C1E21" strokeWidth="2.5" />
          <path d="M70 24 L108 24 A31 31 0 0 1 108 86 L70 86 Z" fill="#EEF7F6" stroke="#167C73" strokeWidth="2.5" />
          <circle cx="146" cy="55" r="6" fill="#FFFFFF" stroke="#167C73" strokeWidth="2.5" />
          <line x1="152" y1="55" x2="192" y2="55" stroke="#1C1E21" strokeWidth="2.5" />
          <text x="14" y="42" fontSize="12" fontWeight="700" fill="#1C1E21">A</text>
          <text x="14" y="76" fontSize="12" fontWeight="700" fill="#1C1E21">B</text>
          <text x="198" y="59" fontSize="12" fontWeight="700" fill="#167C73">Y</text>
        </svg>
      );

    case 'gate-xor':
      return (
        <svg viewBox="0 0 220 110" className={cls} role="img" aria-label="XOR logic gate symbol">
          <rect width="220" height="110" fill="#FFFFFF" rx="8" />
          <line x1="28" y1="38" x2="74" y2="38" stroke="#1C1E21" strokeWidth="2.5" />
          <line x1="28" y1="72" x2="74" y2="72" stroke="#1C1E21" strokeWidth="2.5" />
          <path d="M62 24 Q82 55 62 86" fill="none" stroke="#167C73" strokeWidth="2.5" />
          <path d="M72 24 Q92 55 72 86 L108 86 Q138 86 154 55 Q138 24 108 24 Z" fill="#EEF7F6" stroke="#167C73" strokeWidth="2.5" />
          <line x1="154" y1="55" x2="192" y2="55" stroke="#1C1E21" strokeWidth="2.5" />
          <text x="14" y="42" fontSize="12" fontWeight="700" fill="#1C1E21">A</text>
          <text x="14" y="76" fontSize="12" fontWeight="700" fill="#1C1E21">B</text>
          <text x="198" y="59" fontSize="12" fontWeight="700" fill="#167C73">Y</text>
        </svg>
      );

    /* ===== Chemistry Molecular Geometries (Options A-D) ===== */
    case 'mol-linear':
      return (
        <svg viewBox="0 0 220 115" className={cls} role="img" aria-label="Linear molecular geometry 180 degrees">
          <rect width="220" height="115" fill="#FFFFFF" rx="8" />
          <line x1="48" y1="58" x2="172" y2="58" stroke="#1C1E21" strokeWidth="3" />
          <circle cx="48" cy="58" r="11" fill="#EEF7F6" stroke="#167C73" strokeWidth="2" />
          <circle cx="110" cy="58" r="14" fill="#167C73" />
          <circle cx="172" cy="58" r="11" fill="#EEF7F6" stroke="#167C73" strokeWidth="2" />
          <text x="110" y="62" textAnchor="middle" fontSize="11" fontWeight="700" fill="#FFFFFF">M</text>
          <text x="110" y="96" textAnchor="middle" fontSize="11" fontWeight="600" fill="#5A6570">180°</text>
        </svg>
      );

    case 'mol-trigonal-planar':
      return (
        <svg viewBox="0 0 220 115" className={cls} role="img" aria-label="Trigonal planar molecular geometry 120 degrees">
          <rect width="220" height="115" fill="#FFFFFF" rx="8" />
          <line x1="110" y1="62" x2="110" y2="20" stroke="#1C1E21" strokeWidth="2.5" />
          <line x1="110" y1="62" x2="66" y2="90" stroke="#1C1E21" strokeWidth="2.5" />
          <line x1="110" y1="62" x2="154" y2="90" stroke="#1C1E21" strokeWidth="2.5" />
          <circle cx="110" cy="20" r="10" fill="#EEF7F6" stroke="#167C73" strokeWidth="2" />
          <circle cx="66" cy="90" r="10" fill="#EEF7F6" stroke="#167C73" strokeWidth="2" />
          <circle cx="154" cy="90" r="10" fill="#EEF7F6" stroke="#167C73" strokeWidth="2" />
          <circle cx="110" cy="62" r="13" fill="#167C73" />
          <text x="110" y="66" textAnchor="middle" fontSize="11" fontWeight="700" fill="#FFFFFF">B</text>
          <text x="165" y="48" fontSize="11" fontWeight="600" fill="#5A6570">120°</text>
        </svg>
      );

    case 'mol-tetrahedral':
      return (
        <svg viewBox="0 0 220 115" className={cls} role="img" aria-label="Tetrahedral molecular geometry 109.5 degrees">
          <rect width="220" height="115" fill="#FFFFFF" rx="8" />
          <line x1="110" y1="58" x2="110" y2="18" stroke="#1C1E21" strokeWidth="2.5" />
          <line x1="110" y1="58" x2="64" y2="82" stroke="#1C1E21" strokeWidth="2.5" />
          <polygon points="110,58 148,88 156,78" fill="#1C1E21" />
          <line x1="110" y1="58" x2="146" y2="38" stroke="#1C1E21" strokeWidth="2.2" strokeDasharray="3 3" />
          <circle cx="110" cy="18" r="9" fill="#EEF7F6" stroke="#167C73" strokeWidth="2" />
          <circle cx="64" cy="82" r="9" fill="#EEF7F6" stroke="#167C73" strokeWidth="2" />
          <circle cx="154" cy="84" r="10" fill="#EEF7F6" stroke="#167C73" strokeWidth="2" />
          <circle cx="148" cy="37" r="8" fill="#EEF7F6" stroke="#167C73" strokeWidth="2" />
          <circle cx="110" cy="58" r="13" fill="#167C73" />
          <text x="110" y="62" textAnchor="middle" fontSize="11" fontWeight="700" fill="#FFFFFF">C</text>
          <text x="166" y="62" fontSize="11" fontWeight="600" fill="#167C73">109.5°</text>
        </svg>
      );

    case 'mol-bent':
      return (
        <svg viewBox="0 0 220 115" className={cls} role="img" aria-label="Bent molecular geometry 104.5 degrees">
          <rect width="220" height="115" fill="#FFFFFF" rx="8" />
          <line x1="110" y1="48" x2="68" y2="88" stroke="#1C1E21" strokeWidth="2.5" />
          <line x1="110" y1="48" x2="152" y2="88" stroke="#1C1E21" strokeWidth="2.5" />
          <circle cx="101" cy="28" r="2.5" fill="#5A6570" />
          <circle cx="119" cy="28" r="2.5" fill="#5A6570" />
          <circle cx="68" cy="88" r="10" fill="#EEF7F6" stroke="#167C73" strokeWidth="2" />
          <circle cx="152" cy="88" r="10" fill="#EEF7F6" stroke="#167C73" strokeWidth="2" />
          <circle cx="110" cy="48" r="13" fill="#167C73" />
          <text x="110" y="52" textAnchor="middle" fontSize="11" fontWeight="700" fill="#FFFFFF">O</text>
          <text x="110" y="96" textAnchor="middle" fontSize="11" fontWeight="600" fill="#5A6570">104.5°</text>
        </svg>
      );

    /* ===== Circle & Triangle Geometry Diagrams (Options A-D) ===== */
    case 'geom-inscribed-angle':
      return (
        <svg viewBox="0 0 220 120" className={cls} role="img" aria-label="Inscribed angle theorem diagram">
          <rect width="220" height="120" fill="#FFFFFF" rx="8" />
          <circle cx="110" cy="60" r="46" fill="#F8FAFB" stroke="#1C1E21" strokeWidth="2" />
          <polyline points="75,90 110,60 145,90" fill="none" stroke="#167C73" strokeWidth="2.5" />
          <polyline points="75,90 110,14 145,90" fill="none" stroke="#0F625A" strokeWidth="1.8" strokeDasharray="4 2" />
          <circle cx="110" cy="60" r="3" fill="#1C1E21" />
          <text x="110" y="34" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0F625A">θ</text>
          <text x="110" y="76" textAnchor="middle" fontSize="11" fontWeight="700" fill="#167C73">2θ</text>
          <text x="64" y="96" fontSize="10" fontWeight="600" fill="#1C1E21">A</text>
          <text x="150" y="96" fontSize="10" fontWeight="600" fill="#1C1E21">B</text>
        </svg>
      );

    case 'geom-tangent-radius':
      return (
        <svg viewBox="0 0 220 120" className={cls} role="img" aria-label="Radius perpendicular to tangent diagram">
          <rect width="220" height="120" fill="#FFFFFF" rx="8" />
          <circle cx="110" cy="54" r="38" fill="#F8FAFB" stroke="#1C1E21" strokeWidth="2" />
          <line x1="42" y1="92" x2="178" y2="92" stroke="#167C73" strokeWidth="2.5" />
          <line x1="110" y1="54" x2="110" y2="92" stroke="#1C1E21" strokeWidth="2" />
          <rect x="110" y="82" width="10" height="10" fill="none" stroke="#167C73" strokeWidth="1.5" />
          <text x="124" y="80" fontSize="11" fontWeight="700" fill="#167C73">90°</text>
        </svg>
      );

    case 'geom-secant-chord':
      return (
        <svg viewBox="0 0 220 120" className={cls} role="img" aria-label="Intersecting chords theorem diagram">
          <rect width="220" height="120" fill="#FFFFFF" rx="8" />
          <circle cx="110" cy="60" r="44" fill="#F8FAFB" stroke="#1C1E21" strokeWidth="2" />
          <line x1="72" y1="38" x2="148" y2="82" stroke="#167C73" strokeWidth="2.5" />
          <line x1="78" y1="88" x2="142" y2="32" stroke="#1C1E21" strokeWidth="2.5" />
          <circle cx="110" cy="60" r="3.5" fill="#167C73" />
          <text x="118" y="63" fontSize="10" fontWeight="700" fill="#167C73">P</text>
        </svg>
      );

    case 'geom-similar-triangles':
      return (
        <svg viewBox="0 0 220 120" className={cls} role="img" aria-label="Similar triangles with parallel line diagram">
          <rect width="220" height="120" fill="#FFFFFF" rx="8" />
          <polygon points="110,16 54,102 166,102" fill="#F8FAFB" stroke="#1C1E21" strokeWidth="2" />
          <line x1="82" y1="59" x2="138" y2="59" stroke="#167C73" strokeWidth="2.5" />
          <text x="145" y="62" fontSize="10" fontWeight="700" fill="#167C73">DE ∥ BC</text>
        </svg>
      );

    /* ===== Question & Solution Diagrams ===== */
    case 'sol-fbd-components':
      return (
        <svg viewBox="0 0 420 185" className={cls} role="img" aria-label="Inclined plane mg sin theta and mg cos theta resolution">
          <rect width="420" height="185" fill="#FFFFFF" rx="10" />
          <line x1="40" y1="158" x2="380" y2="158" stroke="#1C1E21" strokeWidth="2" />
          <line x1="40" y1="158" x2="340" y2="48" stroke="#167C73" strokeWidth="2.5" />
          <g transform="translate(195 100) rotate(-20)">
            <rect x="-30" y="-26" width="60" height="26" fill="#EEF7F6" stroke="#167C73" strokeWidth="2" rx="3" />
            <line x1="0" y1="-13" x2="-68" y2="-13" stroke="#DC2626" strokeWidth="2.5" />
            <line x1="0" y1="-13" x2="62" y2="-13" stroke="#167C73" strokeWidth="2.5" />
            <line x1="0" y1="-13" x2="0" y2="48" stroke="#0F625A" strokeWidth="2.5" strokeDasharray="4 3" />
            <line x1="0" y1="-13" x2="0" y2="-66" stroke="#167C73" strokeWidth="2.5" />
          </g>
          <text x="116" y="138" fontSize="12" fontWeight="700" fill="#DC2626">mg sin θ</text>
          <text x="252" y="54" fontSize="12" fontWeight="700" fill="#167C73">f = μₛN</text>
          <text x="176" y="28" fontSize="12" fontWeight="700" fill="#167C73">N = mg cos θ</text>
          <text x="225" y="148" fontSize="12" fontWeight="700" fill="#0F625A">mg cos θ</text>
          <text x="86" y="150" fontSize="12" fontWeight="700" fill="#1C1E21">θ</text>
        </svg>
      );

    case 'sol-ohm-bridge':
      return (
        <svg viewBox="0 0 420 200" className={cls} role="img" aria-label="Wheatstone bridge resistor network">
          <rect width="420" height="200" fill="#FFFFFF" rx="10" />
          {/* Left & right terminals */}
          <line x1="36" y1="100" x2="90" y2="100" stroke="#1C1E21" strokeWidth="2.5" />
          <line x1="330" y1="100" x2="384" y2="100" stroke="#1C1E21" strokeWidth="2.5" />
          {/* Diamond */}
          <polygon points="90,100 210,32 330,100 210,168" fill="#F8FAFB" stroke="#1C1E21" strokeWidth="2.2" />
          {/* Central galvanometer arm */}
          <line x1="210" y1="32" x2="210" y2="168" stroke="#167C73" strokeWidth="2.5" strokeDasharray="5 3" />
          <circle cx="210" cy="100" r="18" fill="#EEF7F6" stroke="#167C73" strokeWidth="2" />
          <text x="210" y="104" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0F625A">10 Ω</text>
          {/* Nodes */}
          <circle cx="90" cy="100" r="4.5" fill="#167C73" />
          <circle cx="330" cy="100" r="4.5" fill="#167C73" />
          <text x="20" y="104" fontSize="13" fontWeight="700" fill="#1C1E21">A</text>
          <text x="392" y="104" fontSize="13" fontWeight="700" fill="#1C1E21">B</text>
          {/* Resistor labels */}
          <text x="115" y="56" fontSize="12" fontWeight="700" fill="#1C1E21">R₁ = 4 Ω</text>
          <text x="262" y="56" fontSize="12" fontWeight="700" fill="#1C1E21">R₂ = 8 Ω</text>
          <text x="112" y="156" fontSize="12" fontWeight="700" fill="#1C1E21">R₃ = 6 Ω</text>
          <text x="260" y="156" fontSize="12" fontWeight="700" fill="#1C1E21">R₄ = 12 Ω</text>
        </svg>
      );

    case 'sol-bst-traversal':
      return (
        <svg viewBox="0 0 420 200" className={cls} role="img" aria-label="Binary Search Tree rooted at 50">
          <rect width="420" height="200" fill="#FFFFFF" rx="10" />
          {/* Edges */}
          <line x1="210" y1="38" x2="120" y2="96" stroke="#5A6570" strokeWidth="2" />
          <line x1="210" y1="38" x2="300" y2="96" stroke="#5A6570" strokeWidth="2" />
          <line x1="120" y1="96" x2="72" y2="156" stroke="#5A6570" strokeWidth="2" />
          <line x1="120" y1="96" x2="168" y2="156" stroke="#5A6570" strokeWidth="2" />
          <line x1="300" y1="96" x2="252" y2="156" stroke="#5A6570" strokeWidth="2" />
          <line x1="300" y1="96" x2="348" y2="156" stroke="#5A6570" strokeWidth="2" />
          {/* Nodes */}
          {[
            { x: 210, y: 38, val: '50', root: true },
            { x: 120, y: 96, val: '30' },
            { x: 300, y: 96, val: '70' },
            { x: 72, y: 156, val: '20' },
            { x: 168, y: 156, val: '40' },
            { x: 252, y: 156, val: '60' },
            { x: 348, y: 156, val: '80' },
          ].map((n) => (
            <g key={n.val}>
              <circle
                cx={n.x}
                cy={n.y}
                r="19"
                fill={n.root ? '#167C73' : '#EEF7F6'}
                stroke="#167C73"
                strokeWidth="2.2"
              />
              <text
                x={n.x}
                y={n.y + 4}
                textAnchor="middle"
                fontSize="13"
                fontWeight="700"
                fill={n.root ? '#FFFFFF' : '#1C1E21'}
              >
                {n.val}
              </text>
            </g>
          ))}
        </svg>
      );

    case 'sol-supply-demand-shift':
      return (
        <svg viewBox="0 0 420 210" className={cls} role="img" aria-label="Supply and rightward demand shift graph">
          <rect width="420" height="210" fill="#FFFFFF" rx="10" />
          {/* Axes */}
          <line x1="56" y1="176" x2="380" y2="176" stroke="#1C1E21" strokeWidth="2.2" />
          <line x1="56" y1="176" x2="56" y2="20" stroke="#1C1E21" strokeWidth="2.2" />
          {/* Supply S */}
          <line x1="92" y1="158" x2="338" y2="34" stroke="#1C1E21" strokeWidth="2.8" />
          <text x="344" y="38" fontSize="13" fontWeight="700" fill="#1C1E21">S</text>
          {/* Demand D1 */}
          <line x1="94" y1="44" x2="274" y2="162" stroke="#5A6570" strokeWidth="2.4" strokeDasharray="5 3" />
          <text x="278" y="168" fontSize="12" fontWeight="700" fill="#5A6570">D₁</text>
          {/* Demand D2 */}
          <line x1="154" y1="36" x2="334" y2="154" stroke="#167C73" strokeWidth="3" />
          <text x="338" y="160" fontSize="12" fontWeight="700" fill="#167C73">D₂</text>
          {/* Equilibrium dots */}
          <circle cx="190" cy="108" r="5" fill="#5A6570" />
          <text x="172" y="102" fontSize="11" fontWeight="700" fill="#5A6570">E₁</text>
          <circle cx="236" cy="85" r="5.5" fill="#167C73" />
          <text x="242" y="79" fontSize="12" fontWeight="700" fill="#167C73">E₂</text>
          {/* Labels */}
          <text x="22" y="30" fontSize="12" fontWeight="700" fill="#1C1E21">Price</text>
          <text x="330" y="196" fontSize="12" fontWeight="700" fill="#1C1E21">Quantity</text>
        </svg>
      );

    case 'sol-venn-syllogism':
      return (
        <svg viewBox="0 0 420 170" className={cls} role="img" aria-label="Venn diagram of Engineers inside Analysts and disjoint Poets">
          <rect width="420" height="170" fill="#FFFFFF" rx="10" />
          <circle cx="145" cy="85" r="64" fill="#EEF7F6" stroke="#167C73" strokeWidth="2.2" />
          <circle cx="145" cy="94" r="34" fill="#FFFFFF" stroke="#0F625A" strokeWidth="2.2" />
          <circle cx="315" cy="85" r="46" fill="#FEF2F2" stroke="#DC2626" strokeWidth="2.2" />
          <text x="145" y="45" textAnchor="middle" fontSize="12" fontWeight="700" fill="#0F625A">Analysts</text>
          <text x="145" y="98" textAnchor="middle" fontSize="12" fontWeight="700" fill="#1C1E21">Engineers</text>
          <text x="315" y="89" textAnchor="middle" fontSize="12" fontWeight="700" fill="#B91C1C">Poets</text>
        </svg>
      );

    case 'sol-cardiac-cycle':
      return (
        <svg viewBox="0 0 420 140" className={cls} role="img" aria-label="Pulmonary oxygenated blood flow diagram">
          <rect width="420" height="140" fill="#FFFFFF" rx="10" />
          <rect x="20" y="44" width="96" height="48" rx="8" fill="#EFF6FF" stroke="#2563EB" strokeWidth="2" />
          <text x="68" y="65" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1E40AF">Right Ventricle</text>
          <text x="68" y="80" textAnchor="middle" fontSize="10" fill="#5A6570">(Deoxygenated)</text>

          <line x1="116" y1="68" x2="156" y2="68" stroke="#2563EB" strokeWidth="2.5" />
          <text x="136" y="56" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#1E40AF">Pulm. Art.</text>

          <rect x="158" y="44" width="94" height="48" rx="8" fill="#EEF7F6" stroke="#167C73" strokeWidth="2" />
          <text x="205" y="65" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0F625A">Lungs</text>
          <text x="205" y="80" textAnchor="middle" fontSize="10" fill="#5A6570">(O₂ Uptake)</text>

          <line x1="252" y1="68" x2="296" y2="68" stroke="#DC2626" strokeWidth="2.5" />
          <text x="274" y="56" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#B91C1C">Pulm. Veins</text>

          <rect x="298" y="44" width="102" height="48" rx="8" fill="#FEF2F2" stroke="#DC2626" strokeWidth="2" />
          <text x="349" y="65" textAnchor="middle" fontSize="11" fontWeight="700" fill="#991B1B">Left Atrium</text>
          <text x="349" y="80" textAnchor="middle" fontSize="10" fill="#5A6570">(Oxygenated)</text>
        </svg>
      );

    case 'sol-breakeven-chart':
      return (
        <svg viewBox="0 0 420 190" className={cls} role="img" aria-label="Cost-Volume-Profit break-even chart showing Fixed Cost, Total Cost, Total Revenue, and Break-Even Point">
          <rect width="420" height="190" fill="#FFFFFF" rx="10" />
          {/* Axes */}
          <line x1="56" y1="158" x2="386" y2="158" stroke="#1C1E21" strokeWidth="2" />
          <line x1="56" y1="158" x2="56" y2="24" stroke="#1C1E21" strokeWidth="2" />
          {/* Fixed Cost horizontal */}
          <line x1="56" y1="120" x2="365" y2="120" stroke="#7C8994" strokeWidth="1.8" strokeDasharray="5 4" />
          <text x="370" y="124" fontSize="10" fontWeight="700" fill="#5A6570">FC</text>
          {/* Total Cost line */}
          <line x1="56" y1="120" x2="365" y2="54" stroke="#B45309" strokeWidth="2.4" />
          <text x="322" y="48" fontSize="10.5" fontWeight="700" fill="#B45309">Total Cost (TC)</text>
          {/* Total Revenue line */}
          <line x1="56" y1="158" x2="352" y2="28" stroke="#167C73" strokeWidth="2.6" />
          <text x="275" y="26" fontSize="10.5" fontWeight="700" fill="#167C73">Total Revenue (TR)</text>
          {/* BEP Intersection */}
          <circle cx="212" cy="87" r="5" fill="#167C73" />
          <line x1="212" y1="87" x2="212" y2="158" stroke="#167C73" strokeWidth="1.5" strokeDasharray="3 3" />
          <text x="112" y="74" fontSize="11" fontWeight="700" fill="#0F625A">BEP (TR = TC)</text>
          <text x="212" y="173" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#167C73">Q_BEP (Units)</text>
          <text x="16" y="92" fontSize="10.5" fontWeight="700" fill="#1C1E21" transform="rotate(-90 16 92)">Cost / Rev (₹)</text>
        </svg>
      );

    case 'sol-rlc-resonance':
      return (
        <svg viewBox="0 0 420 185" className={cls} role="img" aria-label="Series RLC circuit resonance current vs angular frequency curve">
          <rect width="420" height="185" fill="#FFFFFF" rx="10" />
          <line x1="50" y1="152" x2="386" y2="152" stroke="#1C1E21" strokeWidth="2" />
          <line x1="50" y1="152" x2="50" y2="22" stroke="#1C1E21" strokeWidth="2" />
          {/* Resonance Bell Curve */}
          <path d="M 58 148 Q 145 144 185 88 Q 212 30 220 30 Q 228 30 255 88 Q 295 144 378 148" fill="#EEF7F6" fillOpacity="0.6" stroke="#167C73" strokeWidth="2.6" />
          {/* Peak ω0 */}
          <line x1="220" y1="30" x2="220" y2="152" stroke="#0F625A" strokeWidth="1.6" strokeDasharray="4 3" />
          <circle cx="220" cy="30" r="4" fill="#167C73" />
          <text x="228" y="34" fontSize="11" fontWeight="700" fill="#0F625A">I_max = V/R</text>
          {/* -3dB Half-power line */}
          <line x1="176" y1="74" x2="264" y2="74" stroke="#B45309" strokeWidth="1.8" strokeDasharray="4 3" />
          <text x="272" y="78" fontSize="10" fontWeight="700" fill="#B45309">0.707 I_max (BW = R/L)</text>
          <text x="220" y="170" textAnchor="middle" fontSize="11" fontWeight="700" fill="#167C73">ω₀ = 1/√(LC)</text>
          <text x="366" y="170" fontSize="10.5" fontWeight="700" fill="#1C1E21">ω</text>
          <text x="24" y="34" fontSize="11" fontWeight="700" fill="#1C1E21">I(ω)</text>
        </svg>
      );

    case 'sol-beam-sfd-bmd':
      return (
        <svg viewBox="0 0 420 190" className={cls} role="img" aria-label="Simply supported beam with central point load P and triangular bending moment diagram">
          <rect width="420" height="190" fill="#FFFFFF" rx="10" />
          {/* Beam top */}
          <line x1="60" y1="58" x2="360" y2="58" stroke="#1C1E21" strokeWidth="4" />
          {/* Pin & Roller Supports */}
          <polygon points="60,60 50,76 70,76" fill="#EEF7F6" stroke="#167C73" strokeWidth="1.8" />
          <polygon points="360,60 350,76 370,76" fill="#EEF7F6" stroke="#167C73" strokeWidth="1.8" />
          <text x="60" y="90" textAnchor="middle" fontSize="10" fontWeight="700" fill="#5A6570">R_A = P/2</text>
          <text x="360" y="90" textAnchor="middle" fontSize="10" fontWeight="700" fill="#5A6570">R_B = P/2</text>
          {/* Central Point Load Arrow */}
          <line x1="210" y1="16" x2="210" y2="52" stroke="#DC2626" strokeWidth="2.6" />
          <polygon points="210,56 204,46 216,46" fill="#DC2626" />
          <text x="222" y="28" fontSize="11.5" fontWeight="700" fill="#DC2626">P = 40 kN</text>
          <text x="135" y="50" textAnchor="middle" fontSize="10" fill="#5A6570">L/2</text>
          <text x="285" y="50" textAnchor="middle" fontSize="10" fill="#5A6570">L/2</text>
          {/* Bending Moment Diagram (Triangle) */}
          <polygon points="60,164 210,108 360,164" fill="#EEF7F6" stroke="#167C73" strokeWidth="2.2" />
          <line x1="210" y1="108" x2="210" y2="164" stroke="#167C73" strokeWidth="1.5" strokeDasharray="3 3" />
          <text x="210" y="102" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0F625A">M_max = PL / 4</text>
          <text x="210" y="180" textAnchor="middle" fontSize="10" fontWeight="600" fill="#5A6570">Bending Moment Diagram (Span L = 8 m)</text>
        </svg>
      );

    case 'sol-carnot-pv':
      return (
        <svg viewBox="0 0 420 185" className={cls} role="img" aria-label="Carnot reversible heat engine P-V indicator diagram">
          <rect width="420" height="185" fill="#FFFFFF" rx="10" />
          <line x1="56" y1="154" x2="380" y2="154" stroke="#1C1E21" strokeWidth="2" />
          <line x1="56" y1="154" x2="56" y2="20" stroke="#1C1E21" strokeWidth="2" />
          {/* Carnot cycle loop */}
          <path d="M 110 40 Q 170 68 235 80 Q 275 112 318 130 Q 245 130 172 118 Q 134 86 110 40 Z" fill="#EEF7F6" fillOpacity="0.8" stroke="#167C73" strokeWidth="2.4" />
          <circle cx="110" cy="40" r="4" fill="#DC2626" />
          <circle cx="235" cy="80" r="4" fill="#DC2626" />
          <circle cx="318" cy="130" r="4" fill="#2563EB" />
          <circle cx="172" cy="118" r="4" fill="#2563EB" />
          <text x="98" y="36" fontSize="11" fontWeight="700" fill="#1C1E21">1</text>
          <text x="242" y="76" fontSize="11" fontWeight="700" fill="#1C1E21">2</text>
          <text x="326" y="134" fontSize="11" fontWeight="700" fill="#1C1E21">3</text>
          <text x="158" y="128" fontSize="11" fontWeight="700" fill="#1C1E21">4</text>
          <text x="176" y="48" fontSize="10.5" fontWeight="700" fill="#DC2626">Q_H at T_H = 900 K</text>
          <text x="215" y="144" fontSize="10.5" fontWeight="700" fill="#2563EB">Q_L at T_L = 300 K</text>
          <text x="208" y="104" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0F625A">W_net</text>
          <text x="36" y="30" fontSize="11" fontWeight="700" fill="#1C1E21">P</text>
          <text x="372" y="170" fontSize="11" fontWeight="700" fill="#1C1E21">V</text>
        </svg>
      );

    case 'sol-concave-mirror':
      return (
        <svg viewBox="0 0 420 185" className={cls} role="img" aria-label="Concave mirror ray diagram with object between C and F forming inverted magnified image beyond C">
          <rect width="420" height="185" fill="#FFFFFF" rx="10" />
          {/* Principal Axis */}
          <line x1="20" y1="95" x2="386" y2="95" stroke="#1C1E21" strokeWidth="1.8" />
          {/* Concave Mirror Arc */}
          <path d="M 352 24 Q 382 95 352 166" fill="none" stroke="#1C1E21" strokeWidth="3.2" />
          {/* Points P, F, C */}
          <circle cx="366" cy="95" r="3.5" fill="#1C1E21" />
          <text x="374" y="109" fontSize="10.5" fontWeight="700" fill="#1C1E21">P</text>
          <circle cx="290" cy="95" r="3.5" fill="#167C73" />
          <text x="290" y="111" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#167C73">F</text>
          <circle cx="214" cy="95" r="3.5" fill="#167C73" />
          <text x="214" y="111" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#167C73">C</text>
          {/* Object AB between C and F */}
          <line x1="252" y1="95" x2="252" y2="54" stroke="#167C73" strokeWidth="3" />
          <polygon points="252,48 247,57 257,57" fill="#167C73" />
          <text x="252" y="42" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0F625A">Object (AB)</text>
          {/* Parallel ray -> through F */}
          <line x1="252" y1="54" x2="361" y2="54" stroke="#0F625A" strokeWidth="1.8" />
          <line x1="361" y1="54" x2="96" y2="160" stroke="#0F625A" strokeWidth="1.8" />
          {/* Ray through F -> parallel */}
          <line x1="252" y1="54" x2="357" y2="146" stroke="#B45309" strokeWidth="1.6" strokeDasharray="4 3" />
          <line x1="357" y1="146" x2="96" y2="146" stroke="#B45309" strokeWidth="1.6" strokeDasharray="4 3" />
          {/* Real Inverted Image A'B' beyond C */}
          <line x1="118" y1="95" x2="118" y2="146" stroke="#DC2626" strokeWidth="3" />
          <polygon points="118,152 113,143 123,143" fill="#DC2626" />
          <text x="118" y="168" textAnchor="middle" fontSize="10" fontWeight="700" fill="#DC2626">Real Inverted Image (Beyond C)</text>
        </svg>
      );

    case 'sol-normal-distribution':
      return (
        <svg viewBox="0 0 420 185" className={cls} role="img" aria-label="Standard normal distribution bell curve showing 68%, 95%, and 99.7% intervals">
          <rect width="420" height="185" fill="#FFFFFF" rx="10" />
          <line x1="30" y1="146" x2="390" y2="146" stroke="#1C1E21" strokeWidth="2" />
          {/* Tail rejection zones (α/2 = 0.025 each) */}
          <path d="M 42 146 Q 68 144 92 128 L 92 146 Z" fill="#FECACA" />
          <path d="M 328 128 Q 352 144 378 146 L 328 146 Z" fill="#FECACA" />
          {/* Main Bell Curve */}
          <path d="M 42 145 C 90 144 128 106 164 56 C 186 28 200 26 210 26 C 220 26 234 28 256 56 C 292 106 330 144 378 145" fill="#EEF7F6" fillOpacity="0.65" stroke="#167C73" strokeWidth="2.6" />
          {/* Mean μ & ±1σ, ±2σ lines */}
          <line x1="210" y1="26" x2="210" y2="146" stroke="#0F625A" strokeWidth="1.8" strokeDasharray="4 3" />
          <line x1="152" y1="74" x2="152" y2="146" stroke="#7C8994" strokeWidth="1.2" strokeDasharray="3 3" />
          <line x1="268" y1="74" x2="268" y2="146" stroke="#7C8994" strokeWidth="1.2" strokeDasharray="3 3" />
          <line x1="94" y1="126" x2="94" y2="146" stroke="#DC2626" strokeWidth="1.6" />
          <line x1="326" y1="126" x2="326" y2="146" stroke="#DC2626" strokeWidth="1.6" />
          <text x="210" y="96" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0F625A">68.2% (±1σ)</text>
          <text x="210" y="114" textAnchor="middle" fontSize="10" fontWeight="600" fill="#5A6570">95% within ±1.96σ</text>
          <text x="72" y="122" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#B91C1C">α/2</text>
          <text x="348" y="122" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#B91C1C">α/2</text>
          <text x="94" y="164" textAnchor="middle" fontSize="10" fontWeight="700" fill="#B91C1C">−1.96σ</text>
          <text x="152" y="164" textAnchor="middle" fontSize="10" fill="#5A6570">−1σ</text>
          <text x="210" y="164" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#167C73">μ = 60</text>
          <text x="268" y="164" textAnchor="middle" fontSize="10" fill="#5A6570">+1σ</text>
          <text x="326" y="164" textAnchor="middle" fontSize="10" fontWeight="700" fill="#B91C1C">+1.96σ</text>
        </svg>
      );
  }
}

export function McqVisualMedia({ media, compact = false }: McqVisualMediaProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [zoomPct, setZoomPct] = useState<100 | 150 | 200>(100);

  const safeSvg = useMemo(
    () => (media.type === 'inline-svg' ? sanitizeInlineSvg(media.svg) : ''),
    [media]
  );

  if (media.type === 'inline-svg') {
    const fileStem = media.diagramId || media.alt || 'classturn_diagram';
    return (
      <>
        <figure
          className={`ct-svg-canvas-frame rounded-xl border border-[#CED0D4] bg-white overflow-hidden ${
            compact ? 'p-2' : 'p-3 sm:p-4'
          }`}
        >
          {!compact && (
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5 pb-2 border-b border-[#E4E6EB]">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#167C73]">
                <span>Original ClassTurn Vector SVG</span>
                {media.labelMode && (
                  <span className="px-1.5 py-0.5 rounded bg-[#F0F2F5] text-[#65676B] font-mono-tabular text-[10px]">
                    {media.labelMode}
                  </span>
                )}
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {([100, 150, 200] as const).map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => setZoomPct(pct)}
                    className={`px-2 py-1 rounded text-[11px] font-semibold border transition-colors ${
                      zoomPct === pct
                        ? 'bg-[#167C73] text-white border-[#167C73]'
                        : 'bg-white text-[#1C1E21] border-[#CED0D4] hover:border-[#167C73] hover:text-[#167C73]'
                    }`}
                  >
                    {pct}%
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setZoomOpen(true)}
                  aria-label="Enlarge vector diagram"
                  className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#CED0D4] bg-white text-[11px] font-semibold text-[#1C1E21] hover:border-[#167C73] hover:text-[#167C73] transition-colors"
                >
                  <Maximize2 className="w-3 h-3" />
                  <span>Full</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadSvgBlob(safeSvg, fileStem)}
                  aria-label="Download SVG diagram"
                  className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#CED0D4] bg-white text-[11px] font-semibold text-[#167C73] hover:bg-[#F0F2F5] transition-colors"
                >
                  <Download className="w-3 h-3" />
                  <span>.SVG</span>
                </button>
              </div>
            </div>
          )}

          <div
            className="overflow-auto rounded-lg bg-white"
            style={{ maxHeight: compact ? '120px' : '460px' }}
          >
            <div
              role="img"
              aria-label={media.alt}
              className="mx-auto transition-[width] duration-150 [&_svg]:w-full [&_svg]:h-auto [&_svg]:block"
              style={{ width: compact ? '100%' : `${zoomPct}%`, minWidth: zoomPct > 100 ? `${zoomPct}%` : undefined }}
              dangerouslySetInnerHTML={{ __html: safeSvg }}
            />
          </div>

          {media.caption && !compact && (
            <figcaption className="mt-2 pt-2 border-t border-[#E4E6EB] text-xs text-[#65676B]">
              {media.caption}
            </figcaption>
          )}
        </figure>

        {zoomOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Enlarged vector diagram view"
            className="fixed inset-0 z-50 bg-[#0C1117]/75 flex items-center justify-center p-4"
            onClick={() => setZoomOpen(false)}
          >
            <div
              className="bg-white rounded-2xl border border-[#CED0D4] max-w-5xl w-full p-4 sm:p-5 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                <p className="text-sm font-semibold text-[#1C1E21]">{media.caption ?? media.alt}</p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setZoomPct((z) => (z === 100 ? 150 : z === 150 ? 200 : 100))}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CED0D4] text-xs font-semibold text-[#1C1E21] hover:border-[#167C73]"
                  >
                    {zoomPct === 200 ? <ZoomOut className="w-3.5 h-3.5" /> : <ZoomIn className="w-3.5 h-3.5" />}
                    <span>{zoomPct}%</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadSvgBlob(safeSvg, fileStem)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#167C73] text-xs font-semibold text-[#167C73] hover:bg-[#F0F2F5]"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download .SVG</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoomOpen(false)}
                    aria-label="Close diagram preview"
                    className="w-8 h-8 rounded-lg border border-[#CED0D4] flex items-center justify-center text-[#65676B] hover:text-[#1C1E21]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="ct-svg-canvas-frame overflow-auto rounded-xl border border-[#E4E6EB] bg-white p-3 max-h-[75vh]">
                <div
                  role="img"
                  aria-label={media.alt}
                  className="mx-auto [&_svg]:w-full [&_svg]:h-auto [&_svg]:block"
                  style={{ width: `${zoomPct}%`, minWidth: zoomPct > 100 ? `${zoomPct}%` : undefined }}
                  dangerouslySetInnerHTML={{ __html: safeSvg }}
                />
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  if (media.type === 'diagram') {
    return (
      <figure
        className={`rounded-xl border border-[#DCE5E4] bg-white overflow-hidden ${
          compact ? 'p-2' : 'p-3 sm:p-4'
        }`}
      >
        <ScientificDiagramSvg diagramId={media.diagramId} compact={compact} />
        {media.caption && !compact && (
          <figcaption className="mt-2 pt-2 border-t border-[#EEF2F3] text-xs text-[#5A6570]">
            {media.caption}
          </figcaption>
        )}
      </figure>
    );
  }

  return (
    <>
      <figure
        className={`rounded-xl border border-[#DCE5E4] bg-white overflow-hidden ${
          compact ? 'p-2' : 'p-3'
        }`}
      >
        {imageFailed ? (
          <div className="h-44 rounded-lg bg-[#F8FAFB] border border-dashed border-[#CBD6D8] flex flex-col items-center justify-center gap-2 text-center px-4">
            <ImageOff className="w-6 h-6 text-[#7C8994]" aria-hidden="true" />
            <p className="text-xs font-medium text-[#5A6570]">{media.alt}</p>
          </div>
        ) : (
          <div className="relative group bg-white rounded-lg overflow-hidden">
            <img
              src={media.src}
              alt={media.alt}
              referrerPolicy="no-referrer"
              onError={() => setImageFailed(true)}
              className={`w-full object-contain mx-auto bg-white ${
                compact ? 'max-h-28' : 'max-h-72'
              }`}
            />
            {!compact && (
              <button
                type="button"
                onClick={() => setZoomOpen(true)}
                aria-label="Enlarge diagram"
                className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/95 border border-[#DCE5E4] text-xs font-semibold text-[#1C1E21] hover:border-[#167C73] hover:text-[#167C73] shadow-xs transition-colors"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>Zoom</span>
              </button>
            )}
          </div>
        )}
        {media.caption && !compact && (
          <figcaption className="mt-2 pt-2 border-t border-[#EEF2F3] text-xs text-[#5A6570]">
            {media.caption}
          </figcaption>
        )}
      </figure>

      {zoomOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Enlarged diagram view"
          className="fixed inset-0 z-50 bg-[#1C1E21]/70 flex items-center justify-center p-4"
          onClick={() => setZoomOpen(false)}
        >
          <div
            className="bg-white rounded-2xl border border-[#DCE5E4] max-w-4xl w-full p-4 sm:p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 mb-3">
              <p className="text-sm font-semibold text-[#1C1E21]">{media.caption ?? media.alt}</p>
              <button
                type="button"
                onClick={() => setZoomOpen(false)}
                aria-label="Close diagram preview"
                className="w-8 h-8 rounded-lg border border-[#DCE5E4] flex items-center justify-center text-[#5A6570] hover:text-[#1C1E21]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={media.src}
              alt={media.alt}
              referrerPolicy="no-referrer"
              className="w-full max-h-[75vh] object-contain rounded-lg bg-white"
            />
          </div>
        </div>
      )}
    </>
  );
}
