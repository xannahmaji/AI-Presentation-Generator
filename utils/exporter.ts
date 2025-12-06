import PptxGenJS from 'pptxgenjs';
import { Presentation, Theme } from '../types';

export const exportToPptx = async (presentation: Presentation, theme: Theme) => {
  const pptx = new PptxGenJS();
  
  // Set Presentation Properties
  pptx.layout = 'LAYOUT_16x9';
  pptx.author = 'AI Presentation Generator';
  pptx.title = presentation[0]?.title || 'Presentation';

  // Helper to convert hex to just color string without # for some libraries if needed, 
  // but pptxgenjs handles # usually.
  const bg = theme.colors.background.replace('#', '');
  const color = theme.colors.text.replace('#', '');
  const accent = theme.colors.accent.replace('#', '');

  presentation.forEach((slide) => {
    const s = pptx.addSlide();
    
    // Background Color
    s.background = { color: bg };

    // Background Image
    if (slide.backgroundImage) {
        // If it's a layout that covers full screen, use it as background
        if (['intro', 'centered'].includes(slide.layout)) {
             s.background = { data: slide.backgroundImage };
             // Add a dark overlay equivalent? PptxGenJs doesn't support alpha overlays easily on background images.
             // We might skip the overlay or add a shape on top.
             s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: '100%', h: '100%', fill: { color: '000000', transparency: 50 } });
        } else if (slide.layout === 'image_left') {
             s.addImage({ data: slide.backgroundImage, x: 0, y: 0, w: '45%', h: '100%' });
        } else if (slide.layout === 'image_right') {
             s.addImage({ data: slide.backgroundImage, x: '55%', y: 0, w: '45%', h: '100%' });
        }
    }

    // Determine Text Positioning based on Layout
    // Using any to allow mixed types (string/number) for coordinates and different alignments across layouts
    let titleProps: any = { x: 0.5, y: 0.5, w: '90%', fontSize: 32, color: accent, align: 'center', bold: true };
    let contentProps: any = { x: 0.5, y: 1.5, w: '90%', fontSize: 18, color: color, align: 'left', bullet: true };

    switch (slide.layout) {
        case 'intro':
            titleProps = { x: 0.5, y: '40%', w: '90%', fontSize: 44, color: 'FFFFFF', align: 'center', bold: true };
            contentProps = { x: 1.5, y: '60%', w: '70%', fontSize: 20, color: 'EFEFEF', align: 'center', bullet: false };
            break;
        case 'centered':
            titleProps = { x: 0.5, y: '30%', w: '90%', fontSize: 36, color: accent, align: 'center', bold: true };
            contentProps = { x: 1.5, y: '50%', w: '70%', fontSize: 24, color: color, align: 'center', bullet: false };
            // For centered layout which usually has full bg, text should be white
            if (slide.backgroundImage) {
                titleProps.color = 'FFFFFF';
                contentProps.color = 'EFEFEF';
            }
            break;
        case 'image_left':
            titleProps = { x: '50%', y: 0.5, w: '45%', fontSize: 32, color: accent, align: 'left', bold: true };
            contentProps = { x: '50%', y: 1.5, w: '45%', fontSize: 18, color: color, align: 'left', bullet: true };
            break;
        case 'image_right':
            titleProps = { x: 0.5, y: 0.5, w: '45%', fontSize: 32, color: accent, align: 'left', bold: true };
            contentProps = { x: 0.5, y: 1.5, w: '45%', fontSize: 18, color: color, align: 'left', bullet: true };
            break;
        default: // default
            titleProps = { x: 0.5, y: 0.5, w: '90%', fontSize: 32, color: accent, align: 'left', bold: true };
            contentProps = { x: 0.5, y: 1.5, w: '90%', fontSize: 18, color: color, align: 'left', bullet: true };
    }

    s.addText(slide.title, titleProps);

    // Format content for PPTX
    if (slide.content && slide.content.length > 0) {
        // If it's a simple list
        if (slide.layout === 'intro' || slide.layout === 'centered') {
             // Add each line as a separate text block or single block
             const textItems = slide.content.map(c => ({ text: c, options: { breakLine: true } }));
             s.addText(textItems, contentProps);
        } else {
            // Bullet points
            const textItems = slide.content.map(c => ({ text: c, options: { breakLine: true } }));
             s.addText(textItems, contentProps);
        }
    }
  });

  pptx.writeFile({ fileName: `${presentation[0]?.title || 'Presentation'}.pptx` });
};
