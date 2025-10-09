import React from 'react';
import { Message } from '../types';
import ChatMessage from './ChatMessage';

interface FeedbackScreenProps {
  feedback: string;
  onRestart: () => void;
  messages: Message[];
}

const FeedbackScreen: React.FC<FeedbackScreenProps> = ({ feedback, onRestart, messages }) => {
    const paragraphs = feedback.split(/\n\n+/);

    return (
        <div className="flex flex-col md:flex-row h-screen bg-gray-900 text-white font-sans">
            {/* Left Column: Transcript */}
            <div className="w-full md:w-1/2 h-1/2 md:h-full overflow-y-auto p-4 sm:p-6 md:p-8 border-b md:border-b-0 md:border-r border-gray-700">
                <h2 className="text-2xl font-bold text-center text-gray-300 mb-4 sticky top-0 bg-gray-900 py-4 z-10">
                    Transkrip Wawancara
                </h2>
                <div className="space-y-6">
                    {messages.map((msg, index) => (
                        <ChatMessage key={index} message={msg} />
                    ))}
                </div>
            </div>

            {/* Right Column: Feedback */}
            <div className="w-full md:w-1/2 h-1/2 md:h-full overflow-y-auto p-4 sm:p-6 md:p-8">
                <div className="md:sticky md:top-8">
                    <h1 className="text-3xl sm:text-4xl font-bold mb-6 text-center text-blue-400">
                        Umpan Balik Wawancara
                    </h1>
                    <div className="bg-gray-800 rounded-lg shadow-xl p-6 sm:p-8">
                        <div className="prose prose-invert max-w-none text-gray-300 space-y-4">
                            {paragraphs.map((p, i) => {
                                const isList = p.trim().startsWith('* ') || p.trim().startsWith('- ');
                                if (isList) {
                                    const items = p.split('\n').map(item => item.trim().replace(/^[-*]\s*/, ''));
                                    return <ul key={i} className="list-disc pl-5 space-y-1">{items.map((item, j) => <li key={j}>{item}</li>)}</ul>;
                                }
                                return <p key={i}>{p}</p>;
                            })}
                        </div>
                    </div>
                    <div className="text-center mt-8">
                        <button
                            onClick={onRestart}
                            className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-8 rounded-lg text-lg transition-transform transform hover:scale-105"
                        >
                            Coba Lagi
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};


export default FeedbackScreen;
