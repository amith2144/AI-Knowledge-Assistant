import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from '@/components/ThemeProvider';
import Navigation from '@/components/Navigation';
import HomePage from '@/pages/HomePage';
import ChatPage from '@/pages/ChatPage';
import DocumentsPage from '@/pages/DocumentsPage';
import SearchPage from '@/pages/SearchPage';
import PinnedDocsPage from '@/pages/PinnedDocsPage';
import SettingsPage from '@/pages/SettingsPage';
import CollectionsPage from '@/pages/CollectionsPage';

const queryClient = new QueryClient();

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="system" storageKey="ai-knowledge-theme">
        <BrowserRouter>
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              height: '100dvh',
              overflow: 'hidden',
            }}
          >
            {/* Fixed global navigation */}
            <Navigation />

            {/* Page content — below the nav */}
            <main
              style={{
                flex: 1,
                overflow: 'hidden',
                paddingTop: 'var(--nav-height)',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <Routes>
                <Route path="/"             element={<HomePage />} />
                <Route path="/chat"         element={<ChatPage />} />
                <Route path="/chat/:chatId" element={<ChatPage />} />
                <Route path="/documents"    element={<DocumentsPage />} />
                <Route path="/search"       element={<SearchPage />} />
                <Route path="/pinned"       element={<PinnedDocsPage />} />
                <Route path="/collections"  element={<CollectionsPage />} />
                <Route path="/settings"     element={<SettingsPage />} />
              </Routes>
            </main>
          </div>
        </BrowserRouter>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
