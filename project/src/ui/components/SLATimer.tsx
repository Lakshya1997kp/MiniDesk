import React, { useEffect, useState } from 'react';
import dayjs from 'dayjs';

export function SLATimer({ dueAt }: { dueAt: string }): JSX.Element {
  const [now, setNow] = useState(dayjs());
  useEffect(() => {
    const id = setInterval(() => setNow(dayjs()), 1000);
    return () => clearInterval(id);
  }, []);
  const due = dayjs(dueAt);
  const diffMs = due.diff(now);
  const breached = diffMs < 0;
  const abs = Math.abs(diffMs);
  const hours = Math.floor(abs / 3600000);
  const minutes = Math.floor((abs % 3600000) / 60000);
  const seconds = Math.floor((abs % 60000) / 1000);
  const text = `${hours}h ${minutes}m ${seconds}s`;
  return <span style={{ color: breached ? 'red' : 'inherit' }}>{breached ? `Breached by ${text}` : `Due in ${text}`}</span>;
}


