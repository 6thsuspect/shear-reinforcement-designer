import React from 'react';
import { DesignInput, CodeStandard, MemberType } from '../types';
import { Layers, Zap, Info, ShieldAlert } from 'lucide-react';

interface FormProps {
  input: DesignInput;
  onChange: (updated: DesignInput) => void;
}

export default function DesignForm({ input, onChange }: FormProps) {
  const updateField = (field: keyof DesignInput, value: any) => {
    const updated = { ...input, [field]: value };
    
    // Automatically recalculate effective depth or other dependencies
    if (field === 'D') {
      // default effective depth is total depth - 50mm cover/rebar offset
      updated.d = Math.max(100, Number(value) - 50);
    }
    
    onChange(updated);
  };

  const handleStandardChange = (std: CodeStandard) => {
    const updated = { ...input, codeStandard: std };
    // Make sure we convert concrete grades to valid range
    if (std === 'IRS' && updated.fck < 20) {
      updated.fck = 20; // IRS table starts at M20
    }
    onChange(updated);
  };

  // List of standard steel yield strengths (MPa)
  const fyvOptions = [250, 415, 500, 550];
  // List of standard concrete cube grades
  const fckOptions = [15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 70, 80];

  return (
    <div className="bento-card p-6" id="design-form">
      <h3 className="bento-card-header text-sm font-semibold text-slate-100 flex items-center gap-2 mb-5">
        <Layers className="w-4 h-4 text-sky-400" />
        Design Parameters & Specifications
      </h3>

      <div className="space-y-6">
        
        {/* Toggle standard & member type */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-2 font-mono">
              Member Type
            </label>
            <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs font-semibold">
              <button
                type="button"
                onClick={() => updateField('memberType', 'beam')}
                className={`flex-1 py-1.5 rounded-lg transition ${
                  input.memberType === 'beam'
                    ? 'bg-sky-500 text-slate-950 shadow-sm font-bold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Beam
              </button>
              <button
                type="button"
                onClick={() => updateField('memberType', 'column')}
                className={`flex-1 py-1.5 rounded-lg transition ${
                  input.memberType === 'column'
                    ? 'bg-sky-500 text-slate-950 shadow-sm font-bold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Column
              </button>
            </div>
          </div>

          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-2 font-mono">
              Code Standard
            </label>
            <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs font-semibold">
              <button
                type="button"
                onClick={() => handleStandardChange('IS456')}
                className={`flex-1 py-1.5 rounded-lg transition ${
                  input.codeStandard === 'IS456'
                    ? 'bg-sky-500 text-slate-950 shadow-sm font-bold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                IS 456
              </button>
              <button
                type="button"
                onClick={() => handleStandardChange('IRC112')}
                className={`flex-1 py-1.5 rounded-lg transition ${
                  input.codeStandard === 'IRC112'
                    ? 'bg-sky-500 text-slate-950 shadow-sm font-bold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                IRC:112
              </button>
              <button
                type="button"
                onClick={() => handleStandardChange('IRS')}
                className={`flex-1 py-1.5 rounded-lg transition ${
                  input.codeStandard === 'IRS'
                    ? 'bg-sky-500 text-slate-950 shadow-sm font-bold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                IRS
              </button>
            </div>
          </div>
        </div>

        {/* Section Dimensions */}
        <div className="border-t border-slate-800/60 pt-5">
          <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-3 font-mono">Geometry & Dimensions</h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="text-xs text-slate-400 block mb-1">Width, b_w (mm)</label>
              <input
                type="number"
                min="150"
                max="2000"
                step="25"
                value={input.b}
                onChange={(e) => updateField('b', Number(e.target.value))}
                className="w-full bento-input rounded-xl px-3 py-2 text-sm outline-none"
              />
              <span className="text-[10px] text-slate-500 mt-0.5 block font-mono">&ge; 230mm recommended</span>
            </div>

            <div>
              <label className="text-xs text-slate-400 block mb-1">Depth, D (mm)</label>
              <input
                type="number"
                min="200"
                max="4000"
                step="25"
                value={input.D}
                onChange={(e) => updateField('D', Number(e.target.value))}
                className="w-full bento-input rounded-xl px-3 py-2 text-sm outline-none"
              />
            </div>

            <div>
              <label className="text-xs text-slate-400 block mb-1">Eff. Depth, d (mm)</label>
              <input
                type="number"
                min="100"
                max="3900"
                step="5"
                value={input.d}
                onChange={(e) => updateField('d', Number(e.target.value))}
                className="w-full bento-input rounded-xl px-3 py-2 text-sm outline-none"
              />
              <span className="text-[10px] text-slate-500 mt-0.5 block font-mono">Computed: D - cover</span>
            </div>
          </div>
        </div>

        {/* Loading Forces */}
        <div className="border-t border-slate-800/60 pt-5">
          <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-3 font-mono">Design Loading</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-slate-400 block mb-1">Shear Force, Vu (kN)</label>
              <div className="relative">
                <input
                  type="number"
                  min="5"
                  max="5000"
                  step="5"
                  value={input.Vu}
                  onChange={(e) => updateField('Vu', Number(e.target.value))}
                  className="w-full bento-input rounded-xl pl-3 pr-10 py-2 text-sm font-semibold outline-none text-amber-400 font-mono"
                />
                <span className="absolute right-3 top-2.5 text-xs text-slate-500 font-mono">kN</span>
              </div>
            </div>

            <div>
              <label className="text-xs text-slate-400 block mb-1">Axial Force, Pu (kN)</label>
              <div className="relative">
                <input
                  type="number"
                  min="0"
                  max="10000"
                  step="50"
                  value={input.Pu}
                  onChange={(e) => updateField('Pu', Number(e.target.value))}
                  className="w-full bento-input rounded-xl pl-3 pr-10 py-2 text-sm outline-none font-mono text-sky-400"
                />
                <span className="absolute right-3 top-2.5 text-xs text-slate-500 font-mono">kN</span>
              </div>
            </div>
          </div>
        </div>

        {/* Material Properties */}
        <div className="border-t border-slate-800/60 pt-5">
          <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-3 font-mono">Materials</h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="text-xs text-slate-400 block mb-1">Concrete, fck</label>
              <select
                value={input.fck}
                onChange={(e) => updateField('fck', Number(e.target.value))}
                className="w-full bento-input rounded-xl px-3 py-2 text-sm outline-none"
              >
                {fckOptions.map((g) => (
                  <option key={g} value={g} disabled={input.codeStandard === 'IRS' && g < 20}>
                    M {g}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs text-slate-400 block mb-1">Main Steel, fy</label>
              <select
                value={input.fy}
                onChange={(e) => updateField('fy', Number(e.target.value))}
                className="w-full bento-input rounded-xl px-3 py-2 text-sm outline-none"
              >
                <option value={250}>Fe 250 (Mild)</option>
                <option value={415}>Fe 415 (HYSD)</option>
                <option value={500}>Fe 500 (TMT)</option>
                <option value={550}>Fe 550 (High)</option>
              </select>
            </div>

            <div>
              <label className="text-xs text-slate-400 block mb-1">Stirrups, fyv</label>
              <select
                value={input.fyv}
                onChange={(e) => updateField('fyv', Number(e.target.value))}
                className="w-full bento-input rounded-xl px-3 py-2 text-sm outline-none"
              >
                <option value={250}>Fe 250 (Mild)</option>
                <option value={415}>Fe 415 (HYSD)</option>
                <option value={500}>Fe 500 (TMT)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Tension Reinforcement Detailing */}
        <div className="border-t border-slate-800/60 pt-5">
          <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-3 font-mono">Longitudinal Reinforcement</h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="text-xs text-slate-400 block mb-1">Number of Bars</label>
              <input
                type="number"
                min="1"
                max="40"
                value={input.numBarsLong}
                onChange={(e) => {
                  const num = Number(e.target.value);
                  const area = num * (Math.PI * Math.pow(input.barDiaLong, 2)) / 4;
                  onChange({ ...input, numBarsLong: num, astProvided: area });
                }}
                className="w-full bento-input rounded-xl px-3 py-2 text-sm outline-none font-mono"
              />
            </div>

            <div>
              <label className="text-xs text-slate-400 block mb-1">Bar Dia, Φ (mm)</label>
              <select
                value={input.barDiaLong}
                onChange={(e) => {
                  const dia = Number(e.target.value);
                  const area = input.numBarsLong * (Math.PI * Math.pow(dia, 2)) / 4;
                  onChange({ ...input, barDiaLong: dia, astProvided: area });
                }}
                className="w-full bento-input rounded-xl px-3 py-2 text-sm outline-none"
              >
                {[12, 16, 20, 25, 28, 32, 36, 40].map((d) => (
                  <option key={d} value={d}>
                    Φ {d} mm
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs text-slate-400 block mb-1">Area Ast (mm²)</label>
              <div className="relative">
                <input
                  type="number"
                  readOnly
                  value={Math.round(input.astProvided)}
                  className="w-full bento-input rounded-xl px-3 py-2 text-sm outline-none cursor-not-allowed opacity-80 font-mono"
                />
                <span className="absolute right-3 top-2 text-[8px] text-slate-500 font-mono">AUTO</span>
              </div>
            </div>
          </div>
        </div>

        {/* Shear links details */}
        <div className="border-t border-slate-800/60 pt-5">
          <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-3 font-mono">Shear Stirrups Selection</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-slate-400 block mb-1">Link Dia, Φw (mm)</label>
              <select
                value={input.linkDia}
                onChange={(e) => updateField('linkDia', Number(e.target.value))}
                className="w-full bento-input rounded-xl px-3 py-2 text-sm outline-none"
              >
                {[8, 10, 12, 16, 20].map((d) => (
                  <option key={d} value={d}>
                    Φ {d} mm
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs text-slate-400 block mb-1">Number of Legs</label>
              <select
                value={input.numLegs}
                onChange={(e) => updateField('numLegs', Number(e.target.value))}
                className="w-full bento-input rounded-xl px-3 py-2 text-sm outline-none"
              >
                <option value={2}>2 Legs (standard)</option>
                <option value={4}>4 Legs</option>
                <option value={6}>6 Legs</option>
              </select>
            </div>
          </div>
        </div>

        {/* Code Special options (ductile / strut angle) */}
        <div className="border-t border-slate-800/60 pt-5 space-y-4">
          <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 font-mono">Detatiling & Code Options</h4>
          
          {input.codeStandard === 'IS456' && (
            <div className="flex items-start gap-3 bg-sky-950/20 border border-sky-900/30 p-3 rounded-xl">
              <input
                type="checkbox"
                id="isDuctile"
                checked={input.isDuctileDetailing}
                onChange={(e) => updateField('isDuctileDetailing', e.target.checked)}
                className="mt-1 accent-sky-400 cursor-pointer"
              />
              <label htmlFor="isDuctile" className="cursor-pointer">
                <span className="text-xs font-semibold text-sky-400 flex items-center gap-1">
                  IS 13920 Ductile Detailing
                </span>
                <span className="text-[10px] text-slate-400 block mt-0.5 leading-relaxed">
                  Applies additional hoop spacing restraints (e.g. d/4 or 100mm) within the confinement and support regions.
                </span>
              </label>
            </div>
          )}

          {input.codeStandard === 'IRC112' && (
            <div className="bg-slate-950/60 p-3.5 rounded-xl border border-slate-800">
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5 text-sky-400" />
                  Strut Angle Override (θ)
                </label>
                <span className="text-[10px] font-mono bg-sky-950 text-sky-400 px-2 py-0.5 rounded">
                  {input.thetaIRC ? `${input.thetaIRC}°` : "Auto-Optimized"}
                </span>
              </div>
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => updateField('thetaIRC', undefined)}
                    className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold border transition ${
                      input.thetaIRC === undefined
                        ? 'bg-sky-500 border-sky-500 text-slate-950'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-300'
                    }`}
                  >
                    Auto Solve
                  </button>
                  <button
                    type="button"
                    onClick={() => updateField('thetaIRC', 45)}
                    className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold border transition ${
                      input.thetaIRC === 45
                        ? 'bg-sky-500 border-sky-500 text-slate-950'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-300'
                    }`}
                  >
                    Fixed 45°
                  </button>
                </div>
                {input.thetaIRC !== undefined && (
                  <div>
                    <input
                      type="range"
                      min="21.8"
                      max="45"
                      step="0.5"
                      value={input.thetaIRC}
                      onChange={(e) => updateField('thetaIRC', Number(e.target.value))}
                      className="w-full accent-sky-400"
                    />
                    <div className="flex justify-between text-[8px] font-mono text-slate-500 mt-1">
                      <span>21.8° (cot θ=2.5)</span>
                      <span>30°</span>
                      <span>45° (cot θ=1.0)</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
