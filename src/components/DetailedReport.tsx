import React from 'react';
import { DesignInput, CalculationResult } from '../types';
import { Printer, CheckCircle, XCircle } from 'lucide-react';

interface ReportProps {
  input: DesignInput;
  result: CalculationResult;
}

export default function DetailedReport({ input, result }: ReportProps) {
  const { b, D, d, Vu, Pu, fck, fy, fyv, barDiaLong, numBarsLong, linkDia, numLegs, codeStandard, isDuctileDetailing, memberType } = input;
  const { nominalShearStress, concreteShearCapacity, maxShearCapacity, finalSpacing, checks, formulaSteps, passed } = result;

  const handlePrint = () => {
    window.print();
  };

  // Convert CodeStandard ID to full title
  const getStandardTitle = () => {
    switch (codeStandard) {
      case 'IS456':
        return `IS 456:2000 ${isDuctileDetailing ? '& IS 13920:2016 (Ductile Detailing)' : ''}`;
      case 'IRC112':
        return 'IRC:112:2020 (Unified Concrete Road Bridge Code)';
      case 'IRS':
        return 'IRS Concrete Bridge Code (Railway Standard)';
      default:
        return codeStandard;
    }
  };

  return (
    <div className="bento-card p-6" id="detailed-report-panel">
      
      {/* Report Actions Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-800/60 pb-4 mb-6 print:hidden">
        <div>
          <h3 className="text-lg font-semibold text-slate-100 font-display">Detailed Calculation Sheets</h3>
          <p className="text-xs text-slate-400 mt-1">Verifiable calculations showing individual code clauses & parameters</p>
        </div>
        <button
          onClick={handlePrint}
          className="mt-3 sm:mt-0 inline-flex items-center gap-2 bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold px-4 py-2.5 rounded-xl transition shadow-md active:scale-95"
        >
          <Printer className="w-4 h-4" />
          Print Calculation Report (PDF)
        </button>
      </div>

      {/* Actual Print Content Wrapper */}
      <div className="print:bg-white print:text-slate-900 print:p-8 rounded-lg">
        
        {/* Printable Letterhead Header */}
        <div className="hidden print:flex justify-between items-start border-b-2 border-slate-800 pb-4 mb-6">
          <div>
            <h2 className="text-xl font-bold text-slate-900">SHEAR REINFORCEMENT DESIGN CALCULATION REPORT</h2>
            <p className="text-xs text-slate-600 mt-1">Designed with Automated Shear reinforcement Detailing System</p>
          </div>
          <div className="text-right">
            <span className="text-xs font-mono text-slate-600">Date: {new Date().toLocaleDateString()}</span>
          </div>
        </div>

        {/* Project & Code Summary Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-950 print:bg-slate-50 border border-slate-800 print:border-slate-300 p-5 rounded-xl mb-6">
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 print:text-slate-500">Design Specifications</h4>
            <div className="grid grid-cols-2 gap-x-4 gap-y-2 mt-3 text-sm">
              <span className="text-slate-400 print:text-slate-600">Design Standard:</span>
              <span className="font-semibold text-slate-200 print:text-slate-900">{getStandardTitle()}</span>
              
              <span className="text-slate-400 print:text-slate-600">Member Type:</span>
              <span className="font-semibold text-slate-200 print:text-slate-900 capitalize">{memberType}</span>

              <span className="text-slate-400 print:text-slate-600">Section Width (b):</span>
              <span className="font-mono text-slate-200 print:text-slate-900">{b} mm</span>

              <span className="text-slate-400 print:text-slate-600">Effective Depth (d):</span>
              <span className="font-mono text-slate-200 print:text-slate-900">{d} mm</span>

              <span className="text-slate-400 print:text-slate-600">Total Depth (D):</span>
              <span className="font-mono text-slate-200 print:text-slate-900">{D} mm</span>
            </div>
          </div>
          
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 print:text-slate-500">Design Forces & Materials</h4>
            <div className="grid grid-cols-2 gap-x-4 gap-y-2 mt-3 text-sm">
              <span className="text-slate-400 print:text-slate-600">Factored Shear (Vu):</span>
              <span className="font-mono font-semibold text-amber-400 print:text-amber-700">{Vu} kN</span>

              <span className="text-slate-400 print:text-slate-600">Axial Force (Pu):</span>
              <span className="font-mono text-slate-200 print:text-slate-900">{Pu} kN</span>

              <span className="text-slate-400 print:text-slate-600">Concrete Grade:</span>
              <span className="font-semibold text-slate-200 print:text-slate-900">M{fck} (or fck={fck} MPa)</span>

              <span className="text-slate-400 print:text-slate-600">Main Steel Yield (fy):</span>
              <span className="font-mono text-slate-200 print:text-slate-900">{fy} MPa</span>

              <span className="text-slate-400 print:text-slate-600">Shear Steel Yield (fyv):</span>
              <span className="font-mono text-slate-200 print:text-slate-900">{fyv} MPa</span>
            </div>
          </div>
        </div>

        {/* Detailing Result Banner */}
        <div className={`p-4 rounded-xl flex items-start gap-3 border ${
          passed 
            ? 'bg-emerald-950/30 print:bg-emerald-50 border-emerald-800 print:border-emerald-200 text-emerald-200 print:text-emerald-800' 
            : 'bg-rose-950/30 print:bg-rose-50 border-rose-800 print:border-rose-200 text-rose-200 print:text-rose-800'
        } mb-6`}>
          {passed ? <CheckCircle className="w-5 h-5 mt-0.5 shrink-0" /> : <XCircle className="w-5 h-5 mt-0.5 shrink-0" />}
          <div>
            <div className="font-semibold text-base">DESIGN STATUS: {passed ? 'PASSED' : 'FAILED'}</div>
            <p className="text-sm mt-1">{result.message}</p>
          </div>
        </div>

        {/* Math steps sequence */}
        <div className="mb-8">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 print:text-slate-500 mb-4 pb-1 border-b border-slate-800 print:border-slate-300">
            Design Calculation Steps & Formulas
          </h4>
          
          <div className="space-y-6">
            {formulaSteps.map((step, idx) => (
              <div 
                key={idx} 
                className="bg-slate-950/50 print:bg-slate-50/50 border border-slate-800/40 print:border-slate-200 p-4 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex-1">
                  <div className="text-xs font-mono text-slate-500 print:text-slate-500 flex items-center gap-1.5 mb-1.5">
                    <span>STEP {idx + 1}:</span>
                    <span>{step.description}</span>
                  </div>
                  
                  {/* Styled inline Math block representation */}
                  <div className="bg-slate-950 print:bg-white border border-slate-800 print:border-slate-100 py-3 px-4 rounded-lg font-mono text-sm overflow-x-auto text-indigo-300 print:text-indigo-800 shadow-inner">
                    {step.equation}
                  </div>
                </div>
                
                {/* Clause or Result Summary */}
                <div className="md:text-right shrink-0">
                  <span className="text-[10px] font-mono uppercase bg-slate-800 print:bg-slate-200 text-slate-300 print:text-slate-700 px-2.5 py-1 rounded-md block mb-1">
                    {step.clause || "Design Rule"}
                  </span>
                  <div className="text-xs font-bold text-slate-300 print:text-slate-800">
                    {step.result || "Calculated"}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Code checks Checklist table */}
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 print:text-slate-500 mb-4 pb-1 border-b border-slate-800 print:border-slate-300">
            Spacing Detailing Checklist (Code Checks)
          </h4>
          
          <div className="overflow-x-auto border border-slate-800 print:border-slate-300 rounded-xl">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-950 print:bg-slate-100 text-slate-400 print:text-slate-600 border-b border-slate-800 print:border-slate-300">
                  <th className="p-3 pl-4 font-semibold text-xs uppercase tracking-wider">Detatiling Parameter</th>
                  <th className="p-3 font-semibold text-xs uppercase tracking-wider">Formula / Reference</th>
                  <th className="p-3 font-semibold text-xs uppercase tracking-wider">Clause</th>
                  <th className="p-3 font-semibold text-xs uppercase tracking-wider text-right pr-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 print:divide-slate-200">
                {checks.map((chk, idx) => (
                  <tr key={idx} className="hover:bg-slate-900/20 print:hover:bg-slate-50/50">
                    <td className="p-3 pl-4 font-medium text-slate-200 print:text-slate-800">{chk.title}</td>
                    <td className="p-3 font-mono text-xs text-slate-400 print:text-slate-600">
                      Value: <span className="font-semibold text-slate-200 print:text-slate-900">{chk.value}</span>
                      <br />
                      <span className="text-[10px] text-slate-500">{chk.limit}</span>
                    </td>
                    <td className="p-3">
                      <span className="text-xs font-mono text-indigo-400 print:text-indigo-700 bg-indigo-950/40 print:bg-indigo-50 px-2 py-0.5 rounded border border-indigo-900/30 print:border-indigo-100">
                        {chk.clause}
                      </span>
                    </td>
                    <td className="p-3 text-right pr-4">
                      <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded-full ${
                        chk.passed 
                          ? 'bg-emerald-950/50 text-emerald-400 print:bg-emerald-100 print:text-emerald-700' 
                          : 'bg-rose-950/50 text-rose-400 print:bg-rose-100 print:text-rose-700'
                      }`}>
                        {chk.passed ? 'Satisfied' : 'Failed'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Signoff details for print */}
        <div className="hidden print:grid grid-cols-2 gap-8 mt-20 pt-10 border-t border-slate-300">
          <div className="text-center">
            <div className="h-16 flex items-end justify-center">
              <span className="text-slate-300 text-xs italic">Auto-detailing stamp</span>
            </div>
            <div className="border-t border-slate-400 w-48 mx-auto mt-2 pt-1 text-xs font-semibold text-slate-700">
              Prepared By (Design Engine)
            </div>
          </div>
          <div className="text-center">
            <div className="h-16 flex items-end justify-center"></div>
            <div className="border-t border-slate-400 w-48 mx-auto mt-2 pt-1 text-xs font-semibold text-slate-700">
              Approved By (Lead Engineer)
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
