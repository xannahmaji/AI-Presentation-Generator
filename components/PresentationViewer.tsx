import React, { useState, useEffect, useCallback } from 'react';
import { Slide as SlideType, Theme } from '../types';
import Slide from './Slide';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';

interface PresentationViewerProps {
  slides: SlideType[];
  theme: Theme;
  onClose: () => void;
}

const PresentationViewer: React.FC<PresentationViewerProps> = ({ slides, theme, onClose }) => {
  const [currentIndex, setCurrentIndex] = useState(0);

  const goToNext = useCallback(() => {
    setCurrentIndex((prev) => (prev < slides.length - 1 ? prev + 1 : prev));
  }, [slides.length]);

  const goToPrev = useCallback(() => {
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : prev));
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'Space') {
        goToNext();
      } else if (e.key === 'ArrowLeft') {
        goToPrev();
      } else if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [goToNext, goToPrev, onClose]);

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col items-center justify-center">
      {/* Controls */}
      <div className="absolute top-4 right-4 z-50 flex items-center space-x-4">
        <div className="text-white/50 text-sm font-mono">
            {currentIndex + 1} / {slides.length}
        </div>
        <button 
            onClick={onClose}
            className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
        >
            <X size={24} />
        </button>
      </div>

      <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/50 to-transparent z-40 pointer-events-none" />

      {/* Main Slide Display */}
      <div className="w-full h-full p-4 md:p-8 flex items-center justify-center">
         <div className="w-full max-w-[177.78vh] aspect-video shadow-2xl">
             <Slide 
                slide={slides[currentIndex]} 
                slideNumber={currentIndex + 1} 
                theme={theme}
                onLayoutChange={() => {}} // Disable layout change in presentation mode
                mode="present"
             />
         </div>
      </div>

      {/* Navigation Areas */}
      <button 
        onClick={goToPrev}
        disabled={currentIndex === 0}
        className="absolute left-4 top-1/2 -translate-y-1/2 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white disabled:opacity-0 transition-all z-50"
      >
        <ChevronLeft size={32} />
      </button>

      <button 
        onClick={goToNext}
        disabled={currentIndex === slides.length - 1}
        className="absolute right-4 top-1/2 -translate-y-1/2 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white disabled:opacity-0 transition-all z-50"
      >
        <ChevronRight size={32} />
      </button>

    </div>
  );
};

export default PresentationViewer;