'use client';

import { useState, useCallback } from 'react';
import SideNav from './components/SideNav';
import Editor from './components/Editor';
import LocalizationTable from './components/LocalizationTable';
import SavedComponentsList from './components/SavedComponentsList';
import { SavedComponent } from './lib/database';

export default function Home() {
  const [currentPage, setCurrentPage] = useState<'editor' | 'localization' | 'components'>('editor');
  const [loadedComponent, setLoadedComponent] = useState<SavedComponent | null>(null);

  const handleLoadComponent = useCallback((component: SavedComponent) => {
    setLoadedComponent(component);
    setCurrentPage('editor');
  }, []);

  const handlePageChange = useCallback((page: 'editor' | 'localization' | 'components') => {
    // Clear loaded component when navigating away from editor
    if (page !== 'editor') {
      setLoadedComponent(null);
    }
    setCurrentPage(page);
  }, []);

  return (
    <div className="flex h-screen">
      <SideNav currentPage={currentPage} onPageChange={handlePageChange} />

      <main className="flex-1 ml-64 h-screen overflow-hidden">
        {/* Keep Editor mounted to preserve state, just hide it */}
        <div className={currentPage === 'editor' ? 'h-full' : 'hidden'}>
          <Editor loadedComponent={loadedComponent} isActive={currentPage === 'editor'} />
        </div>
        {currentPage === 'localization' && <LocalizationTable />}
        {currentPage === 'components' && (
          <SavedComponentsList onLoadComponent={handleLoadComponent} />
        )}
      </main>
    </div>
  );
}
