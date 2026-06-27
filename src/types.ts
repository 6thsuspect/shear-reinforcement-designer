export type MemberType = 'beam' | 'column';

export type CodeStandard = 'IS456' | 'IRC112' | 'IRS';

export interface DesignInput {
  memberType: MemberType;
  codeStandard: CodeStandard;
  
  // Dimensions (mm)
  b: number; // width (mm) or b_w
  D: number; // overall depth (mm)
  d: number; // effective depth (mm)
  
  // Loading
  Vu: number; // Factored shear force (kN)
  Pu: number; // Factored axial force (kN, positive for compression) - primarily for column/axial enhancement
  
  // Material Properties (MPa)
  fck: number; // Concrete compressive strength (cube strength for IS/IRS, cylinder strength fck for IRC112)
  fy: number; // Yield strength of longitudinal steel (MPa)
  fyv: number; // Yield strength of shear steel (links) (MPa)
  
  // Longitudinal Reinforcement
  barDiaLong: number; // Diameter of longitudinal tension bars (mm)
  numBarsLong: number; // Number of longitudinal tension bars
  astProvided: number; // Total area of longitudinal steel (mm^2) - can be auto-calculated or overridden
  
  // Shear Link Detailing Options
  linkDia: number; // Diameter of shear links/stirrups (mm)
  numLegs: number; // Number of legs (e.g., 2, 4, 6)
  
  // Code-specific overrides/inputs
  isDuctileDetailing: boolean; // For IS456 (IS 13920)
  thetaIRC?: number; // Chosen strut angle for IRC112 (degrees). If blank, auto-optimize.
}

export interface CalculationResult {
  passed: boolean;
  message: string;
  nominalShearStress: number; // MPa (tau_v or v_Ed)
  maxShearCapacity: number; // MPa (tau_c_max or v_Rd_max)
  concreteShearCapacity: number; // MPa (tau_c or v_Rd_c)
  enhancementFactor?: number; // delta for IS456, etc.
  
  // Reinforcement spacing (mm)
  requiredSpacing: number; // mathematically required spacing (mm)
  maxCodeSpacing: number; // maximum spacing permitted by code (mm)
  finalSpacing: number; // design spacing (mm), rounded down to nearest 5mm (e.g., 75, 100, 125, 150, 200, 300)
  
  // Areas (mm^2)
  asvProvided: number; // area of stirrups per cross-section (mm^2)
  asvOverS: number; // A_sv / s required
  asvOverS_provided: number; // A_sv / s provided
  
  // Shear force distribution (kN)
  vuTotal: number; // Vu (kN)
  vuConcrete: number; // V_c (kN)
  vuLinksRequired: number; // V_us or V_Ed - V_Rd_c (kN)
  vuLinksCapacity: number; // V_s provided (kN)
  
  // IRC 112 specific outputs
  ircTheta?: number; // actual theta used (degrees)
  ircCotTheta?: number; // actual cot(theta) used
  ircVRdC?: number; // shear capacity without reinforcement (kN)
  ircVRdMax?: number; // shear capacity governing concrete crushing (kN)
  
  // Spacing checks
  checks: SpacingCheck[];
  formulaSteps: CalculationStep[];
}

export interface SpacingCheck {
  title: string;
  value: string;
  limit: string;
  passed: boolean;
  clause: string;
}

export interface CalculationStep {
  equation: string;
  description: string;
  result?: string;
  clause?: string;
}

export interface SavedProfile {
  id: string;
  name: string;
  timestamp: number;
  input: DesignInput;
}
