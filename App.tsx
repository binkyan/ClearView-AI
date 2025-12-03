import React, { useState } from 'react';
import { ImageIcon, Film, ShieldCheck } from 'lucide-react';
import ImageRemover from './components/ImageRemover';
import VideoRemover from './components/VideoRemover';
import { MediaType } from './types';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<MediaType>(MediaType.IMAGE);

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col">
      {/* Navbar */}
      <nav className="border-b border-slate-800 bg-slate-900/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-tr from-blue-600 to-purple-600 p-2 rounded-lg">
              <ShieldCheck className="w-6 h-6 text-white" />
            </div>
            <span className="font-bold text-xl bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
              ClearView AI
            </span>
          </div>
          <div className="text-sm text-slate-400 hidden sm:block">
            Powered by Gemini 2.5 & Veo
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center py-10 px-4">
        
        {/* Header Section */}
        <div className="text-center mb-10 max-w-2xl mx-auto">
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4 tracking-tight">
            Remove Watermarks <br/>
            <span className="text-blue-500">Instantly</span>
          </h1>
          <p className="text-slate-400 text-lg">
            Upload your media and let our advanced AI models restore the background or reconstruct your video cleanly.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="bg-slate-800/50 p-1 rounded-xl flex gap-1 mb-8 border border-slate-700/50 backdrop-blur-sm">
          <button 
            onClick={() => setActiveTab(MediaType.IMAGE)}
            className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-all ${
              activeTab === MediaType.IMAGE 
                ? 'bg-slate-700 text-white shadow-sm' 
                : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
            }`}
          >
            <ImageIcon className="w-4 h-4" /> Image
          </button>
          <button 
            onClick={() => setActiveTab(MediaType.VIDEO)}
            className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-all ${
              activeTab === MediaType.VIDEO 
                ? 'bg-slate-700 text-white shadow-sm' 
                : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
            }`}
          >
            <Film className="w-4 h-4" /> Video
          </button>
        </div>

        {/* Dynamic Content */}
        <div className="w-full transition-all duration-300 ease-in-out">
          {activeTab === MediaType.IMAGE ? <ImageRemover /> : <VideoRemover />}
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800 py-8 text-center text-slate-500 text-sm bg-slate-900">
        <p>&copy; {new Date().getFullYear()} ClearView AI. All rights reserved.</p>
      </footer>
    </div>
  );
};

export default App;