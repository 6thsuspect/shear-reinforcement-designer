import { DesignInput, CalculationResult, SpacingCheck, CalculationStep } from '../types';

export function designIRC112(input: DesignInput): CalculationResult {
  const { b, D, d, Vu, Pu, fck, fy, fyv, barDiaLong, numBarsLong, linkDia, numLegs, thetaIRC } = input;
  
  const checks: SpacingCheck[] = [];
  const formulaSteps: CalculationStep[] = [];
  
  // Convert standard safety factors
  const gamma_c = 1.5;
  const gamma_s = 1.15;
  
  // Design compressive strength f_cd = alpha_cc * fck / gamma_c
  const alpha_cc = 0.67; // default as per IRC:112 ULS
  const fcd = (alpha_cc * fck) / gamma_c; // MPa
  const fyd = fy / gamma_s; // longitudinal design yield strength
  const fywd = fyv / gamma_s; // shear reinforcement design yield strength (MPa)

  formulaSteps.push({
    equation: `f_{cd} = \\frac{\\alpha_{cc} \\cdot f_{ck}}{\\gamma_c} = \\frac{0.67 \\times ${fck}}{1.5} = ${fcd.toFixed(2)} \\text{ MPa}`,
    description: "Design compressive strength of concrete",
    clause: "Clause 6.4.2.8"
  });
  formulaSteps.push({
    equation: `f_{ywd} = \\frac{f_{yk}}{\\gamma_s} = \\frac{${fyv}}{1.15} = ${fywd.toFixed(2)} \\text{ MPa}`,
    description: "Design yield strength of shear reinforcement",
    clause: "Clause 10.3.3.1"
  });

  // Calculate tension reinforcement properties
  const ast = numBarsLong * (Math.PI * Math.pow(barDiaLong, 2)) / 4;
  const rho_l = Math.min(0.02, ast / (b * d)); // Cap at 2% as per code
  formulaSteps.push({
    equation: `A_{sl} = ${ast.toFixed(1)} \\text{ mm}^2, \\quad \\rho_l = \\min\\left(0.02, \\frac{A_{sl}}{b_w \\cdot d}\\right) = \\min\\left(0.02, \\frac{${ast.toFixed(1)}}{${b} \\times ${d}}\\right) = ${rho_l.toFixed(4)}`,
    description: "Longitudinal reinforcement ratio",
    clause: "Clause 10.3.2"
  });

  // Gross concrete area and axial stress
  const Ac = b * D;
  let sigma_cp = (Pu * 1000) / Ac; // MPa
  if (sigma_cp < 0) sigma_cp = 0; // standard practice: neglect tension for enhancement unless doing complex checks
  const max_sigma_cp = 0.2 * fcd;
  const sigma_cp_clamped = Math.min(sigma_cp, max_sigma_cp);

  formulaSteps.push({
    equation: `\\sigma_{cp} = \\min\\left(\\frac{P_{Ed}}{A_c}, 0.2 f_{cd}\\right) = \\min\\left(\\frac{${Pu} \\times 1000}{${Ac}}, ${max_sigma_cp.toFixed(2)}\\right) = ${sigma_cp_clamped.toFixed(2)} \\text{ MPa}`,
    description: "Design axial compressive stress in concrete",
    clause: "Clause 10.3.2"
  });

  // Size effect factor k
  const k = Math.min(2.0, 1 + Math.sqrt(200 / d));
  formulaSteps.push({
    equation: `k = 1 + \\sqrt{\\frac{200}{d}} = 1 + \\sqrt{\\frac{200}{${d}}} = ${k.toFixed(3)} \\le 2.0`,
    description: "Size effect factor",
    clause: "Clause 10.3.2"
  });

  // Shear capacity without shear reinforcement V_Rd,c
  const CRd_c = 0.12; // 0.18 / gamma_c = 0.12
  const k1 = 0.15;
  const v_min = 0.035 * Math.pow(k, 1.5) * Math.sqrt(fck);
  
  const v_Rd_c_term1 = CRd_c * k * Math.pow(100 * rho_l * fck, 1/3);
  const v_Rd_c_min = v_min + k1 * sigma_cp_clamped;
  const v_Rd_c_calculated = v_Rd_c_term1 + k1 * sigma_cp_clamped;
  const v_Rd_c_mpa = Math.max(v_Rd_c_calculated, v_Rd_c_min);
  const VRd_c = (v_Rd_c_mpa * b * d) / 1000; // kN

  formulaSteps.push({
    equation: `v_{min} = 0.035 \\cdot k^{1.5} \\cdot f_{ck}^{0.5} = 0.035 \\times ${k.toFixed(3)}^{1.5} \\times \\sqrt{${fck}} = ${v_min.toFixed(3)} \\text{ MPa}`,
    description: "Minimum shear strength of concrete",
    clause: "Clause 10.3.2"
  });
  formulaSteps.push({
    equation: `V_{Rd,c} = \\max\\left[0.12 k (100 \\rho_l f_{ck})^{1/3} + 0.15 \\sigma_{cp}, \\; (v_{min} + 0.15 \\sigma_{cp})\\right] b_w \\cdot d`,
    description: "Shear capacity of member without shear reinforcement",
    clause: "Clause 10.3.2"
  });
  formulaSteps.push({
    equation: `V_{Rd,c} = \\max(${v_Rd_c_calculated.toFixed(3)}, ${v_Rd_c_min.toFixed(3)}) \\times \\frac{${b} \\times ${d}}{1000} = ${VRd_c.toFixed(2)} \\text{ kN}`,
    description: "Shear force carried by concrete without shear reinforcement",
    clause: "Clause 10.3.2"
  });

  // Lever arm z
  const z = 0.9 * d;
  formulaSteps.push({
    equation: `z = 0.9 d = 0.9 \\times ${d} = ${z.toFixed(1)} \\text{ mm}`,
    description: "Internal lever arm in shear calculations",
    clause: "Clause 10.3.3"
  });

  // Strength reduction factor for concrete cracked in shear
  const nu1 = 0.6 * (1 - fck / 250);
  formulaSteps.push({
    equation: `\\nu_1 = 0.6 \\left(1 - \\frac{f_{ck}}{250}\\right) = 0.6 \\left(1 - \\frac{${fck}}{250}\\right) = ${nu1.toFixed(3)}`,
    description: "Strength reduction factor for cracked concrete in shear",
    clause: "Clause 10.3.3(1)"
  });

  // Truss parameters optimization or manual setting
  let cotTheta = 2.5; // default optimal cot(theta) for minimizing stirrups
  let theta_deg = 21.8;
  
  const alpha_cw = 1.0; // for non-prestressed
  // Pre-calculate V_Rd_max multiplier: alpha_cw * b_w * z * nu1 * fcd / 1000 (kN)
  const v_rd_max_factor = (alpha_cw * b * z * nu1 * fcd) / 1000; // kN
  
  if (thetaIRC !== undefined && thetaIRC > 0) {
    // User-specified angle
    theta_deg = thetaIRC;
    const rad = (thetaIRC * Math.PI) / 180;
    cotTheta = 1 / Math.tan(rad);
    
    // Safety boundaries
    if (cotTheta > 2.5) {
      cotTheta = 2.5;
      theta_deg = 21.8;
    } else if (cotTheta < 1.0) {
      cotTheta = 1.0;
      theta_deg = 45.0;
    }
  } else {
    // Auto-optimize cot(theta) to minimize shear links area
    // Max capacity VRd_max = Factor / (cotTheta + tanTheta). We need Vu <= VRd_max.
    // So (cotTheta + tanTheta) <= Factor / Vu. Let R = Factor / Vu.
    const R = v_rd_max_factor / Vu;
    if (R >= 2.0) {
      // Find the upper root for cotTheta (maximizing cotTheta minimizes stirrup steel area!)
      const max_possible_cot = (R + Math.sqrt(R * R - 4)) / 2;
      cotTheta = Math.min(2.5, max_possible_cot);
      theta_deg = (Math.atan(1 / cotTheta) * 180) / Math.PI;
    } else {
      // In this case, even cotTheta = 1.0 (theta = 45 deg) exceeds concrete crushing capacity
      cotTheta = 1.0;
      theta_deg = 45.0;
    }
  }

  const tanTheta = 1 / cotTheta;
  const VRd_max = v_rd_max_factor / (cotTheta + tanTheta); // concrete crushing limit (kN)

  formulaSteps.push({
    equation: `V_{Rd,max} = \\frac{\\alpha_{cw} b_w z \\nu_1 f_{cd}}{\\cot\\theta + \\tan\\theta}`,
    description: "Maximum shear capacity limited by concrete strut crushing",
    clause: "Clause 10.3.3"
  });
  formulaSteps.push({
    equation: `V_{Rd,max} = \\frac{1.0 \\times ${b} \\times ${z.toFixed(1)} \\times ${nu1.toFixed(3)} \\times ${fcd.toFixed(2)}}{\\cot(${theta_deg.toFixed(1)}^\\circ) + \\tan(${theta_deg.toFixed(1)}^\\circ)} \\times \\frac{1}{1000} = ${VRd_max.toFixed(2)} \\text{ kN}`,
    description: "Governing concrete compressive strut crushing limit",
    clause: "Clause 10.3.3"
  });

  // Area of stirrup
  const asv = numLegs * (Math.PI * Math.pow(linkDia, 2)) / 4;
  formulaSteps.push({
    equation: `A_{sw} = n_l \\times \\frac{\\pi \\phi_w^2}{4} = ${numLegs} \\times \\frac{\\pi \\times ${linkDia}^2}{4} = ${asv.toFixed(1)} \\text{ mm}^2`,
    description: "Area of shear links",
    clause: "Clause 10.3.3"
  });

  let passed = true;
  let message = "Shear design completed as per IRC:112:2020.";
  
  if (Vu > VRd_max) {
    passed = false;
    message = `Shear force Vu (${Vu} kN) exceeds maximum concrete crushing capacity VRd,max (${VRd_max.toFixed(1)} kN). Section dimensions or concrete grade must be increased!`;
    return {
      passed,
      message,
      nominalShearStress: (Vu * 1000) / (b * d),
      maxShearCapacity: VRd_max / (b * d) * 1000,
      concreteShearCapacity: VRd_c / (b * d) * 1000,
      requiredSpacing: 0,
      maxCodeSpacing: 0,
      finalSpacing: 0,
      asvProvided: asv,
      asvOverS: 0,
      asvOverS_provided: 0,
      vuTotal: Vu,
      vuConcrete: VRd_c,
      vuLinksRequired: Vu,
      vuLinksCapacity: 0,
      ircTheta: Number(theta_deg.toFixed(1)),
      ircCotTheta: Number(cotTheta.toFixed(3)),
      ircVRdC: Number(VRd_c.toFixed(1)),
      ircVRdMax: Number(VRd_max.toFixed(1)),
      checks: [],
      formulaSteps
    };
  }

  // Calculate required stirrup spacing
  let s_required = Infinity;
  // If shear force is less than concrete shear capacity and we do not strictly need shear reinforcement:
  // Still, road bridges ALWAYS require minimum shear reinforcement!
  if (Vu > VRd_c) {
    // V_Ed <= A_sw / s * z * f_ywd * cot(theta) ==> s <= A_sw * z * f_ywd * cot(theta) / V_Ed
    s_required = (asv * z * fywd * cotTheta) / (Vu * 1000);
    formulaSteps.push({
      equation: `s_{req} = \\frac{A_{sw} \\cdot z \\cdot f_{ywd} \\cdot \\cot\\theta}{V_{Ed}} = \\frac{${asv.toFixed(1)} \\times ${z.toFixed(1)} \\times ${fywd.toFixed(2)} \\times ${cotTheta.toFixed(3)}}{${Vu} \\times 1000} = ${s_required.toFixed(1)} \\text{ mm}`,
      description: "Required spacing of shear stirrups for strength",
      clause: "Clause 10.3.3.1"
    });
  } else {
    formulaSteps.push({
      equation: `s_{req} = \\infty \\text{ mm} \\quad (V_{Ed} \\le V_{Rd,c})`,
      description: "Design shear force is carried by concrete; links only required for minimum shear ratio",
      clause: "Clause 10.3.3"
    });
  }

  // Code limits
  // Limit 1: Minimum shear reinforcement ratio (Clause 10.3.3(2))
  // rho_w = A_sw / (b_w * s_v) >= 0.08 * sqrt(f_ck) / f_yk
  const rho_w_min = (0.08 * Math.sqrt(fck)) / fyv;
  const s_min_reinforce = asv / (b * rho_w_min);
  
  formulaSteps.push({
    equation: `\\rho_{w,min} = 0.08 \\cdot \\frac{\\sqrt{f_{ck}}}{f_{yk}} = 0.08 \\times \\frac{\\sqrt{${fck}}}{${fyv}} = ${rho_w_min.toFixed(6)}`,
    description: "Minimum shear reinforcement ratio",
    clause: "Clause 10.3.3(2)"
  });
  formulaSteps.push({
    equation: `s_{min\\_reinf} = \\frac{A_{sw}}{b_w \\cdot \\rho_{w,min}} = \\frac{${asv.toFixed(1)}}{${b} \\times ${rho_w_min.toFixed(6)}} = ${s_min_reinforce.toFixed(1)} \\text{ mm}`,
    description: "Maximum spacing based on minimum shear reinforcement ratio",
    clause: "Clause 10.3.3(2)"
  });

  // Limit 2: Maximum longitudinal spacing
  const s_max_limit = Math.min(0.75 * d, 300);
  formulaSteps.push({
    equation: `s_{max\\_code} = \\min(0.75 d, 300) = \\min(${ (0.75 * d).toFixed(1) }, 300) = ${s_max_limit} \\text{ mm}`,
    description: "Maximum longitudinal spacing of stirrup links",
    clause: "Clause 10.3.3.1(3)"
  });

  const maxCodeSpacing = Math.min(s_min_reinforce, s_max_limit);
  const rawFinalSpacing = Math.min(s_required, maxCodeSpacing);
  
  let finalSpacing = Math.floor(rawFinalSpacing / 5) * 5;
  if (finalSpacing < 50) finalSpacing = 50;
  if (finalSpacing > 300) finalSpacing = 300;

  checks.push({
    title: "Required Spacing by Strength",
    value: `${s_required === Infinity ? "N/A" : s_required.toFixed(1) + " mm"}`,
    limit: `Calculated for shear tension force (${Vu} kN)`,
    passed: s_required >= finalSpacing,
    clause: "Clause 10.3.3"
  });

  checks.push({
    title: "Minimum Shear Steel Ratio",
    value: `${s_min_reinforce.toFixed(1)} mm`,
    limit: `rho_w >= ${rho_w_min.toFixed(5)}`,
    passed: s_min_reinforce >= finalSpacing,
    clause: "Clause 10.3.3"
  });

  checks.push({
    title: "Maximum Spacing Limit (0.75d)",
    value: `${(0.75 * d).toFixed(1)} mm`,
    limit: "Must be <= 0.75 * d",
    passed: (0.75 * d) >= finalSpacing,
    clause: "Clause 10.3.3"
  });

  checks.push({
    title: "Absolute Max Spacing Limit",
    value: "300 mm",
    limit: "Must be <= 300 mm",
    passed: 300 >= finalSpacing,
    clause: "Clause 10.3.3"
  });

  // Final Capacity calculation
  const v_s_capacity = (asv * z * fywd * cotTheta / finalSpacing) / 1000; // kN
  
  formulaSteps.push({
    equation: `s_{final} = ${finalSpacing} \\text{ mm}`,
    description: "Rounded down to nearest 5 mm for site execution",
    clause: "Practical execution limit"
  });
  formulaSteps.push({
    equation: `V_{Rd,s\\_prov} = \\frac{A_{sw} \\cdot z \\cdot f_{ywd} \\cdot \\cot\\theta}{s_{final} \\times 1000} = \\frac{${asv.toFixed(1)} \\times ${z.toFixed(1)} \\times ${fywd.toFixed(2)} \\times ${cotTheta.toFixed(3)}}{${finalSpacing} \\times 1000} = ${v_s_capacity.toFixed(2)} \\text{ kN}`,
    description: "Shear capacity of provided stirrups",
    clause: "Clause 10.3.3"
  });

  const design_success = (v_s_capacity >= Vu) || (Vu <= VRd_c && v_s_capacity >= (Vu - VRd_c));

  return {
    passed: design_success,
    message: design_success
      ? `Shear reinforcement design passes IRC:112:2020. Provide ${numLegs}-legged stirrups of Φ${linkDia} mm at ${finalSpacing} mm c/c (Angle θ = ${theta_deg.toFixed(1)}°).`
      : `Shear design fails. Capacity provided (${v_s_capacity.toFixed(1)} kN) is less than required.`,
    nominalShearStress: (Vu * 1000) / (b * d),
    maxShearCapacity: VRd_max / (b * d) * 1000,
    concreteShearCapacity: VRd_c / (b * d) * 1000,
    requiredSpacing: Number(s_required.toFixed(1)),
    maxCodeSpacing: Number(maxCodeSpacing.toFixed(1)),
    finalSpacing,
    asvProvided: asv,
    asvOverS: Number((asv / s_required).toFixed(4)),
    asvOverS_provided: Number((asv / finalSpacing).toFixed(4)),
    vuTotal: Vu,
    vuConcrete: VRd_c,
    vuLinksRequired: Math.max(0, Vu - VRd_c),
    vuLinksCapacity: v_s_capacity,
    ircTheta: Number(theta_deg.toFixed(1)),
    ircCotTheta: Number(cotTheta.toFixed(3)),
    ircVRdC: Number(VRd_c.toFixed(1)),
    ircVRdMax: Number(VRd_max.toFixed(1)),
    checks,
    formulaSteps
  };
}
