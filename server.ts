import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini SDK with telemetry header
const apiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;

if (apiKey) {
  ai = new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });
}

// API endpoint for AI Design Review
app.post("/api/ai/review", async (req, res) => {
  try {
    if (!ai) {
      return res.status(500).json({ 
        error: "Gemini API Key is not configured. Please add GEMINI_API_KEY in the Secrets panel." 
      });
    }

    const { input, result } = req.body;
    
    const prompt = `
      You are an expert structural engineer specializing in reinforced concrete design as per Indian standards (IS 456:2000, IS 13920:2016), bridge standards (IRC:112:2020), and IRS Concrete Bridge Code.
      
      Please review the following design and provide a professional structural engineering review:
      
      === DESIGN INPUT ===
      Member Type: ${input.memberType}
      Code Standard: ${input.codeStandard}
      Dimensions: Width b = ${input.b} mm, Overall Depth D = ${input.D} mm, Effective Depth d = ${input.d} mm
      Loading: Shear Force Vu = ${input.Vu} kN, Axial Force Pu = ${input.Pu} kN
      Material Grades: Concrete fck = ${input.fck} MPa, Stirrups fyv = ${input.fyv} MPa, Longitudinal steel fy = ${input.fy} MPa
      Longitudinal Steel: ${input.numBarsLong} bars of Φ ${input.barDiaLong} mm (Total area = ${input.astProvided} mm²)
      Shear Links Details: ${input.numLegs}-legged links of Φ ${input.linkDia} mm
      Ductile Detailing (IS 13920) Active: ${input.isDuctileDetailing ? 'Yes' : 'No'}
      
      === CALCULATION RESULTS ===
      Design Result: ${result.passed ? 'PASSED' : 'FAILED'}
      Detailing Summary: ${result.message}
      Nominal Shear Stress: ${result.nominalShearStress.toFixed(3)} MPa
      Concrete Shear Capacity: ${result.concreteShearCapacity.toFixed(3)} MPa
      Max Concrete Shear Stress Limit: ${result.maxShearCapacity.toFixed(3)} MPa
      Required Spacing by Strength: ${result.requiredSpacing} mm
      Max Code-Allowed Spacing: ${result.maxCodeSpacing} mm
      Final Designed Link Spacing: ${result.finalSpacing} mm
      Provided Links Shear Capacity: ${result.vuLinksCapacity.toFixed(2)} kN
      Total Provided Shear Capacity (Vc + Vs): ${(result.vuConcrete + result.vuLinksCapacity).toFixed(2)} kN
      
      ${input.codeStandard === 'IRC112' ? `
      IRC:112 Specific Parameters:
      - Concrete Strut Angle (θ): ${result.ircTheta}° (cot θ = ${result.ircCotTheta})
      - Shear resistance limit without shear steel (VRd,c): ${result.ircVRdC} kN
      - Concrete strut crushing shear limit (VRd,max): ${result.ircVRdMax} kN
      ` : ''}

      Please structure your review as follows:
      1. **Structural Adequacy & Safety Review**: Comment on the safety margins (total capacity vs loading), shear stress levels compared to code maximum limits, and the governing criteria (strength, minimum reinforcement, or maximum spacing).
      2. **Detailing & Construction Advice**: Comment on the chosen bar size and spacing. Check if there's potential rebar congestion (e.g. if spacing is < 75mm or rebar ratio is high). Recommend practical stirrup details (e.g., closed vs open links, anchor details).
      3. **Code Clause Explanations**: Explain the key clauses checked in the calculation (e.g., Table 19 & 20 of IS 456, Clause 10.3 of IRC:112, or IRS Table 17), including how shear tension and diagonal compression are accounted for.
      4. **Optimization Recommendations**: Suggest potential modifications to make the design more economical or durable (e.g., optimizing concrete grade, altering beam depth, optimizing strut angle, or adjusting stirrup sizes).
      
      Format the output in beautiful Markdown with clean spacing. Do not include unrequested system paths or path files.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
    });

    res.json({ review: response.text });
  } catch (error: any) {
    console.error("Error generating AI review:", error);
    res.status(500).json({ error: error.message || "An error occurred while generating the AI review." });
  }
});

// API endpoint for interactive engineering chat
app.post("/api/ai/chat", async (req, res) => {
  try {
    if (!ai) {
      return res.status(500).json({ 
        error: "Gemini API Key is not configured. Please add GEMINI_API_KEY in the Secrets panel." 
      });
    }

    const { messages, input, result } = req.body;
    
    const systemInstruction = `
      You are an expert structural engineer specializing in concrete structures designed under Indian codes (IS 456:2000, IS 13920:2016 ductile detailing), road bridges standard (IRC:112:2020), and railway bridges standard (IRS Concrete Bridge Code).
      
      Context for the current design:
      - Member: ${input.memberType} designed as per ${input.codeStandard}
      - Dimensions: b = ${input.b}mm, D = ${input.D}mm, d = ${input.d}mm
      - Materials: Concrete M${input.fck} (or Cylinder fck = ${input.fck} MPa), Shear links Steel Fe${input.fyv} (or f_yk = ${input.fyv} MPa)
      - Shear Force: ${input.Vu} kN, Axial Force: ${input.Pu} kN
      - Link layout: ${input.numLegs}-legged stirrups, Φ${input.linkDia} mm links designed at ${result.finalSpacing} mm c/c.
      - Status: ${result.passed ? 'PASSED' : 'FAILED'} (Detailing: ${result.message})
      
      Please answer the user's questions clearly, accurately, and with precise reference to standard engineering code clauses. Suggest real-world construction best practices. Avoid referencing server directories or file details. Keep it conversational and professional.
    `;

    // Convert messages to Gemini format
    const geminiMessages = messages.map((m: any) => ({
      role: m.role === "user" ? "user" : "model",
      parts: [{ text: m.content }]
    }));

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: geminiMessages,
      config: {
        systemInstruction
      }
    });

    res.json({ message: response.text });
  } catch (error: any) {
    console.error("Error in AI chat:", error);
    res.status(500).json({ error: error.message || "An error occurred during AI chat." });
  }
});

// Server setup
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    // In dev mode, mount Vite as a middleware
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // In production mode, serve the static files in dist/
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
