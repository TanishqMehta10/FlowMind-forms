import { useState } from 'react';
import { Globe, ChevronDown, Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { SUPPORTED_LANGUAGES, type LanguageOption } from '@/lib/i18n';

export function LanguageSelector({
  className = '',
  onSelectLanguage,
}: {
  className?: string;
  onSelectLanguage?: (lang: LanguageOption) => void;
}) {
  const { i18n } = useTranslation();
  const [open, setOpen] = useState(false);

  const currentLang = SUPPORTED_LANGUAGES.find((l) => l.code === i18n.language) || SUPPORTED_LANGUAGES[0];

  const handleSelect = (lang: LanguageOption) => {
    i18n.changeLanguage(lang.code);
    localStorage.setItem('flowmind_language', lang.code);
    setOpen(false);
    if (onSelectLanguage) {
      onSelectLanguage(lang);
    }
  };

  return (
    <div className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="clay-max-sm px-3.5 py-2 flex items-center gap-2 text-xs font-bold text-ink-800 hover:text-royal-600 transition-all shadow-clay-sm"
      >
        <span className="text-base leading-none">{currentLang.flag}</span>
        <span className="font-extrabold">{currentLang.nativeName}</span>
        <ChevronDown className={`w-3.5 h-3.5 text-ink-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-11 z-50 clay-max p-2 w-56 animate-scale-in bg-white/95 backdrop-blur-md shadow-clay-lg">
            <div className="px-3 py-1.5 border-b border-ink-300/20 mb-1 flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-royal-600">
              <Globe className="w-3.5 h-3.5" /> Select Language (IndicTrans2)
            </div>
            <div className="max-h-64 overflow-y-auto no-scrollbar space-y-0.5">
              {SUPPORTED_LANGUAGES.map((lang) => {
                const active = lang.code === currentLang.code;
                return (
                  <button
                    key={lang.code}
                    onClick={() => handleSelect(lang)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs text-left transition-colors ${
                      active ? 'clay-max-royal text-white font-bold' : 'hover:bg-canvas text-ink-800 font-semibold'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="text-base leading-none">{lang.flag}</span>
                      <div>
                        <p className="leading-snug">{lang.nativeName}</p>
                        <p className={`text-[10px] ${active ? 'text-white/80' : 'text-ink-400'}`}>{lang.name}</p>
                      </div>
                    </div>
                    {active && <Check className="w-4 h-4 text-white" />}
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
