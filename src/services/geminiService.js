import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(import.meta.env.VITE_GEMINI_API_KEY);

export const GeminiService = {
  async generateContent(promptText) {
    let rawText = "";

    try {
      const model = genAI.getGenerativeModel({ 
        model: "gemini-2.5-flash", 
        generationConfig: { 
          responseMimeType: "application/json",
          temperature: 0.2
        } 
      });

      console.log("🤖 Sending Prompt...");
      const result = await model.generateContent(promptText);
      const response = await result.response;
      rawText = response.text();

      // --- ROBUST CLEANER ---
      let clean = rawText;

      // 1. Remove Markdown block if present
      clean = clean.replace(/```json/g, "").replace(/```/g, "");

      // 2. Aggressive Bounds Finding
      // Find the first { or [
      const firstCurly = clean.indexOf('{');
      const firstSquare = clean.indexOf('[');
      let startIndex = -1;
      
      if (firstCurly !== -1 && (firstSquare === -1 || firstCurly < firstSquare)) {
          startIndex = firstCurly;
      } else if (firstSquare !== -1) {
          startIndex = firstSquare;
      }

      // Find the LAST } or ] 
      const lastCurly = clean.lastIndexOf('}');
      const lastSquare = clean.lastIndexOf(']');
      let endIndex = Math.max(lastCurly, lastSquare);

      if (startIndex !== -1 && endIndex !== -1 && endIndex > startIndex) {
          clean = clean.substring(startIndex, endIndex + 1);
      } else {
          // Fallback: If strict bounds fail, rely on the raw text cleanup
          console.warn("⚠️ Could not find strict JSON bounds, attempting raw parse.");
      }

      // 3. Parse
      return JSON.parse(clean);

    } catch (error) {
      console.error("❌ Gemini Error:", error);
      console.log("👇 RAW OUTPUT (DEBUG):");
      console.log(rawText); 
      throw new Error("AI generated invalid JSON. Please check console for details.");
    }
  }
};