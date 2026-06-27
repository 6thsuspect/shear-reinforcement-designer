import { DesignInput, CalculationResult, SpacingCheck, CalculationStep } from '../types';

// IS 456:2000 Table 19: Design Shear Strength of Concrete, tau_c (N/mm^2)
const ptValues = [0.15, 0.25, 0.50, 0.75, 1.00, 1.25, 1.50, 1.75, 2.00, 2.25, 2.50, 2.75, 3.00];
const tau_c_table: { [grade: number]: number[] } = {
  15: [0.28, 0.35, 0.46, 0.54, 0.60, 0.64, 0.68, 0.71, 0.71, 0.71, 0.71, 0.71, 0.71],
  20: [0.28, 0.36, 0.48, 0.56, 0.62, 0.67, 0.72, 0.75, 0.79, 0.81, 0.82, 0.82, 0.82],
  25: [0.29, 0.36, 0.49, 0.57, 0.64, 0.70, 0.74, 0.78, 0.82, 0.85, 0.88, 0.90, 0.92],
  30: [0.29, 0.37, 0.50, 0.59, 0.66, 0.71, 0.76, 0.80, 0.84, 0.88, 0.91, 0.94, 0.96],
  35: [0.29, 0.37, 0.50, 0.59, 0.67, 0.73, 0.78, 0.82, 0.86, 0.90, 0.93, 0.96, 0.99],
  40: [0.30, 0.38, 0.51, 0.60, 0.68, 0.74, 0.79, 0.84, 0.88, 0.92, 0.95, 0.98, 1.01] // used for M40 and above
};

export function getTauCMax(fck: number): number {
  if (fck < 15) return 1.6;
  if (fck === 15) return 1.6;
  if (fck === 20) return 2.8;
  if (fck === 25) return 3.1;
  if (fck === 30) return 3.5;
  if (fck === 35) return 3.7;
  return 4.0; // M40 and above
}

export function getTauC(fck: number, pt: number): number {
  // Clamp pt
  const ptClamp = Math.max(0.15, Math.min(3.0, pt));
  
  // Find fck key
  const availableGrades = [15, 20, 25, 30, 35, 40];
  let gradeLower = 15;
  let gradeUpper = 15;
  
  if (fck <= 15) {
    gradeLower = 15;
    gradeUpper = 15;
  } else if (fck >= 40) {
    gradeLower = 40;
    gradeUpper = 40;
  } else {
    for (let i = 0; i < availableGrades.length - 1; i++) {
      if (fck >= availableGrades[i] && fck <= availableGrades[i+1]) {
        gradeLower = availableGrades[i];
        gradeUpper = availableGrades[i+1];
        break;
      }
    }
  }

  // Find pt indices
  let ptIndexLower = 0;
  let ptIndexUpper = 0;
  for (let i = 0; i < ptValues.length - 1; i++) {
    if (ptClamp >= ptValues[i] && ptClamp <= ptValues[i+1]) {
      ptIndexLower = i;
      ptIndexUpper = i + 1;
      break;
    }
  }

  // Interpolate for lower grade
  const tau_c_gradeL_ptL = tau_c_table[gradeLower][ptIndexLower];
  const tau_c_gradeL_ptU = tau_c_table[gradeLower][ptIndexUpper];
  const ptL = ptValues[ptIndexLower];
  const ptU = ptValues[ptIndexUpper];
  
  let tau_c_gradeL = tau_c_gradeL_ptL;
  if (ptU !== ptL) {
    tau_c_gradeL = tau_c_gradeL_ptL + (tau_c_gradeL_ptU - tau_c_gradeL_ptL) * (ptClamp - ptL) / (ptU - ptL);
  }

  // Interpolate for upper grade
  const tau_c_gradeU_ptL = tau_c_table[gradeUpper][ptIndexLower];
  const tau_c_gradeU_ptU = tau_c_table[gradeUpper][ptIndexUpper];
  
  let tau_c_gradeU = tau_c_gradeU_ptL;
  if (ptU !== ptL) {
    tau_c_gradeU = tau_c_gradeU_ptL + (tau_c_gradeU_ptU - tau_c_gradeU_ptL) * (ptClamp - ptL) / (ptU - ptL);
  }

  // Interpolate across grades
  if (gradeUpper === gradeLower) {
    return Number(tau_c_gradeL.toFixed(3));
  }
  
  const tau_c = tau_c_gradeL + (tau_c_gradeU - tau_c_gradeL) * (fck - gradeLower) / (gradeUpper - gradeLower);
  return Number(tau_c.toFixed(3));
}

