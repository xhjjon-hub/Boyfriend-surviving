import React, { useState, useEffect, useRef } from 'react';
import { Suggestion, Message } from '../types';
import { Send, ArrowLeft, ShoppingBag, ExternalLink } from 'lucide-react';
import * as geminiService from '../services/geminiService';
import ReactMarkdown from 'react-markdown';

interface ChatInterfaceProps {
  suggestion: Suggestion;
  initialContext: string;
  onBack: () => void;
}

const ChatInterface: React.FC<ChatInterfaceProps> = ({ suggestion, initialContext, onBack }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Initialize chat
    const initChat = async () => {
      setIsSending(true);
      try {
        const initialResponseText = await geminiService.startChat(initialContext, suggestion);
        setMessages([
          { 
            id: 'system-1', 
            role: 'model', 
            text: `**Excellent choice: ${suggestion.title} ${suggestion.emoji}**\n\n${suggestion.detailed_plan}\n\n${initialResponseText}` 
          }
        ]);
      } catch (e) {
        setMessages([{ id: 'err', role: 'model', text: 'Failed to connect to the relationship coach.' }]);
      } finally {
        setIsSending(false);
      }
    };
    initChat();
  }, [suggestion, initialContext]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isSending) return;
    
    const userMsg: Message = { id: Date.now().toString(), role: 'user', text: input };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsSending(true);

    try {
      const response = await geminiService.sendMessage(userMsg.text);
      setMessages(prev => [...prev, response]);
    } catch (e) {
        console.error(e);
    } finally {
      setIsSending(false);
    }
  };

  const handleGiftSearch = async () => {
    if (!suggestion.recommended_gift_search_query || isSending) return;
    
    const userMsg: Message = { id: Date.now().toString(), role: 'user', text: `Find links for: ${suggestion.recommended_gift_search_query}` };
    setMessages(prev => [...prev, userMsg]);
    setIsSending(true);

    try {
        // We use the quick search but via the chat flow to keep history ideally, 
        // but here we just trigger the function in service which uses the session if active
        const response = await geminiService.quickSearch(suggestion.recommended_gift_search_query);
        setMessages(prev => [...prev, response]);
    } catch (e) {
        console.error(e);
    } finally {
        setIsSending(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-80px)] max-w-4xl mx-auto w-full bg-white md:rounded-2xl md:shadow-2xl overflow-hidden">
      {/* Chat Header */}
      <div className="bg-white border-b border-gray-100 p-4 flex items-center justify-between sticky top-0 z-10">
        <button onClick={onBack} className="text-gray-500 hover:text-gray-800 flex items-center">
          <ArrowLeft size={20} className="mr-1" /> Back
        </button>
        <h3 className="font-bold text-gray-800 hidden md:block">
           {suggestion.title} {suggestion.emoji}
        </h3>
        {suggestion.recommended_gift_search_query && (
           <button 
             onClick={handleGiftSearch}
             disabled={isSending}
             className="flex items-center space-x-1 text-xs font-bold uppercase tracking-wider bg-pink-50 text-pink-600 px-3 py-1.5 rounded-full hover:bg-pink-100 transition-colors"
           >
             <ShoppingBag size={14} />
             <span>Find Gift</span>
           </button>
        )}
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] md:max-w-[75%] rounded-2xl p-4 shadow-sm ${
              msg.role === 'user' 
                ? 'bg-blue-600 text-white rounded-br-none' 
                : 'bg-white text-gray-800 border border-gray-100 rounded-bl-none'
            }`}>
              <div className="prose prose-sm max-w-none prose-p:my-1 prose-headings:my-2 text-inherit">
                 <ReactMarkdown>{msg.text}</ReactMarkdown>
              </div>
              
              {/* Product Links Rendering */}
              {msg.groundingLinks && msg.groundingLinks.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-gray-100/20">
                      <p className="text-xs font-bold opacity-80 mb-2 flex items-center gap-1">
                          <ShoppingBag size={12}/> Found items:
                      </p>
                      <div className="grid grid-cols-1 gap-2">
                          {msg.groundingLinks.map((link, idx) => (
                              <a 
                                key={idx} 
                                href={link.url} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className={`block text-xs p-2 rounded truncate transition-colors flex items-center justify-between ${
                                    msg.role === 'user' ? 'bg-blue-700 hover:bg-blue-800 text-white' : 'bg-gray-50 hover:bg-gray-100 text-blue-600'
                                }`}
                              >
                                  <span className="truncate flex-1 mr-2">{link.title}</span>
                                  <ExternalLink size={12} className="flex-shrink-0" />
                              </a>
                          ))}
                      </div>
                  </div>
              )}
            </div>
          </div>
        ))}
        {isSending && (
          <div className="flex justify-start">
            <div className="bg-white p-4 rounded-2xl rounded-bl-none shadow-sm border border-gray-100">
               <div className="flex space-x-2">
                 <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                 <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                 <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
               </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 bg-white border-t border-gray-100">
        <div className="flex items-center space-x-2 bg-gray-50 rounded-xl p-2 border border-gray-200 focus-within:ring-2 focus-within:ring-green-400 focus-within:border-transparent transition-all">
          <input
            type="text"
            className="flex-1 bg-transparent px-2 py-2 outline-none text-gray-700"
            placeholder="Ask for details, draft a text, or find gifts..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            disabled={isSending}
          />
          <button 
            onClick={handleSend}
            disabled={!input.trim() || isSending}
            className={`p-2 rounded-lg transition-colors ${
              !input.trim() || isSending ? 'text-gray-300' : 'bg-green-500 text-white hover:bg-green-600 shadow-md'
            }`}
          >
            <Send size={20} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChatInterface;
