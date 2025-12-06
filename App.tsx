import React, { useState, useRef, useEffect } from 'react';
import { 
  Menu, 
  Download, 
  Play, 
  Paperclip, 
  Image as ImageIcon, 
  Send, 
  X,
  Layout
} from 'lucide-react';
import Sidebar from './components/Sidebar';
import Slide from './components/Slide';
import ThemeSelector from './components/ThemeSelector';
import PresentationViewer from './components/PresentationViewer';
import LoadingSpinner from './components/LoadingSpinner';
import { generatePresentationContent, generateSlideImage } from './services/geminiService';
import { extractTextFromFile } from './utils/fileParser';
import { exportToPptx } from './utils/exporter';
import { Presentation, Slide as SlideType, Theme, HistoryItem, Source, ImageResolution, LayoutType } from './types';

// Define Themes
const THEMES: Theme[] = [
  {
    id: 'modern-dark',
    name: 'Modern Dark',
    colors: {
      background: '#1F2937', // gray-800
      text: '#F3F4F6', // gray-100
      accent: '#818CF8', // indigo-400
      secondary: '#9CA3AF' // gray-400
    },
    font: 'Inter, sans-serif'
  },
  {
    id: 'clean-light',
    name: 'Clean Light',
    colors: {
      background: '#FFFFFF',
      text: '#111827', // gray-900
      accent: '#4F46E5', // indigo-600
      secondary: '#4B5563' // gray-600
    },
    font: 'Inter, sans-serif'
  },
  {
    id: 'elegant-serif',
    name: 'Elegant Serif',
    colors: {
      background: '#F9FAFB', // gray-50
      text: '#1F2937',
      accent: '#B45309', // amber-700
      secondary: '#4B5563'
    },
    font: 'Georgia, serif'
  },
  {
    id: 'nature',
    name: 'Nature',
    colors: {
      background: '#ECFDF5', // emerald-50
      text: '#064E3B', // emerald-900
      accent: '#059669', // emerald-600
      secondary: '#047857'
    },
    font: 'Inter, sans-serif'
  }
];

// Extend Window interface for aistudio
declare global {
  interface Window {
    aistudio: {
      hasSelectedApiKey: () => Promise<boolean>;
      openSelectKey: () => Promise<void>;
    };
  }
}

