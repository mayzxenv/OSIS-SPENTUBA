import { BrowserRouter as Router, Routes, Route, useLocation } from "react-router-dom";

import HomePage from "@/react-app/pages/Home";
import AlbumKegiatan from "@/react-app/pages/AlbumKegiatan";
import StrukturOrganisasi from "@/react-app/pages/StrukturOrganisasi";
import Apresiasi from "@/react-app/pages/Apresiasi";
import BankIde from "@/react-app/pages/BankIde";
import Forum from "@/react-app/pages/Forum";
import AdminPanel from "@/react-app/pages/AdminPanel";
import Informasi from "@/react-app/pages/Informasi";
import RuangPribadi from "@/react-app/pages/RuangPribadi";
import Contact from "@/react-app/pages/Contact";
import {
  PanduanPenggunaan,
  FAQ,
  KebijakanPrivasi,
  SyaratKetentuan,
  LaporMasalah,
} from "@/react-app/pages/InfoPages";

import { useEffect, useState } from 'react';
import { ThemeContext, Theme } from '@/react-app/theme';
import Footer from './components/Footer';

function ScrollReveal() {
  const { pathname } = useLocation();

  useEffect(() => {
    const targets = '.manga-world section, .manga-world article, .manga-world [class*="rounded-2xl"][class*="border"]';
    const revealObserver = 'IntersectionObserver' in window
      ? new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => revealElement(entry.target));
          },
          { threshold: 0.08, rootMargin: '0px 0px -32px 0px' },
        )
      : null;

    const revealElement = (element: Element) => {
      element.classList.add('is-visible');
      revealObserver?.unobserve(element);
    };

    const isInView = (element: HTMLElement) => {
      const bounds = element.getBoundingClientRect();
      return bounds.top < window.innerHeight - 32 && bounds.bottom > 0;
    };

    const revealVisibleTargets = () => {
      if (document.visibilityState === 'hidden') return;
      document.querySelectorAll<HTMLElement>('.manga-world .scroll-reveal:not(.is-visible)').forEach((element) => {
        if (isInView(element)) revealElement(element);
      });
    };

    const app = document.querySelector('.manga-world');
    if (document.visibilityState !== 'hidden') app?.classList.add('scroll-reveal-enabled');

    const observeTargets = () => {
      document.querySelectorAll<HTMLElement>(targets).forEach((element) => {
        if (!element.classList.contains('scroll-reveal')) {
          element.classList.add('scroll-reveal');
          if (isInView(element) && document.visibilityState !== 'hidden') {
            revealElement(element);
          } else {
            revealObserver?.observe(element);
          }
        }
      });
    };

    observeTargets();

    let frameRequested = false;
    const handleViewportChange = () => {
      if (frameRequested) return;
      frameRequested = true;
      window.requestAnimationFrame(() => {
        frameRequested = false;
        revealVisibleTargets();
      });
    };

    const contentObserver = new MutationObserver(observeTargets);
    if (app) contentObserver.observe(app, { childList: true, subtree: true });
    window.addEventListener('scroll', handleViewportChange, { passive: true });
    window.addEventListener('resize', handleViewportChange);
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') return;
      app?.classList.add('scroll-reveal-enabled');
      revealVisibleTargets();
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      contentObserver.disconnect();
      revealObserver?.disconnect();
      window.removeEventListener('scroll', handleViewportChange);
      window.removeEventListener('resize', handleViewportChange);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [pathname]);

  return null;
}

export default function App() {
  const [theme, setTheme] = useState<Theme>(() => {
    return localStorage.getItem('osis_theme') === 'dark' ? 'dark' : 'light';
  });

  useEffect(() => {
    localStorage.setItem('osis_theme', theme);
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      <Router>
        <ScrollReveal />
        <div className="manga-world min-h-screen flex flex-col bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100">
          <main className="flex-grow">
            <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/album-kegiatan" element={<AlbumKegiatan />} />
            <Route path="/struktur-organisasi" element={<StrukturOrganisasi />} />
            <Route path="/apresiasi" element={<Apresiasi />} />
            <Route path="/bank-ide" element={<BankIde />} />
            <Route path="/forum" element={<Forum />} />
            <Route path="/admin" element={<AdminPanel />} />
            <Route path="/informasi" element={<Informasi />} />
            <Route path="/ruang-pribadi" element={<RuangPribadi />} />
            <Route path="/panduan" element={<PanduanPenggunaan />} />
            <Route path="/faq" element={<FAQ />} />
            <Route path="/privasi" element={<KebijakanPrivasi />} />
            <Route path="/syarat" element={<SyaratKetentuan />} />
            <Route path="/lapor" element={<LaporMasalah />} />
            <Route path="/kontak" element={<Contact />} />
              </Routes>
            </main>

            <Footer />
        </div>
      </Router>
    </ThemeContext.Provider>
  );
}
