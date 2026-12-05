import { useState, type ReactNode } from 'react';
import { BookOpen } from 'lucide-react';
import type { Buch } from '../typen/buch';

interface BuchkartenProps {
  buch: Buch;
  aktionen: ReactNode;
}

export default function Buchkarte({ buch, aktionen }: BuchkartenProps) {
  const [coverFehlt, setCoverFehlt] = useState(false);
  return (
    <article className="buchkarte">
      <div className="cover">
        <BookOpen size={32} aria-hidden="true" />
        {buch.cover && !coverFehlt && (
          <img src={`https://covers.openlibrary.org/b/id/${buch.cover}-M.jpg?default=false`}
            loading="lazy" alt="" onError={() => setCoverFehlt(true)} width={104} height={156} />
        )}
      </div>
      <div className="buchkarte-inhalt">
        <h3><a href={`https://openlibrary.org/works/${buch.id}`} target="_blank" rel="noopener noreferrer">{buch.titel}</a></h3>
        <p>{buch.autor}{buch.jahr !== undefined ? ` · ${buch.jahr}` : ''}</p>
        <div className="buchaktionen">{aktionen}</div>
      </div>
    </article>
  );
}
