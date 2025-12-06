
import React from 'react';

interface LoadingSpinnerProps {
    message?: string;
}

const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({ message }) => {
  return (
    <div className="flex flex-col items-center justify-center py-16">
       <div className="w-16 h-16 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
       <p className="mt-4 text-lg font-semibold text-gray-600 dark:text-gray-300">{message || 'Generating your presentation...'}</p>
       <p className="text-sm text-gray-500 dark:text-gray-400">This may take a moment.</p>
    </div>
  );
};

export default LoadingSpinner;
