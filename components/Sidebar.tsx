
import React from 'react';
import { HistoryItem } from '../types';
import { Clock, Plus, Trash2, Layout } from 'lucide-react';

interface SidebarProps {
  history: HistoryItem[];
  onSelectHistory: (item: HistoryItem) => void;
  onNewPresentation: () => void;
  onDeleteHistory: (id: string, e: React.MouseEvent) => void;
  currentId?: string;
  isOpen: boolean;
  toggleSidebar: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ 
  history, 
  onSelectHistory, 
  onNewPresentation, 
  onDeleteHistory,
  currentId,
  isOpen,
  toggleSidebar
}) => {
  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-20 lg:hidden"
          onClick={toggleSidebar}
        />
      )}

      <aside className={`fixed lg:static inset-y-0 left-0 z-30 w-64 bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800 transform transition-transform duration-300 ease-in-out ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'} flex flex-col`}>
        <div className="p-4 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between">
            <div className="flex items-center gap-2 font-bold text-gray-800 dark:text-white">
                <Layout className="w-6 h-6 text-indigo-600" />
                <span>PresentAI</span>
            </div>
        </div>

        <div className="p-4">
            <button 
                onClick={() => {
                    onNewPresentation();
                    if (window.innerWidth < 1024) toggleSidebar();
                }}
                className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 px-4 rounded-lg transition-colors shadow-sm font-medium text-sm"
            >
                <Plus size={18} />
                New Presentation
            </button>
        </div>

        <div className="flex-1 overflow-y-auto px-2 py-2 space-y-1 custom-scrollbar">
            {history.length === 0 ? (
                <div className="text-center py-10 px-4">
                    <Clock className="w-8 h-8 mx-auto text-gray-300 dark:text-gray-600 mb-2" />
                    <p className="text-sm text-gray-400 dark:text-gray-500">No history yet</p>
                </div>
            ) : (
                <div className="space-y-4">
                    <div className="px-3">
                        <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Recent Works</h3>
                    </div>
                    <ul className="space-y-1">
                        {history.map((item) => (
                            <li key={item.id}>
                                <button
                                    onClick={() => {
                                        onSelectHistory(item);
                                        if (window.innerWidth < 1024) toggleSidebar();
                                    }}
                                    className={`w-full text-left flex items-center justify-between group px-3 py-2.5 rounded-lg text-sm transition-colors ${
                                        currentId === item.id 
                                        ? 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300' 
                                        : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                                    }`}
                                >
                                    <div className="truncate flex-1 pr-2">
                                        <div className="font-medium truncate">{item.title}</div>
                                        <div className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
                                            {new Date(item.timestamp).toLocaleDateString()}
                                        </div>
                                    </div>
                                    <div 
                                        onClick={(e) => onDeleteHistory(item.id, e)}
                                        className="opacity-0 group-hover:opacity-100 p-1.5 rounded-md hover:bg-red-100 hover:text-red-600 dark:hover:bg-red-900/30 dark:hover:text-red-400 transition-all cursor-pointer"
                                        title="Delete"
                                    >
                                        <Trash2 size={14} />
                                    </div>
                                </button>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
        
        <div className="p-4 border-t border-gray-200 dark:border-gray-800 text-xs text-center text-gray-400">
             Powered by Gemini 2.5 Flash
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
