import React from 'react';

interface Props {
  nextOffset: number | null;
  onNext: () => void;
  hasPrev: boolean;
  onPrev: () => void;
}

export function Pagination({ nextOffset, onNext, hasPrev, onPrev }: Props): JSX.Element {
  return (
    <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
      <button onClick={onPrev} disabled={!hasPrev}>Prev</button>
      <button onClick={onNext} disabled={nextOffset == null}>Next</button>
    </div>
  );
}


