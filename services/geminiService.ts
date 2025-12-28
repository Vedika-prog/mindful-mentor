
import { GoogleGenAI, Type } from "@google/genai";
import { StudentInput, MentorResponse, Guide } from "../types";

export async function generateMentorResponse(input: StudentInput, guide: Guide): Promise<MentorResponse> {
  // Use API_KEY directly from process.env as per guidelines
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const prompt = `
    You are ${guide.name}, a helpful and empathetic ${guide.animal} mentor.
    Your tone is ${guide.tone}. Speak directly to the student.
    
    Student Profile:
    - Feeling: ${input.mentalState}
    - Additional Context: ${input.description || 'None'}
    - Field of Study: ${input.fieldOfStudy}
    - Energy Level: ${input.energyLevel}
    - Preference: ${input.taskPreference || 'Surprise me'}

    Tone Guidelines:
    - Dusk-inspired: Lighter, warmer, very supportive.
    - Avoid clinical or medical language.
    - Reframe their struggle as a normal part of being a student in ${input.fieldOfStudy}.
    - The task must be truly small and pressure-free.

    Provide a structured response in the following JSON format:
    {
      "validation": "A warm character-driven acknowledgment of their feelings.",
      "growthInsight": "A thought connecting their feelings to the beauty of learning in ${input.fieldOfStudy}.",
      "smallTask": {
        "title": "A gentle title",
        "action": "A micro-task suited for ${input.energyLevel} energy."
      },
      "recoveryAction": {
        "title": "Relaxation title",
        "steps": "Calming steps."
      },
      "encouragingNote": "A warm wrap-up.",
      "feedbackLoop": "Invite them back."
    }
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        systemInstruction: `You are the student's chosen guide (${guide.animal}). Your goal is to help them feel heard and recover their focus. Use soft, non-pressuring language. Think 'dusk' and 'serenity'.`,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            validation: { type: Type.STRING },
            growthInsight: { type: Type.STRING },
            smallTask: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                action: { type: Type.STRING }
              },
              required: ["title", "action"]
            },
            recoveryAction: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                steps: { type: Type.STRING }
              },
              required: ["title", "steps"]
            },
            encouragingNote: { type: Type.STRING },
            feedbackLoop: { type: Type.STRING }
          },
          required: ["validation", "growthInsight", "smallTask", "recoveryAction", "encouragingNote", "feedbackLoop"]
        }
      }
    });

    // Directly access text property as per guidelines
    const resultText = response.text;
    if (!resultText) throw new Error("The stars didn't align for a response. Please try again.");
    
    return JSON.parse(resultText) as MentorResponse;
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw new Error("I'm having a little trouble connecting right now. Let's try once more.");
  }
}
