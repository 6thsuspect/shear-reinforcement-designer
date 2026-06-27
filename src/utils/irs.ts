import { DesignInput, CalculationResult, SpacingCheck, CalculationStep } from '../types';

// IRS Concrete Bridge Code Table 17: Design Shear Strength of Concrete, tau_c (N/mm^2)
const ptValuesIRS = [0.15, 0.25, 0.50, 0.75, 1.00, 1.25, 1.50, 1.75, 2.00, 2.25, 2.50, 2.75, 3.00];
const tau_c_table_irs: { [grade: number]: number[] } = {
  20: [0.24, 0.32, 0.43, 0.51, 0.57, 0.62, 0.66, 0.70, 0.73, 0.76, 0.79, 0.81, 0.83],
  25: [0.25, 0.33, 0.45, 0.53, 0.60, 0.65, 0.70, 0.74, 0.78, 0.81, 0.84, 0.87, 0.89],
  30: [0.26, 0.34, 0.46, 0.55, 0.62, 0.68, 0.73, 0.77, 0.81, 0.85, 0.88, 0.91, 0.94],
  35: [0.27, 0.35, 0.47, 0.56, 0.64, 0.70, 0.75, 0.80, 0.84, 0.88, 0.91, 0.94, 0.97],
  40: [0.28, 0.36, 0.49, 0.58, 0.66, 0.72, 0.77, 0.82, 0.86, 0.90, 0.94, 0.97, 1.01],
  45: [0.28, 0.37, 0.50, 0.59, 0.67, 0.73, 0.79, 0.84, 0.88, 0.93, 0.96, 1.00, 1.04],
  50: [0.29, 0.37, 0.51, 0.60, 0.68, 0.74, 0.80, 0.85, 0.90, 0.95, 0.98, 1.02, 1.06] // used for M50 and above
};

export function getTauCMaxIRS(fck: number): number {
  if (fck <= 20) return 1.8;
  if (fck === 25) return 2.2;
  if (fck === 30) return 2.5;
  if (fck === 35) return 2.8;
  if (fck === 40) return 3.1;
  if (fck === 45) return 3.4;
  return 3.5; // M50 and above
}

