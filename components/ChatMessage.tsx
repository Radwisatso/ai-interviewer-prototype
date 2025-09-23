import React from 'react';
import { Message } from '../types';
import RobotIcon from './icons/RobotIcon';
import UserIcon from './icons/UserIcon';

interface ChatMessageProps {
  message: Message;
}

const ChatMessage: React.FC<ChatMessageProps> = ({ message }) => {
  const isModel = message.role === 'model';

  return (
    <div className={`flex items-start gap-4 ${isModel ? '' : 'justify-end'}`}>
      {isModel && (
        <div className="flex-shrink-0 w-10 h-10 rounded-full bg-gray-700 flex items-center justify-center">
          <RobotIcon className="w-6 h-6 text-gray-300" />
        </div>
      )}
      <div 
        className={`max-w-xl p-4 rounded-2xl ${
          isModel 
            ? 'bg-gray-800 text-gray-200 rounded-tl-none' 
            : 'bg-blue-600 text-white rounded-br-none'
        }`}
      >
        <p className="whitespace-pre-wrap">{message.text}</p>
      </div>
      {!isModel && (
         <div className="flex-shrink-0 w-10 h-10 rounded-full bg-gray-700 flex items-center justify-center">
          <UserIcon className="w-6 h-6 text-gray-300" />
        </div>
      )}
    </div>
  );
};

export default ChatMessage;
