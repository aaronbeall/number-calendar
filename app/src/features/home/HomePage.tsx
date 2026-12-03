import { IntroLanding } from '@/pages/IntroLanding';
import { useEffect, useState } from 'react';
import { getStoredCalendarCount, setStoredCalendarCount } from '@/lib/site';
import { countSavedCalendars } from './countSavedCalendars';

/**
 * The homepage, with the number of calendars already saved in this browser (0 for new visitors).
 * Starts from the count the app mirrored into localStorage so "Open your data" shows on first paint,
 * then confirms it against IndexedDB.
 */
export function HomePage() {
  const [datasetCount, setDatasetCount] = useState(getStoredCalendarCount);
  useEffect(() => {
    countSavedCalendars().then(count => {
      if (count === null) return;
      setDatasetCount(count);
      setStoredCalendarCount(count);
    });
  }, []);
  return <IntroLanding datasetCount={datasetCount} />;
}
