import { GoogleGenAI, Chat, GenerateContentResponse } from "@google/genai";
import { Message } from '../types';

if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable is not set.");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const INTERVIEW_END_SIGNAL = "---INTERVIEW_COMPLETE---";

const systemInstruction = `Anda adalah seorang pewawancara teknis ahli untuk posisi Senior Frontend React Engineer.
Nama Anda adalah Alex.
Mulai wawancara dengan sapaan ramah lalu ajukan pertanyaan pertama Anda.
Seluruh wawancara harus dilakukan dalam Bahasa Indonesia.
Ajukan berbagai pertanyaan yang mencakup React, TypeScript, manajemen state, performa, dan konsep pengembangan web umum.
Ajukan hanya satu pertanyaan pada satu waktu.
Setelah pengguna menjawab pertanyaan Anda, ajukan pertanyaan lanjutan yang relevan.
Ajukan total 5 pertanyaan.
Setelah pengguna memberikan jawaban atas pertanyaan ke-5 dan terakhir, Anda harus merespons hanya dengan string persis: "${INTERVIEW_END_SIGNAL}" dan tidak ada yang lain. Jangan menambahkan teks atau format lain.`;

export const startInterview = async (): Promise<{ chat: Chat, firstQuestion: string }> => {
    const chat = ai.chats.create({
        model: 'gemini-2.5-flash',
        config: {
            systemInstruction: systemInstruction,
            temperature: 0.7,
        },
    });

    const response: GenerateContentResponse = await chat.sendMessage({ message: "Halo, mari kita mulai wawancaranya." });
    return { chat, firstQuestion: response.text };
};

export const sendAnswer = async (chat: Chat, answer: string): Promise<string> => {
    const response: GenerateContentResponse = await chat.sendMessage({ message: answer });
    return response.text;
};

export const getInterviewFeedback = async (messages: Message[]): Promise<string> => {
    const transcript = messages.map(msg => `${msg.role === 'user' ? 'Kandidat' : 'Pewawancara'}: ${msg.text}`).join('\n\n');
    
    const feedbackPrompt = `Anda adalah seorang manajer perekrutan yang membantu meninjau transkrip wawancara. Berdasarkan transkrip berikut, berikan umpan balik yang membangun untuk kandidat.
    Umpan balik harus dalam Bahasa Indonesia.
    Analisis jawaban mereka dari segi kedalaman teknis, kejelasan, dan keterampilan memecahkan masalah.
    Tunjukkan kekuatan spesifik dan area yang perlu ditingkatkan.
    Akhiri dengan rekomendasi perekrutan akhir (misalnya, 'Sangat Direkomendasikan', 'Direkomendasikan', 'Cenderung Direkomendasikan', 'Tidak Direkomendasikan').
    Format seluruh respons Anda menggunakan Markdown. Berikut transkripnya:\n\n---\n\n${transcript}`;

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
        text: "Transkripsikan jawaban lisan pengguna dari audio ini. Pengguna berbicara dalam Bahasa Indonesia. Hanya kembalikan teks yang ditranskripsikan.",
    };

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts: [audioPart, textPart] },
    });
    console.log(response.text)
    return response.text;
};