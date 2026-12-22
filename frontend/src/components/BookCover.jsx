import { useState } from 'react';
import { Sunrise } from 'lucide-react';

export default function BookCover({ book, compact = false }) {
  const [failedCover, setFailedCover] = useState(null);
  const hasImage = book.cover && failedCover !== book.cover;
  const colors = ['ocean', 'midnight', 'fern', 'plum', 'copper'];
  const tone = colors[(book.id ?? 0) % colors.length];

  return <div className={`cover-stage ${tone} ${compact ? 'compact' : ''}`} aria-hidden="true">
    {hasImage ? (
      <img src={book.cover} alt="" loading="lazy" referrerPolicy="no-referrer"
        onError={() => setFailedCover(book.cover)} />
    ) : (
      <div className="cloth-cover">
        <div className="cover-frame">
          <Sunrise />
          <strong className={book.title.length > 16 ? 'long-title' : ''}>{book.title}</strong>
          <span>{book.author}</span>
        </div>
      </div>
    )}
  </div>;
}
