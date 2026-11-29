import React, {useState} from 'react';
import {Plane} from 'lucide-react';
import {EDITORIAL_IMAGES, type EditorialImageSlot} from '../lib/editorialImages';

interface EditorialImageProps {
  slot: EditorialImageSlot;
  alt: string;
  caption?: string;
  className?: string;
}

export const EditorialImage: React.FC<EditorialImageProps> = ({
  slot,
  alt,
  caption,
  className = '',
}) => {
  const [failed, setFailed] = useState(false);
  const src = EDITORIAL_IMAGES[slot];

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950 p-6 text-center text-slate-300 ${className}`}
      >
        <Plane className="h-8 w-8 text-sky-400/80" aria-hidden="true" />
        <p className="mt-3 max-w-xs text-xs font-medium text-slate-300">{caption || alt}</p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
