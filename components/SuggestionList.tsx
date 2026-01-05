import React from 'react';
import { Suggestion } from '../types';
import { ArrowRight, Gift } from 'lucide-react';

interface SuggestionListProps {
  suggestions: Suggestion[];
  onSelect: (suggestion: Suggestion) => void;
}

const SuggestionList: React.FC<SuggestionListProps> = ({ suggestions, onSelect }) => {
  return (
    <div className="w-full max-w-4xl mx-auto py-8 px-4">
      <h2 className="text-3xl font-bold text-gray-800 text-center mb-8">
        Here is the Game Plan
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {suggestions.map((suggestion, index) => (
          <div 
            key={index}
            onClick={() => onSelect(suggestion)}
            className="bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 cursor-pointer border border-transparent hover:border-green-200 flex flex-col overflow-hidden transform hover:-translate-y-1"
          >
            <div className="p-6 flex-grow">
              <div className="text-5xl mb-4 text-center">{suggestion.emoji}</div>
              <h3 className="text-xl font-bold text-gray-800 mb-2 text-center">{suggestion.title}</h3>
              <p className="text-gray-600 text-sm leading-relaxed text-center">
                {suggestion.summary}
              </p>
            </div>
            
            <div className="bg-gray-50 p-4 border-t border-gray-100 flex items-center justify-between group">
              <span className="text-sm font-semibold text-green-600 group-hover:text-green-700">
                Choose this path
              </span>
              <div className="bg-white p-2 rounded-full shadow-sm text-gray-400 group-hover:text-green-600 transition-colors">
                <ArrowRight size={16} />
              </div>
            </div>
          </div>
        ))}
      </div>
      
      <div className="mt-12 text-center">
        <button 
            onClick={() => window.location.reload()}
            className="text-gray-400 hover:text-gray-600 text-sm underline"
        >
            Start Over
        </button>
      </div>
    </div>
  );
};

export default SuggestionList;
