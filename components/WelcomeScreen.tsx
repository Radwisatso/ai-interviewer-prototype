import React from 'react';
import RobotIcon from './icons/RobotIcon';

interface WelcomeScreenProps {
  onStart: () => void;
  isLoading: boolean;
}

const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onStart, isLoading }) => {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-900 text-white p-4">
      <div className="text-center max-w-2xl">
        <div className="inline-block p-4 bg-gray-800 rounded-full mb-6">
            <RobotIcon className="w-12 h-12 text-blue-400" />
        </div>
        <h1 className="text-4xl md:text-5xl font-bold mb-4">AI Interviewer</h1>
        <p className="text-lg text-gray-400 mb-8">
          Welcome! You're about to start a technical interview for a Senior Frontend React Engineer role.
          The AI will ask you 5 questions. Do your best to provide clear and concise answers.
        </p>
        <button
          onClick={onStart}
          disabled={isLoading}
          className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 disabled:cursor-not-allowed text-white font-bold py-3 px-8 rounded-lg text-lg transition-transform transform hover:scale-105"
        >
          {isLoading ? 'Starting...' : 'Start Interview'}
        </button>
      </div>
    </div>
  );
};

export default WelcomeScreen;
