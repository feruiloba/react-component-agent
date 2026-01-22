'use client';

import { useState, useEffect } from 'react';
import { LocalizationDB, LocalizationEntry } from '../lib/database';

export default function LocalizationTable() {
  const [entries, setEntries] = useState<LocalizationEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const db = LocalizationDB.getInstance();

  const [editingCell, setEditingCell] = useState<{ entryId: string; field: string } | null>(null);
  const [editValue, setEditValue] = useState('');

  const handleEdit = (entryId: string, field: string, currentValue: string) => {
    setEditingCell({ entryId, field });
    setEditValue(currentValue);
  };

  const loadEntries = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await db.getAll();
      setEntries(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load entries');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!editingCell) return;
    
    try {
      await db.update(editingCell.entryId, editingCell.field, editValue);
      setEntries(prev => prev.map(entry => 
        entry.id === editingCell.entryId 
          ? { ...entry, [editingCell.field]: editValue }
          : entry
      ));
      setEditingCell(null);
      setEditValue('');
    } catch (error) {
      console.error('Failed to save:', error);
      setError(error instanceof Error ? error.message : 'Failed to save');
    }
  };

  const handleCancel = () => {
    setEditingCell(null);
    setEditValue('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSave();
    } else if (e.key === 'Escape') {
      handleCancel();
    }
  };

  const generateId = () => Date.now().toString() + Math.random().toString(36).substr(2, 9);

  const handleAddEntry = async () => {
    const newEntry: Omit<LocalizationEntry, 'created_at' | 'updated_at'> = {
      id: generateId(),
      key: 'new.key',
      en: '',
      es: '',
      fr: '',
      de: '',
      ja: '',
      zh: ''
    };

    try {
      await db.create(newEntry);
      setEntries(prev => [...prev, { ...newEntry, created_at: new Date().toISOString(), updated_at: new Date().toISOString() }].sort((a, b) => a.key.localeCompare(b.key)));
    } catch (error) {
      console.error('Failed to create entry:', error);
      setError(error instanceof Error ? error.message : 'Failed to create entry');
    }
  };

  const handleDeleteEntry = async (id: string) => {
    try {
      await db.delete(id);
      setEntries(prev => prev.filter(entry => entry.id !== id));
    } catch (error) {
      console.error('Failed to delete entry:', error);
      setError(error instanceof Error ? error.message : 'Failed to delete entry');
    }
  };

  useEffect(() => {
    loadEntries();
  }, []);

  const languages = [
    { code: 'en', name: 'English', flag: '🇺🇸' },
    { code: 'es', name: 'Español', flag: '🇪🇸' },
    { code: 'fr', name: 'Français', flag: '🇫🇷' },
    { code: 'de', name: 'Deutsch', flag: '🇩🇪' },
    { code: 'ja', name: '日本語', flag: '🇯🇵' },
    { code: 'zh', name: '中文', flag: '🇨🇳' },
  ];

  if (loading) {
    return (
      <div className="h-screen bg-white dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading localizations...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-screen bg-white dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center max-w-2xl mx-auto px-4">
          <div className="text-red-500 mb-4">
            <svg className="w-12 h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <p className="text-red-600 dark:text-red-400 font-medium mb-2">Failed to load localizations</p>
          <div className="text-gray-600 dark:text-gray-400 text-sm whitespace-pre-line text-left bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
            {error}
          </div>
          <div className="mt-4">
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors cursor-pointer"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full bg-white dark:bg-gray-900 flex flex-col overflow-hidden">
      {/* Header */}
      <div className="border-b border-gray-200 dark:border-gray-700 px-4 py-2 flex-shrink-0">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-semibold text-gray-900 dark:text-white">
            Localization <span className="text-sm font-normal text-gray-500">({entries.length} keys)</span>
          </h1>
          <button
            className="flex items-center gap-1 px-3 py-1.5 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 transition-colors cursor-pointer"
            onClick={handleAddEntry}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Add
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto">
        <table className="w-full">
          <thead className="sticky top-0 bg-gray-50 dark:bg-gray-800 z-10">
            <tr className="border-b border-gray-200 dark:border-gray-600">
              <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider whitespace-nowrap">
                Key
              </th>
              {languages.map(lang => (
                <th key={lang.code} className="px-3 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider whitespace-nowrap">
                  <span title={lang.name}>{lang.flag} {lang.code.toUpperCase()}</span>
                </th>
              ))}
              <th className="px-3 py-2 w-10">
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
            {entries.map((entry) => (
              <tr
                key={entry.id}
                className="hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                <td className="px-3 py-2 font-mono text-sm text-gray-900 dark:text-white whitespace-nowrap">
                  {editingCell?.entryId === entry.id && editingCell?.field === 'key' ? (
                    <input
                      type="text"
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      onKeyDown={handleKeyDown}
                      onBlur={handleSave}
                      className="w-full px-2 py-1 text-sm font-mono bg-white dark:bg-gray-700 border border-blue-300 dark:border-blue-600 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                      autoFocus
                    />
                  ) : (
                    <div
                      className="cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 rounded px-1 py-0.5"
                      onClick={() => handleEdit(entry.id, 'key', entry.key)}
                    >
                      {entry.key}
                    </div>
                  )}
                </td>
                {languages.map(lang => (
                  <td key={lang.code} className="px-3 py-2 text-sm text-gray-900 dark:text-white max-w-[150px]">
                    {editingCell?.entryId === entry.id && editingCell?.field === lang.code ? (
                      <input
                        type="text"
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        onKeyDown={handleKeyDown}
                        onBlur={handleSave}
                        className="w-full px-2 py-1 text-sm bg-white dark:bg-gray-700 border border-blue-300 dark:border-blue-600 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                        autoFocus
                      />
                    ) : (
                      <div
                        className="cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 rounded px-1 py-0.5 truncate"
                        onClick={() => handleEdit(entry.id, lang.code, entry[lang.code as keyof LocalizationEntry] as string)}
                        title={entry[lang.code as keyof LocalizationEntry] as string}
                      >
                        {entry[lang.code as keyof LocalizationEntry] || (
                          <span className="text-gray-400 dark:text-gray-500 italic">—</span>
                        )}
                      </div>
                    )}
                  </td>
                ))}
                <td className="px-3 py-2">
                  <button
                    className="p-1 text-gray-400 hover:text-red-600 dark:text-gray-500 dark:hover:text-red-400 transition-colors cursor-pointer"
                    onClick={() => handleDeleteEntry(entry.id)}
                    title="Delete entry"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}