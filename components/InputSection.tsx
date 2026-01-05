import React, { useState, useRef, useEffect } from 'react';
import { Mic, Image as ImageIcon, X, Send, StopCircle } from 'lucide-react';
import { UploadedFile } from '../types';

interface InputSectionProps {
  onAnalyze: (text: string, files: UploadedFile[]) => void;
  isProcessing: boolean;
}

const InputSection: React.FC<InputSectionProps> = ({ onAnalyze, isProcessing }) => {
  const [text, setText] = useState('');
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const newFiles: File[] = Array.from(e.target.files);
      
      newFiles.forEach(file => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const result = reader.result as string;
          // Extract base64 (remove data:image/png;base64, prefix)
          const base64 = result.split(',')[1];
          setFiles(prev => [...prev, {
            file,
            previewUrl: URL.createObjectURL(file),
            base64,
            mimeType: file.type
          }]);
        };
        reader.readAsDataURL(file);
      });
    }
  };

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' }); // Browsers usually record to webm
        const reader = new FileReader();
        reader.onloadend = () => {
            const result = reader.result as string;
            const base64 = result.split(',')[1];
            // Simulate a file object for the audio
            const audioFile: UploadedFile = {
                file: new File([audioBlob], "voice_note.webm", { type: "audio/webm" }),
                previewUrl: "", // No preview for audio in this simple UI
                base64: base64,
                mimeType: "audio/webm"
            };
            setFiles(prev => [...prev, audioFile]);
        };
        reader.readAsDataURL(audioBlob);
        
        // Stop all tracks to release microphone
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error("Error accessing microphone:", err);
      alert("Microphone access denied or unavailable.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleSubmit = () => {
    if (!text.trim() && files.length === 0) return;
    onAnalyze(text, files);
  };

  return (
    <div className="w-full max-w-2xl mx-auto bg-white rounded-2xl shadow-xl p-6 transition-all duration-300">
      <div className="mb-4">
        <label className="block text-gray-700 font-semibold mb-2 text-lg">
          What happened? 
          <span className="text-gray-400 font-normal text-sm ml-2">(Be honest, bro)</span>
        </label>
        <textarea
          className="w-full border border-gray-200 rounded-xl p-4 focus:ring-2 focus:ring-green-400 focus:border-transparent outline-none resize-none h-32 text-gray-700 bg-gray-50 placeholder-gray-400"
          placeholder="E.g., I forgot our anniversary and played video games instead..."
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={isProcessing}
        />
      </div>

      {/* File Previews */}
      {files.length > 0 && (
        <div className="flex flex-wrap gap-3 mb-4">
          {files.map((f, i) => (
            <div key={i} className="relative group">
              {f.mimeType.startsWith('image/') ? (
                <img src={f.previewUrl} alt="preview" className="w-20 h-20 object-cover rounded-lg border border-gray-200" />
              ) : f.mimeType.startsWith('video/') ? (
                 <div className="w-20 h-20 bg-gray-100 rounded-lg flex items-center justify-center border border-gray-200 text-xs text-gray-500">Video</div>
              ) : (
                <div className="w-20 h-20 bg-green-50 rounded-lg flex items-center justify-center border border-green-200 text-green-600">
                    <Mic size={24} />
                </div>
              )}
              <button 
                onClick={() => removeFile(i)}
                className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 shadow-md hover:bg-red-600 transition-colors"
              >
                <X size={12} />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between">
        <div className="flex space-x-2">
          {/* Image/Video Upload */}
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileChange} 
            className="hidden" 
            accept="image/*,video/*" 
            multiple 
          />
          <button 
            onClick={() => fileInputRef.current?.click()}
            className="p-3 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 transition-colors flex items-center space-x-2"
            title="Upload screenshots or photos"
            disabled={isProcessing}
          >
            <ImageIcon size={20} />
          </button>

          {/* Voice Record */}
          <button 
            onClick={isRecording ? stopRecording : startRecording}
            className={`p-3 rounded-full transition-all duration-300 flex items-center space-x-2 ${
              isRecording 
                ? 'bg-red-50 text-red-600 ring-2 ring-red-400 animate-pulse' 
                : 'bg-gray-100 hover:bg-gray-200 text-gray-600'
            }`}
            title="Record explanation"
            disabled={isProcessing}
          >
            {isRecording ? <StopCircle size={20} /> : <Mic size={20} />}
          </button>
        </div>

        <button
          onClick={handleSubmit}
          disabled={(!text && files.length === 0) || isProcessing}
          className={`px-6 py-3 rounded-xl font-bold text-white flex items-center space-x-2 transition-all shadow-lg ${
            (!text && files.length === 0) || isProcessing
              ? 'bg-gray-300 cursor-not-allowed' 
              : 'bg-gradient-to-r from-green-500 to-teal-500 hover:from-green-600 hover:to-teal-600 transform hover:scale-105'
          }`}
        >
          <span>{isProcessing ? 'Analyzing...' : 'Rescue Me'}</span>
          {!isProcessing && <Send size={18} />}
        </button>
      </div>
      
      {isProcessing && (
          <div className="mt-4 text-center text-sm text-gray-500 animate-pulse">
              Consulting the council of wise men...
          </div>
      )}
    </div>
  );
};

export default InputSection;