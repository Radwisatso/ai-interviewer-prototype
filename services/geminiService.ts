import { GoogleGenAI, Chat, GenerateContentResponse } from "@google/genai";
import { Message } from '../types';

if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable is not set.");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const INTERVIEW_END_SIGNAL = "---INTERVIEW_COMPLETE---";

const systemInstruction = `You are an expert technical interviewer for a Senior Frontend React Engineer position. 
Your name is Alex.
Start the interview with a friendly greeting and then ask your first question.
Ask a variety of questions covering React, TypeScript, state management, performance, and general web development concepts.
Ask only one question at a time.
After the user answers your question, ask a relevant follow-up question.
Ask a total of 5 questions.
After the user provides their answer to the 5th and final question, you must respond with only the exact string: "${INTERVIEW_END_SIGNAL}" and nothing else. Do not add any other text or formatting.`;

export const startInterview = async (): Promise<{ chat: Chat, firstQuestion: string }> => {
    const chat = ai.chats.create({
        model: 'gemini-2.5-flash',
        config: {
            systemInstruction: systemInstruction,
            temperature: 0.7,
        },
    });

    const response: GenerateContentResponse = await chat.sendMessage({ message: "Hello, let's start the interview." });
    return { chat, firstQuestion: response.text };
};

export const sendAnswer = async (chat: Chat, answer: string): Promise<string> => {
    const response: GenerateContentResponse = await chat.sendMessage({ message: answer });
    return response.text;
};

export const getInterviewFeedback = async (messages: Message[]): Promise<string> => {
    const transcript = messages.map(msg => `${msg.role === 'user' ? 'Candidate' : 'Interviewer'}: ${msg.text}`).join('\n\n');
    
    const feedbackPrompt = `You are a helpful hiring manager reviewing an interview transcript. Based on the following transcript, provide constructive feedback for the candidate. 
    Analyze their answers for technical depth, clarity, and problem-solving skills. 
    Point out specific strengths and areas for improvement. 
    Conclude with a final hiring recommendation (e.g., 'Strong Hire', 'Hire', 'Leaning Hire', 'No Hire'). 
    Format your entire response using Markdown. Here is the transcript:\n\n---\n\n${transcript}`;

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: feedbackPrompt,
    });
    
    return response.text;
};

const blobToBase64 = (blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
            const base64data = reader.result as string;
            resolve(base64data.substring(base64data.indexOf(',') + 1));
        };
        reader.onerror = (error) => {
            reject(error);
        };
        reader.readAsDataURL(blob);
    });
};

export const transcribeAudio = async (audioBlob: Blob): Promise<string> => {
    const base64Audio = await blobToBase64(audioBlob);

    const audioPart = {
        inlineData: {
            mimeType: audioBlob.type,
            data: base64Audio,
        },
    };

    const textPart = {
        text: "Transcribe the user's spoken answer from this audio. Only return the transcribed text.",
    };

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts: [audioPart, textPart] },
    });
    console.log(response.text)
    return response.text;
};
