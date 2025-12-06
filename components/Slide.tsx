import React from 'react';
import { Slide as SlideType, Theme, LayoutType } from '../types';
import { Image as ImageIcon, MoveHorizontal, AlignCenter, AlignLeft, BookOpen, RefreshCw } from 'lucide-react';

interface SlideProps {
  slide: SlideType;
  slideNumber: number;
  theme: Theme;
  onLayoutChange: (layout: LayoutType) => void;
  onUpdate?: (updatedSlide: SlideType) => void;
  onRegenerateImage?: () => void;
  isGeneratingImage?: boolean;
  mode?: 'edit' | 'present';
}

const Slide: React.FC<SlideProps> = ({ 
    slide, 
    slideNumber, 
    theme, 
    onLayoutChange, 
    onUpdate, 
    onRegenerateImage,
    isGeneratingImage = false,
    mode = 'edit'
}) => {
  const isEdit = mode === 'edit';

  const handleTitleChange = (newTitle: string) => {
    if (onUpdate) onUpdate({ ...slide, title: newTitle });
  };

  const handleContentChange = (index: number, newText: string) => {
    if (onUpdate && slide.content) {
        const newContent = [...slide.content];
        newContent[index] = newText;
        onUpdate({ ...slide, content: newContent });
    }
  };

  const cycleLayout = (e: React.MouseEvent) => {
      e.stopPropagation();
      if (!isEdit) return;
      const layouts: LayoutType[] = ['default', 'intro', 'image_left', 'image_right', 'centered'];
      const currentLayout = layouts.includes(slide.layout) ? slide.layout : 'default';
      const currentIndex = layouts.indexOf(currentLayout);
      const nextLayout = layouts[(currentIndex + 1) % layouts.length];
      onLayoutChange(nextLayout);
  };

  const getLayoutIcon = () => {
      switch(slide.layout) {
          case 'image_left': return <MoveHorizontal size={14} className="rotate-180"/>;
          case 'image_right': return <MoveHorizontal size={14} />;
          case 'centered': return <AlignCenter size={14} />;
          case 'intro': return <BookOpen size={14} />;
          default: return <AlignLeft size={14} />;
      }
  };

  // --- Components ---

  const EditableTitle = ({ className = "", style = {} }: { className?: string, style?: React.CSSProperties }) => (
      <h3 
        className={`font-bold leading-tight mb-6 outline-none ${isEdit ? 'hover:bg-black/5 hover:dark:bg-white/10 rounded px-1 -mx-1 cursor-text' : ''} ${className}`}
        style={{ color: theme.colors.accent, ...style }}
        contentEditable={isEdit}
        suppressContentEditableWarning
        onBlur={(e) => handleTitleChange(e.currentTarget.innerText)}
      >
        {slide.title}
      </h3>
  );

  const EditableContent = ({ className = "", itemClass = "", style = {} }: { className?: string, itemClass?: string, style?: React.CSSProperties }) => (
    <ul className={`space-y-4 ${className}`}>
        {slide.content?.map((point, i) => (
            <li key={i} className={`flex items-start leading-relaxed text-lg ${itemClass}`}>
                {/* Bullet */}
                {slide.layout !== 'intro' && slide.layout !== 'centered' && (
                    <span 
                        className="mr-3 mt-2 w-1.5 h-1.5 rounded-full flex-shrink-0"
                        style={{ backgroundColor: theme.colors.secondary }}
                    />
                )}
                
                {/* Text */}
                <span 
                    className={`opacity-90 outline-none block w-full ${isEdit ? 'hover:bg-black/5 hover:dark:bg-white/10 rounded px-1 -mx-1 cursor-text' : ''}`}
                    contentEditable={isEdit}
                    suppressContentEditableWarning
                    onBlur={(e) => handleContentChange(i, e.currentTarget.innerText)}
                    style={style}
                >
                    {point}
                </span>
            </li>
        ))}
    </ul>
  );

  const BackgroundImage = ({ full = true }: { full?: boolean }) => (
    <div className={`absolute inset-0 z-0 ${!full ? 'hidden md:block' : ''} overflow-hidden bg-gray-100 dark:bg-gray-800`}>
        {slide.backgroundImage ? (
             <img 
               src={slide.backgroundImage} 
               alt={slide.imagePrompt} 
               className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
             />
        ) : (
            <div className="absolute inset-0 flex items-center justify-center opacity-10">
                 <ImageIcon size={64} />
            </div>
        )}
        
        {/* Overlays for readability if full background */}
        {full && slide.backgroundImage && (
            <>
                <div className="absolute inset-0 bg-black/40" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
            </>
        )}

        {/* Regenerate Button */}
        {isEdit && onRegenerateImage && (
            <button
                onClick={(e) => { e.stopPropagation(); onRegenerateImage(); }}
                disabled={isGeneratingImage}
                className="absolute top-4 right-4 p-2 rounded-full bg-white/20 hover:bg-white/40 backdrop-blur-md text-white border border-white/20 transition-all shadow-lg z-30 group"
                title="Regenerate Image"
            >
                <RefreshCw size={16} className={`${isGeneratingImage ? 'animate-spin' : 'group-hover:rotate-180 transition-transform duration-500'}`} />
            </button>
        )}
    </div>
  );

  // --- Layout Renderers ---

  const renderIntro = () => (
      <div className="relative h-full flex flex-col justify-center items-center text-center p-12 z-10">
          <div className="max-w-3xl backdrop-blur-sm bg-black/20 p-8 rounded-2xl border border-white/10 shadow-2xl">
            <EditableTitle className="text-4xl md:text-5xl drop-shadow-lg tracking-tight text-white" style={{ color: '#FFFFFF' }} />
            <div className="w-24 h-1 bg-white/60 mx-auto rounded-full mb-8" style={{ backgroundColor: theme.colors.accent }}></div>
            <EditableContent className="space-y-3" itemClass="text-xl md:text-2xl font-light text-white/90 drop-shadow-md justify-center" style={{ textAlign: 'center' }} />
          </div>
      </div>
  );

  const renderCentered = () => (
      <div className="relative h-full flex flex-col justify-center items-center text-center p-12 z-10">
            <EditableTitle className="text-3xl md:text-4xl mb-8" style={{ color: slide.backgroundImage ? '#FFFFFF' : theme.colors.accent }} />
            <div className="max-w-2xl">
                 <EditableContent 
                    className="space-y-6" 
                    itemClass="text-xl md:text-2xl font-medium opacity-90 leading-relaxed justify-center" 
                    style={{ color: slide.backgroundImage ? '#EFEFEF' : undefined, textAlign: 'center' }}
                 />
            </div>
      </div>
  );

  const renderTwoColumn = (imageSide: 'left' | 'right') => (
      <div className="relative h-full z-10 flex flex-col md:flex-row h-full">
          {/* Image Side */}
          <div className={`w-full md:w-5/12 relative h-48 md:h-auto overflow-hidden ${imageSide === 'right' ? 'md:order-2' : 'md:order-1'}`}>
               <BackgroundImage full={false} />
               <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent md:hidden" />
          </div>

          {/* Text Side */}
          <div className={`w-full md:w-7/12 p-8 md:p-10 flex flex-col justify-center ${imageSide === 'right' ? 'md:order-1' : 'md:order-2'}`}
               style={{ backgroundColor: theme.colors.background }}
          >
               <EditableTitle className="text-3xl md:text-3xl" />
               <EditableContent />
          </div>
      </div>
  );

  const renderDefault = () => (
      <div className="relative h-full z-10 p-8 md:p-12 flex flex-col h-full">
          <div className="bg-white/50 dark:bg-black/50 backdrop-blur-md absolute inset-0 z-[-1]" />
          <EditableTitle className="text-3xl md:text-4xl" />
          <div className="flex-grow">
              <EditableContent />
          </div>
      </div>
  );

  // --- Main Render Logic ---

  let content;
  let useFullBg = false;

  switch (slide.layout) {
      case 'intro':
          content = renderIntro();
          useFullBg = true;
          break;
      case 'centered':
          content = renderCentered();
          useFullBg = true;
          break;
      case 'image_left':
          content = renderTwoColumn('left');
          useFullBg = false;
          break;
      case 'image_right':
          content = renderTwoColumn('right');
          useFullBg = false;
          break;
      default:
          content = renderDefault();
          useFullBg = true;
  }

  return (
    <div 
      className={`rounded-xl shadow-lg overflow-hidden transition-all duration-300 aspect-[16/9] relative group border border-gray-200 dark:border-gray-700 ${isEdit ? 'hover:shadow-2xl' : ''}`}
      style={{ 
        backgroundColor: theme.colors.background,
        color: theme.colors.text,
        fontFamily: theme.font
      }}
    >
      {useFullBg && <BackgroundImage full={true} />}

      {content}

      {/* Edit Overlay Controls */}
      {isEdit && (
        <div className="absolute bottom-4 left-6 right-6 z-20 flex justify-between items-end opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
            <button 
                    onClick={cycleLayout}
                    className="flex items-center gap-2 text-xs font-medium px-3 py-1.5 rounded-full bg-black/20 hover:bg-black/40 text-white backdrop-blur-sm border border-white/20 transition-colors pointer-events-auto"
                    title="Change Slide Layout"
            >
                {getLayoutIcon()}
                <span className="capitalize">{slide.layout?.replace('_', ' ') || 'Default'}</span>
            </button>

            <p className="text-sm font-medium opacity-60 mix-blend-difference text-white">
                {slideNumber}
            </p>
        </div>
      )}
    </div>
  );
};

export default Slide;