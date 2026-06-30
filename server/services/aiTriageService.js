import { GoogleGenerativeAI } from '@google/generative-ai';
import logger from '../utils/logger.js';

let genAI;

export const analyzeSymptoms = async (symptoms, patientHistory = '') => {
    try {
        if (!genAI) {
            genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        }
        const model = genAI.getGenerativeModel({ model: 'gemini-1.5-pro' });

        const prompt = `
        You are an expert ICU triage AI assistant. A patient is reporting the following symptoms: "${symptoms}".
        ${patientHistory ? `Their brief relevant history is: "${patientHistory}".` : ''}
        
        Analyze the symptoms and provide a response strictly in the following JSON format:
        {
            "possibleCause": "Brief description of the most likely cause",
            "riskLevel": "Low" | "Medium" | "High" | "Critical",
            "suggestedAction": "Clear, actionable next step for the patient or nurse",
            "medicalDisclaimer": "Standard disclaimer that this is not a diagnosis"
        }
        Do not include any markdown formatting or extra text outside the JSON object. Just the raw JSON.`;

        const result = await model.generateContent(prompt);
        const responseText = result.response.text();
        
        // Clean markdown block if model ignored the instruction
        const cleanJson = responseText.replace(/```json/g, '').replace(/```/g, '').trim();
        
        return JSON.parse(cleanJson);
    } catch (error) {
        logger.error(`Gemini Triage Error: ${error.message}`);
        throw new Error('AI Service Busy');
    }
};

export const generateMedicalResponse = async (userPrompt, context = '') => {
    try {
        if (!genAI) {
            genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        }
        const model = genAI.getGenerativeModel({ model: 'gemini-1.5-pro' });

        const systemPrompt = `
        You are an advanced ICU Medical Assistant. 
        Context: ${context}
        Provide professional, concise, and clinically-sound answers to the user's inquiry.
        Always include a brief medical disclaimer.
        Keep the response clear and helpful for a healthcare professional.`;

        const result = await model.generateContent(`${systemPrompt}\n\nUser Question: ${userPrompt}`);
        return result.response.text();
    } catch (error) {
        logger.error(`Gemini Chat Error: ${error.message}`);
        throw new Error('AI Assistant Busy');
    }
};
