import React from 'react';
import { WebsiteCustomizations } from './VisualEditor';

interface EditableNodeProps {
  id: string;
  defaultText?: string;
  defaultClass?: string;
  asComponent?: 'div' | 'p' | 'h1' | 'h2' | 'h3' | 'h4' | 'span' | 'button' | 'a' | 'img';
  isEditMode?: boolean;
  activeElementId?: string | null;
  onSelectElement?: (id: string | null) => void;
  customizations?: WebsiteCustomizations;
  // Dynamic props for images
  src?: string;
  alt?: string;
  // Children to fallback if needed
  children?: React.ReactNode;
}

export function EditableNode({
  id,
  defaultText = '',
  defaultClass = '',
  asComponent = 'div',
  isEditMode = false,
  activeElementId = null,
  onSelectElement,
  customizations,
  src,
  alt = '',
  children
}: EditableNodeProps) {
  const elementCustomization = customizations?.elements?.[id];

  // 1. Text extraction
  const text = elementCustomization?.text !== undefined ? elementCustomization.text : defaultText;

  // 2. Class overrides translation
  const getCustomClasses = () => {
    if (!elementCustomization) return '';
    const classes: string[] = [];

    if (elementCustomization.fontSize) classes.push(elementCustomization.fontSize);
    if (elementCustomization.fontWeight) classes.push(elementCustomization.fontWeight);
    if (elementCustomization.fontFamily) classes.push(elementCustomization.fontFamily);
    
    // Gradient text support
    if (elementCustomization.textGradient && elementCustomization.textGradient !== 'none') {
      classes.push('bg-clip-text text-transparent bg-gradient-to-r');
      if (elementCustomization.textGradient === 'cyan-to-purple') {
        classes.push('from-cyan-400 via-purple-500 to-pink-500');
      } else if (elementCustomization.textGradient === 'amber-to-orange') {
        classes.push('from-amber-400 via-orange-500 to-red-500');
      } else if (elementCustomization.textGradient === 'emerald-to-cyan') {
        classes.push('from-emerald-400 via-teal-500 to-cyan-500');
      } else if (elementCustomization.textGradient === 'pink-to-rose') {
        classes.push('from-pink-500 to-rose-600');
      }
    } else if (elementCustomization.textColor) {
      classes.push(elementCustomization.textColor);
    }

    if (elementCustomization.lineHeight) classes.push(elementCustomization.lineHeight);
    if (elementCustomization.tracking) classes.push(elementCustomization.tracking);
    if (elementCustomization.borderRadius) classes.push(elementCustomization.borderRadius);

    if (elementCustomization.textAlign === 'center') classes.push('text-center justify-center');
    else if (elementCustomization.textAlign === 'right') classes.push('text-right justify-end');
    else if (elementCustomization.textAlign === 'left') classes.push('text-left justify-start');

    // Glow effect
    if (elementCustomization.textGlow) {
      classes.push('drop-shadow-[0_0_8px_rgba(6,182,212,0.6)] font-bold text-shadow-glow');
    }

    // Highlight context
    if (elementCustomization.textHighlight && elementCustomization.textHighlight !== 'none') {
      if (elementCustomization.textHighlight === 'yellow') classes.push('bg-yellow-500/15 px-1 py-0.5 rounded border border-yellow-500/20');
      if (elementCustomization.textHighlight === 'cyan') classes.push('bg-cyan-500/15 px-1 py-0.5 rounded border border-cyan-500/20');
      if (elementCustomization.textHighlight === 'purple') classes.push('bg-purple-500/15 px-1 py-0.5 rounded border border-purple-500/20');
    }

    return classes.join(' ');
  };

  const customStyles = getCustomClasses();
  const isSelected = activeElementId === id;

  const editOutlineClass = isEditMode
    ? `relative group/editable outline-dashed outline-1 outline-cyan-500/60 hover:outline-cyan-400 hover:outline-2 outline-offset-1 cursor-pointer transition-all hover:bg-cyan-500/5 select-none`
    : '';
  const selectedClass = isSelected ? 'outline-2 outline-cyan-500 bg-cyan-500/10' : '';

  const finalClass = `${defaultClass} ${customStyles} ${editOutlineClass} ${selectedClass}`.trim();

  // Highlight click triggers
  const handleClick = (e: React.MouseEvent) => {
    if (isEditMode && onSelectElement) {
      e.preventDefault();
      e.stopPropagation();
      onSelectElement(id);
    }
  };

  // Image component handling
  if (asComponent === 'img' || src) {
    const finalSrc = elementCustomization?.imgUrl || src || '';
    
    // Image scale and crop alignment offsets
    const scale = elementCustomization?.imgScale !== undefined ? elementCustomization.imgScale : 1;
    const posX = elementCustomization?.imgPositionX !== undefined ? elementCustomization.imgPositionX : 50;
    const posY = elementCustomization?.imgPositionY !== undefined ? elementCustomization.imgPositionY : 50;
    const fit = elementCustomization?.imgFit || 'cover';
    const radius = elementCustomization?.borderRadius || '';
    const imgGlowStyle = elementCustomization?.imgGlow ? 'shadow-[0_0_20px_rgba(168,85,247,0.6)] border border-purple-500/50 z-10' : '';

    // Advanced dynamic styles (aspect-ratio override if configured)
    const imgStyle: React.CSSProperties = {
      transform: `scale(${scale})`,
      objectPosition: `${posX}% ${posY}%`,
      objectFit: fit as any,
      transition: 'all 0.3s ease',
    };

    return (
      <div 
        onClick={handleClick}
        className={`relative group/editable overflow-hidden inline-block ${radius} ${editOutlineClass} ${selectedClass} shrink-0 ${imgGlowStyle}`}
        style={{
          aspectRatio: elementCustomization?.imgAspectRatio && elementCustomization.imgAspectRatio !== 'none' ? elementCustomization.imgAspectRatio : undefined
        }}
      >
        <img
          src={finalSrc}
          alt={alt || id}
          loading="lazy"
          decoding="async"
          style={imgStyle}
          className="w-full h-full"
          referrerPolicy="no-referrer"
        />
        {isEditMode && (
          <div className="absolute top-1 left-1 bg-black/80 border border-white/10 px-1.5 py-0.5 rounded text-[8px] font-mono font-bold uppercase text-cyan-300 pointer-events-none tracking-wider z-20">
            IMAGE
          </div>
        )}
        {isEditMode && (
          <span className="absolute -top-4 right-1 bg-cyan-500 text-black font-mono text-[8.5px] font-bold uppercase tracking-widest px-1.5 py-0.5 rounded opacity-0 group-hover/editable:opacity-100 pointer-events-none transition-all duration-200 z-50 shadow-[0_0_10px_rgba(6,182,212,0.4)] whitespace-nowrap">
            Click to Edit
          </span>
        )}
      </div>
    );
  }

  const Component = asComponent as any;

  return (
    <Component
      onClick={handleClick}
      className={`${finalClass} relative`}
    >
      {text || children}
      {isEditMode && (
        <span className="absolute -top-4 right-1 bg-cyan-500 text-black font-mono text-[8.5px] font-bold uppercase tracking-widest px-1.5 py-0.5 rounded opacity-0 group-hover/editable:opacity-100 pointer-events-none transition-all duration-200 z-50 shadow-[0_0_10px_rgba(6,182,212,0.4)] whitespace-nowrap">
          Click to Edit
        </span>
      )}
    </Component>
  );
}