export function designIS456(input: DesignInput): CalculationResult {
  const { b, D, d, Vu, Pu, fck, fy, fyv, barDiaLong, numBarsLong, linkDia, numLegs, isDuctileDetailing, memberType } = input;
  
  const checks: SpacingCheck[] = [];
  const formulaSteps: CalculationStep[] = [];
  
  // 1. Cross-section Area and Longitudinal Reinforcement Ratio
  const Ag = b * D; // gross area (mm^2)
  const ast = numBarsLong * (Math.PI * Math.pow(barDiaLong, 2)) / 4;
  const pt = (ast / (b * d)) * 100;
  
  formulaSteps.push({
    equation: `A_{st} = n_b \\times \\frac{\\pi \\phi^2}{4} = ${numBarsLong} \\times \\frac{\\pi \\times ${barDiaLong}^2}{4} = ${ast.toFixed(1)} \\text{ mm}^2`,
    description: "Area of tension reinforcement provided",
    clause: "Clause 26.5.1.1"
  });
  formulaSteps.push({
    equation: `p_t = \\frac{100 A_{st}}{b \\cdot d} = \\frac{100 \\times ${ast.toFixed(1)}}{${b} \\times ${d}} = ${pt.toFixed(3)}\\%`,
    description: "Percentage of longitudinal tension reinforcement",
    clause: "Clause 40.2.1"
  });

  // 2. Shear Stress calculations
  const tau_v = (Vu * 1000) / (b * d);
  formulaSteps.push({
    equation: `\\tau_v = \\frac{V_u}{b \\cdot d} = \\frac{${Vu} \\times 1000}{${b} \\times ${d}} = ${tau_v.toFixed(3)} \\text{ N/mm}^2`,
    description: "Nominal shear stress",
    clause: "Clause 40.1"
  });

  const tau_c_max = getTauCMax(fck);
  formulaSteps.push({
    equation: `\\tau_{c,max} = ${tau_c_max.toFixed(2)} \\text{ N/mm}^2`,
    description: `Maximum shear stress limit for Concrete Grade M${fck}`,
    clause: "Clause 40.2.3, Table 20"
  });

  // 3. Concrete shear strength tau_c
  let baseTauC = getTauC(fck, pt);
  let delta = 1.0;
  
  if (memberType === 'column' || Pu > 0) {
    // Enhancement factor for axial compression
    delta = 1 + (3 * (Pu * 1000)) / (Ag * fck);
    if (delta > 1.5) delta = 1.5;
    if (delta < 1.0) delta = 1.0; // compression only
    
    formulaSteps.push({
      equation: `\\delta = 1 + \\frac{3 P_u}{A_g \\cdot f_{ck}} = 1 + \\frac{3 \\times ${Pu} \\times 1000}{${Ag} \\times ${fck}} = ${delta.toFixed(3)} \\le 1.5`,
      description: "Shear strength enhancement factor due to axial compression",
      clause: "Clause 40.2.2"
    });
  }

  const tau_c = baseTauC * delta;
  formulaSteps.push({
    equation: `\\tau_c = \\tau_{c,base} \\times \\delta = ${baseTauC.toFixed(3)} \\times ${delta.toFixed(2)} = ${tau_c.toFixed(3)} \\text{ N/mm}^2`,
    description: "Design shear strength of concrete",
    clause: "Clause 40.2.1, Table 19"
  });

  // 4. Shear force carried by concrete and remaining for links
  const Vc = (tau_c * b * d) / 1000; // kN
  let Vus = Vu - Vc;
  if (Vus < 0) Vus = 0;

  formulaSteps.push({
    equation: `V_c = \\frac{\\tau_c \\cdot b \\cdot d}{1000} = \\frac{${tau_c.toFixed(3)} \\times ${b} \\times ${d}}{1000} = ${Vc.toFixed(2)} \\text{ kN}`,
    description: "Shear capacity of concrete section",
    clause: "Clause 40.2"
  });
  formulaSteps.push({
    equation: `V_{us} = V_u - V_c = ${Vu} - ${Vc.toFixed(2)} = ${Vus.toFixed(2)} \\text{ kN}`,
    description: "Net shear force to be carried by shear reinforcement",
    clause: "Clause 40.4"
  });

  // 5. Stirrup properties
  const asv = numLegs * (Math.PI * Math.pow(linkDia, 2)) / 4;
  formulaSteps.push({
    equation: `A_{sv} = n_l \\times \\frac{\\pi \\phi_w^2}{4} = ${numLegs} \\times \\frac{\\pi \\times ${linkDia}^2}{4} = ${asv.toFixed(1)} \\text{ mm}^2`,
    description: "Area of shear links per cross-section",
    clause: "Clause 40.4"
  });

  // 6. Check limits and design spacing
  let passed = true;
  let message = "Shear design completed successfully.";
  
  if (tau_v > tau_c_max) {
    passed = false;
    message = `Shear stress exceeds maximum limit (\\tau_v = ${tau_v.toFixed(2)} > \\tau_{c,max} = ${tau_c_max.toFixed(2)} MPa). Section dimensions must be increased!`;
    return {
      passed,
      message,
      nominalShearStress: tau_v,
      maxShearCapacity: tau_c_max,
      concreteShearCapacity: tau_c,
      requiredSpacing: 0,
      maxCodeSpacing: 0,
      finalSpacing: 0,
      asvProvided: asv,
      asvOverS: 0,
      asvOverS_provided: 0,
      vuTotal: Vu,
      vuConcrete: Vc,
      vuLinksRequired: Vus,
      vuLinksCapacity: 0,
      checks: [],
      formulaSteps
    };
  }

  // Spacing limits calculations
  let s_required = Infinity;
  if (tau_v > tau_c) {
    // Shear reinforcement required
    s_required = (0.87 * fyv * asv * d) / (Vus * 1000);
    formulaSteps.push({
      equation: `s_{req} = \\frac{0.87 f_{yv} A_{sv} d}{V_{us}} = \\frac{0.87 \\times ${fyv} \\times ${asv.toFixed(1)} \\times ${d}}{${Vus.toFixed(2)} \\times 1000} = ${s_required.toFixed(1)} \\text{ mm}`,
      description: "Required spacing for shear strength",
      clause: "Clause 40.4"
    });
  } else {
    formulaSteps.push({
      equation: `s_{req} = \\infty \\text{ mm} \\quad (\\tau_v \\le \\tau_c)`,
      description: "No nominal shear reinforcement required by design, minimum shear reinforcement governs",
      clause: "Clause 40.3"
    });
  }

  // Code Spacing Limits:
  // Limit 1: Minimum shear reinforcement constraint (Clause 26.5.1.6)
  // A_sv / (b * s) >= 0.4 / f_yv  ==>  s_min_reinforce <= 0.87 * f_yv * A_sv / (0.4 * b)
  // Wait, let's look at Clause 26.5.1.6: A_sv / (b * s_v) >= 0.4 / (0.87 * f_yv) [or f_yv as per some publications, IS code uses f_y]
  // In IS 456 Clause 26.5.1.6: A_sv / (b * s_v) >= 0.4 / (0.87 * f_y). Yes! It's 0.87 * f_y. Let's write that.
  const s_min_reinforce = (0.87 * fyv * asv) / (0.4 * b);
  formulaSteps.push({
    equation: `s_{min\\_reinf} = \\frac{0.87 f_{yv} A_{sv}}{0.4 b} = \\frac{0.87 \\times ${fyv} \\times ${asv.toFixed(1)}}{0.4 \\times ${b}} = ${s_min_reinforce.toFixed(1)} \\text{ mm}`,
    description: "Spacing limit to satisfy minimum shear reinforcement criteria",
    clause: "Clause 26.5.1.6"
  });

  // Limit 2: Maximum spacing (Clause 26.5.1.5)
  // lesser of 0.75 * d or 300 mm
  const max_spacing_d = 0.75 * d;
  const s_max_limit = Math.min(max_spacing_d, 300);
  
  formulaSteps.push({
    equation: `s_{max\\_code} = \\min(0.75 d, 300) = \\min(${max_spacing_d.toFixed(1)}, 300) = ${s_max_limit} \\text{ mm}`,
    description: "Maximum shear link spacing limit",
    clause: "Clause 26.5.1.5"
  });

  // Limit 3: IS 13920 Ductile Detailing
  let s_ductile = Infinity;
  if (isDuctileDetailing) {
    if (memberType === 'beam') {
      // For Beams (Clause 6.3.5): Stirrups shall be spaced at <= d/4, 8 * dia of smallest longitudinal bar, or 100mm in support zone (2d)
      const lim_d4 = d / 4;
      const lim_8db = 8 * barDiaLong;
      s_ductile = Math.min(lim_d4, lim_8db, 100);
      
      formulaSteps.push({
        equation: `s_{ductile\\_beam} = \\min(d/4, 8 \\phi_l, 100) = \\min(${lim_d4.toFixed(1)}, ${lim_8db.toFixed(1)}, 100) = ${s_ductile.toFixed(1)} \\text{ mm}`,
        description: "Ductile stirrup spacing limit in the critical support region (2d from face)",
        clause: "IS 13920:2016 Clause 6.3.5"
      });
    } else {
      // For Columns (Clause 8.1.2): Hoop spacing in confining zone <= 1/4 of minimum dimension, 6 * dia of smallest longitudinal bar, or 100mm to 150mm
      const lim_dim4 = b / 4;
      const lim_6db = 6 * barDiaLong;
      s_ductile = Math.min(lim_dim4, lim_6db, 100);
      
      formulaSteps.push({
        equation: `s_{ductile\\_col} = \\min(b/4, 6 \\phi_l, 100) = \\min(${lim_dim4.toFixed(1)}, ${lim_6db.toFixed(1)}, 100) = ${s_ductile.toFixed(1)} \\text{ mm}`,
        description: "Ductile hoop spacing limit in the critical confining region",
        clause: "IS 13920:2016 Clause 8.1.2"
      });
    }
  }

  // Final Governing Spacing
  const maxCodeSpacing = Math.min(s_min_reinforce, s_max_limit, s_ductile);
  const rawFinalSpacing = Math.min(s_required, maxCodeSpacing);
  
  // Round down to nearest 5 mm to be practical for sites
  let finalSpacing = Math.floor(rawFinalSpacing / 5) * 5;
  if (finalSpacing < 50) finalSpacing = 50; // minimum practical spacing (50 mm)
  if (finalSpacing > 300) finalSpacing = 300; // Cap at 300 mm for typical shear reinforcement

  // Formulate Spacing Checks lists
  checks.push({
    title: "Required Spacing by Strength",
    value: `${s_required === Infinity ? "N/A" : s_required.toFixed(1) + " mm"}`,
    limit: `Calculated from design shear force (${Vus.toFixed(1)} kN)`,
    passed: s_required >= finalSpacing,
    clause: "Clause 40.4"
  });
  
  checks.push({
    title: "Minimum Shear Reinforcement",
    value: `${s_min_reinforce.toFixed(1)} mm`,
    limit: "Governs minimum web steel steel ratio",
    passed: s_min_reinforce >= finalSpacing,
    clause: "Clause 26.5.1.6"
  });

  checks.push({
    title: "Maximum Spacing Limit (0.75d)",
    value: `${max_spacing_d.toFixed(1)} mm`,
    limit: "Must be <= 0.75 * effective depth",
    passed: max_spacing_d >= finalSpacing,
    clause: "Clause 26.5.1.5"
  });

  checks.push({
    title: "Absolute Maximum Limit",
    value: "300 mm",
    limit: "Must be <= 300 mm",
    passed: 300 >= finalSpacing,
    clause: "Clause 26.5.1.5"
  });

  if (isDuctileDetailing) {
    checks.push({
      title: "Ductile Detailing (Seismic Zone)",
      value: `${s_ductile.toFixed(1)} mm`,
      limit: `Governs critical regions (Support / Confining zones)`,
      passed: s_ductile >= finalSpacing,
      clause: memberType === 'beam' ? "IS 13920 Cl. 6.3.5" : "IS 13920 Cl. 8.1.2"
    });
  }

  // Calculate actual shear resistance of links provided
  const v_s_capacity = (0.87 * fyv * asv * d / finalSpacing) / 1000; // kN
  const total_v_capacity = Vc + v_s_capacity;

  formulaSteps.push({
    equation: `s_{final} = ${finalSpacing} \\text{ mm}`,
    description: "Rounded down to nearest 5 mm for site execution",
    clause: "Execution detailing guideline"
  });
  
  formulaSteps.push({
    equation: `V_{s,prov} = \\frac{0.87 f_{yv} A_{sv} d}{s_{prov} \\times 1000} = \\frac{0.87 \\times ${fyv} \\times ${asv.toFixed(1)} \\times ${d}}{${finalSpacing} \\times 1000} = ${v_s_capacity.toFixed(2)} \\text{ kN}`,
    description: "Shear capacity of provided stirrups",
    clause: "Clause 40.4"
  });
  
  formulaSteps.push({
    equation: `V_{R,tot} = V_c + V_{s,prov} = ${Vc.toFixed(2)} + ${v_s_capacity.toFixed(2)} = ${total_v_capacity.toFixed(2)} \\text{ kN} \\ge V_u \\; (${Vu} \\text{ kN})`,
    description: "Total nominal shear resistance of concrete and links",
    clause: "Clause 40.4"
  });

  return {
    passed: total_v_capacity >= Vu,
    message: total_v_capacity >= Vu 
      ? `Shear reinforcement design passes. Provide ${numLegs}-legged stirrups of Φ${linkDia} mm at ${finalSpacing} mm c/c.`
      : `Shear design fails. Capacity (${total_v_capacity.toFixed(1)} kN) is less than required factored shear (${Vu} kN).`,
    nominalShearStress: tau_v,
    maxShearCapacity: tau_c_max,
    concreteShearCapacity: tau_c,
    enhancementFactor: delta,
    requiredSpacing: Number(s_required.toFixed(1)),
    maxCodeSpacing: Number(maxCodeSpacing.toFixed(1)),
    finalSpacing,
    asvProvided: asv,
    asvOverS: Number((asv / s_required).toFixed(4)),
    asvOverS_provided: Number((asv / finalSpacing).toFixed(4)),
    vuTotal: Vu,
    vuConcrete: Vc,
    vuLinksRequired: Vus,
    vuLinksCapacity: v_s_capacity,
    checks,
    formulaSteps
  };
}