export function getTauCIRS(fck: number, pt: number): number {
  // Clamp pt
  const ptClamp = Math.max(0.15, Math.min(3.0, pt));
  
  // Find fck key
  const availableGrades = [20, 25, 30, 35, 40, 45, 50];
  let gradeLower = 20;
  let gradeUpper = 20;
  
  if (fck <= 20) {
    gradeLower = 20;
    gradeUpper = 20;
  } else if (fck >= 50) {
    gradeLower = 50;
    gradeUpper = 50;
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
  for (let i = 0; i < ptValuesIRS.length - 1; i++) {
    if (ptClamp >= ptValuesIRS[i] && ptClamp <= ptValuesIRS[i+1]) {
      ptIndexLower = i;
      ptIndexUpper = i + 1;
      break;
    }
  }

  // Interpolate for lower grade
  const tau_c_gradeL_ptL = tau_c_table_irs[gradeLower][ptIndexLower];
  const tau_c_gradeL_ptU = tau_c_table_irs[gradeLower][ptIndexUpper];
  const ptL = ptValuesIRS[ptIndexLower];
  const ptU = ptValuesIRS[ptIndexUpper];
  
  let tau_c_gradeL = tau_c_gradeL_ptL;
  if (ptU !== ptL) {
    tau_c_gradeL = tau_c_gradeL_ptL + (tau_c_gradeL_ptU - tau_c_gradeL_ptL) * (ptClamp - ptL) / (ptU - ptL);
  }

  // Interpolate for upper grade
  const tau_c_gradeU_ptL = tau_c_table_irs[gradeUpper][ptIndexLower];
  const tau_c_gradeU_ptU = tau_c_table_irs[gradeUpper][ptIndexUpper];
  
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

export function designIRS(input: DesignInput): CalculationResult {
  const { b, D, d, Vu, Pu, fck, fy, fyv, barDiaLong, numBarsLong, linkDia, numLegs, memberType } = input;
  
  const checks: SpacingCheck[] = [];
  const formulaSteps: CalculationStep[] = [];

  // Cross-section area and longitudinal steel
  const Ag = b * D;
  const ast = numBarsLong * (Math.PI * Math.pow(barDiaLong, 2)) / 4;
  const pt = (ast / (b * d)) * 100;
  
  formulaSteps.push({
    equation: `A_{st} = n_b \\times \\frac{\\pi \\phi^2}{4} = ${numBarsLong} \\times \\frac{\\pi \\times ${barDiaLong}^2}{4} = ${ast.toFixed(1)} \\text{ mm}^2`,
    description: "Area of longitudinal tension steel",
    clause: "IRS CBC Clause 15.9.4.1"
  });
  formulaSteps.push({
    equation: `p_t = \\frac{100 A_{st}}{b \\cdot d} = \\frac{100 \\times ${ast.toFixed(1)}}{${b} \\times ${d}} = ${pt.toFixed(3)}\\%`,
    description: "Tension steel percentage ratio",
    clause: "IRS CBC Clause 15.9.4.1"
  });

  // Shear Stress
  const tau_v = (Vu * 1000) / (b * d);
  formulaSteps.push({
    equation: `\\tau_v = \\frac{V_u}{b \\cdot d} = \\frac{${Vu} \\times 1000}{${b} \\times ${d}} = ${tau_v.toFixed(3)} \\text{ N/mm}^2`,
    description: "Nominal shear stress in member",
    clause: "IRS CBC Clause 15.9.1"
  });

  const tau_c_max = getTauCMaxIRS(fck);
  formulaSteps.push({
    equation: `\\tau_{c,max} = ${tau_c_max.toFixed(2)} \\text{ N/mm}^2`,
    description: `Maximum shear stress limit for Concrete Grade M${fck}`,
    clause: "IRS CBC Clause 15.9.4.1, Table 18"
  });

  // IRS Table 17 shear capacity
  const baseTauC = getTauCIRS(fck, pt);
  let delta = 1.0;
  
  if (memberType === 'column' || Pu > 0) {
    // Enhancement factor for axial compression
    delta = 1 + (3 * (Pu * 1000)) / (Ag * fck);
    if (delta > 1.5) delta = 1.5;
    if (delta < 1.0) delta = 1.0;
    
    formulaSteps.push({
      equation: `\\delta = 1 + \\frac{3 P_u}{A_g \\cdot f_{ck}} = 1 + \\frac{3 \\times ${Pu} \\times 1000}{${Ag} \\times ${fck}} = ${delta.toFixed(3)} \\le 1.5`,
      description: "Shear strength enhancement factor due to axial compression",
      clause: "IRS CBC Clause 15.9.4.2 (Modified)"
    });
  }

  const tau_c = baseTauC * delta;
  formulaSteps.push({
    equation: `\\tau_c = \\tau_{c,base} \\times \\delta = ${baseTauC.toFixed(3)} \\times ${delta.toFixed(2)} = ${tau_c.toFixed(3)} \\text{ N/mm}^2`,
    description: "Design shear strength of concrete",
    clause: "IRS CBC Clause 15.9.4.1, Table 17"
  });

  // Shear force carried by concrete and remaining for links
  const Vc = (tau_c * b * d) / 1000; // kN
  let Vus = Vu - Vc;
  if (Vus < 0) Vus = 0;

  formulaSteps.push({
    equation: `V_c = \\frac{\\tau_c \\cdot b \\cdot d}{1000} = \\frac{${tau_c.toFixed(3)} \\times ${b} \\times ${d}}{1000} = ${Vc.toFixed(2)} \\text{ kN}`,
    description: "Shear capacity of concrete section",
    clause: "IRS CBC Clause 15.9.4.1"
  });
  formulaSteps.push({
    equation: `V_{us} = V_u - V_c = ${Vu} - ${Vc.toFixed(2)} = ${Vus.toFixed(2)} \\text{ kN}`,
    description: "Net shear force to be carried by shear reinforcement",
    clause: "IRS CBC Clause 15.9.4"
  });

  // Stirrup properties
  const asv = numLegs * (Math.PI * Math.pow(linkDia, 2)) / 4;
  formulaSteps.push({
    equation: `A_{sv} = n_l \\times \\frac{\\pi \\phi_w^2}{4} = ${numLegs} \\times \\frac{\\pi \\times ${linkDia}^2}{4} = ${asv.toFixed(1)} \\text{ mm}^2`,
    description: "Area of shear links",
    clause: "IRS CBC Clause 15.9.4.2"
  });

  let passed = true;
  let message = "Shear design completed as per IRS Concrete Bridge Code.";
  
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
    s_required = (0.87 * fyv * asv * d) / (Vus * 1000);
    formulaSteps.push({
      equation: `s_{req} = \\frac{0.87 f_{yv} A_{sv} d}{V_{us}} = \\frac{0.87 \\times ${fyv} \\times ${asv.toFixed(1)} \\times ${d}}{${Vus.toFixed(2)} \\times 1000} = ${s_required.toFixed(1)} \\text{ mm}`,
      description: "Required spacing for shear strength",
      clause: "IRS CBC Clause 15.9.4.2"
    });
  } else {
    formulaSteps.push({
      equation: `s_{req} = \\infty \\text{ mm} \\quad (\\tau_v \\le \\tau_c)`,
      description: "No nominal shear reinforcement required by design, minimum shear reinforcement governs",
      clause: "IRS CBC Clause 15.9.4.2"
    });
  }

  // Code Spacing Limits:
  // Limit 1: Minimum shear reinforcement constraint (IRS CBC Clause 15.9.4.2)
  // A_sv / (b * s) >= 0.4 / (0.87 * f_yk) ==> s <= 0.87 * f_yk * A_sv / (0.4 * b)
  const s_min_reinforce = (0.87 * fyv * asv) / (0.4 * b);
  formulaSteps.push({
    equation: `s_{min\\_reinf} = \\frac{0.87 f_{yv} A_{sv}}{0.4 b} = \\frac{0.87 \\times ${fyv} \\times ${asv.toFixed(1)}}{0.4 \\times ${b}} = ${s_min_reinforce.toFixed(1)} \\text{ mm}`,
    description: "Spacing limit to satisfy minimum shear reinforcement criteria",
    clause: "IRS CBC Clause 15.9.4.2"
  });

  // Limit 2: Maximum spacing (IRS CBC Clause 15.9.4.4)
  // lesser of 0.75 * d or 450 mm
  const max_spacing_d = 0.75 * d;
  const s_max_limit = Math.min(max_spacing_d, 450);
  
  formulaSteps.push({
    equation: `s_{max\\_code} = \\min(0.75 d, 450) = \\min(${max_spacing_d.toFixed(1)}, 450) = ${s_max_limit} \\text{ mm}`,
    description: "Maximum shear link spacing limit",
    clause: "IRS CBC Clause 15.9.4.4"
  });

  // Final Governing Spacing
  const maxCodeSpacing = Math.min(s_min_reinforce, s_max_limit);
  const rawFinalSpacing = Math.min(s_required, maxCodeSpacing);
  
  // Round down to nearest 5 mm to be practical for sites
  let finalSpacing = Math.floor(rawFinalSpacing / 5) * 5;
  if (finalSpacing < 50) finalSpacing = 50;
  if (finalSpacing > 300) finalSpacing = 300; // Cap at 300mm under heavy loads for practical detaling

  checks.push({
    title: "Required Spacing by Strength",
    value: `${s_required === Infinity ? "N/A" : s_required.toFixed(1) + " mm"}`,
    limit: `Calculated from design shear force (${Vus.toFixed(1)} kN)`,
    passed: s_required >= finalSpacing,
    clause: "Clause 15.9.4.2"
  });
  
  checks.push({
    title: "Minimum Shear Reinforcement",
    value: `${s_min_reinforce.toFixed(1)} mm`,
    limit: "Governs minimum web steel ratio",
    passed: s_min_reinforce >= finalSpacing,
    clause: "Clause 15.9.4.2"
  });

  checks.push({
    title: "Maximum Spacing Limit (0.75d)",
    value: `${max_spacing_d.toFixed(1)} mm`,
    limit: "Must be <= 0.75 * effective depth",
    passed: max_spacing_d >= finalSpacing,
    clause: "Clause 15.9.4.4"
  });

  checks.push({
    title: "Absolute Maximum Limit (IRS)",
    value: `${s_max_limit.toFixed(1)} mm`,
    limit: "Must be <= 450 mm",
    passed: 450 >= finalSpacing,
    clause: "Clause 15.9.4.4"
  });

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
    clause: "IRS CBC Clause 15.9.4.2"
  });
  
  formulaSteps.push({
    equation: `V_{R,tot} = V_c + V_{s,prov} = ${Vc.toFixed(2)} + ${v_s_capacity.toFixed(2)} = ${total_v_capacity.toFixed(2)} \\text{ kN} \\ge V_u \\; (${Vu} \\text{ kN})`,
    description: "Total nominal shear resistance of concrete and links",
    clause: "IRS CBC Clause 15.9.4"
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
export function designShear(input: DesignInput): CalculationResult {
  if (input.codeStandard === 'IS456') {
    return import('./is456').then(m => m.designIS456(input)) as any; // fallbacks handled in UI
  } else if (input.codeStandard === 'IRC112') {
    return import('./irc112').then(m => m.designIRC112(input)) as any;
  } else {
    return designIRS(input);
  }
}
