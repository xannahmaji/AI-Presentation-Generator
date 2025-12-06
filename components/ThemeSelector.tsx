
import React from 'react';
import { Theme } from '../types';
import { Palette } from 'lucide-react';

interface ThemeSelectorProps {
  themes: Theme[];
  currentTheme: Theme;
  onSelectTheme: (theme: Theme) => void;
}

const ThemeSelector: React.FC<ThemeSelectorProps> = ({ themes, currentTheme, onSelectTheme }) => {
  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 mb-8">
      <div className="flex items-center text-gray-700 dark:text-gray-300 font-medium">
        <Palette className="w-5 h-5 mr-2" />
        <span>Select Theme:</span>
      </div>
      <div className="flex flex-wrap gap-3">
        {themes.map((theme) => (
          <button
            key={theme.id}
            onClick={() => onSelectTheme(theme)}
            className={`group relative flex items-center space-x-2 px-4 py-2 rounded-full border-2 transition-all duration-200 ${
              currentTheme.id === theme.id
                ? 'border-indigo-600 dark:border-indigo-400 ring-2 ring-indigo-200 dark:ring-indigo-900'
                : 'border-transparent hover:border-gray-300 dark:hover:border-gray-600 bg-white dark:bg-gray-800'
            }`}
          >
            <div 
              className="w-4 h-4 rounded-full border border-gray-200" 
              style={{ backgroundColor: theme.colors.background }}
            />
            <div 
              className="w-4 h-4 rounded-full border border-gray-200 -ml-2" 
              style={{ backgroundColor: theme.colors.accent }}
            />
            <span className={`text-sm font-medium ${
                currentTheme.id === theme.id 
                ? 'text-indigo-700 dark:text-indigo-300' 
                : 'text-gray-600 dark:text-gray-400'
            }`}>
              {theme.name}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};

export default ThemeSelector;
