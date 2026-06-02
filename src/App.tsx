import { useState } from 'react';
import { useHashSectionScroll } from './hooks/useHashSectionScroll';
import { useScrollHashSync } from './hooks/useScrollHashSync';
import { useTheme } from './theme';
import AbortDemo from './components/AbortDemo';
import UploadDemo from './components/UploadDemo';
import BasicConfiguration from './components/BasicConfiguration';
import BasicDemo from './components/BasicDemo';
import MultipleInstances from './components/MultipleInstances';
import CacheDemo from './components/CacheDemo';
import CachePolicyDemo from './components/CachePolicyDemo';
import ComingSoonDemo from './components/ComingSoonDemo';
import Sidebar from './components/Sidebar';
import AppHeader from './components/AppHeader';
import { Toaster } from 'sonner';
import { ScrollSection } from './components/ScrollSection';

function App() {
  const { theme } = useTheme();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  useHashSectionScroll();
  useScrollHashSync();

  function toggleMobileMenu() {
    if (isMobileMenuOpen) {
      setIsMobileMenuOpen(false);
      return;
    }

    setIsMobileMenuOpen(true);
  }

  function closeMobileMenu() {
    setIsMobileMenuOpen(false);
  }

  return (
    <div className="relative min-h-screen max-w-7xl mx-auto text-fg px-4 sm:py-6 sm:px-6 lg:px-8">
      <AppHeader isMobileMenuOpen={isMobileMenuOpen} onToggleMobileMenu={toggleMobileMenu} />

      <div className="flex flex-col lg:flex-row lg:items-start lg:gap-4">
        <Sidebar isMobileMenuOpen={isMobileMenuOpen} onCloseMobileMenu={closeMobileMenu} />

        <div className="flex-1 min-w-0 gap-4 flex flex-col">
          <ScrollSection name="basic-configuration">
            <BasicConfiguration />
          </ScrollSection>
          <ScrollSection name="multiple-use-get">
            <MultipleInstances />
          </ScrollSection>
          <ScrollSection name="basic-usage">
            <BasicDemo />
          </ScrollSection>
          <ScrollSection name="caching">
            <CacheDemo />
          </ScrollSection>
          <ScrollSection name="cache-policies">
            <CachePolicyDemo />
          </ScrollSection>
          <ScrollSection name="abort-requests">
            <AbortDemo />
          </ScrollSection>
          <ScrollSection name="file-upload">
            <UploadDemo />
          </ScrollSection>
          <ScrollSection name="coming-soon">
            <ComingSoonDemo />
          </ScrollSection>
          <footer className="mt-16 py-8 border-t border-edge text-center text-muted text-sm">
            react-fetch-client demo app
          </footer>
        </div>
      </div>
      <Toaster theme={theme} />
    </div>
  );
}

export default App;
