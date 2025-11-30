
import React, { useState, useRef, useEffect } from 'react';
import { 
  Upload, 
  Image as ImageIcon, 
  Scissors, 
  Wand2, 
  UserCircle2, 
  Download, 
  X, 
  Undo2, 
  Redo2, 
  RotateCcw, 
  Loader2, 
  Shapes,
  MoveLeft,
  CheckCircle2,
  Palette,
  Eraser,
  Crop,
  Layers,
  EraserIcon,
  ChevronDown,
  FileImage,
  File,
  RectangleVertical,
  Sparkles,
  Aperture,
  Zap,
  ZoomIn,
  ZoomOut,
  Maximize2,
  MousePointer2,
  Grab,
  Star,
  Triangle,
  Hexagon,
  Octagon,
  Cloud,
  MessageSquare,
  Diamond,
  Plus,
  User,
  CreditCard,
  Shirt,
  ScanFace,
  Move,
  Video,
  Play
} from 'lucide-react';
import { Button } from './components/Button';
import { 
  AppMode, 
  ToolType, 
  ProcessingState, 
  PRESET_BACKGROUNDS, 
  FILTER_STYLES, 
  PASSPORT_STANDARDS, 
  HAIR_STYLES, 
  ID_PHOTO_SIZES, 
  ID_PHOTO_COLORS,
  OUTFIT_STYLES,
  CORRECTION_OPTIONS
} from './types';
import { editImageBackground, applyAiFilter, removeBackground, generateVideoFromImage } from './services/geminiService';
import { fileToBase64, cropImageShape, resizeImage, cropToAspectRatio, cropImageCustomMask } from './utils/imageUtils';

