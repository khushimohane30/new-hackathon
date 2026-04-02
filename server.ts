import express from "express";
import { createServer as createViteServer } from "vite";
import multer from "multer";
import cors from "cors";
import path from "path";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;
const upload = multer({ storage: multer.memoryStorage() });

app.use(cors());
app.use(express.json({ limit: '50mb' }));

// --- AI Logic ---
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

async function analyzeImage(base64Data: string) {
  const model = "gemini-3-flash-preview";
  const prompt = `Analyze this image for plastic waste. 
  1. Detect all plastic objects (bottles, bags, wrappers, etc.).
  2. Classify each object.
  3. Count the total number of plastic items.
  4. Return a JSON object: {
    "items": [{"type": "string", "count": number}],
    "totalCount": number,
    "description": "string"
  }`;

  const result = await ai.models.generateContent({
    model,
    contents: [{
      parts: [
        { text: prompt },
        { inlineData: { mimeType: "image/jpeg", data: base64Data } }
      ]
    }],
    config: { responseMimeType: "application/json" }
  });

  return JSON.parse(result.text);
}

// --- Hazard Logic ---
function calculateHazard(count: number, zone: string) {
  let score = count * 5;
  if (zone.toLowerCase().includes('drain') || zone.toLowerCase().includes('water')) {
    score += 40; // High risk near water
  } else if (zone.toLowerCase().includes('market') || zone.toLowerCase().includes('street')) {
    score += 20; // Medium risk in public areas
  }
  
  if (score > 60) return "High";
  if (score > 30) return "Medium";
  return "Low";
}

// --- Prediction Logic ---
function predictTrend(history: number[]) {
  if (history.length < 2) return "Stable";
  const last = history[history.length - 1];
  const prev = history[history.length - 2];
  if (last > prev) return "Increasing";
  if (last < prev) return "Decreasing";
  return "Stable";
}

// --- API Endpoints ---

// 1. Detect from Webcam (Base64)
app.post("/api/detect", async (req, res) => {
  try {
    const { image, zone } = req.body;
    const base64Data = image.split(",")[1];
    const aiResult = await analyzeImage(base64Data);
    
    const hazard = calculateHazard(aiResult.totalCount, zone || "General");
    
    res.json({
      ...aiResult,
      hazard,
      timestamp: Date.now(),
      zone: zone || "General"
    });
  } catch (error) {
    console.error("Detection Error:", error);
    res.status(500).json({ error: "Failed to analyze image" });
  }
});

// 2. Upload Image
app.post("/api/upload", upload.single("image"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No image uploaded" });
    const base64Data = req.file.buffer.toString("base64");
    const aiResult = await analyzeImage(base64Data);
    
    const hazard = calculateHazard(aiResult.totalCount, "Upload Zone");
    
    res.json({
      ...aiResult,
      hazard,
      timestamp: Date.now(),
      zone: "Upload Zone"
    });
  } catch (error) {
    console.error("Upload Error:", error);
    res.status(500).json({ error: "Failed to process upload" });
  }
});

// --- Vite Middleware ---
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
