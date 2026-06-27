import React from 'react';
import { DesignInput, CalculationResult } from '../types';

interface DiagramProps {
  input: DesignInput;
  result: CalculationResult;
}

export default function CrossSectionDiagram({ input, result }: DiagramProps) {
  const { b, D, d, barDiaLong, numBarsLong, linkDia, numLegs, memberType, codeStandard } = input;
  const { finalSpacing, passed } = result;

  // Render SVG for Cross-Section View
  // We'll scale the cross-section to fit in a 240x280 box
  const boxW = 240;
  const boxH = 280;
  
  // Calculate aspect ratio and pad
  const pad = 30;
  const maxDim = Math.max(b, D);
  const scale = (Math.min(boxW, boxH) - pad * 2) / maxDim;
  
  const drawW = b * scale;
  const drawH = D * scale;
  const startX = (boxW - drawW) / 2;
  const startY = (boxH - drawH) / 2;

  // Rebar cover (assumed 40mm for standard exposure)
  const cover = 40;
  const coverPx = cover * scale;
  const linkOffsetPx = (cover + linkDia / 2) * scale;
  
  // Main bars placement
  const barCoverPx = (cover + linkDia + barDiaLong / 2) * scale;
  const barAreaW = drawW - barCoverPx * 2;
  const barAreaH = drawH - barCoverPx * 2;
  
  // Longitudinal Bars Coordinate calculation
  const bars: { cx: number; cy: number; dia: number }[] = [];
  
  if (memberType === 'beam') {
    // Beams have tension reinforcement at the bottom
    const yPos = startY + drawH - barCoverPx;
    if (numBarsLong === 1) {
      bars.push({ cx: startX + drawW / 2, cy: yPos, dia: barDiaLong });
    } else {
      for (let i = 0; i < numBarsLong; i++) {
        const xPos = startX + barCoverPx + (barAreaW * i) / (numBarsLong - 1);
        bars.push({ cx: xPos, cy: yPos, dia: barDiaLong });
      }
    }
    
    // Add two nominal hanger bars at top corners
    bars.push({ cx: startX + barCoverPx, cy: startY + barCoverPx, dia: 12 });
    bars.push({ cx: startX + drawW - barCoverPx, cy: startY + barCoverPx, dia: 12 });
  } else {
    // Columns have bars distributed symmetrically
    // For simplicity, place bars in standard rectangular pattern: corner bars, and side bars
    if (numBarsLong <= 4) {
      // 4 corner bars
      bars.push({ cx: startX + barCoverPx, cy: startY + barCoverPx, dia: barDiaLong });
      bars.push({ cx: startX + drawW - barCoverPx, cy: startY + barCoverPx, dia: barDiaLong });
      bars.push({ cx: startX + barCoverPx, cy: startY + drawH - barCoverPx, dia: barDiaLong });
      bars.push({ cx: startX + drawW - barCoverPx, cy: startY + drawH - barCoverPx, dia: barDiaLong });
    } else {
      // corner bars
      bars.push({ cx: startX + barCoverPx, cy: startY + barCoverPx, dia: barDiaLong });
      bars.push({ cx: startX + drawW - barCoverPx, cy: startY + barCoverPx, dia: barDiaLong });
      bars.push({ cx: startX + barCoverPx, cy: startY + drawH - barCoverPx, dia: barDiaLong });
      bars.push({ cx: startX + drawW - barCoverPx, cy: startY + drawH - barCoverPx, dia: barDiaLong });
      
      // remaining distributed on sides
      const sideBarsCount = numBarsLong - 4;
      const leftRightCount = Math.ceil(sideBarsCount / 2);
      const topBottomCount = sideBarsCount - leftRightCount;
      
      // distribution on left/right
      for (let i = 1; i <= Math.ceil(leftRightCount / 2); i++) {
        const yPos1 = startY + barCoverPx + (barAreaH * i) / (Math.ceil(leftRightCount / 2) + 1);
        bars.push({ cx: startX + barCoverPx, cy: yPos1, dia: barDiaLong });
        bars.push({ cx: startX + drawW - barCoverPx, cy: yPos1, dia: barDiaLong });
      }
      
      // distribution on top/bottom
      for (let i = 1; i <= Math.ceil(topBottomCount / 2); i++) {
        const xPos1 = startX + barCoverPx + (barAreaW * i) / (Math.ceil(topBottomCount / 2) + 1);
        bars.push({ cx: startX + xPos1, cy: startY + barCoverPx, dia: barDiaLong });
        bars.push({ cx: startX + xPos1, cy: startY + drawH - barCoverPx, dia: barDiaLong });
      }
    }
  }

  // Draw 2D Side Detailing Elevation (Span View)
  // Box: 500 x 140
  const sideW = 520;
  const sideH = 140;
  const hScale = (sideH - 40) / D;
  const drawH_side = D * hScale;
  const startY_side = (sideH - drawH_side) / 2;
  const startX_side = 40;
  const drawW_side = sideW - startX_side - 30; // 450px long span section

  // stirrup positions in side elevation
  const stirrupPositions: number[] = [];
  const startStirrupX = startX_side + 15;
  const endStirrupX = startX_side + drawW_side - 15;
  
  // link spacing in px
  const linkSpacingPx = (finalSpacing || 150) * hScale;
  let currX = startStirrupX;
  while (currX <= endStirrupX) {
    stirrupPositions.push(currX);
    currX += linkSpacingPx;
  }

  return (
    <div className="bento-card p-6" id="cross-section-panel">
      <div className="flex flex-col lg:flex-row gap-6 items-center">
        
        {/* CROSS SECTION SVG */}
        <div className="flex flex-col items-center">
          <span className="text-xs uppercase font-mono tracking-wider text-slate-400 mb-3 block">
            Cross Section View ({b}x{D} mm)
          </span>
          <div className="relative border border-slate-800 rounded-xl bg-slate-950 p-2">
            <svg width={boxW} height={boxH} className="overflow-visible">
              {/* Outer Concrete Boundary */}
              <rect
                x={startX}
                y={startY}
                width={drawW}
                height={drawH}
                fill="#1e293b"
                stroke="#64748b"
                strokeWidth="2.5"
                rx="4"
              />
              
              {/* Cover lines & dimension labels */}
              {/* Width dimension */}
              <line
                x1={startX}
                y1={startY - 12}
                x2={startX + drawW}
                y2={startY - 12}
                stroke="#475569"
                strokeWidth="1"
              />
              <line x1={startX} y1={startY - 16} x2={startX} y2={startY - 8} stroke="#475569" strokeWidth="1" />
              <line x1={startX + drawW} y1={startY - 16} x2={startX + drawW} y2={startY - 8} stroke="#475569" strokeWidth="1" />
              <text
                x={startX + drawW / 2}
                y={startY - 18}
                textAnchor="middle"
                className="fill-slate-400 text-[10px] font-mono"
              >
                b={b}mm
              </text>

              {/* Depth dimension */}
              <line
                x1={startX - 12}
                y1={startY}
                x2={startX - 12}
                y2={startY + drawH}
                stroke="#475569"
                strokeWidth="1"
              />
              <line x1={startX - 16} y1={startY} x2={startX - 8} y2={startY} stroke="#475569" strokeWidth="1" />
              <line x1={startX - 16} y1={startY + drawH} x2={startX - 8} y2={startY + drawH} stroke="#475569" strokeWidth="1" />
              <text
                x={startX - 18}
                y={startY + drawH / 2}
                textAnchor="middle"
                transform={`rotate(-90, ${startX - 18}, ${startY + drawH / 2})`}
                className="fill-slate-400 text-[10px] font-mono"
              >
                D={D}mm
              </text>

              {/* Shear Stirrup Link (Outer Hoop) */}
              {finalSpacing > 0 && (
                <rect
                  x={startX + coverPx}
                  y={startY + coverPx}
                  width={drawW - coverPx * 2}
                  height={drawH - coverPx * 2}
                  fill="none"
                  stroke={passed ? "#10b981" : "#f43f5e"}
                  strokeWidth={Math.max(1.5, linkDia * scale * 0.8)}
                  strokeLinejoin="miter"
                  rx="2"
                />
              )}

              {/* Stirrup Hooks (135 degree standard hooks) */}
              {finalSpacing > 0 && (
                <g transform={`translate(${startX + coverPx + 10}, ${startY + coverPx + 10})`}>
                  <path
                    d={`M -10,-10 L 0,0 L -8,12 M -10,-10 L 0,0 L 12,-8`}
                    fill="none"
                    stroke={passed ? "#10b981" : "#f43f5e"}
                    strokeWidth={Math.max(1.5, linkDia * scale * 0.8)}
                  />
                </g>
              )}

              {/* Internal Legs (for 4 or 6 legged links) */}
              {finalSpacing > 0 && numLegs > 2 && (
                <line
                  x1={startX + drawW / 2}
                  y1={startY + coverPx}
                  x2={startX + drawW / 2}
                  y2={startY + drawH - coverPx}
                  stroke={passed ? "#10b981" : "#f43f5e"}
                  strokeWidth={Math.max(1.2, linkDia * scale * 0.7)}
                  strokeDasharray="2 2"
                />
              )}

              {/* Longitudinal bars (Circles) */}
              {bars.map((bar, idx) => (
                <circle
                  key={idx}
                  cx={bar.cx}
                  cy={bar.cy}
                  r={Math.max(3, (bar.dia / 2) * scale)}
                  fill="#f59e0b"
                  stroke="#78350f"
                  strokeWidth="1"
                />
              ))}

              {/* Reinforcement Annotation Pointer */}
              {bars.length > 0 && (
                <g>
                  <path
                    d={`M ${startX + drawW - coverPx - 15},${startY + drawH - barCoverPx} L ${startX + drawW + 15},${startY + drawH - barCoverPx} L ${startX + drawW + 30},${startY + drawH - barCoverPx - 15}`}
                    fill="none"
                    stroke="#e2e8f0"
                    strokeWidth="1"
                  />
                  <text
                    x={startX + drawW + 32}
                    y={startY + drawH - barCoverPx - 18}
                    className="fill-amber-400 text-[10px] font-mono text-left"
                    textAnchor="start"
                  >
                    {numBarsLong}Φ{barDiaLong}
                  </text>
                </g>
              )}

              {/* Stirrup pointer */}
              {finalSpacing > 0 && (
                <g>
                  <path
                    d={`M ${startX + coverPx},${startY + drawH / 2} L ${startX - 30},${startY + drawH / 2} L ${startX - 45},${startY + drawH / 2 - 20}`}
                    fill="none"
                    stroke="#e2e8f0"
                    strokeWidth="1"
                  />
                  <text
                    x={startX - 48}
                    y={startY + drawH / 2 - 25}
                    className="fill-emerald-400 text-[10px] font-mono"
                    textAnchor="end"
                  >
                    {numLegs}L Φ{linkDia}
                  </text>
                  <text
                    x={startX - 48}
                    y={startY + drawH / 2 - 13}
                    className="fill-emerald-400 text-[10px] font-mono"
                    textAnchor="end"
                  >
                    @{finalSpacing} c/c
                  </text>
                </g>
              )}
            </svg>
          </div>
        </div>

        {/* LONGITUDINAL SIDE ELEVATION */}
        <div className="flex-1 w-full flex flex-col items-center">
          <span className="text-xs uppercase font-mono tracking-wider text-slate-400 mb-3 block">
            Longitudinal Detailing Elevation (Span View)
          </span>
          
          <div className="w-full overflow-x-auto border border-slate-800 rounded-xl bg-slate-950 p-4">
            <svg width={sideW} height={sideH} className="overflow-visible mx-auto">
              {/* Outer Concrete Frame (Beam Elevation) */}
              <rect
                x={startX_side}
                y={startY_side}
                width={drawW_side}
                height={drawH_side}
                fill="#1e293b"
                stroke="#64748b"
                strokeWidth="2"
                rx="2"
              />
              
              {/* Support zone highlights if Ductile Detailing is on */}
              {input.isDuctileDetailing && (
                <g>
                  {/* Left Support Zone (2d) */}
                  <rect
                    x={startX_side}
                    y={startY_side}
                    width={Math.min(drawW_side / 2, 2 * d * hScale)}
                    height={drawH_side}
                    fill="#10b981"
                    fillOpacity="0.08"
                    stroke="#10b981"
                    strokeWidth="1"
                    strokeDasharray="4 4"
                  />
                  <text
                    x={startX_side + 10}
                    y={startY_side + drawH_side - 10}
                    className="fill-emerald-400 text-[9px] font-mono opacity-80"
                  >
                    Critical Zone (2d)
                  </text>

                  {/* Right Support Zone (2d) */}
                  <rect
                    x={startX_side + drawW_side - Math.min(drawW_side / 2, 2 * d * hScale)}
                    y={startY_side}
                    width={Math.min(drawW_side / 2, 2 * d * hScale)}
                    height={drawH_side}
                    fill="#10b981"
                    fillOpacity="0.08"
                    stroke="#10b981"
                    strokeWidth="1"
                    strokeDasharray="4 4"
                  />
                </g>
              )}

              {/* Longitudinal Bars (Top Hanger + Bottom Tension) */}
              {/* Top Hangers */}
              <line
                x1={startX_side}
                y1={startY_side + cover * hScale}
                x2={startX_side + drawW_side}
                y2={startY_side + cover * hScale}
                stroke="#e2e8f0"
                strokeWidth="2.5"
              />
              {/* Bottom Tension */}
              <line
                x1={startX_side}
                y1={startY_side + drawH_side - cover * hScale}
                x2={startX_side + drawW_side}
                y2={startY_side + drawH_side - cover * hScale}
                stroke="#f59e0b"
                strokeWidth="4"
              />

              {/* Vertical Stirrups */}
              {finalSpacing > 0 && stirrupPositions.map((posX, idx) => (
                <line
                  key={idx}
                  x1={posX}
                  y1={startY_side + cover * hScale}
                  x2={posX}
                  y2={startY_side + drawH_side - cover * hScale}
                  stroke={passed ? "#10b981" : "#f43f5e"}
                  strokeWidth="2.5"
                />
              ))}

              {/* Anotate shear links in longitudinal elevation */}
              {finalSpacing > 0 && stirrupPositions.length > 1 && (
                <g>
                  {/* Dimension line for spacing */}
                  <line
                    x1={stirrupPositions[0]}
                    y1={startY_side - 10}
                    x2={stirrupPositions[1]}
                    y2={startY_side - 10}
                    stroke="#10b981"
                    strokeWidth="1"
                  />
                  <line x1={stirrupPositions[0]} y1={startY_side - 14} x2={stirrupPositions[0]} y2={startY_side - 6} stroke="#10b981" strokeWidth="1" />
                  <line x1={stirrupPositions[1]} y1={startY_side - 14} x2={stirrupPositions[1]} y2={startY_side - 6} stroke="#10b981" strokeWidth="1" />
                  
                  <text
                    x={(stirrupPositions[0] + stirrupPositions[1]) / 2}
                    y={startY_side - 15}
                    textAnchor="middle"
                    className="fill-emerald-400 text-[9px] font-mono"
                  >
                    {finalSpacing} c/c
                  </text>

                  {/* Detailing standard annotation */}
                  <text
                    x={startX_side + drawW_side / 2}
                    y={startY_side + drawH_side + 22}
                    textAnchor="middle"
                    className="fill-slate-400 text-[11px] font-sans font-medium"
                  >
                    Provide {numLegs}-legged Φ{linkDia} stirrups @ {finalSpacing} mm spacing throughout.
                  </text>
                </g>
              )}
            </svg>
          </div>
          
          {/* Key Indicators of Code Limits */}
          <div className="w-full grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
            <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 text-center">
              <span className="text-[10px] uppercase font-mono text-slate-500 block">Link Diameter</span>
              <span className="text-sm font-semibold text-slate-200">Φ {linkDia} mm</span>
            </div>
            <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 text-center">
              <span className="text-[10px] uppercase font-mono text-slate-500 block">Stirrup Legs</span>
              <span className="text-sm font-semibold text-slate-200">{numLegs} Legs</span>
            </div>
            <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 text-center">
              <span className="text-[10px] uppercase font-mono text-slate-500 block">Shear Capacity Provided</span>
              <span className={`text-sm font-semibold ${passed ? 'text-emerald-400' : 'text-rose-400'}`}>
                {result.vuLinksCapacity.toFixed(1)} kN
              </span>
            </div>
            <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 text-center">
              <span className="text-[10px] uppercase font-mono text-slate-500 block">Designed Spacing</span>
              <span className="text-sm font-semibold text-amber-400">{finalSpacing} mm c/c</span>
            </div>
          </div>
          
        </div>
        
      </div>
    </div>
  );
}
