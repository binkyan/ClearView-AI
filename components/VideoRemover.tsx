import React, { useState, useRef, useEffect } from 'react';
import { Upload, X, Film, Download, Loader2, PlayCircle, KeyRound, ExternalLink } from 'lucide-react';
import { fileToBase64, getMimeType } from '../utils/fileHelpers';
import { reconstructVideo, checkVeoKeySelection, promptVeoKeySelection } from '../services/geminiService';

const VideoRemover: React.FC = () => {
  const [originalVideoFile, setOriginalVideoFile] = useState<File | null>(null);
  const [originalVideoUrl, setOriginalVideoUrl] = useState<string | null>(null);
  const [processedVideoUrl, setProcessedVideoUrl] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsKey, setNeedsKey] = useState(false);
  const [processingStep, setProcessingStep] = useState<string>('');
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    checkKeyStatus();
  }, []);

  const checkKeyStatus = async () => {
    try {
      const hasKey = await checkVeoKeySelection();
      setNeedsKey(!hasKey);
    } catch (e) {
      // Ignore error if not in AI Studio environment
    }
  };

  const handleSelectKey = async () => {
    try {
      await promptVeoKeySelection();
      // Assume success and re-check shortly or immediately set state
      setNeedsKey(false);
    } catch (e) {
      setError("Failed to select API key. Please try again.");
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('video/')) {
      setError('Please upload a valid video file.');
      return;
    }

    const url = URL.createObjectURL(file);
    setOriginalVideoUrl(url);
    setOriginalVideoFile(file);
    setProcessedVideoUrl(null);
    setError(null);
  };

  const captureFrame = async (): Promise<string> => {
    if (!videoRef.current) throw new Error("Video element not found");
    
    return new Promise((resolve) => {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current!.videoWidth;
      canvas.height = videoRef.current!.videoHeight;
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(videoRef.current!, 0, 0, canvas.width, canvas.height);
      
      const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
      resolve(dataUrl.split(',')[1]); // remove prefix
    });
  };

  const handleReconstruct = async () => {
    if (!originalVideoFile || !videoRef.current) return;
    
    // Check key again before starting expensive operation
    const hasKey = await checkVeoKeySelection();
    if (!hasKey) {
        setNeedsKey(true);
        return;
    }

    setIsProcessing(true);
    setError(null);
    setProcessingStep('Analyzing video frame...');

    try {
      // 1. Capture a reference frame
      const base64Frame = await captureFrame();
      
      setProcessingStep('Generating clean video with Veo (this may take a minute)...');
      
      // 2. Call Veo to reconstruct
      // We pass a generic "clean" prompt. In a real app, we might ask user for details or use Gemini to describe the video first.
      const resultUrl = await reconstructVideo(base64Frame, 'image/jpeg', "A clean, high-quality reconstruction of this scene");
      
      setProcessedVideoUrl(resultUrl);
    } catch (err: any) {
        if (err.message && err.message.includes("Requested entity was not found")) {
            setNeedsKey(true);
            setError("API Key invalid or expired. Please select a paid project key.");
        } else {
            setError(err.message || 'Failed to reconstruct video.');
        }
    } finally {
      setIsProcessing(false);
      setProcessingStep('');
    }
  };

  const reset = () => {
    if (originalVideoUrl) URL.revokeObjectURL(originalVideoUrl);
    setOriginalVideoUrl(null);
    setProcessedVideoUrl(null);
    setOriginalVideoFile(null);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="w-full max-w-6xl mx-auto p-6">
      {needsKey ? (
        <div className="flex flex-col items-center justify-center p-12 bg-slate-800/50 rounded-3xl border border-yellow-500/30 text-center space-y-6">
           <div className="bg-yellow-500/20 p-4 rounded-full">
              <KeyRound className="w-10 h-10 text-yellow-500" />
           </div>
           <h3 className="text-2xl font-bold text-white">Billing Account Required</h3>
           <p className="text-slate-300 max-w-lg">
             Video reconstruction uses the advanced <strong>Veo</strong> model, which requires a paid Google Cloud Project. Please select or create a project with billing enabled.
           </p>
           <button 
             onClick={handleSelectKey}
             className="px-8 py-3 bg-yellow-500 hover:bg-yellow-400 text-slate-900 font-bold rounded-xl transition-all shadow-lg shadow-yellow-500/20"
           >
             Select API Key
           </button>
           <a 
            href="https://ai.google.dev/gemini-api/docs/billing" 
            target="_blank" 
            rel="noopener noreferrer"
            className="text-sm text-blue-400 hover:text-blue-300 flex items-center gap-1"
           >
             Read about billing <ExternalLink className="w-3 h-3" />
           </a>
        </div>
      ) : !originalVideoUrl ? (
        <div 
          onClick={() => fileInputRef.current?.click()}
          className="border-2 border-dashed border-slate-600 hover:border-purple-500 rounded-3xl p-16 flex flex-col items-center justify-center cursor-pointer transition-colors bg-slate-800/50 hover:bg-slate-800"
        >
          <div className="bg-slate-700/50 p-4 rounded-full mb-4">
            <Film className="w-8 h-8 text-purple-400" />
          </div>
          <h3 className="text-xl font-semibold text-white mb-2">Upload a Video</h3>
          <p className="text-slate-400 text-center max-w-md">
            Click to select or drop a video file. <br/>
            <span className="text-xs text-slate-500">(We will reconstruct a clean version based on the first frame)</span>
          </p>
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileChange} 
            accept="video/*" 
            className="hidden" 
          />
        </div>
      ) : (
        <div className="flex flex-col gap-8">
           {/* Controls */}
           <div className="flex justify-between items-center bg-slate-800/50 p-4 rounded-2xl border border-slate-700/50 backdrop-blur-sm sticky top-4 z-10">
             <button 
              onClick={reset}
              className="text-slate-400 hover:text-white flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-slate-700/50 transition"
            >
              <X className="w-4 h-4" /> Reset
            </button>
            
            <div className="flex gap-4">
               {!processedVideoUrl && (
                  <button 
                    onClick={handleReconstruct}
                    disabled={isProcessing}
                    className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-medium transition-all ${
                      isProcessing 
                        ? 'bg-purple-600/50 cursor-wait text-purple-200' 
                        : 'bg-purple-600 hover:bg-purple-500 text-white shadow-lg shadow-purple-500/20'
                    }`}
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" /> Processing...
                      </>
                    ) : (
                      <>
                        <Film className="w-4 h-4" /> Reconstruct Video
                      </>
                    )}
                  </button>
               )}
               
               {processedVideoUrl && (
                 <a 
                    href={processedVideoUrl}
                    download="clean_video.mp4"
                    className="flex items-center gap-2 px-6 py-2.5 bg-green-600 hover:bg-green-500 text-white rounded-xl font-medium shadow-lg shadow-green-500/20 transition-all"
                  >
                    <Download className="w-4 h-4" /> Download Result
                  </a>
               )}
            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-200 p-4 rounded-xl text-center">
              {error}
            </div>
          )}

          {/* Comparison */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Original */}
            <div className="flex flex-col gap-3">
              <span className="text-sm font-medium text-slate-400 uppercase tracking-wider pl-1">Original Source</span>
              <div className="relative rounded-2xl overflow-hidden bg-slate-900 border border-slate-700 aspect-video">
                <video 
                  ref={videoRef}
                  src={originalVideoUrl} 
                  controls
                  className="w-full h-full object-contain"
                  crossOrigin="anonymous"
                />
              </div>
            </div>

            {/* Processed */}
            <div className="flex flex-col gap-3">
              <span className="text-sm font-medium text-slate-400 uppercase tracking-wider pl-1">AI Reconstruction</span>
              <div className="relative rounded-2xl overflow-hidden bg-slate-900 border border-slate-700 aspect-video flex items-center justify-center">
                {processedVideoUrl ? (
                  <video 
                    src={processedVideoUrl} 
                    controls
                    autoPlay
                    loop
                    className="w-full h-full object-contain"
                  />
                ) : isProcessing ? (
                   <div className="flex flex-col items-center gap-4 text-center px-4">
                     <div className="w-16 h-16 rounded-full border-4 border-purple-500 border-t-transparent animate-spin"></div>
                     <div>
                        <p className="text-purple-400 font-medium text-lg">Generating Video</p>
                        <p className="text-slate-500 text-sm mt-1">{processingStep}</p>
                     </div>
                   </div>
                ) : (
                  <div className="text-slate-600 flex flex-col items-center gap-2">
                    <PlayCircle className="w-12 h-12 opacity-20" />
                    <span className="text-sm">Reconstructed video will appear here</span>
                  </div>
                )}
              </div>
            </div>
          </div>
          
           <div className="bg-slate-800/30 p-4 rounded-xl text-sm text-slate-400 border border-slate-700/50">
             <strong className="text-slate-300">Note:</strong> Video removal uses generative reconstruction. The AI analyzes your video's content and generates a fresh, clean clip (720p) matching the style using Google Veo. It is not a frame-by-frame pixel editor.
           </div>
        </div>
      )}
    </div>
  );
};

export default VideoRemover;