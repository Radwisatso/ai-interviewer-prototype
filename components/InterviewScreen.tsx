import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Message } from '../types';
import { transcribeAudio } from '../services/geminiService';
import ChatMessage from './ChatMessage';
import LoadingSpinner from './LoadingSpinner';
import RobotIcon from './icons/RobotIcon';
import MicrophoneIcon from './icons/MicrophoneIcon';
import StopIcon from './icons/StopIcon';
import SpeakerOnIcon from './icons/SpeakerOnIcon';
import SpeakerOffIcon from './icons/SpeakerOffIcon';
import CameraIcon from './icons/CameraIcon';
import CameraOffIcon from './icons/CameraOffIcon';

interface InterviewScreenProps {
  messages: Message[];
  isLoading: boolean;
  onSendAnswer: (answer: string) => void;
}

const InterviewScreen: React.FC<InterviewScreenProps> = ({ messages, isLoading, onSendAnswer }) => {
  const [inputValue, setInputValue] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [isTtsEnabled, setIsTtsEnabled] = useState(false);
  const [isCameraOn, setIsCameraOn] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      const scrollHeight = textareaRef.current.scrollHeight;
      textareaRef.current.style.height = `${scrollHeight}px`;
    }
  }, [inputValue]);

  useEffect(() => {
    if (isTtsEnabled) {
      const lastMessage = messages[messages.length - 1];
      if (lastMessage && lastMessage.role === 'model' && !isLoading) {
        window.speechSynthesis.cancel(); // Cancel any previous speech
        const utterance = new SpeechSynthesisUtterance(lastMessage.text);
        window.speechSynthesis.speak(utterance);
      }
    }
    // Cleanup on component unmount
    return () => {
      window.speechSynthesis.cancel();
    };
  }, [messages, isLoading, isTtsEnabled]);

  useEffect(() => {
    // Cleanup: stop camera stream when component unmounts
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, []);


  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputValue.trim() && !isLoading && !isRecording) {
      onSendAnswer(inputValue);
      setInputValue('');
    }
  };
  
  const handleToggleTts = () => {
    setIsTtsEnabled(prev => {
      const isNowDisabled = prev;
      if (isNowDisabled) {
        window.speechSynthesis.cancel();
      }
      return !prev;
    });
  };

  const handleToggleCamera = useCallback(async () => {
    setCameraError(null);
    setAudioError(null);
    if (isCameraOn) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
      streamRef.current = null;
      setIsCameraOn(false);
    } else {
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          setCameraError("Camera is not supported by your browser.");
          return;
        }
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setIsCameraOn(true);
      } catch (err) {
        console.error("Error accessing camera:", err);
        setCameraError("Camera access denied. Please enable it in your browser settings.");
      }
    }
  }, [isCameraOn]);

  const handleToggleRecording = useCallback(async () => {
    setAudioError(null);
    setCameraError(null);
    if (isRecording) {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
        mediaRecorderRef.current.stop();
      }
    } else {
      if (window.speechSynthesis.speaking) {
        window.speechSynthesis.cancel();
      }
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
           setAudioError('Audio recording is not supported by your browser.');
           return;
        }
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const options = { mimeType: 'audio/webm' };
        const mediaRecorder = new MediaRecorder(stream, options);
        mediaRecorderRef.current = mediaRecorder;
        audioChunksRef.current = [];

        mediaRecorder.addEventListener('dataavailable', (event) => {
          if (event.data.size > 0) {
            audioChunksRef.current.push(event.data);
          }
        });

        mediaRecorder.addEventListener('stop', async () => {
          setIsRecording(false);
          setIsTranscribing(true);
          const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
          stream.getTracks().forEach((track) => track.stop()); // Stop media stream
          
          if(audioBlob.size === 0) {
            setIsTranscribing(false);
            setAudioError("Couldn't record audio. Please check microphone permissions.");
            return;
          }

          try {
            const transcript = await transcribeAudio(audioBlob);
            if(transcript.trim()) {
                onSendAnswer(transcript);
            } else {
                setAudioError("Could not understand audio, please try again.");
            }
          } catch (error) {
            console.error('Error transcribing audio:', error);
            setAudioError('Failed to transcribe audio. Please try again.');
          } finally {
            setIsTranscribing(false);
          }
        });
        
        mediaRecorder.start();
        setIsRecording(true);
      } catch (err) {
        console.error('Error accessing microphone:', err);
        setAudioError('Microphone access denied. Please enable it in your browser settings.');
      }
    }
  }, [isRecording, onSendAnswer]);
  
  const isInputDisabled = isLoading || isRecording || isTranscribing;

  return (
    <div className="flex flex-col h-screen bg-gray-900 text-white">
      <header className="flex-shrink-0 bg-gray-800 p-4 shadow-md z-10">
        <h1 className="text-xl font-bold text-center">Senior Frontend Engineer Interview</h1>
      </header>

      <main className="flex-1 overflow-y-auto p-4 sm:p-6 md:p-8 space-y-6 relative">
        {messages.map((msg, index) => (
          <ChatMessage key={index} message={msg} />
        ))}
        {isLoading && !isTranscribing && (
          <div className="flex items-start gap-4">
             <div className="flex-shrink-0 w-10 h-10 rounded-full bg-gray-700 flex items-center justify-center">
                <RobotIcon className="w-6 h-6 text-gray-300" />
            </div>
            <div className="max-w-xl p-4 rounded-2xl bg-gray-800 text-gray-200 rounded-tl-none">
              <LoadingSpinner />
            </div>
          </div>
        )}
        
        <div className="absolute bottom-4 right-4 w-48 h-36 bg-gray-900/80 rounded-lg shadow-lg overflow-hidden border-2 border-gray-700 z-20">
            <video ref={videoRef} autoPlay muted className={`w-full h-full object-cover ${isCameraOn ? 'block' : 'hidden'}`}></video>
            {!isCameraOn && (
              <div className="w-full h-full flex items-center justify-center bg-black">
                <CameraOffIcon className="w-12 h-12 text-gray-500" />
              </div>
            )}
        </div>

        <div ref={messagesEndRef} />
      </main>
      
      <footer className="flex-shrink-0 bg-gray-800 p-4 border-t border-gray-700">
        <div className="max-w-4xl mx-auto">
          <form onSubmit={handleSubmit} className="flex items-end gap-2">
            <textarea
              ref={textareaRef}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit(e);
                }
              }}
              placeholder={isRecording ? "Recording..." : "Type your answer or use the microphone..."}
              disabled={isInputDisabled}
              className="flex-1 p-3 bg-gray-700 rounded-lg resize-none focus:ring-2 focus:ring-blue-500 focus:outline-none disabled:opacity-50 max-h-40 overflow-y-auto"
              rows={1}
            />
            <button
                type="button"
                onClick={handleToggleTts}
                aria-label={isTtsEnabled ? 'Disable AI voice' : 'Enable AI voice'}
                className="p-3 rounded-full bg-gray-600 hover:bg-gray-500 transition-colors self-center flex-shrink-0"
            >
                {isTtsEnabled ? <SpeakerOnIcon className="w-6 h-6 text-white" /> : <SpeakerOffIcon className="w-6 h-6 text-white" />}
            </button>
            <button
                type="button"
                onClick={handleToggleCamera}
                aria-label={isCameraOn ? 'Turn off camera' : 'Turn on camera'}
                className="p-3 rounded-full bg-gray-600 hover:bg-gray-500 transition-colors self-center flex-shrink-0"
            >
                {isCameraOn ? <CameraIcon className="w-6 h-6 text-white" /> : <CameraOffIcon className="w-6 h-6 text-white" />}
            </button>
             <button
              type="button"
              onClick={handleToggleRecording}
              disabled={isLoading || isTranscribing}
              aria-label={isRecording ? 'Stop recording' : 'Start recording'}
              className={`p-3 rounded-full transition-colors self-center flex-shrink-0 ${
                isRecording 
                  ? 'bg-red-500 hover:bg-red-600 animate-pulse' 
                  : 'bg-gray-600 hover:bg-gray-500'
              } disabled:bg-gray-600/50 disabled:cursor-not-allowed`}
            >
              {isRecording ? <StopIcon className="w-6 h-6 text-white" /> : <MicrophoneIcon className="w-6 h-6 text-white" />}
            </button>
            <button
              type="submit"
              disabled={isInputDisabled || !inputValue.trim()}
              aria-label="Send message"
              className="p-3 bg-blue-600 hover:bg-blue-700 rounded-full disabled:bg-blue-600/50 disabled:cursor-not-allowed transition-colors self-center flex-shrink-0"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-white" viewBox="0 0 24 24" fill="currentColor">
                <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/>
              </svg>
            </button>
          </form>
          {(isTranscribing || audioError || cameraError) && (
            <p className={`text-center text-sm mt-2 ${audioError || cameraError ? 'text-red-400' : 'text-gray-400'}`}>
                {isTranscribing ? 'Transcribing your answer...' : (audioError || cameraError)}
            </p>
          )}
        </div>
      </footer>
    </div>
  );
};

export default InterviewScreen;