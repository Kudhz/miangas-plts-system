import React, { useEffect, useRef, useState } from 'react';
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

  const selectedOption = options.find((o) => o.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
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

      {menuMounted && (
        <div
          role="listbox"
          className={`absolute left-0 right-0 mt-1.5 z-50 rounded-xl border py-1 max-h-60 overflow-y-auto shadow-xl min-w-[140px] transition-all duration-150 ease-out ${
            menuVisible ? 'pointer-events-auto' : 'pointer-events-none'
          }`}
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-strong)',
            opacity: menuVisible ? 1 : 0,
            transform: menuVisible ? 'translateY(0) scale(1)' : 'translateY(-4px) scale(0.98)',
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
        </div>
      )}
    </div>
  );
};
