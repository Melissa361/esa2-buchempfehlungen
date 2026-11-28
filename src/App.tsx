import { lazy, Suspense, useEffect, useState } from 'react';
import { BookOpen, LibraryBig, Search, Sparkles } from 'lucide-react';
import { Link, Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { useBuchsuche } from './hooks/useBuchsuche';
import { useLeseregal } from './hooks/useLeseregal';
import Entdecken from './seiten/Entdecken';

const Regal = lazy(() => import('./seiten/Regal'));
const Leseberatung = lazy(() => import('./seiten/Leseberatung'));

export default function App() {
  const [suchbegriff, setSuchbegriff] = useState('');
  const suche = useBuchsuche(suchbegriff);
  const leseregal = useLeseregal();
  const { pathname } = useLocation();
  useEffect(() => {
    const titel = pathname === '/regal' ? 'Mein Regal' : pathname === '/leseberatung' ? 'Leseberatung' : 'Entdecken';
    document.title = `${titel} · Zwischen den Zeilen`;
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <>
      <a className="sprung" href="#inhalt">Zum Inhalt</a>
      <header className="kopf">
        <div className="rahmen kopf-inhalt">
          <Link to="/" className="marke">
            <span className="marke-icon"><BookOpen size={23} aria-hidden="true" /></span>
            Zwischen den Zeilen
          </Link>
          <nav aria-label="Hauptnavigation">
            <NavLink to="/" end><Search size={17} aria-hidden="true" /> Entdecken</NavLink>
            <NavLink to="/regal"><LibraryBig size={17} aria-hidden="true" /> Mein Regal</NavLink>
            <NavLink to="/leseberatung"><Sparkles size={17} aria-hidden="true" /> Leseberatung</NavLink>
          </nav>
        </div>
      </header>
      <main id="inhalt" tabIndex={-1}>
        <Suspense fallback={<p className="rahmen seite" role="status">Die Seite wird geladen …</p>}>
          <Routes>
            <Route path="/" element={<Entdecken suchbegriff={suchbegriff} suche={suche} leseregal={leseregal}
              suchen={begriff => begriff === suchbegriff ? suche.erneutSuchen() : setSuchbegriff(begriff)} />} />
            <Route path="/regal" element={<Regal leseregal={leseregal} />} />
            <Route path="/leseberatung" element={<Leseberatung leseregal={leseregal}
              treffer={suche.zustand.art === 'erfolg' ? suche.zustand.buecher : []} />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>
      <footer className="fuss">
        <div className="rahmen fuss-inhalt">
          <span>Zwischen den Zeilen · Front-End Development</span>
          <a href="https://openlibrary.org/">Buchdaten von Open Library</a>
        </div>
      </footer>
    </>
  );
}
