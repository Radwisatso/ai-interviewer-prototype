import React, { useState, useCallback } from 'react';
import { InterviewState, Message, ChatSession } from './types';
import { startInterview, sendAnswer, getInterviewFeedback } from './services/geminiService';

import WelcomeScreen from './components/WelcomeScreen';
import InterviewScreen from './components/InterviewScreen';
import FeedbackScreen from './components/FeedbackScreen';

const INTERVIEW_END_SIGNAL = "---INTERVIEW_COMPLETE---";

function App() {
  const [interviewState, setInterviewState] = useState<InterviewState>(InterviewState.NOT_STARTED);
  const [messages, setMessages] = useState<Message[]>([]);
  const [chatSession, setChatSession] = useState<ChatSession | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string>('');

  const handleStartInterview = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const { chat, firstQuestion } = await startInterview();
      setChatSession(chat);
      setMessages([{ role: 'model', text: firstQuestion }]);
      setInterviewState(InterviewState.IN_PROGRESS);
    } catch (err) {
      setError('Gagal memulai wawancara. Silakan periksa kunci API Anda dan coba lagi.');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleGetFeedback = useCallback(async (finalMessages: Message[]) => {
      setIsLoading(true);
      try {
        const feedbackText = await getInterviewFeedback(finalMessages);
        setFeedback(feedbackText);
        setInterviewState(InterviewState.FINISHED);
      } catch (err) {
        setError('Gagal menghasilkan umpan balik.');
        console.error(err);
      } finally {
        setIsLoading(false);
      }
  }, []);

  const handleTimeUp = useCallback(async () => {
    // Prevent multiple calls if feedback is already being generated or interview ended
    if (isLoading || interviewState !== InterviewState.IN_PROGRESS) return;
    
    console.log("Waktu habis, menghasilkan umpan balik.");
    await handleGetFeedback(messages);
  
  }, [messages, handleGetFeedback, isLoading, interviewState]);

  const handleEndInterview = useCallback(async () => {
    if (isLoading || interviewState !== InterviewState.IN_PROGRESS) return;
    
    console.log("Wawancara diakhiri oleh pengguna, menghasilkan umpan balik.");
    await handleGetFeedback(messages);
  
  }, [messages, handleGetFeedback, isLoading, interviewState]);

  const handleSendAnswer = useCallback(async (answer: string) => {
    if (!chatSession) return;
    
    const newUserMessage: Message = { role: 'user', text: answer };
    const updatedMessages = [...messages, newUserMessage];
    setMessages(updatedMessages);
    setIsLoading(true);
    setError(null);

    try {
      const responseText = await sendAnswer(chatSession, answer);
      
      if (responseText.trim() === INTERVIEW_END_SIGNAL) {
         await handleGetFeedback(updatedMessages);
      } else {
        const newModelMessage: Message = { role: 'model', text: responseText };
        setMessages(prev => [...prev, newModelMessage]);
        setIsLoading(false);
      }
    } catch (err) {
      setError('Gagal mendapatkan respons dari AI. Silakan coba lagi.');
      console.error(err);
      setIsLoading(false);
    }
  }, [chatSession, messages, handleGetFeedback]);


  const handleRestart = () => {
    setInterviewState(InterviewState.NOT_STARTED);
    setMessages([]);
    setChatSession(null);
    setFeedback('');
    setError(null);
  };

  const renderContent = () => {
    if (error) {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen text-white text-center p-4">
                <h2 className="text-2xl text-red-500 mb-4">Terjadi Kesalahan</h2>
                <p className="text-gray-400 mb-6">{error}</p>
                <button onClick={handleRestart} className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-6 rounded-lg">
                    Mulai Ulang
                </button>
            </div>
        );
    }
    
    switch (interviewState) {
      case InterviewState.NOT_STARTED:
        return <WelcomeScreen onStart={handleStartInterview} isLoading={isLoading} />;
      case InterviewState.IN_PROGRESS:
        return <InterviewScreen messages={messages} isLoading={isLoading} onSendAnswer={handleSendAnswer} onTimeUp={handleTimeUp} onEndInterview={handleEndInterview} />;
      case InterviewState.FINISHED:
        return <FeedbackScreen feedback={feedback} onRestart={handleRestart} messages={messages} />;
      default:
        return null;
    }
  };

  return <div className="min-h-screen bg-gray-900">{renderContent()}</div>;
}

export default App;
