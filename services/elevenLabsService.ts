// WARNING: It is not recommended to hardcode API keys in production applications.
// This key has been added for convenience in this development environment.
// The best practice is to use environment variables or a secrets manager.
const ELEVENLABS_API_KEY =  "606ab0b184d132fe8256c5530ff9fbbfbb6e080263b5e23249e18fd73785f6b9" //process.env.ELEVENLABS_API_KEY;


if (!ELEVENLABS_API_KEY) {
    console.warn("ElevenLabs API key is not set. Text-to-speech will be disabled.");
}

const VOICE_ID = 'I7sakys8pBZ1Z5f0UhT9'; 

let audioContext: AudioContext | null = null;
let activeSourceNodes: AudioBufferSourceNode[] = [];

const getAudioContext = (): AudioContext | null => {
    if (typeof window === 'undefined') return null;
    if (!audioContext) {
        try {
            audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
        } catch (e) {
            console.error("Web Audio API is not supported in this browser.", e);
            return null;
        }
    }
    return audioContext;
};

export const streamAudioFromText = async (text: string): Promise<void> => {
    if (!ELEVENLABS_API_KEY || text.trim().length === 0) {
        return; // Silently fail if key is not available or text is empty
    }

    const audioCtx = getAudioContext();
    if (!audioCtx) return;

    // Browsers may suspend AudioContext if it's not created after a user interaction.
    if (audioCtx.state === 'suspended') {
        await audioCtx.resume();
    }
    
    stopAudioPlayback(); // Stop any currently playing audio before starting a new one.

    const url = `https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}/stream`;
    const headers = {
        "Accept": "audio/mpeg",
        "Content-Type": "application/json",
        "xi-api-key": ELEVENLABS_API_KEY,
    };
    const body = JSON.stringify({
        text: text,
        model_id: "eleven_flash_v2_5",
        voice_settings: {
            stability: 0.5,
            similarity_boost: 0.75,
        }
    });

    try {
        const response = await fetch(url, { method: 'POST', headers, body });
        if (!response.ok) {
            const errorBody = await response.text();
            console.error(`ElevenLabs API request failed: ${response.status}`, errorBody);
            throw new Error(`ElevenLabs API request failed with status ${response.status}`);
        }
        
        const audioData = await response.arrayBuffer();
        const audioBuffer = await audioCtx.decodeAudioData(audioData);
        
        const source = audioCtx.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(audioCtx.destination);
        source.start(0);

        activeSourceNodes.push(source);
        source.onended = () => {
            activeSourceNodes = activeSourceNodes.filter(s => s !== source);
        };

    } catch (error) {
        console.error("Error streaming audio from ElevenLabs:", error);
    }
};

export const stopAudioPlayback = (): void => {
    activeSourceNodes.forEach(source => {
        try {
            source.stop();
        } catch (e) {
            // Ignore errors, e.g., if the source has already stopped.
        }
    });
    activeSourceNodes = [];
};