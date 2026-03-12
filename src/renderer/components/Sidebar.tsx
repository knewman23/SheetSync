import React from 'react';
import type { Page } from '../App';

interface Props {
  currentPage: Page;
  onNavigate: (page: Page) => void;
}

const navItems: { page: Page; label: string; icon: string }[] = [
  { page: 'import', label: 'Import', icon: '📥' },
  { page: 'entry', label: 'Data Entry', icon: '✏️' },
  { page: 'data', label: 'Data Browser', icon: '📊' },
  { page: 'reports', label: 'Reports', icon: '📈' },
  { page: 'fields', label: 'Fields', icon: '⚙️' },
];

export default function Sidebar({ currentPage, onNavigate }: Props) {
  return (
    <div className="w-56 bg-gray-900 text-white flex flex-col">
      <div className="px-4 pt-8 pb-4">
        <h1 className="text-xl font-bold tracking-tight">SheetSync</h1>
        <p className="text-xs text-gray-400 mt-1">Spreadsheet Aggregator</p>
      </div>
      <nav className="flex-1 px-2">
        {navItems.map((item) => (
          <button
            key={item.page}
            onClick={() => onNavigate(item.page)}
            className={`w-full text-left px-3 py-2 rounded-lg mb-1 flex items-center gap-2 text-sm transition-colors ${
              currentPage === item.page
                ? 'bg-gray-700 text-white'
                : 'text-gray-300 hover:bg-gray-800 hover:text-white'
            }`}
          >
            <span>{item.icon}</span>
            {item.label}
          </button>
        ))}
      </nav>
      <div className="px-4 py-3 text-xs text-gray-500">v1.0.0</div>
    </div>
  );
}
