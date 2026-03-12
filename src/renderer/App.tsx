import React, { useState } from 'react';
import Sidebar from './components/Sidebar';
import ImportPage from './pages/ImportPage';
import DataBrowserPage from './pages/DataBrowserPage';
import FieldsPage from './pages/FieldsPage';
import DataEntryPage from './pages/DataEntryPage';
import ReportsPage from './pages/ReportsPage';

export type Page = 'import' | 'data' | 'fields' | 'entry' | 'reports';

export default function App() {
  const [page, setPage] = useState<Page>('import');

  return (
    <div className="flex h-screen">
      <Sidebar currentPage={page} onNavigate={setPage} />
      <main className="flex-1 overflow-auto p-6">
        {page === 'import' && <ImportPage />}
        {page === 'data' && <DataBrowserPage />}
        {page === 'fields' && <FieldsPage />}
        {page === 'entry' && <DataEntryPage />}
        {page === 'reports' && <ReportsPage />}
      </main>
    </div>
  );
}
