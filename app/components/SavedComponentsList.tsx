'use client';

import { useState, useEffect, useCallback } from 'react';
import { ComponentDB, SavedComponent } from '../lib/database';

interface SavedComponentsListProps {
  onLoadComponent: (component: SavedComponent) => void;
}

export default function SavedComponentsList({ onLoadComponent }: SavedComponentsListProps) {
  const [components, setComponents] = useState<SavedComponent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ id: string; field: 'name' | 'prompt' } | null>(null);
  const [editValue, setEditValue] = useState('');

  const handleStartEdit = (id: string, field: 'name' | 'prompt', value: string) => {
    setEditing({ id, field });
    setEditValue(value || '');
  };

  const handleSaveEdit = async () => {
    if (!editing) return;
    const db = ComponentDB.getInstance();
    try {
      await db.update(editing.id, { [editing.field]: editValue });
      setComponents(prev => prev.map(c =>
        c.id === editing.id ? { ...c, [editing.field]: editValue } : c
      ));
      setEditing(null);
      setEditValue('');
    } catch (err) {
      console.error('Failed to update component:', err);
      setError(err instanceof Error ? err.message : 'Failed to update component');
    }
  };

  const handleCancelEdit = () => {
    setEditing(null);
    setEditValue('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSaveEdit();
    } else if (e.key === 'Escape') {
      handleCancelEdit();
    }
  };

  const loadComponents = useCallback(async () => {
    const db = ComponentDB.getInstance();
    try {
      setLoading(true);
      setError(null);
      const data = await db.getAll();
      setComponents(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load components');
    } finally {
      setLoading(false);
    }
  }, []);

  const handleDelete = async (id: string) => {
    const db = ComponentDB.getInstance();
    try {
      await db.delete(id);
      setComponents(prev => prev.filter(c => c.id !== id));
      setDeleteConfirm(null);
    } catch (err) {
      console.error('Failed to delete component:', err);
      setError(err instanceof Error ? err.message : 'Failed to delete component');
    }
  };

  useEffect(() => {
    loadComponents();
  }, [loadComponents]);

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'Unknown date';
    // SQLite stores dates as UTC, append 'Z' if not present to ensure proper parsing
    const normalizedDate = dateString.includes('Z') || dateString.includes('+')
      ? dateString
      : dateString + 'Z';
    return new Date(normalizedDate).toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="h-screen bg-white dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading saved components...</p>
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
          <p className="text-red-600 dark:text-red-400 font-medium mb-2">Failed to load components</p>
          <div className="text-gray-600 dark:text-gray-400 text-sm whitespace-pre-line text-left bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
            {error}
          </div>
          <div className="mt-4">
            <button
              onClick={() => loadComponents()}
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
    <div className="h-screen bg-white dark:bg-gray-900 flex flex-col">
      {/* Header */}
      <div className="border-b border-gray-200 dark:border-gray-700 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900 dark:text-white">Saved Components</h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              {components.length === 0
                ? 'No components saved yet. Create one in the Editor!'
                : `${components.length} component${components.length === 1 ? '' : 's'} saved`}
            </p>
          </div>
        </div>
      </div>

      {/* Components Grid */}
      <div className="flex-1 p-6 overflow-auto">
        {components.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <svg className="w-16 h-16 text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">No saved components</h3>
            <p className="text-gray-500 dark:text-gray-400 max-w-sm">
              Create a component in the Editor and save it to see it here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {components.map((component) => (
              <div
                key={component.id}
                className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:shadow-lg transition-shadow"
              >
                <div className="flex items-start justify-between mb-3">
                  {editing?.id === component.id && editing?.field === 'name' ? (
                    <input
                      type="text"
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      onKeyDown={handleKeyDown}
                      onBlur={handleSaveEdit}
                      className="flex-1 mr-2 px-2 py-1 text-sm font-semibold bg-white dark:bg-gray-700 border border-blue-300 dark:border-blue-600 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                      autoFocus
                    />
                  ) : (
                    <h3
                      className="font-semibold text-gray-900 dark:text-white truncate flex-1 mr-2 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 rounded px-1 -mx-1"
                      onClick={() => handleStartEdit(component.id, 'name', component.name)}
                      title="Click to edit name"
                    >
                      {component.name}
                    </h3>
                  )}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setDeleteConfirm(component.id);
                    }}
                    className="p-1 text-gray-400 hover:text-red-600 dark:text-gray-500 dark:hover:text-red-400 transition-colors cursor-pointer"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>

                {editing?.id === component.id && editing?.field === 'prompt' ? (
                  <textarea
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    onKeyDown={handleKeyDown}
                    onBlur={handleSaveEdit}
                    className="w-full mb-3 px-2 py-1 text-sm bg-white dark:bg-gray-700 border border-blue-300 dark:border-blue-600 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                    rows={2}
                    autoFocus
                  />
                ) : (
                  <p
                    className="text-sm text-gray-500 dark:text-gray-400 mb-3 line-clamp-2 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 rounded px-1 -mx-1"
                    onClick={() => handleStartEdit(component.id, 'prompt', component.prompt)}
                    title="Click to edit description"
                  >
                    {component.prompt || 'Click to add description'}
                  </p>
                )}

                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-400 dark:text-gray-500">
                    {formatDate(component.updated_at)}
                  </span>
                  <button
                    onClick={() => onLoadComponent(component)}
                    className="px-3 py-1.5 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors cursor-pointer"
                  >
                    Load
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 w-full max-w-sm mx-4">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
              Delete Component?
            </h2>
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              This action cannot be undone. The component will be permanently deleted.
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(deleteConfirm)}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
