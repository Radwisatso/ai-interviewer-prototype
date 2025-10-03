import React from 'react';

interface FeedbackScreenProps {
  feedback: string;
  onRestart: () => void;
}

const FeedbackScreen: React.FC<FeedbackScreenProps> = ({ feedback, onRestart }) => {
    // Basic Markdown to HTML conversion
    const formatFeedback = (text: string) => {
        return text
            .replace(/^### (.*$)/gim, '<h3 class="text-xl font-semibold text-blue-300 mt-4 mb-2">$1</h3>')
            .replace(/^## (.*$)/gim, '<h2 class="text-2xl font-bold text-blue-400 mt-6 mb-3">$1</h2>')
            .replace(/^# (.*$)/gim, '<h1 class="text-3xl font-extrabold text-white mt-8 mb-4">$1</h1>')
            .replace(/\*\*(.*)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.*)\*/g, '<em>$1</em>')
            .replace(/^- (.*$)/gim, '<li class="ml-6">$1</li>')
            .replace(/(\r\n|\n\r|\r|\n){2,}/g, '<br/><br/>')
            .replace(/(\r\n|\n\r|\r|\n)/g, '<br/>')
            .replace(/(<br\/>){2,}/g, '<br/><br/>');
    };

    const paragraphs = feedback.split(/\n\n+/);

    return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-gray-900 text-white p-4 sm:p-6 md:p-8">
            <div className="w-full max-w-4xl bg-gray-800 rounded-lg shadow-xl p-6 sm:p-8">
                <h1 className="text-3xl sm:text-4xl font-bold mb-6 text-center text-blue-400">Umpan Balik Wawancara</h1>
                <div className="prose prose-invert max-w-none text-gray-300 space-y-4">
                    {paragraphs.map((p, i) => {
                        const isList = p.trim().startsWith('* ') || p.trim().startsWith('- ');
                        if (isList) {
                            const items = p.split('\n').map(item => item.trim().substring(2));
                            return <ul key={i} className="list-disc pl-5 space-y-1">{items.map((item, j) => <li key={j}>{item}</li>)}</ul>;
                        }
                        return <p key={i}>{p}</p>;
                    })}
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
    );
};


export default FeedbackScreen;