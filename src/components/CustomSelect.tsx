import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Check } from 'lucide-react';
import { useAnimatedOpen } from '../hooks/useAnimatedOpen';

export interface SelectOption {
  value: string;
  label: string;
}

interface CustomSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  ariaLabel?: string;
  className?: string;
  mono?: boolean;
}

interface MenuPosition {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
  openUp: boolean;
}

const MENU_GAP = 6;
const MENU_MAX_HEIGHT = 240;
const MENU_MIN_WIDTH = 140;
const VIEWPORT_PADDING = 8;

export const CustomSelect: React.FC<CustomSelectProps> = ({
  value,
  onChange,
  options,
  ariaLabel,
  className = '',
  mono = false,
}) => {
  const [open, setOpen] = useState(false);
  const { mounted: menuMounted, visible: menuVisible } = useAnimatedOpen(open, 150);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [menuPos, setMenuPos] = useState<MenuPosition | null>(null);

  const selectedOption = options.find((o) => o.value === value) ?? options[0];

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    const width = Math.min(Math.max(rect.width, MENU_MIN_WIDTH), vw - VIEWPORT_PADDING * 2);
    const left = Math.max(
      VIEWPORT_PADDING,
      Math.min(rect.left, vw - width - VIEWPORT_PADDING),
    );

    const spaceBelow = vh - rect.bottom - MENU_GAP - VIEWPORT_PADDING;
    const spaceAbove = rect.top - MENU_GAP - VIEWPORT_PADDING;
    const openUp = spaceBelow < 160 && spaceAbove > spaceBelow;
    const availableSpace = openUp ? spaceAbove : spaceBelow;
    const maxHeight = Math.max(96, Math.min(MENU_MAX_HEIGHT, availableSpace));
    const top = openUp ? rect.top - MENU_GAP : rect.bottom + MENU_GAP;

    setMenuPos({ top, left, width, maxHeight, openUp });
  }, []);

  useLayoutEffect(() => {
    if (!menuMounted) return;
    updatePosition();
  }, [menuMounted, updatePosition]);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        containerRef.current &&
        !containerRef.current.contains(target) &&
        (!menuRef.current || !menuRef.current.contains(target))
      ) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onReposition = () => updatePosition();

    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onReposition);
    window.addEventListener('scroll', onReposition, true);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onReposition);
      window.removeEventListener('scroll', onReposition, true);
    };
  }, [open, updatePosition]);

  const menuTransform = menuPos?.openUp
    ? menuVisible
      ? 'translateY(-100%) scale(1)'
      : 'translateY(calc(-100% + 4px)) scale(0.98)'
    : menuVisible
      ? 'translateY(0) scale(1)'
      : 'translateY(-4px) scale(0.98)';

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`scada-input w-full flex items-center justify-between gap-2 px-3 py-2 text-left cursor-pointer ${
          mono ? 'font-data' : ''
        }`}
        style={{
          backgroundColor: 'var(--bg-surface)',
          color: 'var(--text-primary)',
        }}
      >
        <span className="truncate font-semibold">{selectedOption?.label ?? value}</span>
        <ChevronDown
          className="h-4 w-4 shrink-0"
          style={{
            color: 'var(--text-muted)',
            transform: open ? 'rotate(180deg)' : 'none',
            transition: 'transform 150ms ease',
          }}
        />
      </button>

      {menuMounted &&
        menuPos &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            className={`glass-frosted fixed z-[200] rounded-xl py-1 overflow-y-auto transition-[opacity,transform] duration-150 ease-out ${
              menuVisible ? 'pointer-events-auto' : 'pointer-events-none'
            }`}
            style={{
              top: menuPos.top,
              left: menuPos.left,
              width: menuPos.width,
              maxHeight: menuPos.maxHeight,
              opacity: menuVisible ? 1 : 0,
              transform: menuTransform,
              transformOrigin: menuPos.openUp ? 'bottom center' : 'top center',
            }}
          >
            {options.map((opt) => {
              const isSelected = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between gap-2 cursor-pointer ${
                    isSelected ? '' : 'ui-hover-option'
                  } ${mono ? 'font-data' : ''}`}
                  style={
                    isSelected
                      ? {
                          backgroundColor: 'var(--c-primary-bg)',
                          color: 'var(--c-primary)',
                          fontWeight: 700,
                        }
                      : {
                          color: 'var(--text-primary)',
                          fontWeight: 500,
                        }
                  }
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && <Check className="h-3.5 w-3.5 shrink-0" />}
                </button>
              );
            })}
          </div>,
          document.body,
        )}
    </div>
  );
};
