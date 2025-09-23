import React from 'react';

const CameraOffIcon: React.FC<{ className?: string }> = ({ className }) => {
  return (
    <svg 
      xmlns="http://www.w3.org/2000/svg" 
      width="24" 
      height="24" 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
      className={className}
    >
      <line x1="2" y1="2" x2="22" y2="22"></line>
      <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"></path>
      <path d="m10.23 10.23-.23.27a3 3 0 0 0 4 4l.27-.23"></path>
      <path d="m14.73 14.73.27.27a3 3 0 0 0-4-4l-.27.27"></path>
    </svg>
  );
};

export default CameraOffIcon;
