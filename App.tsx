import React, { useState } from 'react';
import { AppState, Suggestion, UploadedFile } from './types';
import InputSection from './components/InputSection';
import SuggestionList from './components/SuggestionList';
import ChatInterface from './components/ChatInterface';
import { generateSuggestions } from './services/geminiService';
import { HeartHandshake } from 'lucide-react';

const App: React.FC = () => {
  const [state, setState] = useState<AppState>({
    view: 'input',
    suggestions: [],
    selectedSuggestion: null,
    messages: [],
    error: null
  });
  
  const [context, setContext] = useState('');

  const handleAnalyze = async (text: string, files: UploadedFile[]) => {
    setState(prev => ({ ...prev, view: 'processing', error: null }));
    setContext(text + (files.length > 0 ? " [attached media]" : ""));
    
    try {
      const suggestions = await generateSuggestions(text, files.map(f => ({ base64: f.base64, mimeType: f.mimeType })));
      setState(prev => ({ 
        ...prev, 
        view: 'results', 
        suggestions: suggestions 
      }));
    } catch (err: any) {
      setState(prev => ({ 
        ...prev, 
        view: 'input', 
        error: err.message || "Something went wrong. She must be really mad! Try again." 
      }));
    }
  };

  const handleSelectSuggestion = (suggestion: Suggestion) => {
    setState(prev => ({ 
      ...prev, 
      view: 'chat', 
      selectedSuggestion: suggestion 
    }));
  };

  const handleBackToResults = () => {
    setState(prev => ({ ...prev, view: 'results', selectedSuggestion: null }));
  };

  return (
    <div className="min-h-screen flex flex-col items-center bg-slate-50 text-gray-800 font-sans">
      {/* Header */}
      <header className="w-full bg-white shadow-sm py-6 px-4">
        <div className="max-w-4xl mx-auto flex items-center justify-center space-x-3">
            <div className="bg-red-50 p-2 rounded-full">
                <HeartHandshake className="text-red-500" size={32} />
            </div>
            <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-gray-800 to-gray-600">
                Boyfriend Rescue Kit
            </h1>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full p-4 md:p-8 flex flex-col items-center justify-center">
        
        {state.error && (
            <div className="w-full max-w-md bg-red-50 border-l-4 border-red-500 text-red-700 p-4 mb-6 rounded shadow-sm" role="alert">
                <p className="font-bold">Error</p>
                <p>{state.error}</p>
            </div>
        )}

        {state.view === 'input' && (
           <div className="w-full max-w-3xl animate-fade-in-up">
              <div className="text-center mb-10">
                  <h2 className="text-4xl font-extrabold text-gray-900 mb-4">In the Doghouse?</h2>
                  <p className="text-lg text-gray-600 max-w-xl mx-auto">
                      Don't panic. Tell us what happened (write, speak, or show us), and our AI will help you survive.
                  </p>
              </div>
              <InputSection onAnalyze={handleAnalyze} isProcessing={false} />
           </div>
        )}

        {state.view === 'processing' && (
             <div className="flex flex-col items-center justify-center h-64 animate-pulse">
                <div className="w-16 h-16 border-4 border-green-200 border-t-green-500 rounded-full animate-spin mb-4"></div>
                <h3 className="text-xl font-semibold text-gray-700">Analyzing the damage...</h3>
                <p className="text-gray-500 mt-2">Consulting relationship experts (and logic)</p>
             </div>
        )}

        {state.view === 'results' && (
           <SuggestionList 
             suggestions={state.suggestions} 
             onSelect={handleSelectSuggestion} 
           />
        )}

        {state.view === 'chat' && state.selectedSuggestion && (
           <ChatInterface 
             suggestion={state.selectedSuggestion}
             initialContext={context}
             onBack={handleBackToResults}
           />
        )}
      </main>

      <footer className="w-full py-6 text-center text-gray-400 text-sm">
        <p>© {new Date().getFullYear()} Boyfriend Rescue Kit. Advice is for entertainment purposes.</p>
      </footer>
    </div>
  );
};

export default App;