export const App: React.FC = () => {
  // State
  const [mode, setMode] = useState<AppMode>(AppMode.UPLOAD);
  const [currentTool, setCurrentTool] = useState<ToolType>(ToolType.NONE);
  
  // ID Photo Tab State
  const [idPhotoTab, setIdPhotoTab] = useState<'resize' | 'bg' | 'outfit' | 'correct'>('resize');

  // History State
  const [originalImage, setOriginalImage] = useState<string | null>(null);
  const [currentImage, setCurrentImage] = useState<string | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);

  const [processing, setProcessing] = useState<ProcessingState>({ isProcessing: false, message: '' });
  const [customPrompt, setCustomPrompt] = useState('');
  const [customHairPrompt, setCustomHairPrompt] = useState('');
  const [customFilterPrompt, setCustomFilterPrompt] = useState('');
  const [customOutfitPrompt, setCustomOutfitPrompt] = useState('');
  const [videoPrompt, setVideoPrompt] = useState('');
  const [generatedVideoUrl, setGeneratedVideoUrl] = useState<string | null>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [isDownloadMenuOpen, setIsDownloadMenuOpen] = useState(false);
  
  // View Transform State (Zoom & Pan)
  const [transform, setTransform] = useState({ scale: 1, x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const dragStart = useRef({ x: 0, y: 0 });

  // Generation Settings
  const [genSettings, setGenSettings] = useState({
    blur: 0, // 0: Sharp, 1: Soft, 2: Heavy
    detail: false // False: Standard, True: High
  });
  
  // Refs
  const fileInputRef = useRef<HTMLInputElement>(null);
  const maskInputRef = useRef<HTMLInputElement>(null);
  const pendingActionRef = useRef<'EDIT' | 'REMOVE'>('EDIT');
  const downloadMenuRef = useRef<HTMLDivElement>(null);

  // Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (mode !== AppMode.EDITOR || processing.isProcessing) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mode, historyIndex, history, processing.isProcessing]);

  // Click outside listener for download menu
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (downloadMenuRef.current && !downloadMenuRef.current.contains(event.target as Node)) {
        setIsDownloadMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Reset Zoom when image changes significantly (new upload)
  useEffect(() => {
    if (mode === AppMode.UPLOAD) {
        setTransform({ scale: 1, x: 0, y: 0 });
    }
  }, [mode]);

  // History Helpers
  const pushToHistory = (newImage: string) => {
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(newImage);
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
    setCurrentImage(newImage);
  };

  const handleUndo = () => {
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1;
      setHistoryIndex(newIndex);
      setCurrentImage(history[newIndex]);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      const newIndex = historyIndex + 1;
      setHistoryIndex(newIndex);
      setCurrentImage(history[newIndex]);
    }
  };

  const handleRevert = () => {
    if (originalImage) {
      pushToHistory(originalImage);
      setCurrentTool(ToolType.NONE);
      setTransform({ scale: 1, x: 0, y: 0 }); // Reset zoom on revert
    }
  };

  // Zoom & Pan Handlers
  const handleWheel = (e: React.WheelEvent) => {
    // Prevent default scroll behavior logic is handled by container overflow hidden
    const scaleFactor = e.deltaY > 0 ? 0.9 : 1.1;
    const newScale = Math.min(Math.max(0.1, transform.scale * scaleFactor), 8);
    
    setTransform(prev => ({
      ...prev,
      scale: newScale
    }));
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return; // Only left click
    // Allow panning
    setIsPanning(true);
    dragStart.current = { x: e.clientX - transform.x, y: e.clientY - transform.y };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isPanning) return;
    e.preventDefault();
    const newX = e.clientX - dragStart.current.x;
    const newY = e.clientY - dragStart.current.y;
    setTransform(prev => ({ ...prev, x: newX, y: newY }));
  };

  const handleMouseUp = () => {
    setIsPanning(false);
  };

  const resetView = () => {
    setTransform({ scale: 1, x: 0, y: 0 });
  };

  // Handlers
  const handleFileSelect = async (file?: File, autoRemove: boolean = false) => {
    if (file) {
      if (file.size > 15 * 1024 * 1024) {
        alert("File size too large. Please upload an image under 15MB.");
        return;
      }
      try {
        const base64 = await fileToBase64(file);
        setOriginalImage(base64);
        
        if (autoRemove) {
             setProcessing({ isProcessing: true, message: 'Optimizing & Removing background...' });
             setMode(AppMode.EDITOR);
             setCurrentImage(base64);
             setHistory([base64]);
             setHistoryIndex(0);
             setTransform({ scale: 1, x: 0, y: 0 });

             try {
                const optimizedImage = await resizeImage(base64);
                const resultBase64 = await removeBackground(optimizedImage);
                pushToHistory(resultBase64);
             } catch(e) {
                 console.error(e);
                 // @ts-ignore
                 alert(`Auto remove failed: ${e.message}`);
             } finally {
                 setProcessing({ isProcessing: false, message: '' });
             }
        } else {
            setCurrentImage(base64);
            setHistory([base64]);
            setHistoryIndex(0);
            setTransform({ scale: 1, x: 0, y: 0 });
            setMode(AppMode.EDITOR);
        }
      } catch (error) {
        console.error("Upload failed", error);
        alert("Failed to process image.");
      }
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    handleFileSelect(event.target.files?.[0], pendingActionRef.current === 'REMOVE');
    pendingActionRef.current = 'EDIT'; // Reset
  };

  const triggerUpload = (action: 'EDIT' | 'REMOVE') => {
      pendingActionRef.current = action;
      fileInputRef.current?.click();
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    handleFileSelect(e.dataTransfer.files?.[0], false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    handleFileSelect(e.dataTransfer.files?.[0], false);
  };

  const handleAiEdit = async (prompt: string, type: 'bg' | 'filter' | 'hair' | 'outfit' | 'correct') => {
    if (!currentImage) return;
    
    let message = 'Processing...';
    if (type === 'bg') message = 'Dreaming up new background...';
    if (type === 'filter') message = 'Applying AI Filter...';
    if (type === 'hair') message = 'Styling hair...';
    if (type === 'outfit') message = 'Changing outfit...';
    if (type === 'correct') message = 'Improving image quality...';
    
    setProcessing({ isProcessing: true, message });
    
    // Construct Prompt with modifiers
    let finalPrompt = prompt;
    if (type === 'bg') {
        if (genSettings.blur === 1) finalPrompt += ", with a soft, cinematic bokeh background blur";
        if (genSettings.blur === 2) finalPrompt += ", with a heavily blurred, creamy background to isolate subject";
        if (genSettings.detail) finalPrompt += ", highly detailed, 8k resolution, photorealistic, intricate textures";
    } else if (type === 'hair') {
        finalPrompt = `Edit the hair in this image: ${prompt}. Keep the face and other details exactly the same.`;
    } else if (type === 'outfit') {
        finalPrompt = `Change the person's outfit: ${prompt}. Keep the face, head, and background exactly the same. Photorealistic ID photo style.`;
    } else if (type === 'correct') {
        finalPrompt = `Retouch this image: ${prompt}. Maintain identity, high quality, professional ID photo standard.`;
    }

    try {
      const optimizedImage = await resizeImage(currentImage);
      
      let resultBase64: string;
      if (type === 'bg' || type === 'hair' || type === 'outfit' || type === 'correct') {
        resultBase64 = await editImageBackground(optimizedImage, finalPrompt);
      } else {
        resultBase64 = await applyAiFilter(optimizedImage, finalPrompt);
      }
      pushToHistory(resultBase64);
    } catch (error) {
      console.error(error);
      // @ts-ignore
      alert(`AI Processing Failed: ${error.message}`);
    } finally {
      setProcessing({ isProcessing: false, message: '' });
    }
  };

  const handleSolidBg = async (colorName: string, promptColor: string) => {
    if (!currentImage) return;
    setProcessing({ isProcessing: true, message: `Applying ${colorName} background...` });
    try {
        const optimizedImage = await resizeImage(currentImage);
        // Explicitly asking for a solid color background suitable for ID photos
        const finalPrompt = `Change the background to a solid ${promptColor} color. Professional ID photo style, clean edges, plain background.`;
        const resultBase64 = await editImageBackground(optimizedImage, finalPrompt);
        pushToHistory(resultBase64);
    } catch (error) {
        console.error(error);
        // @ts-ignore
        alert(`Failed to set background: ${error.message}`);
    } finally {
        setProcessing({ isProcessing: false, message: '' });
    }
  };

  const handleRemoveBg = async () => {
    if (!currentImage) return;
    setProcessing({ isProcessing: true, message: 'Removing background...' });
    try {
      const optimizedImage = await resizeImage(currentImage);
      const resultBase64 = await removeBackground(optimizedImage);
      pushToHistory(resultBase64);
    } catch (error) {
      console.error("Background Removal Error:", error);
      // @ts-ignore
      alert(`Background Removal Failed: ${error.message}`);
    } finally {
      setProcessing({ isProcessing: false, message: '' });
    }
  };

  const handleShapeCrop = async (shape: 'circle' | 'square' | 'heart' | 'star' | 'triangle' | 'hexagon' | 'octagon' | 'cloud' | 'message_bubble' | 'diamond') => {
    if (!currentImage) return;
    setProcessing({ isProcessing: true, message: 'Shaping image...' });
    try {
      const cropped = await cropImageShape(currentImage, shape);
      pushToHistory(cropped);
    } catch (err) {
      console.error(err);
    } finally {
      setProcessing({ isProcessing: false, message: '' });
    }
  };

  const handleCustomMaskUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
        fileToBase64(e.target.files[0]).then(maskBase64 => {
            handleCustomShapeCrop(maskBase64);
        });
    }
  };

  const handleCustomShapeCrop = async (maskBase64: string) => {
    if (!currentImage) return;
    setProcessing({ isProcessing: true, message: 'Applying custom shape...' });
    try {
      const cropped = await cropImageCustomMask(currentImage, maskBase64);
      pushToHistory(cropped);
    } catch (err) {
      console.error(err);
      alert("Failed to apply custom shape.");
    } finally {
      setProcessing({ isProcessing: false, message: '' });
    }
  };

  const handlePassportCrop = async (ratio: number) => {
    if (!currentImage) return;
    setProcessing({ isProcessing: true, message: 'Cropping to ID size...' });
    try {
      const cropped = await cropToAspectRatio(currentImage, ratio);
      pushToHistory(cropped);
    } catch (err) {
      console.error(err);
      alert("Failed to crop image.");
    } finally {
      setProcessing({ isProcessing: false, message: '' });
    }
  };

  const handleVideoGeneration = async () => {
    if (!currentImage) return;
    if (!videoPrompt.trim()) {
        alert("Please describe the video you want to generate.");
        return;
    }

    // Check for API Key selection (required for Veo)
    // @ts-ignore
    if (window.aistudio && window.aistudio.hasSelectedApiKey) {
        // @ts-ignore
        const hasKey = await window.aistudio.hasSelectedApiKey();
        if (!hasKey) {
            // @ts-ignore
            await window.aistudio.openSelectKey();
            // Race condition check implied by system prompt - just proceed
        }
    }

    setProcessing({ isProcessing: true, message: 'Generating Video (this may take a minute)...' });
    try {
        const optimizedImage = await resizeImage(currentImage);
        const videoUrl = await generateVideoFromImage(optimizedImage, videoPrompt);
        setGeneratedVideoUrl(videoUrl);
    } catch (e: any) {
        console.error("Video Gen Error:", e);
        // Robust check for 404 or "Requested entity was not found" error
        const errStr = typeof e === 'string' ? e : (e.message || JSON.stringify(e));
        
        if (errStr.includes("Requested entity was not found") || errStr.includes("404")) {
             alert("Access Error: Please select a paid API key with Veo access to use this feature.");
             // @ts-ignore
             if (window.aistudio && window.aistudio.openSelectKey) {
                 // @ts-ignore
                 await window.aistudio.openSelectKey();
             }
        } else {
             alert(`Video Generation Failed: ${e.message || "Unknown error occurred"}`);
        }
    } finally {
        setProcessing({ isProcessing: false, message: '' });
    }
  };

  const handleDownload = async (format: 'png' | 'jpeg' | 'pdf') => {
    if (!currentImage) return;
    setIsDownloadMenuOpen(false);
    
    const timestamp = Date.now();
    const filename = `bishnu_edit_${timestamp}`;

    try {
      if (format === 'png') {
        const link = document.createElement('a');
        link.href = currentImage;
        link.download = `${filename}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } else if (format === 'jpeg') {
        const img = new Image();
        img.src = currentImage;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = img.width;
          canvas.height = img.height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0);
            const jpegUrl = canvas.toDataURL('image/jpeg', 0.9);
            const link = document.createElement('a');
            link.href = jpegUrl;
            link.download = `${filename}.jpg`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
          }
        };
      } else if (format === 'pdf') {
        // @ts-ignore
        if (typeof window.jspdf === 'undefined') {
          alert("PDF Generator is loading, please try again in a moment.");
          return;
        }
        
        // @ts-ignore
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();
        
        const img = new Image();
        img.src = currentImage;
        img.onload = () => {
           const imgProps = doc.getImageProperties(currentImage);
           const pdfWidth = doc.internal.pageSize.getWidth();
           const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
           
           doc.addImage(currentImage, 'PNG', 0, 0, pdfWidth, pdfHeight);
           doc.save(`${filename}.pdf`);
        };
      }
    } catch (error) {
      console.error("Download failed:", error);
      alert("Failed to download image.");
    }
  };

  // -- Renders --

  const renderUploadScreen = () => (
    <div className="flex flex-col items-center justify-start pt-8 md:pt-16 min-h-screen p-6 relative overflow-y-auto overflow-x-hidden">
      {/* Glow Effects */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none z-0">
         <div className="absolute top-[-10%] left-[20%] w-[500px] h-[500px] bg-indigo-500/20 rounded-full blur-[100px] animate-pulse" />
         <div className="absolute bottom-[10%] right-[10%] w-[400px] h-[400px] bg-pink-500/20 rounded-full blur-[100px] animate-pulse" />
      </div>

      <div className="w-full max-w-5xl mx-auto flex flex-col items-center z-10 animate-fade-in-up">
        {/* Header - Designable Aesthetic */}
        <div className="text-center mb-10 relative group cursor-default">
            <img 
              src="https://upload.wikimedia.org/wikipedia/commons/9/9b/Flag_of_Nepal.svg" 
              alt="Nepal Flag" 
              className="h-32 md:h-40 inline-block mb-4 drop-shadow-[0_15px_35px_rgba(0,0,0,0.6)] animate-wave origin-left hover:scale-105 transition-transform duration-300"
            />
            
            <h1 className="text-6xl md:text-8xl font-black tracking-tighter mb-4 relative flex flex-col items-center">
              {/* Top Layer with Gradient and Stroke Effect */}
              <span className="relative z-10 text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-indigo-400 to-purple-400 drop-shadow-[0_4px_4px_rgba(0,0,0,0.5)]"
                    style={{ WebkitTextStroke: '1px rgba(255,255,255,0.1)' }}>
                Bishnu Edit
              </span>
              
              {/* Background Glow Layer */}
              <span className="absolute top-0 left-0 w-full text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 blur-lg opacity-40 select-none pointer-events-none" aria-hidden="true">
                Bishnu Edit
              </span>

              {/* Decorative Underline */}
              <div className="mt-2 h-1.5 w-24 bg-gradient-to-r from-transparent via-pink-500 to-transparent rounded-full shadow-[0_0_10px_rgba(236,72,153,0.5)]"></div>
            </h1>

            {/* Premium Subtitle */}
            <div className="flex items-center justify-center gap-4 opacity-80 mt-2">
               <div className="h-[1px] w-8 md:w-16 bg-gradient-to-r from-transparent to-zinc-600"></div>
               <p className="text-zinc-400 text-[10px] md:text-xs font-bold tracking-[0.4em] uppercase text-shadow-sm">
                 Next-Gen AI Creative Studio
               </p>
               <div className="h-[1px] w-8 md:w-16 bg-gradient-to-l from-transparent to-zinc-600"></div>
            </div>
        </div>

        {/* Upload Card - Compact & Designable */}
        <div 
          className={`
            relative group w-full max-w-[260px] rounded-2xl transition-all duration-300
            ${isDragging ? 'scale-105' : 'hover:scale-[1.02]'}
          `}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          {/* Rainbow Border Gradient */}
          <div className="absolute -inset-0.5 bg-gradient-to-r from-cyan-400 via-purple-500 to-pink-500 rounded-2xl opacity-60 group-hover:opacity-100 blur transition duration-700" />
          
          <div className="relative w-full bg-zinc-950/90 backdrop-blur-2xl rounded-[15px] flex flex-col items-center justify-center gap-3 p-4 py-6 border border-white/5">
            <div className="relative z-10 flex flex-col items-center gap-3 w-full">
              
              <div className={`w-12 h-12 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/30 transition-transform duration-500 ${isDragging ? 'scale-125 rotate-12' : 'group-hover:scale-110'}`}>
                {isDragging ? (
                  <Download className="w-6 h-6 text-white animate-bounce" />
                ) : (
                  <Upload className="w-6 h-6 text-white" />
                )}
              </div>
              
              <div className="text-center">
                <h3 className="text-sm font-bold text-white mb-0.5 tracking-wide">
                  {isDragging ? 'Drop Image' : 'Start Editing'}
                </h3>
                <p className="text-[10px] text-zinc-400 uppercase tracking-wider">
                  Drag & Drop or Browse
                </p>
              </div>
              
              <div className="flex flex-col gap-2.5 mt-2 w-full px-2">
                <Button 
                    size="sm"
                    onClick={() => triggerUpload('EDIT')}
                    className="w-full h-10 font-bold uppercase tracking-widest text-[10px] shadow-lg shadow-indigo-500/20 bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 hover:from-indigo-500 hover:to-pink-500 border-none group transition-all relative overflow-hidden"
                >
                    <span className="relative z-10">Edit Photo</span>
                    <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
                </Button>
                <Button 
                    size="sm"
                    onClick={() => triggerUpload('REMOVE')}
                    className="w-full h-10 font-bold uppercase tracking-widest text-[10px] border border-white/10 bg-white/5 hover:bg-white/10 text-pink-200 hover:text-white transition-all hover:border-pink-500/30 hover:shadow-[0_0_15px_rgba(236,72,153,0.2)]"
                >
                    <Scissors className="w-3 h-3 mr-1.5" />
                    Auto Cutout
                </Button>
              </div>

            </div>
          </div>
        </div>
        
        <input 
          type="file" 
          ref={fileInputRef} 
          className="hidden" 
          accept="image/*" 
          onChange={handleFileUpload}
        />

        {/* Features Footer - Colorful Icons */}
        <div className="grid grid-cols-3 gap-8 mt-10 w-full max-w-sm text-center">
          <div className="flex flex-col items-center gap-2 group cursor-default">
            <div className="p-2 rounded-full bg-cyan-500/10 group-hover:bg-cyan-500/20 transition-colors">
                <Scissors className="w-5 h-5 text-cyan-400" />
            </div>
            <span className="text-[10px] font-semibold text-zinc-400 group-hover:text-cyan-400 transition-colors">Smart Cutout</span>
          </div>
          <div className="flex flex-col items-center gap-2 group cursor-default">
            <div className="p-2 rounded-full bg-purple-500/10 group-hover:bg-purple-500/20 transition-colors">
                <Layers className="w-5 h-5 text-purple-400" />
            </div>
            <span className="text-[10px] font-semibold text-zinc-400 group-hover:text-purple-400 transition-colors">AI Background</span>
          </div>
          <div className="flex flex-col items-center gap-2 group cursor-default">
            <div className="p-2 rounded-full bg-pink-500/10 group-hover:bg-pink-500/20 transition-colors">
                <Wand2 className="w-5 h-5 text-pink-400" />
            </div>
            <span className="text-[10px] font-semibold text-zinc-400 group-hover:text-pink-400 transition-colors">AI Filter</span>
          </div>
        </div>
      </div>
    </div>
  );

  const renderEditorScreen = () => (
    <div className="flex h-screen bg-black/20 text-white overflow-hidden font-sans select-none">
      {/* Sidebar / Dock */}
      <aside className="w-20 lg:w-24 border-r border-white/5 bg-black/40 backdrop-blur-2xl flex flex-col items-center py-6 gap-3 z-20">
        <div className="mb-4">
          <button onClick={() => setMode(AppMode.UPLOAD)} className="p-3 rounded-2xl bg-white/5 hover:bg-white/10 transition-colors text-white border border-white/5">
            <MoveLeft size={20} />
          </button>
        </div>
        
        <DockButton 
          active={currentTool === ToolType.AI_REMOVE_BG} 
          icon={<Eraser />} 
          label="Remove BG" 
          color="from-red-500 to-orange-500"
          onClick={() => {
            setCurrentTool(ToolType.AI_REMOVE_BG);
            handleRemoveBg();
          }} 
        />
        <DockButton 
          active={currentTool === ToolType.AI_GENERATE_BG} 
          icon={<ImageIcon />} 
          label="AI BG" 
          color="from-blue-500 to-cyan-500"
          onClick={() => setCurrentTool(ToolType.AI_GENERATE_BG)} 
        />
        <DockButton 
          active={currentTool === ToolType.AI_FILTER} 
          icon={<Sparkles />} 
          label="AI Filter" 
          color="from-purple-500 to-pink-500"
          onClick={() => setCurrentTool(ToolType.AI_FILTER)} 
        />
        <DockButton 
          active={currentTool === ToolType.AI_HAIRSTYLE} 
          icon={<User />} 
          label="Hair Style" 
          color="from-fuchsia-500 to-rose-500"
          onClick={() => setCurrentTool(ToolType.AI_HAIRSTYLE)} 
        />
        <DockButton 
          active={currentTool === ToolType.SHAPE_CROP} 
          icon={<Shapes />} 
          label="Shape" 
          color="from-green-500 to-emerald-500"
          onClick={() => setCurrentTool(ToolType.SHAPE_CROP)} 
        />
        <DockButton 
          active={currentTool === ToolType.PASSPORT_PHOTO} 
          icon={<RectangleVertical />} 
          label="Passport" 
          color="from-yellow-500 to-amber-500"
          onClick={() => setCurrentTool(ToolType.PASSPORT_PHOTO)} 
        />
        <DockButton 
          active={currentTool === ToolType.ID_PHOTO} 
          icon={<CreditCard />} 
          label="ID Photo" 
          color="from-teal-500 to-cyan-500"
          onClick={() => setCurrentTool(ToolType.ID_PHOTO)} 
        />
        <DockButton 
          active={currentTool === ToolType.AI_VIDEO_GEN} 
          icon={<Video />} 
          label="Img to Video" 
          color="from-red-600 to-pink-600"
          onClick={() => setCurrentTool(ToolType.AI_VIDEO_GEN)} 
        />

        <div className="mt-auto flex flex-col gap-2">
           <button 
            onClick={handleUndo} 
            disabled={historyIndex <= 0}
            className="p-3 text-zinc-500 hover:text-white disabled:opacity-30 transition-colors"
           >
             <Undo2 size={20} />
           </button>
           <button 
            onClick={handleRedo}
            disabled={historyIndex >= history.length - 1} 
            className="p-3 text-zinc-500 hover:text-white disabled:opacity-30 transition-colors"
           >
             <Redo2 size={20} />
           </button>
           <button 
            onClick={handleRevert} 
            className="p-3 text-red-500/70 hover:text-red-400 transition-colors"
            title="Revert to Original"
           >
             <RotateCcw size={20} />
           </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 relative flex flex-col">
        {/* Top Bar - High Z-Index to stay above panels */}
        <header className="h-16 border-b border-white/5 flex items-center justify-between px-6 bg-black/20 backdrop-blur-md z-40">
          <div className="flex items-center gap-2 text-sm font-medium">
             <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-400 font-bold tracking-tight">Bishnu Edit</span>
             <span className="text-zinc-600">/</span>
             <span className="text-zinc-300">Editor</span>
          </div>
          <div className="flex items-center gap-3">
             <Button variant="ghost" size="sm" onClick={() => setMode(AppMode.UPLOAD)}>
               <X size={16} className="mr-2"/> Close
             </Button>
             
             {/* Download Dropdown */}
             <div className="relative z-50" ref={downloadMenuRef}>
               <Button 
                 onClick={() => setIsDownloadMenuOpen(!isDownloadMenuOpen)}
                 className="flex items-center bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 shadow-lg shadow-purple-500/20 border-none"
               >
                 <Download size={16} className="mr-2"/> 
                 Dload
                 <ChevronDown size={14} className={`ml-2 transition-transform duration-200 ${isDownloadMenuOpen ? 'rotate-180' : ''}`} />
               </Button>
               
               {isDownloadMenuOpen && (
                 <div className="absolute right-0 mt-2 w-56 bg-[#0f0f11] border border-white/10 rounded-xl shadow-2xl shadow-black/50 overflow-hidden z-[60] animate-in slide-in-from-top-2 fade-in duration-200 ring-1 ring-white/5">
                    <div className="py-1">
                      <button 
                        onClick={() => handleDownload('png')} 
                        className="w-full flex items-center px-4 py-3 hover:bg-white/5 text-sm text-white transition-colors gap-3 group"
                      >
                         <div className="p-1.5 rounded-md bg-indigo-500/10 text-indigo-400 group-hover:bg-indigo-500/20">
                            <FileImage size={16} />
                         </div>
                         <div className="flex flex-col items-start">
                            <span className="font-medium">Download PNG</span>
                            <span className="text-[10px] text-zinc-500">Best for transparency</span>
                         </div>
                      </button>
                      <button 
                        onClick={() => handleDownload('jpeg')} 
                        className="w-full flex items-center px-4 py-3 hover:bg-white/5 text-sm text-white transition-colors gap-3 group"
                      >
                         <div className="p-1.5 rounded-md bg-blue-500/10 text-blue-400 group-hover:bg-blue-500/20">
                            <FileImage size={16} />
                         </div>
                         <div className="flex flex-col items-start">
                            <span className="font-medium">Download JPEG</span>
                            <span className="text-[10px] text-zinc-500">Small file size</span>
                         </div>
                      </button>
                      <button 
                        onClick={() => handleDownload('pdf')} 
                        className="w-full flex items-center px-4 py-3 hover:bg-white/5 text-sm text-white transition-colors gap-3 border-t border-white/5 group"
                      >
                         <div className="p-1.5 rounded-md bg-red-500/10 text-red-400 group-hover:bg-red-500/20">
                            <File size={16} />
                         </div>
                         <div className="flex flex-col items-start">
                            <span className="font-medium">Download PDF</span>
                            <span className="text-[10px] text-zinc-500">Document format</span>
                         </div>
                      </button>
                    </div>
                 </div>
               )}
             </div>
          </div>
        </header>

        {/* Canvas Area */}
        <div 
          className={`flex-1 relative bg-black/10 flex items-center justify-center p-0 overflow-hidden ${isPanning ? 'cursor-grabbing' : 'cursor-grab'}`}
          onWheel={handleWheel}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        >
          {/* Subtle noise texture overlay */}
          <div className="absolute inset-0 opacity-[0.03] pointer-events-none bg-[url('https://grainy-gradients.vercel.app/noise.svg')] bg-repeat" />
          
          {currentImage && (
            <div 
                className="relative shadow-2xl rounded-sm ring-1 ring-white/10 z-10 transition-transform duration-75 ease-linear will-change-transform"
                style={{
                    transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})`
                }}
            >
               <img 
                 src={currentImage} 
                 alt="Editing" 
                 draggable={false}
                 className="max-h-[85vh] max-w-[85vw] object-contain bg-[url('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAMUlEQVQ4T2NkYGAQYcAP3uCTZhw1gGGYhAGBZIA/nYDCgBDAm9BGDWAAjyQc6GkKDgMABH8BAz3aaVoAAAAASUVORK5CYII=')] bg-repeat" 
               />
               
               {processing.isProcessing && (
                 <div className="absolute inset-0 bg-black/60 backdrop-blur-md flex flex-col items-center justify-center z-50 text-white animate-in fade-in duration-300">
                    <div className="relative">
                        <div className="absolute inset-0 bg-indigo-500 blur-xl opacity-20 animate-pulse" />
                        <Loader2 className="w-12 h-12 animate-spin mb-4 text-indigo-400 relative z-10" />
                    </div>
                    <p className="font-medium animate-pulse text-indigo-100 tracking-wide">{processing.message}</p>
                 </div>
               )}
            </div>
          )}

          {/* View Controls Toolbar */}
          <div className="absolute bottom-6 left-6 z-30 flex items-center gap-2 bg-black/80 backdrop-blur-xl border border-white/10 p-1.5 rounded-lg shadow-xl">
             <button 
                onClick={() => setTransform(prev => ({ ...prev, scale: Math.max(0.1, prev.scale - 0.1) }))}
                className="p-2 rounded-md hover:bg-white/10 text-zinc-400 hover:text-white transition-colors"
                title="Zoom Out"
             >
                <ZoomOut size={16} />
             </button>
             <span className="text-[10px] w-12 text-center font-mono text-zinc-500">{Math.round(transform.scale * 100)}%</span>
             <button 
                onClick={() => setTransform(prev => ({ ...prev, scale: Math.min(8, prev.scale + 0.1) }))}
                className="p-2 rounded-md hover:bg-white/10 text-zinc-400 hover:text-white transition-colors"
                title="Zoom In"
             >
                <ZoomIn size={16} />
             </button>
             <div className="w-px h-4 bg-white/10 mx-1"></div>
             <button 
                onClick={resetView}
                className="p-2 rounded-md hover:bg-white/10 text-zinc-400 hover:text-white transition-colors"
                title="Fit to Screen"
             >
                <Maximize2 size={16} />
             </button>
          </div>
        </div>

        {/* Video Player Overlay */}
        {generatedVideoUrl && (
            <div className="absolute inset-0 z-50 bg-black/90 flex flex-col items-center justify-center p-8 backdrop-blur-xl animate-in fade-in duration-300">
                <div className="relative w-full max-w-4xl bg-black rounded-2xl overflow-hidden shadow-2xl border border-white/10">
                    <video src={generatedVideoUrl} controls autoPlay loop className="w-full h-auto max-h-[70vh]" />
                    <button 
                        onClick={() => setGeneratedVideoUrl(null)}
                        className="absolute top-4 right-4 p-2 bg-black/50 hover:bg-white/20 rounded-full text-white transition-colors backdrop-blur-md"
                    >
                        <X size={24} />
                    </button>
                </div>
                <div className="flex gap-4 mt-6">
                    <Button onClick={() => setGeneratedVideoUrl(null)} variant="secondary">
                        Close Preview
                    </Button>
                    <a href={generatedVideoUrl} download="bishnu_video.mp4">
                        <Button variant="primary">
                            <Download size={16} className="mr-2" /> Download MP4
                        </Button>
                    </a>
                </div>
            </div>
        )}
        
        {/* Tool Settings Panel */}
        {currentTool !== ToolType.NONE && currentTool !== ToolType.AI_REMOVE_BG && (
          <div className="absolute right-6 top-24 w-80 bg-black/80 backdrop-blur-2xl border border-white/10 rounded-2xl shadow-2xl p-5 animate-in slide-in-from-right-10 z-20">
             <div className="flex items-center justify-between mb-5 pb-4 border-b border-white/5">
                <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-indigo-400" />
                    <h3 className="font-semibold text-white tracking-wide text-sm uppercase">
                    {currentTool === ToolType.AI_GENERATE_BG && 'AI Background'}
                    {currentTool === ToolType.AI_FILTER && 'AI Filters'}
                    {currentTool === ToolType.AI_HAIRSTYLE && 'Hair Style'}
                    {currentTool === ToolType.SHAPE_CROP && 'Shape Crop'}
                    {currentTool === ToolType.PASSPORT_PHOTO && 'Passport'}
                    {currentTool === ToolType.ID_PHOTO && 'ID Photo'}
                    {currentTool === ToolType.AI_VIDEO_GEN && 'Image to Video'}
                    </h3>
                </div>
                <button onClick={() => setCurrentTool(ToolType.NONE)} className="text-zinc-500 hover:text-white transition-colors">
                  <X size={16} />
                </button>
             </div>

             <div className="space-y-4 max-h-[calc(100vh-200px)] overflow-y-auto custom-scrollbar pr-1">
                {/* Scene Generator Options */}
                {currentTool === ToolType.AI_GENERATE_BG && (
                  <div className="space-y-4">
                    
                    {/* Settings Controls */}
                    <div className="bg-white/5 p-3 rounded-xl border border-white/5 space-y-3">
                        <div className="flex items-center justify-between">
                            <label className="text-xs text-zinc-400 font-bold uppercase tracking-wider flex items-center gap-2">
                                <Aperture size={12} /> Blur Intensity
                            </label>
                            <div className="flex bg-black/40 rounded-lg p-1">
                                {[0, 1, 2].map((level) => (
                                    <button
                                        key={level}
                                        onClick={() => setGenSettings(prev => ({...prev, blur: level}))}
                                        className={`px-3 py-1 text-[10px] rounded-md transition-all ${genSettings.blur === level ? 'bg-indigo-500 text-white shadow-lg' : 'text-zinc-500 hover:text-zinc-300'}`}
                                    >
                                        {level === 0 ? 'None' : level === 1 ? 'Soft' : 'Heavy'}
                                    </button>
                                ))}
                            </div>
                        </div>
                        <div className="flex items-center justify-between">
                             <label className="text-xs text-zinc-400 font-bold uppercase tracking-wider flex items-center gap-2">
                                <Zap size={12} /> High Detail
                            </label>
                             <button
                                onClick={() => setGenSettings(prev => ({...prev, detail: !prev.detail}))}
                                className={`w-10 h-5 rounded-full relative transition-colors ${genSettings.detail ? 'bg-indigo-500' : 'bg-zinc-700'}`}
                            >
                                <div className={`absolute top-1 left-1 w-3 h-3 bg-white rounded-full transition-transform ${genSettings.detail ? 'translate-x-5' : ''}`} />
                            </button>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      {PRESET_BACKGROUNDS.map((bg) => (
                        <button
                          key={bg.id}
                          onClick={() => handleAiEdit(bg.prompt, 'bg')}
                          className="group relative h-24 rounded-xl overflow-hidden text-left border border-white/5 hover:border-indigo-500/50 transition-all shadow-md"
                        >
                          <div className={`absolute inset-0 bg-gradient-to-br ${bg.color} opacity-60 group-hover:opacity-80 transition-opacity`} />
                          <div className="absolute inset-0 p-3 flex flex-col justify-end">
                             <span className="text-2xl mb-1 transform group-hover:scale-110 transition-transform duration-300 origin-bottom-left">{bg.icon}</span>
                             <span className="text-xs font-bold text-white shadow-black drop-shadow-md">{bg.label}</span>
                          </div>
                        </button>
                      ))}
                    </div>
                    
                    <div className="pt-4 border-t border-white/5">
                      <label className="text-xs text-zinc-400 mb-2 block uppercase tracking-wider font-semibold">Custom Prompt</label>
                      <textarea 
                        className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-sm text-white focus:ring-2 focus:ring-indigo-500 focus:bg-white/10 outline-none resize-none transition-all placeholder:text-zinc-600"
                        rows={3}
                        placeholder="Describe your imagination..."
                        value={customPrompt}
                        onChange={(e) => setCustomPrompt(e.target.value)}
                      />
                      <Button 
                        className="w-full mt-3 bg-gradient-to-r from-indigo-600 to-purple-600 border-none" 
                        disabled={!customPrompt.trim()}
                        onClick={() => handleAiEdit(customPrompt, 'bg')}
                      >
                        Generate <Wand2 className="w-4 h-4 ml-2" />
                      </Button>
                    </div>
                  </div>
                )}

                {/* Filter Options (Formerly Avatar) */}
                {currentTool === ToolType.AI_FILTER && (
                  <div className="space-y-3">
                    {FILTER_STYLES.map((style) => (
                      <button
                        key={style.id}
                        onClick={() => handleAiEdit(style.prompt, 'filter')}
                        className="w-full flex items-center p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/5 transition-all group hover:border-indigo-500/30"
                      >
                        <div className={`w-10 h-10 rounded-lg ${style.color} shadow-lg flex items-center justify-center mr-3 text-white font-bold text-xs ring-2 ring-white/10`}>
                          AI
                        </div>
                        <div className="flex-1 text-left">
                           <div className="text-sm font-medium text-white group-hover:text-indigo-200 transition-colors">{style.label}</div>
                           <div className="text-[10px] text-zinc-500 group-hover:text-zinc-400">Apply filter</div>
                        </div>
                        <Wand2 className="w-4 h-4 text-zinc-600 group-hover:text-indigo-400 transition-colors" />
                      </button>
                    ))}

                    {/* Unlimited Filter Option */}
                    <div className="pt-4 border-t border-white/5 mt-4">
                      <label className="text-xs text-zinc-400 mb-2 block uppercase tracking-wider font-semibold">Unlimited Custom Filter</label>
                      <textarea 
                        className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-sm text-white focus:ring-2 focus:ring-indigo-500 focus:bg-white/10 outline-none resize-none transition-all placeholder:text-zinc-600"
                        rows={3}
                        placeholder="Describe a style (e.g. 1950s vintage photo, Matrix code rain...)"
                        value={customFilterPrompt}
                        onChange={(e) => setCustomFilterPrompt(e.target.value)}
                      />
                      <Button 
                        className="w-full mt-3 bg-gradient-to-r from-purple-600 to-pink-600 border-none" 
                        disabled={!customFilterPrompt.trim()}
                        onClick={() => handleAiEdit(customFilterPrompt, 'filter')}
                      >
                        Apply Filter <Wand2 className="w-4 h-4 ml-2" />
                      </Button>
                    </div>
                  </div>
                )}

                {/* Hair Style Options */}
                {currentTool === ToolType.AI_HAIRSTYLE && (
                  <div className="space-y-3">
                    <p className="text-xs text-zinc-400 bg-indigo-500/10 p-3 rounded-lg border border-indigo-500/20 mb-2">
                        Select a hairstyle to apply. AI will preserve facial features.
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                        {HAIR_STYLES.map((style) => (
                        <button
                            key={style.id}
                            onClick={() => handleAiEdit(style.prompt, 'hair')}
                            className={`group relative h-20 rounded-xl overflow-hidden text-left border border-white/5 hover:border-white/30 transition-all ${style.color}`}
                        >
                            <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-colors" />
                            <div className="absolute inset-0 p-3 flex flex-col justify-end">
                                <span className="text-xs font-bold text-white shadow-black drop-shadow-md z-10">{style.label}</span>
                            </div>
                        </button>
                        ))}
                    </div>

                    {/* Unlimited Hair Style Option */}
                    <div className="pt-4 border-t border-white/5 mt-4">
                      <label className="text-xs text-zinc-400 mb-2 block uppercase tracking-wider font-semibold">Unlimited Hair Style</label>
                      <textarea 
                        className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-sm text-white focus:ring-2 focus:ring-indigo-500 focus:bg-white/10 outline-none resize-none transition-all placeholder:text-zinc-600"
                        rows={3}
                        placeholder="Describe any hair style (e.g. rainbow mohawk, viking braids...)"
                        value={customHairPrompt}
                        onChange={(e) => setCustomHairPrompt(e.target.value)}
                      />
                      <Button 
                        className="w-full mt-3 bg-gradient-to-r from-fuchsia-600 to-rose-600 border-none" 
                        disabled={!customHairPrompt.trim()}
                        onClick={() => handleAiEdit(customHairPrompt, 'hair')}
                      >
                        Generate Hair <Sparkles className="w-4 h-4 ml-2" />
                      </Button>
                    </div>
                  </div>
                )}

                {/* Shape Crop Options */}
                {currentTool === ToolType.SHAPE_CROP && (
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { id: 'circle', icon: <div className="w-8 h-8 rounded-full bg-zinc-600 group-hover:bg-emerald-500 transition-colors" />, label: 'Circle' },
                      { id: 'square', icon: <div className="w-8 h-8 rounded-md bg-zinc-600 group-hover:bg-emerald-500 transition-colors" />, label: 'Square' },
                      { id: 'heart', icon: <div className="w-8 h-8 bg-zinc-600 group-hover:bg-emerald-500 transition-colors" style={{ clipPath: 'path("M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z")'}} />, label: 'Heart' },
                      { id: 'star', icon: <Star className="w-6 h-6" />, label: 'Star' },
                      { id: 'triangle', icon: <Triangle className="w-6 h-6" />, label: 'Triangle' },
                      { id: 'hexagon', icon: <Hexagon className="w-6 h-6" />, label: 'Hexagon' },
                      { id: 'octagon', icon: <Octagon className="w-6 h-6" />, label: 'Octagon' },
                      { id: 'cloud', icon: <Cloud className="w-6 h-6" />, label: 'Cloud' },
                      { id: 'message_bubble', icon: <MessageSquare className="w-6 h-6" />, label: 'Bubble' },
                      { id: 'diamond', icon: <Diamond className="w-6 h-6" />, label: 'Diamond' }
                    ].map((shape) => (
                      <button 
                        key={shape.id}
                        onClick={() => handleShapeCrop(shape.id as any)}
                        className="flex flex-col items-center justify-center p-4 rounded-xl bg-white/5 hover:bg-emerald-500/10 border border-white/5 hover:border-emerald-500/50 transition-all gap-3 group"
                      >
                         <div className="text-zinc-400 group-hover:text-white transition-colors">{shape.icon}</div>
                         <span className="text-[10px] uppercase font-bold text-zinc-500 group-hover:text-emerald-400">{shape.label}</span>
                      </button>
                    ))}
                    
                    {/* Custom Upload Button */}
                    <button 
                        onClick={() => maskInputRef.current?.click()}
                        className="flex flex-col items-center justify-center p-4 rounded-xl bg-gradient-to-br from-emerald-600/20 to-teal-600/20 hover:from-emerald-600/40 hover:to-teal-600/40 border border-emerald-500/30 hover:border-emerald-500/70 transition-all gap-3 group relative overflow-hidden"
                    >
                         <input 
                            type="file" 
                            ref={maskInputRef} 
                            className="hidden" 
                            accept="image/png, image/svg+xml" 
                            onChange={handleCustomMaskUpload}
                         />
                         <div className="text-emerald-400 group-hover:text-white transition-colors">
                            <Plus className="w-6 h-6" />
                         </div>
                         <span className="text-[10px] uppercase font-bold text-emerald-400 group-hover:text-white">Custom</span>
                    </button>
                  </div>
                )}

                {/* Passport Photo Options */}
                {currentTool === ToolType.PASSPORT_PHOTO && (
                    <div className="space-y-4">
                      <p className="text-xs text-zinc-400 bg-indigo-500/10 p-3 rounded-lg border border-indigo-500/20">
                        Select a country standard to automatically crop.
                        <br/><span className="text-indigo-400 font-semibold">Tip: Remove background first!</span>
                      </p>
                      <div className="space-y-2">
                        {PASSPORT_STANDARDS.map((std) => (
                          <button
                            key={std.id}
                            onClick={() => handlePassportCrop(std.ratio)}
                            className="w-full flex items-center justify-between p-3 rounded-xl bg-white/5 hover:bg-amber-500/10 border border-white/5 hover:border-amber-500/40 transition-all group"
                          >
                             <div className="flex flex-col items-start">
                                <span className="font-medium text-sm text-white group-hover:text-amber-200">{std.label}</span>
                                <span className="text-[10px] text-zinc-500">{std.description}</span>
                             </div>
                             <div className="w-8 h-10 border-2 border-dashed border-zinc-600 rounded-sm group-hover:border-amber-500 transition-colors" style={{ aspectRatio: std.ratio }} />
                          </button>
                        ))}
                      </div>
                    </div>
                )}

                {/* ID Photo Options */}
                {currentTool === ToolType.ID_PHOTO && (
                    <div className="space-y-4">
                      {/* Tab Navigation */}
                      <div className="flex bg-white/5 p-1 rounded-lg">
                         <button 
                            onClick={() => setIdPhotoTab('resize')} 
                            className={`flex-1 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-md transition-all ${idPhotoTab === 'resize' ? 'bg-teal-500 text-white shadow-sm' : 'text-zinc-500 hover:text-white'}`}
                         >
                            Resize
                         </button>
                         <button 
                            onClick={() => setIdPhotoTab('bg')} 
                            className={`flex-1 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-md transition-all ${idPhotoTab === 'bg' ? 'bg-teal-500 text-white shadow-sm' : 'text-zinc-500 hover:text-white'}`}
                         >
                            Bg
                         </button>
                         <button 
                            onClick={() => setIdPhotoTab('outfit')} 
                            className={`flex-1 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-md transition-all ${idPhotoTab === 'outfit' ? 'bg-teal-500 text-white shadow-sm' : 'text-zinc-500 hover:text-white'}`}
                         >
                            Outfit
                         </button>
                         <button 
                            onClick={() => setIdPhotoTab('correct')} 
                            className={`flex-1 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-md transition-all ${idPhotoTab === 'correct' ? 'bg-teal-500 text-white shadow-sm' : 'text-zinc-500 hover:text-white'}`}
                         >
                            Correct
                         </button>
                      </div>

                      {/* Resize Tab */}
                      {idPhotoTab === 'resize' && (
                        <div className="space-y-2 animate-in fade-in slide-in-from-right-2 duration-300">
                            <label className="text-xs text-zinc-400 mb-1 block uppercase tracking-wider font-semibold">Standard Sizes</label>
                            {ID_PHOTO_SIZES.map((std) => (
                            <button
                                key={std.id}
                                onClick={() => handlePassportCrop(std.ratio)}
                                className="w-full flex items-center justify-between p-3 rounded-xl bg-white/5 hover:bg-teal-500/10 border border-white/5 hover:border-teal-500/40 transition-all group"
                            >
                                <div className="flex flex-col items-start">
                                    <span className="font-medium text-sm text-white group-hover:text-teal-200">{std.label}</span>
                                    <span className="text-[10px] text-zinc-500">{std.description}</span>
                                </div>
                                <div className="w-8 h-10 border-2 border-dashed border-zinc-600 rounded-sm group-hover:border-teal-500 transition-colors" style={{ aspectRatio: std.ratio }} />
                            </button>
                            ))}
                        </div>
                      )}

                      {/* Background Tab */}
                      {idPhotoTab === 'bg' && (
                          <div className="space-y-4 animate-in fade-in slide-in-from-right-2 duration-300">
                             <div className="grid grid-cols-4 gap-3">
                                {ID_PHOTO_COLORS.map((color) => (
                                    <button
                                        key={color.id}
                                        onClick={() => handleSolidBg(color.label, color.prompt)}
                                        className="group relative w-full aspect-square rounded-full border-2 border-white/10 hover:border-white/50 hover:scale-105 transition-all shadow-sm"
                                        style={{ backgroundColor: color.hex }}
                                        title={color.label}
                                    />
                                ))}
                            </div>
                            <p className="text-xs text-zinc-500 text-center">Select a color to automatically replace background.</p>
                          </div>
                      )}

                      {/* Outfit Tab */}
                      {idPhotoTab === 'outfit' && (
                          <div className="space-y-3 animate-in fade-in slide-in-from-right-2 duration-300">
                             {OUTFIT_STYLES.map((style) => (
                                <button
                                    key={style.id}
                                    onClick={() => handleAiEdit(style.prompt, 'outfit')}
                                    className="w-full flex items-center p-3 rounded-xl bg-white/5 hover:bg-teal-500/10 border border-white/5 hover:border-teal-500/40 transition-all group gap-3"
                                >
                                    <div className="p-2 rounded-lg bg-teal-500/10 text-teal-400 group-hover:bg-teal-500/20">
                                        <Shirt size={18} />
                                    </div>
                                    <div className="text-left">
                                        <div className="text-sm font-medium text-white group-hover:text-teal-200">{style.label}</div>
                                    </div>
                                </button>
                             ))}

                             {/* Unlimited Outfit Option */}
                            <div className="pt-4 border-t border-white/5 mt-4">
                              <label className="text-xs text-zinc-400 mb-2 block uppercase tracking-wider font-semibold">Unlimited Outfit</label>
                              <textarea 
                                className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-sm text-white focus:ring-2 focus:ring-teal-500 focus:bg-white/10 outline-none resize-none transition-all placeholder:text-zinc-600"
                                rows={3}
                                placeholder="Describe any outfit (e.g. red superhero cape, vintage 1920s dress...)"
                                value={customOutfitPrompt}
                                onChange={(e) => setCustomOutfitPrompt(e.target.value)}
                              />
                              <Button 
                                className="w-full mt-3 bg-gradient-to-r from-teal-600 to-cyan-600 border-none" 
                                disabled={!customOutfitPrompt.trim()}
                                onClick={() => handleAiEdit(customOutfitPrompt, 'outfit')}
                              >
                                Generate Outfit <Shirt className="w-4 h-4 ml-2" />
                              </Button>
                            </div>
                          </div>
                      )}

                      {/* Correction Tab */}
                      {idPhotoTab === 'correct' && (
                          <div className="space-y-3 animate-in fade-in slide-in-from-right-2 duration-300">
                             {CORRECTION_OPTIONS.map((opt) => (
                                <button
                                    key={opt.id}
                                    onClick={() => handleAiEdit(opt.prompt, 'correct')}
                                    className="w-full flex items-center p-3 rounded-xl bg-white/5 hover:bg-teal-500/10 border border-white/5 hover:border-teal-500/40 transition-all group gap-3"
                                >
                                    <div className="p-2 rounded-lg bg-teal-500/10 text-teal-400 group-hover:bg-teal-500/20">
                                        <ScanFace size={18} />
                                    </div>
                                    <div className="text-left">
                                        <div className="text-sm font-medium text-white group-hover:text-teal-200">{opt.label}</div>
                                    </div>
                                </button>
                             ))}
                          </div>
                      )}
                    </div>
                )}

                {/* Video Generation Options */}
                {currentTool === ToolType.AI_VIDEO_GEN && (
                    <div className="space-y-4">
                        <p className="text-xs text-zinc-400 bg-red-500/10 p-3 rounded-lg border border-red-500/20">
                            Create a high-quality video from this image using AI.
                            <br/><span className="text-red-400 font-semibold">Note: Requires your own Paid API Key.</span>
                        </p>
                        
                        <div className="pt-2">
                            <label className="text-xs text-zinc-400 mb-2 block uppercase tracking-wider font-semibold">Video Prompt</label>
                            <textarea 
                            className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-sm text-white focus:ring-2 focus:ring-red-500 focus:bg-white/10 outline-none resize-none transition-all placeholder:text-zinc-600"
                            rows={4}
                            placeholder="Describe the motion or scene (e.g. The water is flowing, the person smiles...)"
                            value={videoPrompt}
                            onChange={(e) => setVideoPrompt(e.target.value)}
                            />
                            <Button 
                            className="w-full mt-3 bg-gradient-to-r from-red-600 to-pink-600 border-none shadow-lg shadow-red-500/20" 
                            disabled={!videoPrompt.trim()}
                            onClick={handleVideoGeneration}
                            >
                                Generate Video <Video className="w-4 h-4 ml-2" />
                            </Button>
                        </div>
                    </div>
                )}
             </div>
          </div>
        )}
      </main>
    </div>
  );

  return mode === AppMode.UPLOAD ? renderUploadScreen() : renderEditorScreen();
};

const DockButton: React.FC<{ icon: React.ReactNode; label: string; active?: boolean; onClick: () => void; color?: string }> = ({ icon, label, active, onClick, color }) => (
  <button 
    onClick={onClick}
    className={`
      relative group flex flex-col items-center justify-center w-14 h-14 md:w-16 md:h-16 rounded-2xl transition-all duration-300
      ${active ? `bg-gradient-to-br ${color || 'from-indigo-500 to-purple-500'} text-white shadow-lg shadow-indigo-500/40 translate-x-1` : 'hover:bg-white/10 text-zinc-400 hover:text-white'}
    `}
  >
    <div className={`mb-1 transition-transform duration-300 ${active ? 'scale-110' : 'group-hover:scale-110'}`}>
      {React.cloneElement(icon as React.ReactElement<any>, { size: 22, strokeWidth: active ? 2.5 : 1.5 })}
    </div>
    <span className={`text-[9px] font-bold tracking-wider uppercase ${active ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 transition-opacity absolute bottom-1.5'}`}>
      {label}
    </span>
    {active && (
        <div className="absolute left-[-12px] w-1 h-8 rounded-r-full bg-white/50 blur-[2px]" />
    )}
  </button>
);
