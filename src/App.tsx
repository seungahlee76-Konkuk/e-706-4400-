/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import Chooser from './sections/Chooser';
import StoreHero from './sections/StoreHero';
import StoreCalendar from './sections/StoreCalendar';
import StoreUnits from './sections/StoreUnits';
import StoreOverview from './sections/StoreOverview';
import StoreLocation from './sections/StoreLocation';
import OfficetelOverview from './sections/OfficetelOverview';
import OfficetelPeople from './sections/OfficetelPeople';
import OfficetelUnits from './sections/OfficetelUnits';
import OfficetelHero from './sections/OfficetelHero';
import OfficetelTerms from './sections/OfficetelTerms';
import OfficetelQuick from './sections/OfficetelQuick';
import PrivacyPolicy from './sections/PrivacyPolicy';
import ContactForm from './sections/ContactForm';
import QuickMenu from './components/ui/QuickMenu';
import SideSwitch from './components/ui/SideSwitch';
import AdminDashboard from './components/ui/AdminDashboard';
import StickyBottomForm from './components/ui/StickyBottomForm';
import { navigate, getCurrentPath, useIsChooserView, usePath } from './lib/router';
import { isOtHost, isStoreHost } from './lib/site';
import { ROUTE_META } from './lib/seoRoutes';

const LEGACY_HASH_ROUTES: Record<string, string> = {
  '#md': '/store#units',
  '#location': '/store/location',
  '#overview': '/store/overview',
  '#officetel': '/officetel',
  '#contact': '/store#contact',
};

