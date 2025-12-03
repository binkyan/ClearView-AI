import React, { useState, useRef } from 'react';
import { Upload, X, ArrowRight, Download, Image as ImageIcon, Loader2, Sparkles } from 'lucide-react';
import { fileToBase64, getMimeType, downloadBlob } from '../utils/fileHelpers';
import { removeImageWatermark } from '../services/geminiService';

const ImageRemover: React.FC = () => {
  const [originalImage, setOriginalImage] = useState<string | null>(null);
  const [processedImage, setProcessedImage] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Please upload a valid image file.');
      return;
    }

    try {
      const base64 = await fileToBase64(file);
      // Prepend data uri if missing for preview
      const previewUrl = `data:${file.type};base64,${base64}`;
      setOriginalImage(previewUrl);
      setOriginalFile(file);
      setProcessedImage(null);
      setError(null);
    } catch (err) {
      setError('Failed to read file.');
    }
  };

  const handleRemoveWatermark = async () => {
    if (!originalFile || !originalImage) return;

    setIsProcessing(true);
    setError(null);

    try {
      const base64 = await fileToBase64(originalFile);
      const mimeType = getMimeType(originalFile);
      const resultUrl = await removeImageWatermark(base64, mimeType);
      setProcessedImage(resultUrl);
    } catch (err: any) {
      setError(err.message || 'Failed to process image. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const reset = () => {
    setOriginalImage(null);
    setProcessedImage(null);
    setOriginalFile(null);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="w-full max-w-6xl mx-auto p-6">
      {!originalImage ? (
        <div 
          onClick={() => fileInputRef.current?.click()}
          className="border-2 border-dashed border-slate-600 hover:border-blue-500 rounded-3xl p-16 flex flex-col items-center justify-center cursor-pointer transition-colors bg-slate-800/50 hover:bg-slate-800"
        >
          <div className="bg-slate-700/50 p-4 rounded-full mb-4">
            <Upload className="w-8 h-8 text-blue-400" />
          </div>
          <h3 className="text-xl font-semibold text-white mb-2">Upload an Image</h3>
          <p className="text-slate-400 text-center max-w-md">
            Click to select or drop an image file here. Supports PNG, JPG, WEBP.
          </p>
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileChange} 
            accept="image/*" 
            className="hidden" 
          />
        </div>
      ) : (
        <div className="flex flex-col gap-8">
          {/* Header Controls */}
          <div className="flex justify-between items-center bg-slate-800/50 p-4 rounded-2xl border border-slate-700/50 backdrop-blur-sm sticky top-4 z-10">
             <button 
              onClick={reset}
              className="text-slate-400 hover:text-white flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-slate-700/50 transition"
            >
              <X className="w-4 h-4" /> Reset
            </button>
            
            <div className="flex gap-4">
               {!processedImage && (
                  <button 
                    onClick={handleRemoveWatermark}
                    disabled={isProcessing}
                    className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-medium transition-all ${
                      isProcessing 
                        ? 'bg-blue-600/50 cursor-wait text-blue-200' 
                        : 'bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-500/20'
                    }`}
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" /> Processing...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" /> Remove Watermark
                      </>
                    )}
                  </button>
               )}
               
               {processedImage && (
                 <button 
                    onClick={() => downloadBlob(processedImage, 'clean_image.png')}
                    className="flex items-center gap-2 px-6 py-2.5 bg-green-600 hover:bg-green-500 text-white rounded-xl font-medium shadow-lg shadow-green-500/20 transition-all"
                  >
                    <Download className="w-4 h-4" /> Download Result
                  </button>
               )}
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-200 p-4 rounded-xl text-center">
              {error}
            </div>
          )}

          {/* Comparison View */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 h-full">
            {/* Original */}
            <div className="flex flex-col gap-3">
              <span className="text-sm font-medium text-slate-400 uppercase tracking-wider pl-1">Original</span>
              <div className="relative group rounded-2xl overflow-hidden bg-slate-900 border border-slate-700 h-[400px] md:h-[600px] flex items-center justify-center">
                <img 
                  src={originalImage} 
                  alt="Original" 
                  className="max-w-full max-h-full object-contain"
                />
                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                  <span className="bg-black/70 text-white px-3 py-1 rounded-full text-sm">Original</span>
                </div>
              </div>
            </div>

            {/* Processed */}
            <div className="flex flex-col gap-3">
              <span className="text-sm font-medium text-slate-400 uppercase tracking-wider pl-1">Result</span>
              <div className="relative rounded-2xl overflow-hidden bg-slate-900 border border-slate-700 h-[400px] md:h-[600px] flex items-center justify-center">
                {processedImage ? (
                  <img 
                    src={processedImage} 
                    alt="Processed" 
                    className="max-w-full max-h-full object-contain"
                  />
                ) : isProcessing ? (
                   <div className="flex flex-col items-center gap-4 animate-pulse">
                     <div className="w-16 h-16 rounded-full border-4 border-blue-500 border-t-transparent animate-spin"></div>
                     <p className="text-blue-400 font-medium">Magic in progress...</p>
                   </div>
                ) : (
                  <div className="text-slate-600 flex flex-col items-center gap-2">
                    <ImageIcon className="w-12 h-12 opacity-20" />
                    <span className="text-sm">Processed image will appear here</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ImageRemover;