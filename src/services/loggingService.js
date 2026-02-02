// src/services/loggingService.js
import { db } from '../config/firebase';
import { collection, addDoc } from 'firebase/firestore';

export const LoggingService = {
  
  /**
   * Logs the entire generation cycle.
   * @param {Object} context - The inputs (Grade, Standard, etc.)
   * @param {String} generatedPrompt - The final string sent to Gemini
   * @param {Object} rawResponse - The JSON received back
   */
  async logGenerationEvent(context, generatedPrompt, rawResponse) {
    const timestamp = new Date();
    
    // 1. Console Log (For Developer Speed)
    console.group("🚀 Amenda Generation Log");
    console.log("Context:", context);
    console.log("Sent Prompt:", generatedPrompt);
    console.log("Received Raw JSON:", rawResponse);
    console.groupEnd();

    // 2. Database Log (For Auditing/Review later)
    try {
      await addDoc(collection(db, "system_logs"), {
        timestamp: timestamp.toISOString(),
        type: "GENERATION_EVENT",
        status: rawResponse ? "SUCCESS" : "FAILURE",
        meta: {
           grade: context.targetGrade,
           standard: context.targetStandard,
           mode: context.interactionMode
        },
        payload: {
          inputs: context,
          prompt_text: generatedPrompt,
          llm_response: rawResponse
        }
      });
    } catch (e) {
      console.error("Failed to write log to Firestore:", e);
    }
  }
};