const App: React.FC = () => {
  // State
  const [prompt, setPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [presentation, setPresentation] = useState<Presentation>([]);
  const [currentTheme, setCurrentTheme] = useState<Theme>(THEMES[1]); // Default to Clean Light
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [documentText, setDocumentText] = useState<string>('');
  const [attachedFileName, setAttachedFileName] = useState<string>('');
  const [imageResolution, setImageResolution] = useState<ImageResolution>('1K');
  const [sources, setSources] = useState<Source[]>([]);
  const [isPresenting, setIsPresenting] = useState(false);
  const [currentHistoryId, setCurrentHistoryId] = useState<string | undefined>(undefined);
  const [generatingImages, setGeneratingImages] = useState<Record<number, boolean>>({});
  const [hasApiKey, setHasApiKey] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Initialize API Key check
  useEffect(() => {
    const checkKey = async () => {
      if (window.aistudio) {
        const has = await window.aistudio.hasSelectedApiKey();
        setHasApiKey(has);
      } else {
         // Fallback if not running in the specific environment expecting window.aistudio
         setHasApiKey(true); 
      }
    };
    checkKey();
  }, []);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await extractTextFromFile(file);
      setDocumentText(text);
      setAttachedFileName(file.name);
      // Reset input value to allow re-uploading same file if needed
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (error) {
      alert(error instanceof Error ? error.message : "Error reading file");
    }
  };

  const removeAttachment = () => {
    setDocumentText('');
    setAttachedFileName('');
  };

  const handleGenerate = async () => {
    if (!prompt && !documentText) return;
    
    // Check API Key again before generating
    if (window.aistudio) {
        const has = await window.aistudio.hasSelectedApiKey();
        if (!has) {
            setHasApiKey(false);
            return;
        }
    }

    setIsLoading(true);
    setPresentation([]);
    setSources([]);
    setCurrentHistoryId(undefined);

    try {
      const { presentation: generatedSlides, sources: generatedSources } = await generatePresentationContent(prompt, documentText);
      
      setPresentation(generatedSlides);
      setSources(generatedSources);
      
      // Auto-save to history
      const newHistoryItem: HistoryItem = {
        id: Date.now().toString(),
        title: generatedSlides[0]?.title || 'Untitled Presentation',
        timestamp: Date.now(),
        presentation: generatedSlides,
        sources: generatedSources,
        themeId: currentTheme.id
      };
      
      setHistory(prev => [newHistoryItem, ...prev]);
      setCurrentHistoryId(newHistoryItem.id);

      // Generate images for slides in background
      generateImagesForSlides(generatedSlides);

    } catch (error) {
      console.error(error);
      alert("Failed to generate presentation. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const generateImagesForSlides = async (slides: Presentation) => {
    slides.forEach(async (slide, index) => {
        if (slide.imagePrompt) {
            setGeneratingImages(prev => ({ ...prev, [index]: true }));
            try {
                const base64Image = await generateSlideImage(slide.imagePrompt, imageResolution);
                if (base64Image) {
                    setPresentation(prev => {
                        const newSlides = [...prev];
                        if (newSlides[index]) {
                            newSlides[index] = { ...newSlides[index], backgroundImage: base64Image };
                        }
                        return newSlides;
                    });
                }
            } catch (e) {
                console.error(`Failed to generate image for slide ${index}`, e);
            } finally {
                setGeneratingImages(prev => ({ ...prev, [index]: false }));
            }
        }
    });
  };
  
  // Sync presentation changes to history
  useEffect(() => {
      if (currentHistoryId && presentation.length > 0) {
          setHistory(prev => prev.map(item => 
              item.id === currentHistoryId 
              ? { ...item, presentation: presentation, themeId: currentTheme.id } 
              : item
          ));
      }
  }, [presentation, currentTheme.id, currentHistoryId]);


  const handleRegenerateImage = async (index: number) => {
      const slide = presentation[index];
      if (!slide || !slide.imagePrompt) return;
      
      setGeneratingImages(prev => ({ ...prev, [index]: true }));
      try {
          const base64Image = await generateSlideImage(slide.imagePrompt, imageResolution);
          if (base64Image) {
              updateSlide(index, { ...slide, backgroundImage: base64Image });
          }
      } catch (e) {
          alert("Failed to regenerate image");
      } finally {
          setGeneratingImages(prev => ({ ...prev, [index]: false }));
      }
  };

  const updateSlide = (index: number, updatedSlide: SlideType) => {
      const newSlides = [...presentation];
      newSlides[index] = updatedSlide;
      setPresentation(newSlides);
  };

  const handleLayoutChange = (index: number, newLayout: LayoutType) => {
      const slide = presentation[index];
      updateSlide(index, { ...slide, layout: newLayout });
  };

  const loadHistoryItem = (item: HistoryItem) => {
      setPresentation(item.presentation);
      setSources(item.sources);
      setCurrentHistoryId(item.id);
      const theme = THEMES.find(t => t.id === item.themeId) || THEMES[0];
      setCurrentTheme(theme);
      // Close sidebar on mobile
      setIsSidebarOpen(false);
  };

  const deleteHistoryItem = (id: string, e: React.MouseEvent) => {
      e.stopPropagation();
      setHistory(prev => prev.filter(item => item.id !== id));
      if (currentHistoryId === id) {
          setPresentation([]);
          setSources([]);
          setCurrentHistoryId(undefined);
      }
  };

  const startNew = () => {
      setPresentation([]);
      setSources([]);
      setCurrentHistoryId(undefined);
      setPrompt('');
      setDocumentText('');
      setAttachedFileName('');
      setIsSidebarOpen(false);
  };

  const selectApiKey = async () => {
      if (window.aistudio) {
          await window.aistudio.openSelectKey();
          // Mitigate race condition by assuming success
          setHasApiKey(true);
      }
  };

  if (!hasApiKey && window.aistudio) {
       return (
           <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-900 text-center p-4">
               <div className="max-w-md w-full bg-white dark:bg-gray-800 p-8 rounded-2xl shadow-xl">
                   <h1 className="text-2xl font-bold mb-4 text-gray-800 dark:text-white">API Key Required</h1>
                   <p className="text-gray-600 dark:text-gray-300 mb-6">
                       To use PresentAI, you need to select a paid Google Cloud Project API key. 
                       <br/><br/>
                       <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noreferrer" className="text-indigo-600 hover:underline">
                           Learn more about billing
                       </a>
                   </p>
                   <button 
                       onClick={selectApiKey}
                       className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-3 px-4 rounded-xl transition-colors"
                   >
                       Select API Key
                   </button>
               </div>
           </div>
       );
  }

  const isGenerateDisabled = isLoading || (!prompt.trim() && !documentText);

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-900 font-sans text-gray-900 dark:text-gray-100 overflow-hidden">
        {/* Sidebar */}
        <Sidebar 
            history={history} 
            onSelectHistory={loadHistoryItem} 
            onNewPresentation={startNew}
            onDeleteHistory={deleteHistoryItem}
            currentId={currentHistoryId}
            isOpen={isSidebarOpen}
            toggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
        />

        {/* Main Content */}
        <main className="flex-1 flex flex-col h-full relative w-full">
            {/* Header */}
            <header className="h-16 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between px-4 bg-white dark:bg-gray-900 z-10">
                <div className="flex items-center gap-3">
                    <button 
                        onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                        className="p-2 -ml-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 lg:hidden"
                    >
                        <Menu size={20} />
                    </button>
                    <h1 className="font-semibold text-lg truncate">
                        {presentation.length > 0 ? (presentation[0].title || 'Untitled') : 'New Presentation'}
                    </h1>
                </div>

                <div className="flex items-center gap-2">
                    {presentation.length > 0 && (
                        <>
                            <button 
                                onClick={() => setIsPresenting(true)}
                                className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/30 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 rounded-lg transition-colors"
                            >
                                <Play size={16} />
                                <span className="hidden sm:inline">Present</span>
                            </button>
                            <button 
                                onClick={() => exportToPptx(presentation, currentTheme)}
                                className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
                            >
                                <Download size={16} />
                                <span className="hidden sm:inline">Export</span>
                            </button>
                        </>
                    )}
                </div>
            </header>

            {/* Content Area */}
            <div className="flex-1 overflow-y-auto p-4 md:p-8 custom-scrollbar">
                {isLoading ? (
                    <LoadingSpinner message="Generating your presentation with Gemini..." />
                ) : presentation.length > 0 ? (
                    <div className="max-w-5xl mx-auto space-y-8">
                        <ThemeSelector 
                            themes={THEMES} 
                            currentTheme={currentTheme} 
                            onSelectTheme={setCurrentTheme} 
                        />
                        
                        <div className="space-y-12 pb-24">
                            {presentation.map((slide, index) => (
                                <div key={index} className="space-y-2">
                                    <div className="flex items-center justify-between px-2">
                                        <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Slide {index + 1}</h3>
                                    </div>
                                    <Slide 
                                        slide={slide} 
                                        slideNumber={index + 1}
                                        theme={currentTheme}
                                        onLayoutChange={(layout) => handleLayoutChange(index, layout)}
                                        onUpdate={(updated) => updateSlide(index, updated)}
                                        onRegenerateImage={() => handleRegenerateImage(index)}
                                        isGeneratingImage={generatingImages[index]}
                                        mode="edit"
                                    />
                                </div>
                            ))}
                        </div>

                        {/* Sources Section */}
                        {sources.length > 0 && (
                             <div className="border-t border-gray-200 dark:border-gray-800 pt-8 pb-24">
                                <h3 className="text-lg font-semibold mb-4">Sources</h3>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    {sources.map((source, idx) => (
                                        <a 
                                            key={idx} 
                                            href={source.uri} 
                                            target="_blank" 
                                            rel="noopener noreferrer"
                                            className="block p-3 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                                        >
                                            <div className="font-medium text-sm truncate text-indigo-600 dark:text-indigo-400">{source.title}</div>
                                            <div className="text-xs text-gray-500 truncate mt-1">{source.uri}</div>
                                        </a>
                                    ))}
                                </div>
                             </div>
                        )}
                    </div>
                ) : (
                    <div className="h-full flex flex-col items-center justify-center text-center max-w-2xl mx-auto px-4 opacity-100 transition-opacity">
                        <div className="w-20 h-20 bg-indigo-100 dark:bg-indigo-900/30 rounded-3xl flex items-center justify-center mb-6 text-indigo-600 dark:text-indigo-400">
                             <Layout size={40} />
                        </div>
                        <h2 className="text-3xl font-bold mb-4">Create stunning presentations with Gemini</h2>
                        <p className="text-gray-600 dark:text-gray-400 text-lg mb-8">
                            Describe your topic or upload a document. Gemini will generate slides, images, and layouts for you.
                        </p>
                    </div>
                )}
            </div>

            {/* Input Area (Bottom) */}
            <div className="absolute bottom-0 left-0 right-0 bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800 p-4 z-20">
                <div className="max-w-3xl mx-auto">
                    {attachedFileName && (
                        <div className="mb-2 inline-flex items-center gap-2 px-3 py-1 bg-gray-100 dark:bg-gray-800 rounded-lg text-sm">
                            <span className="truncate max-w-[200px]">{attachedFileName}</span>
                            <button onClick={removeAttachment} className="hover:text-red-500"><X size={14}/></button>
                        </div>
                    )}
                    
                    <div className="bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-2xl shadow-sm focus-within:ring-2 focus-within:ring-indigo-500/20 transition-all">
                        <textarea
                            value={prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && !e.shiftKey) {
                                    e.preventDefault();
                                    handleGenerate();
                                }
                            }}
                            placeholder={attachedFileName ? "Describe how to use this document..." : "What would you like to present about?"}
                            className="w-full bg-transparent border-none focus:ring-0 p-4 min-h-[50px] max-h-[150px] resize-none text-gray-900 dark:text-gray-100 placeholder-gray-400"
                            rows={1}
                            disabled={isLoading}
                        />
                        
                        <div className="flex items-center justify-between px-3 pb-3">
                            <div className="flex items-center gap-2">
                                <input
                                    type="file"
                                    ref={fileInputRef}
                                    onChange={handleFileChange}
                                    className="hidden"
                                    accept=".pdf,.docx,.txt"
                                />
                                <button 
                                    onClick={() => fileInputRef.current?.click()}
                                    className="p-2 text-gray-600 dark:text-gray-300 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-xl transition-colors border-none outline-none"
                                    title="Attach document"
                                >
                                    <Paperclip size={20} />
                                </button>
                                
                                <div className="h-4 w-[1px] bg-gray-300 dark:bg-gray-700 mx-1" />

                                <div className="flex items-center gap-2 text-xs font-medium text-gray-600 dark:text-gray-300 rounded-xl px-3 py-2 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors border-none outline-none">
                                    <ImageIcon size={16} />
                                    <select 
                                        value={imageResolution}
                                        onChange={(e) => setImageResolution(e.target.value as ImageResolution)}
                                        className="bg-transparent border-none focus:ring-0 outline-none p-0 cursor-pointer text-gray-600 dark:text-gray-300"
                                    >
                                        <option value="1K">1K Image</option>
                                        <option value="2K">2K Image</option>
                                        <option value="4K">4K Image</option>
                                    </select>
                                </div>
                            </div>

                            <button
                                onClick={handleGenerate}
                                disabled={isGenerateDisabled}
                                className={`p-2 rounded-xl flex items-center justify-center transition-all ${
                                    isGenerateDisabled 
                                    ? 'bg-gray-200 dark:bg-gray-700 text-gray-400 dark:text-gray-500 cursor-not-allowed'
                                    : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-md'
                                }`}
                            >
                                <Send size={20} className={isLoading ? 'opacity-0' : ''} />
                                {isLoading && <div className="absolute w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
                            </button>
                        </div>
                    </div>
                    <div className="text-center mt-2">
                        <p className="text-xs text-gray-400 dark:text-gray-500">
                            Gemini can make mistakes. Review generated content.
                        </p>
                    </div>
                </div>
            </div>
        </main>

        {/* Presentation Viewer Modal */}
        {isPresenting && (
            <PresentationViewer 
                slides={presentation} 
                theme={currentTheme} 
                onClose={() => setIsPresenting(false)} 
            />
        )}
    </div>
  );
};

export default App;