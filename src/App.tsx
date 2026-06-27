import React, { useState, useEffect } from 'react';
import { DesignInput, CalculationResult, SavedProfile, CodeStandard } from './types';
import { designIS456 } from './utils/is456';
import { designIRC112 } from './utils/irc112';
import { designIRS } from './utils/irs';
import CrossSectionDiagram from './components/CrossSectionDiagram';
import DetailedReport from './components/DetailedReport';
import AISmartReviewer from './components/AISmartReviewer';
import DesignForm from './components/DesignForm';
import { 
  Wrench, Save, FolderOpen, Trash2, HelpCircle, 
  Layers, CheckCircle, XCircle, Sparkles, BookOpen, AlertTriangle
} from 'lucide-react';

// Preset configurations for easy testing
const PRESETS: { [key: string]: DesignInput } = {
  buildingBeam: {
    memberType: 'beam',
    codeStandard: 'IS456',
    b: 300,
    D: 600,
    d: 550,
    Vu: 180, // kN
    Pu: 0,
    fck: 25,
    fy: 500,
    fyv: 415,
    barDiaLong: 20,
    numBarsLong: 4,
    astProvided: 1256.6,
    linkDia: 8,
    numLegs: 2,
    isDuctileDetailing: true
  },
  bridgePier: {
    memberType: 'column',
    codeStandard: 'IRC112',
    b: 800,
    D: 800,
    d: 740,
    Vu: 450, // kN
    Pu: 1200, // kN (Axial pre-compression)
    fck: 40,
    fy: 500,
    fyv: 500,
    barDiaLong: 32,
    numBarsLong: 12,
    astProvided: 9650.97,
    linkDia: 12,
    numLegs: 4,
    isDuctileDetailing: false
  },
  railwayBeam: {
    memberType: 'beam',
    codeStandard: 'IRS',
    b: 400,
    D: 1000,
    d: 930,
    Vu: 350,
    Pu: 0,
    fck: 35,
    fy: 500,
    fyv: 415,
    barDiaLong: 25,
    numBarsLong: 6,
    astProvided: 2945.2,
    linkDia: 10,
    numLegs: 2,
    isDuctileDetailing: false
  }
};

