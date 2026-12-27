import { useState } from 'react';
import { Globe } from 'lucide-react';
import { LanguageSelector, type LanguageSelectorOption } from '@publikit/ui';
import { defineDemo } from '../../kit';

const LANGUAGES: Record<string, LanguageSelectorOption> = {
  en: { flag: '🇬🇧', name: 'English' },
  tr: { flag: '🇹🇷', name: 'Türkçe' },
  ar: { flag: '🇸🇦', name: 'العربية' },
  de: { flag: '🇩🇪', name: 'Deutsch' },
  fr: { flag: '🇫🇷', name: 'Français' },
  es: { flag: '🇪🇸', name: 'Español' },
  pt: { flag: '🇵🇹', name: 'Português' },
  ja: { flag: '🇯🇵', name: '日本語' },
};

const DISPLAYS = ['name', 'code', 'both'] as const;

function Basic() {
  const [value, setValue] = useState('en');
  return (
    <div className="w-56">
      <LanguageSelector value={value} onValueChange={setValue} languages={LANGUAGES} />
    </div>
  );
}

function DisplayModes() {
  const [value, setValue] = useState('tr');
  return (
    <div className="flex flex-wrap items-center gap-3">
      {DISPLAYS.map((display) => (
        <div key={display} className="w-48">
          <LanguageSelector value={value} onValueChange={setValue} languages={LANGUAGES} display={display} />
        </div>
      ))}
    </div>
  );
}

function Options() {
  const [value, setValue] = useState('de');
  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="w-48">
        <LanguageSelector value={value} onValueChange={setValue} languages={LANGUAGES} showFlag={false} />
      </div>
      <div className="w-48">
        <LanguageSelector value={value} onValueChange={setValue} languages={LANGUAGES} slots={{ leadingIcon: null }} />
      </div>
      <div className="w-56">
        <LanguageSelector value={value} onValueChange={setValue} languages={LANGUAGES} searchable />
      </div>
    </div>
  );
}

function States() {
  const [value, setValue] = useState('');
  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="w-48">
        <LanguageSelector value={value} onValueChange={setValue} languages={LANGUAGES} />
      </div>
      <div className="w-48">
        <LanguageSelector value="fr" onValueChange={() => undefined} languages={LANGUAGES} disabled />
      </div>
      <div className="w-28">
        <LanguageSelector value="pt" onValueChange={() => undefined} languages={LANGUAGES} display="both" />
      </div>
      <div className="w-48">
        <LanguageSelector value="" onValueChange={() => undefined} languages={{}} searchable labels={{ placeholder: 'No languages' }} />
      </div>
    </div>
  );
}

function Customized() {
  const [value, setValue] = useState('');
  return (
    <div className="w-64">
      <LanguageSelector
        value={value}
        onValueChange={setValue}
        languages={LANGUAGES}
        searchable
        display="both"
        labels={{
          placeholder: 'Content language',
          searchPlaceholder: 'Find a language',
          empty: 'Nothing matches.',
        }}
        slots={{ leadingIcon: Globe }}
        classNames={{
          trigger: 'h-10 rounded-full',
          leadingIcon: 'text-primary',
          value: 'font-medium',
          content: 'rounded-xl',
          item: 'py-2',
          check: 'text-primary',
        }}
      />
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Language Selector',
  description: 'A language picker with optional flags, three label modes and an optional search field.',
  covers: ['LanguageSelector'],
  stories: [
    { name: 'Basic', render: Basic },
    { name: 'Display modes', description: '`name`, `code` and `both`.', render: DisplayModes },
    { name: 'Options', description: 'Without flags, without the leading icon, and searchable.', render: Options },
    {
      name: 'States',
      description: 'No value (placeholder), disabled, a narrow trigger that truncates, and an empty list.',
      render: States,
    },
    { name: 'Labels, slots and classNames', render: Customized },
  ],
});
