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

  const handleComponentLoaded = useCallback(() => {
    setLoadedComponent(null);
  }, []);

  return (
    <div className="flex h-screen">
      <SideNav currentPage={currentPage} onPageChange={setCurrentPage} />

      <main className="flex-1 ml-64">
        {currentPage === 'editor' && (
          <Editor
            loadedComponent={loadedComponent}
            onComponentLoaded={handleComponentLoaded}
          />
        )}
        {currentPage === 'localization' && <LocalizationTable />}
        {currentPage === 'components' && (
          <SavedComponentsList onLoadComponent={handleLoadComponent} />
        )}
      </main>
    </div>
  );
}