export default function App() {
  const [input, setInput] = useState<DesignInput>(PRESETS.buildingBeam);
  const [result, setResult] = useState<CalculationResult | null>(null);
  
  // Persistence states
  const [savedProfiles, setSavedProfiles] = useState<SavedProfile[]>([]);
  const [profileName, setProfileName] = useState<string>('');
  
  // Tab layouts
  const [activeTab, setActiveTab] = useState<'overview' | 'report' | 'ai'>('overview');

  // Trigger calculation when inputs modify
  useEffect(() => {
    let res: CalculationResult;
    try {
      if (input.codeStandard === 'IS456') {
        res = designIS456(input);
      } else if (input.codeStandard === 'IRC112') {
        res = designIRC112(input);
      } else {
        res = designIRS(input);
      }
      setResult(res);
    } catch (err: any) {
      console.error(err);
    }
  }, [input]);

  // Load saved profiles from localStorage
  useEffect(() => {
    const loaded = localStorage.getItem('concrete_shear_profiles');
    if (loaded) {
      try {
        setSavedProfiles(JSON.parse(loaded));
      } catch (err) {
        console.error("Failed to load profiles", err);
      }
    }
  }, []);

  const handleSaveProfile = () => {
    if (!profileName.trim()) return;
    
    const newProfile: SavedProfile = {
      id: crypto.randomUUID(),
      name: profileName,
      timestamp: Date.now(),
      input
    };
    
    const updated = [newProfile, ...savedProfiles];
    setSavedProfiles(updated);
    localStorage.setItem('concrete_shear_profiles', JSON.stringify(updated));
    setProfileName('');
  };

  const handleLoadProfile = (profile: SavedProfile) => {
    setInput(profile.input);
    setActiveTab('overview');
  };

  const handleDeleteProfile = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = savedProfiles.filter(p => p.id !== id);
    setSavedProfiles(updated);
    localStorage.setItem('concrete_shear_profiles', JSON.stringify(updated));
  };

  const applyPreset = (presetKey: keyof typeof PRESETS) => {
    setInput(PRESETS[presetKey]);
  };

  // Compute design utilization %
  const totalCapacity = result ? (result.vuConcrete + result.vuLinksCapacity) : 1;
  const utilizationPercent = result ? Math.min(100, (input.Vu / totalCapacity) * 100) : 0;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-sky-500 selection:text-slate-950">
      
      {/* Top Professional Navigation Bar */}
      <header className="border-b border-slate-900 bg-slate-950/80 backdrop-blur-md sticky top-0 z-50 px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4 print:hidden">
        <div className="flex items-center gap-3">
          <div className="bg-sky-500 p-2.5 rounded-xl shadow-lg shadow-sky-500/20 text-slate-950">
            <Wrench className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight bg-gradient-to-r from-slate-100 via-slate-300 to-sky-400 bg-clip-text text-transparent font-display">
              STRUC-SHEAR DESIGNER
            </h1>
            <p className="text-[10px] text-slate-400 font-bold tracking-wider uppercase font-mono">
              IS 456 / IS 13920 • IRC:112 • IRS Concrete Bridge Code
            </p>
          </div>
        </div>

        {/* Tab Controls */}
        <div className="flex bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs font-semibold font-display">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-4 py-2 rounded-lg transition ${
              activeTab === 'overview'
                ? 'bg-sky-500 text-slate-950 font-bold shadow-md shadow-sky-500/10'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Design Workspace
          </button>
          <button
            onClick={() => setActiveTab('report')}
            className={`px-4 py-2 rounded-lg transition ${
              activeTab === 'report'
                ? 'bg-sky-500 text-slate-950 font-bold shadow-md shadow-sky-500/10'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Detailed Report
          </button>
          <button
            onClick={() => setActiveTab('ai')}
            className={`px-4 py-2 rounded-lg transition flex items-center gap-1.5 ${
              activeTab === 'ai'
                ? 'bg-sky-500 text-slate-950 font-bold shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 animate-pulse" />
            AI Advisor
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 print:p-0">
        
        {/* Left Sidebar: Inputs & Profile Manager (8 columns on report screen, 4 on standard) */}
        <div className={`space-y-6 lg:col-span-4 print:hidden ${activeTab !== 'overview' ? 'lg:col-span-3' : ''}`}>
          
          {/* Quick Presets */}
          <div className="bento-card p-5 shadow-xl">
            <h3 className="bento-card-header text-slate-400">
              <BookOpen className="w-3.5 h-3.5 text-sky-400" /> Choose Design Presets
            </h3>
            <div className="space-y-2.5">
              <button
                onClick={() => applyPreset('buildingBeam')}
                className={`w-full text-left p-3 rounded-xl border transition flex items-center justify-between ${
                  input.codeStandard === 'IS456' && input.isDuctileDetailing
                    ? 'bg-sky-950/20 border-sky-800/40 text-slate-200'
                    : 'bg-slate-950/60 border-slate-850 hover:bg-slate-900/60 text-slate-400 hover:text-slate-300'
                }`}
              >
                <div>
                  <span className="font-semibold text-xs block text-slate-200 font-display">Heavy Building Beam</span>
                  <span className="text-[9px] text-slate-500 font-mono">IS 456 + IS 13920 Ductile</span>
                </div>
                <span className="text-[9px] font-mono bg-slate-900 px-2 py-0.5 rounded border border-slate-800 text-sky-400">M25</span>
              </button>

              <button
                onClick={() => applyPreset('bridgePier')}
                className={`w-full text-left p-3 rounded-xl border transition flex items-center justify-between ${
                  input.codeStandard === 'IRC112'
                    ? 'bg-sky-950/20 border-sky-800/40 text-slate-200'
                    : 'bg-slate-950/60 border-slate-850 hover:bg-slate-900/60 text-slate-400 hover:text-slate-300'
                }`}
              >
                <div>
                  <span className="font-semibold text-xs block text-slate-200 font-display">Bridge Pier Column</span>
                  <span className="text-[9px] text-slate-500 font-mono">IRC:112:2020 Truss Method</span>
                </div>
                <span className="text-[9px] font-mono bg-slate-900 px-2 py-0.5 rounded border border-slate-800 text-sky-400">M40</span>
              </button>

              <button
                onClick={() => applyPreset('railwayBeam')}
                className={`w-full text-left p-3 rounded-xl border transition flex items-center justify-between ${
                  input.codeStandard === 'IRS'
                    ? 'bg-sky-950/20 border-sky-800/40 text-slate-200'
                    : 'bg-slate-950/60 border-slate-850 hover:bg-slate-900/60 text-slate-400 hover:text-slate-300'
                }`}
              >
                <div>
                  <span className="font-semibold text-xs block text-slate-200 font-display">Railway Deck Girders</span>
                  <span className="text-[9px] text-slate-500 font-mono">IRS Bridge Standard</span>
                </div>
                <span className="text-[9px] font-mono bg-slate-900 px-2 py-0.5 rounded border border-slate-800 text-sky-400">M35</span>
              </button>
            </div>
          </div>

          {/* Core Design Input Form */}
          <DesignForm input={input} onChange={setInput} />

          {/* Profile Persistence Engine */}
          <div className="bento-card p-5 shadow-xl">
            <h3 className="bento-card-header text-slate-400">
              <Save className="w-3.5 h-3.5 text-sky-400" /> Local Design Manager
            </h3>
            
            <div className="flex gap-2 mb-4">
              <input
                type="text"
                placeholder="Name current design..."
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                className="flex-1 bento-input rounded-xl px-3 py-2 text-xs outline-none"
              />
              <button
                onClick={handleSaveProfile}
                disabled={!profileName.trim()}
                className="bg-sky-500 hover:bg-sky-400 disabled:bg-slate-800 text-slate-950 text-xs font-bold px-3 py-2 rounded-xl transition disabled:opacity-50"
              >
                Save
              </button>
            </div>

            {/* List of Saved Profiles */}
            <div className="space-y-1.5 max-h-[160px] overflow-y-auto pr-1">
              {savedProfiles.length === 0 ? (
                <span className="text-[9px] text-slate-500 text-center block py-4 font-mono">No custom profiles saved</span>
              ) : (
                savedProfiles.map((p) => (
                  <div
                    key={p.id}
                    onClick={() => handleLoadProfile(p)}
                    className="flex items-center justify-between bg-slate-950/60 hover:bg-slate-900/60 border border-slate-850 p-2 rounded-xl cursor-pointer transition group"
                  >
                    <div className="min-w-0 flex-1 pl-1">
                      <span className="font-semibold text-xs text-slate-300 truncate block font-display">{p.name}</span>
                      <span className="text-[9px] text-slate-500 font-mono capitalize">{p.input.memberType} • {p.input.codeStandard}</span>
                    </div>
                    <button
                      onClick={(e) => handleDeleteProfile(p.id, e)}
                      className="text-slate-500 hover:text-rose-400 p-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>

        {/* Right Dashboard Results Panel (or Report, or AI Tabs) */}
        <div className={`space-y-6 lg:col-span-8 ${activeTab !== 'overview' ? 'lg:col-span-9' : ''} print:col-span-12`}>
          
          {result && activeTab === 'overview' && (
            <div className="space-y-6">
              
              {/* Bento Grid layout for core variables */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" id="kpi-panel">
                
                {/* Grid Item 1: Status Check & Code Utilization */}
                <div className={`p-6 bento-card flex flex-col justify-between ${
                  result.passed 
                    ? 'border-emerald-500/20' 
                    : 'border-rose-500/20'
                }`}>
                  <div>
                    <span className="bento-card-header">
                      {result.passed 
                        ? <CheckCircle className="w-3.5 h-3.5 text-emerald-400" /> 
                        : <XCircle className="w-3.5 h-3.5 text-rose-400" />
                      }
                      Design Status & Code
                    </span>
                    <div className="mt-2">
                      <span className={`text-3xl font-bold tracking-tight block font-display ${result.passed ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {result.passed ? 'PASSED' : 'FAILED'}
                      </span>
                      <span className="text-[10px] text-slate-400 mt-1 block font-mono">
                        Standard: <span className="text-sky-400">{input.codeStandard}</span>
                      </span>
                    </div>
                  </div>
                  
                  {/* Utilization mini meter */}
                  <div className="mt-5 pt-3 border-t border-slate-800/50">
                    <div className="flex justify-between items-center text-[10px] font-mono text-slate-400 mb-1.5">
                      <span>Shear Utilization</span>
                      <span className={utilizationPercent > 90 ? 'text-rose-400 font-bold' : 'text-sky-400 font-bold'}>
                        {utilizationPercent.toFixed(1)}%
                      </span>
                    </div>
                    <div className="h-2 w-full bg-slate-950 rounded-full overflow-hidden border border-slate-850">
                      <div 
                        style={{ width: `${utilizationPercent}%` }}
                        className={`h-full transition-all duration-300 ${
                          utilizationPercent > 90 ? 'bg-rose-500' : 'bg-sky-400'
                        }`}
                      />
                    </div>
                  </div>
                </div>

                {/* Grid Item 2: Final Stirrup Spacing */}
                <div className="p-6 bento-card flex flex-col justify-between">
                  <div>
                    <span className="bento-card-header">Designed Spacing</span>
                    <div className="mt-2">
                      <span className="text-4xl stat-large block">
                        {result.finalSpacing} <span className="text-xs text-slate-400 font-sans">mm c/c</span>
                      </span>
                      <span className="text-[10px] text-slate-400 mt-1 block font-mono">
                        Theoretical: {result.requiredSpacing === Infinity ? 'N/A' : `${result.requiredSpacing} mm`}
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 pt-3 border-t border-slate-800/50 text-[10px] font-mono text-slate-400 leading-relaxed">
                    Legs: <span className="text-slate-200">{input.numLegs} L</span> • Dia: <span className="text-slate-200">Φ {input.linkDia} mm</span>
                    <br />
                    Total area Provided: <span className="text-sky-400 font-bold">Asv = {Math.round((input.numLegs * Math.PI * Math.pow(input.linkDia, 2) / 4))} mm²</span>
                  </div>
                </div>

                {/* Grid Item 3: Stresses & concrete limits */}
                <div className="p-6 bento-card flex flex-col justify-between">
                  <div>
                    <span className="bento-card-header">Shear Stress & Limit</span>
                    <div className="mt-2">
                      <span className="text-3xl font-bold text-slate-100 block font-mono tracking-tight text-sky-400">
                        {result.nominalShearStress.toFixed(3)} <span className="text-xs font-sans text-slate-400">MPa</span>
                      </span>
                      <span className="text-[10px] text-slate-400 mt-1 block font-mono">
                        Applied shear stress (τv = Vu / bd)
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 pt-3 border-t border-slate-800/50 text-[10px] font-mono text-slate-400 leading-relaxed">
                    Concrete τc: <span className="text-slate-200">{result.concreteShearCapacity.toFixed(3)} MPa</span>
                    <br />
                    Max capacity τc,max: <span className="text-rose-400 font-semibold">{result.maxShearCapacity.toFixed(2)} MPa</span>
                  </div>
                </div>

              </div>

              {/* Stress / Force Comparison Diagram Panel */}
              <div className="bento-card p-6 shadow-xl">
                <div className="flex justify-between items-center mb-4">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">Shear Capacity Allocation</h4>
                  <span className="text-[10px] text-slate-500 font-mono">Vu = {input.Vu} kN</span>
                </div>
                
                {/* Horizontal bar graph representing forces */}
                <div className="space-y-4">
                  {/* Concrete Vs Links comparison bar */}
                  <div>
                    <div className="flex justify-between text-xs mb-1.5 font-mono">
                      <span className="text-slate-400">Shear Force Distribution</span>
                      <span className="text-slate-300">
                        Concrete ({result.vuConcrete.toFixed(1)} kN) + Links Req ({result.vuLinksRequired.toFixed(1)} kN)
                      </span>
                    </div>
                    <div className="h-3 w-full bg-slate-950 rounded-full overflow-hidden flex border border-slate-850">
                      {/* Concrete Shear Share */}
                      <div 
                        style={{ width: `${Math.min(100, (result.vuConcrete / Math.max(1, input.Vu)) * 100)}%` }} 
                        className="bg-sky-600 transition-all duration-300"
                        title={`Concrete capacity: ${result.vuConcrete.toFixed(1)} kN`}
                      />
                      {/* Shear links required */}
                      <div 
                        style={{ width: `${Math.min(100 - (result.vuConcrete / Math.max(1, input.Vu)) * 100, (result.vuLinksRequired / Math.max(1, input.Vu)) * 100)}%` }} 
                        className="bg-amber-500 transition-all duration-300"
                        title={`Stirrups needed: ${result.vuLinksRequired.toFixed(1)} kN`}
                      />
                    </div>
                  </div>

                  {/* Detailing Capacity provided Vs Required */}
                  <div>
                    <div className="flex justify-between text-xs mb-1.5 font-mono">
                      <span className="text-slate-400">Total Provided Resistance vs Applied Force</span>
                      <span className="text-slate-300">
                        Capacity: {(result.vuConcrete + result.vuLinksCapacity).toFixed(1)} kN / Demand: {input.Vu} kN
                      </span>
                    </div>
                    <div className="h-3 w-full bg-slate-950 rounded-full overflow-hidden flex border border-slate-850">
                      {/* Concrete + Links Provided */}
                      <div 
                        style={{ width: `${Math.min(100, ((result.vuConcrete + result.vuLinksCapacity) / Math.max(1, input.Vu)) * 100)}%` }} 
                        className={`transition-all duration-300 ${
                          result.passed ? 'bg-emerald-500' : 'bg-rose-500'
                        }`}
                        title={`Total capacity provided: ${(result.vuConcrete + result.vuLinksCapacity).toFixed(1)} kN`}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Dynamic cross-section detailing diagram */}
              <CrossSectionDiagram input={input} result={result} />

              {/* Quick Detailing Summary checklist */}
              <div className="bento-card p-6 shadow-xl">
                <h4 className="text-sm font-semibold text-slate-100 mb-4 font-display">Quick Detailing Rules Verification</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {result.checks.slice(0, 4).map((chk, idx) => (
                    <div key={idx} className="bg-slate-950/60 p-4 rounded-xl border border-slate-850/60 flex items-center justify-between">
                      <div>
                        <span className="text-xs font-semibold text-slate-200 block font-display">{chk.title}</span>
                        <span className="text-[10px] text-slate-500 block mt-0.5 font-mono">Value: {chk.value} ({chk.limit})</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[9px] font-mono bg-slate-900 text-slate-400 px-1.5 py-0.5 rounded border border-slate-800">
                          {chk.clause}
                        </span>
                        {chk.passed ? (
                          <span className="text-emerald-400 bg-emerald-950/40 p-1 rounded-full">
                            <CheckCircle className="w-4 h-4" />
                          </span>
                        ) : (
                          <span className="text-rose-400 bg-rose-950/40 p-1 rounded-full">
                            <XCircle className="w-4 h-4" />
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                
                <div className="mt-5 text-center">
                  <button
                    onClick={() => setActiveTab('report')}
                    className="text-xs font-semibold text-sky-400 hover:text-sky-300 transition"
                  >
                    View detailed calculation steps & formulas &rarr;
                  </button>
                </div>
              </div>

            </div>
          )}

          {result && activeTab === 'report' && (
            <DetailedReport input={input} result={result} />
          )}

          {result && activeTab === 'ai' && (
            <AISmartReviewer input={input} result={result} />
          )}

        </div>

      </main>

      {/* Professional Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 py-6 text-center text-xs text-slate-500 mt-auto print:hidden">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <span>&copy; {new Date().getFullYear()} STRUC-SHEAR Detailing Engine</span>
          <span className="flex items-center gap-1.5 text-slate-400">
            <Sparkles className="w-3.5 h-3.5 text-sky-400" /> Powered by Gemini AI Expert Reviewer & Explainer
          </span>
        </div>
      </footer>

    </div>
  );
}
