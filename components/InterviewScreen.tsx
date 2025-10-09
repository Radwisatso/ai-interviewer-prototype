
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Message } from '../types';
import { transcribeAudio } from '../services/geminiService';
import { streamAudioFromText, stopAudioPlayback } from '../services/elevenLabsService';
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
  onTimeUp: () => void;
  onEndInterview: () => void;
}

const InterviewScreen: React.FC<InterviewScreenProps> = ({ messages, isLoading, onSendAnswer, onTimeUp, onEndInterview }) => {
  const [inputValue, setInputValue] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [isTtsEnabled, setIsTtsEnabled] = useState(false);
  const [isCameraOn, setIsCameraOn] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState(15 * 60); // 15 minutes in seconds

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Timer effect
  useEffect(() => {
    if (timeLeft <= 0) {
      stopAudioPlayback(); // Stop any TTS when time is up
      onTimeUp();
      return;
    }

    const timerId = setInterval(() => {
      setTimeLeft(prevTime => (prevTime > 0 ? prevTime - 1 : 0));
    }, 1000);

    return () => clearInterval(timerId);
  }, [timeLeft, onTimeUp]);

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
    const lastMessage = messages[messages.length - 1];
    if (isTtsEnabled && timeLeft > 0 && lastMessage?.role === 'model' && !isLoading) {
      streamAudioFromText(lastMessage.text);
    }
    // Cleanup on component unmount
    return () => {
      stopAudioPlayback();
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
        stopAudioPlayback();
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
          setCameraError("Kamera tidak didukung oleh browser Anda.");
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
        setCameraError("Akses kamera ditolak. Harap aktifkan di pengaturan browser Anda.");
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
      stopAudioPlayback();
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
           setAudioError('Perekaman audio tidak didukung oleh browser Anda.');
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
            setAudioError("Tidak dapat merekam audio. Silakan periksa izin mikrofon.");
            return;
          }

          try {
            const transcript = await transcribeAudio(audioBlob);
            if(transcript.trim()) {
                onSendAnswer(transcript);
            } else {
                setAudioError("Tidak dapat memahami audio, silakan coba lagi.");
            }
          } catch (error) {
            console.error('Error transcribing audio:', error);
            setAudioError('Gagal mentranskripsi audio. Silakan coba lagi.');
          } finally {
            setIsTranscribing(false);
          }
        });
        
        mediaRecorder.start();
        setIsRecording(true);
      } catch (err) {
        console.error('Error accessing microphone:', err);
        setAudioError('Akses mikrofon ditolak. Harap aktifkan di pengaturan browser Anda.');
      }
    }
  }, [isRecording, onSendAnswer]);
  
  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`;
  };

  const handleEndInterviewClick = () => {
    stopAudioPlayback();
    onEndInterview();
  };

  const isTimeUp = timeLeft <= 0;
  const isInputDisabled = isLoading || isRecording || isTranscribing || isTimeUp;

  return (
    <div className="flex flex-col h-screen bg-gray-900 text-white">
      <header className="flex-shrink-0 bg-gray-800 p-4 shadow-md z-10 flex justify-between items-center">
        <h1 className="text-xl font-bold">Wawancara Teknis</h1>
        <div className="flex items-center gap-4">
            <div className={`text-xl font-mono font-bold px-3 py-1 rounded-md ${timeLeft < 60 ? 'text-red-400 bg-red-900/50 animate-pulse' : 'text-white bg-gray-700'}`}>
                {formatTime(timeLeft)}
            </div>
            <button
                onClick={handleEndInterviewClick}
                disabled={isInputDisabled}
                className="bg-red-600 hover:bg-red-700 disabled:bg-red-800 disabled:cursor-not-allowed text-white font-bold py-2 px-4 rounded-lg text-sm transition-colors"
                aria-label="Akhiri wawancara dan lihat umpan balik"
            >
                Akhiri Wawancara
            </button>
        </div>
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
              placeholder={isRecording ? "Merekam..." : isTimeUp ? "Waktu habis." : "Ketik jawaban Anda atau gunakan mikrofon..."}
              disabled={isInputDisabled}
              className="flex-1 p-3 bg-gray-700 rounded-lg resize-none focus:ring-2 focus:ring-blue-500 focus:outline-none disabled:opacity-50 max-h-40 overflow-y-auto"
              rows={1}
            />
            <button
                type="button"
                onClick={handleToggleTts}
                aria-label={isTtsEnabled ? 'Nonaktifkan suara AI' : 'Aktifkan suara AI'}
                className="p-3 rounded-full bg-gray-600 hover:bg-gray-500 transition-colors self-center flex-shrink-0 disabled:bg-gray-600/50 disabled:cursor-not-allowed"
                disabled={isInputDisabled}
            >
                {isTtsEnabled ? <SpeakerOnIcon className="w-6 h-6 text-white" /> : <SpeakerOffIcon className="w-6 h-6 text-white" />}
            </button>
            <button
                type="button"
                onClick={handleToggleCamera}
                aria-label={isCameraOn ? 'Matikan kamera' : 'Nyalakan kamera'}
                className="p-3 rounded-full bg-gray-600 hover:bg-gray-500 transition-colors self-center flex-shrink-0 disabled:bg-gray-600/50 disabled:cursor-not-allowed"
                disabled={isInputDisabled}
            >
                {isCameraOn ? <CameraIcon className="w-6 h-6 text-white" /> : <CameraOffIcon className="w-6 h-6 text-white" />}
            </button>
             <button
              type="button"
              onClick={handleToggleRecording}
              disabled={isLoading || isTranscribing || isTimeUp}
              aria-label={isRecording ? 'Hentikan rekaman' : 'Mulai merekam'}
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
              aria-label="Kirim pesan"
              className="p-3 bg-blue-600 hover:bg-blue-700 rounded-full disabled:bg-blue-600/50 disabled:cursor-not-allowed transition-colors self-center flex-shrink-0"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-white" viewBox="0 0 24 24" fill="currentColor">
                <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/>
              </svg>
            </button>
          </form>
          {(isTranscribing || audioError || cameraError || isTimeUp) && (
            <p className={`text-center text-sm mt-2 ${audioError || cameraError ? 'text-red-400' : isTimeUp ? 'text-yellow-400 font-semibold' : 'text-gray-400'}`}>
                {isTimeUp ? 'Waktu habis! Menghasilkan umpan balik...' : isTranscribing ? 'Mentranskripsi jawaban Anda...' : (audioError || cameraError)}
            </p>
          )}
        </div>
      </footer>
    </div>
  );
};

export default InterviewScreen;