export default function App() {
  const path = usePath();
  const isChooserQuery = useIsChooserView();
  // 상가 주소와 오피스텔 주소에서는 고르는 화면 없이 바로 각자 첫 화면 (미리보기에서만 고르는 화면 유지)
  const isSplitHost = isStoreHost() || isOtHost();
  const isChooserView = !isSplitHost && (isChooserQuery || path === '/');
  const [isAdminOpen, setIsAdminOpen] = useState(false);

  // Redirect legacy hash URLs on "/" and fallback unknown non-root paths to "/store"
  useEffect(() => {
    const checkLegacyHash = () => {
      if (isChooserView) return false;
      const normalized = getCurrentPath();
      const currentHash = window.location.hash;
      if (normalized === '/' && currentHash && LEGACY_HASH_ROUTES[currentHash]) {
        navigate(LEGACY_HASH_ROUTES[currentHash], { replace: true });
        return true;
      }
      return false;
    };

    if (!checkLegacyHash() && !isChooserView && (path === '/' ? isSplitHost : !ROUTE_META[path])) {
      navigate(isOtHost() ? '/officetel' : '/store', { replace: true });
    }

    window.addEventListener('hashchange', checkLegacyHash);
    return () => {
      window.removeEventListener('hashchange', checkLegacyHash);
    };
  }, [path, isChooserView, isSplitHost]);

  // Update document.title, canonical, description, OpenGraph, and Twitter metadata per route
  useEffect(() => {
    const meta = isChooserView ? ROUTE_META['/'] : (ROUTE_META[path] || ROUTE_META['/store']);
    document.title = meta.title;

    const canonicalEl = document.querySelector('link[rel="canonical"]');
    if (canonicalEl) {
      canonicalEl.setAttribute('href', meta.canonical);
    }

    const setMetaContent = (selector: string, content: string) => {
      const el = document.querySelector(selector);
      if (el) el.setAttribute('content', content);
    };

    setMetaContent('meta[name="description"]', meta.description);
    setMetaContent('meta[property="og:title"]', meta.title);
    setMetaContent('meta[property="og:description"]', meta.description);
    setMetaContent('meta[property="og:image"]', meta.image);
    setMetaContent('meta[property="og:url"]', meta.canonical);
    setMetaContent('meta[name="twitter:title"]', meta.title);
    setMetaContent('meta[name="twitter:description"]', meta.description);
    setMetaContent('meta[name="twitter:image"]', meta.image);
  }, [path, isChooserView]);

  // Scroll to initial hash on direct page load (e.g., /store#md or /officetel#contact)
  useEffect(() => {
    if (isChooserView) return;
    const hash = window.location.hash.replace(/^#/, '');
    if (!hash || LEGACY_HASH_ROUTES[`#${hash}`]) return;
    const timer = window.setTimeout(() => {
      const el = document.getElementById(hash);
      if (el) {
        const navEl = document.querySelector('nav');
        const headerHeight = navEl ? navEl.getBoundingClientRect().height : 76;
        const y = el.getBoundingClientRect().top + window.scrollY - headerHeight;
        window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
      }
    }, 80);
    return () => window.clearTimeout(timer);
  }, [path, isChooserView]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Robust detection for modifier + Shift + (A, K, Q, or Z)
      const keyUpper = e.key.toUpperCase();
      const isTargetKey = 
        keyUpper === 'A' || 
        keyUpper === 'K' || 
        keyUpper === 'Q' || 
        keyUpper === 'Z' || 
        e.key === 'ㅁ' || // Korean IME 'A' mapping
        e.key === 'ㅏ' || // Korean IME 'K' mapping
        e.key === 'ㅂ' || // Korean IME 'Q' mapping
        e.key === 'ㅋ' || // Korean IME 'Z' mapping
        e.keyCode === 65 || // A
        e.keyCode === 75 || // K
        e.keyCode === 81 || // Q
        e.keyCode === 90;   // Z
        
      const hasModifiers = e.ctrlKey || e.altKey || e.metaKey;
      
      if (hasModifiers && e.shiftKey && isTargetKey) {
        // Prevent action on mobile screens
        if (window.innerWidth < 1024) {
          return;
        }
        // Prevent action when user is typing inside an input/textarea
        const activeEl = document.activeElement;
        if (activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA')) {
          return;
        }
        e.preventDefault();
        setIsAdminOpen((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const renderPage = () => {
    if (isChooserView) {
      return (
        <div className="pt-[65px] md:pt-[72px]">
          <Chooser />
        </div>
      );
    }

    if (path === '/store/location') {
      return (
        <div className="pt-[72px] md:pt-[76px]">
          <StoreLocation />
        </div>
      );
    }

    if (path === '/store/overview') {
      return (
        <div className="pt-[72px] md:pt-[76px]">
          <StoreOverview />
        </div>
      );
    }

    if (path === '/officetel/units') {
      return (
        <div className="pt-[72px] md:pt-[76px]">
          <OfficetelUnits />
        </div>
      );
    }

    if (path === '/officetel/overview') {
      return (
        <div className="pt-[72px] md:pt-[76px]">
          <OfficetelOverview />
        </div>
      );
    }

    if (path === '/officetel/people') {
      return (
        <div className="pt-[72px] md:pt-[76px]">
          <OfficetelPeople />
        </div>
      );
    }

    if (path === '/officetel') {
      return (
        <div className="pt-[65px] md:pt-[72px]">
          <OfficetelHero />
          <OfficetelTerms />
          <OfficetelQuick />
          <div className="h-2.5 md:h-px bg-[#ECEFF1] md:bg-gray-200 border-t border-b border-gray-200/50 md:border-b-0 w-full" />
          <ContactForm />
        </div>
      );
    }

    if (path === '/privacy') {
      return (
        <div className="pt-[65px] md:pt-[72px]">
          <PrivacyPolicy />
        </div>
      );
    }

    // Default "/store" (and fallback for unknown routes)
    return (
      <div className="pt-[65px] md:pt-[72px]">
        <StoreHero />
        <StoreCalendar />
        <div className="bg-white">
          <StoreUnits />
        </div>
        <div className="h-2.5 md:h-px bg-[#ECEFF1] md:bg-gray-200 border-t border-b border-gray-200/50 md:border-b-0 w-full" />
        <ContactForm />
      </div>
    );
  };

  const isHome = isChooserView;
  const isPrivacy = !isHome && path === '/privacy';

  return (
    <div className="min-h-screen bg-[#F5F5F0] font-sans text-gray-900 overflow-x-clip pb-0">
      <Navbar />
      
      <main className="bg-[#F5F5F0]">
        {renderPage()}
      </main>

      <Footer onAdminOpen={() => {
        if (window.innerWidth >= 1024) {
          setIsAdminOpen(true);
        }
      }} />
      {/* 상가·오피스텔 주소를 나눈 뒤로 화면 옆 전환 버튼은 미리보기에서만 보임 (메뉴 안 '오피스텔 보기' 링크는 유지) */}
      {!isSplitHost && !isHome && !isPrivacy && (
        path.startsWith('/officetel') ? (
          <SideSwitch to="/store" label="상가" side="left" onNavigate={navigate} />
        ) : (
          <SideSwitch to="/officetel" label="오피스텔" side="right" onNavigate={navigate} />
        )
      )}
      {isHome && <QuickMenu />}
      {!isPrivacy && <StickyBottomForm />}

      <AdminDashboard isOpen={isAdminOpen} onClose={() => setIsAdminOpen(false)} />
    </div>
  );
}
