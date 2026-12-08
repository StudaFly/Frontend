import { useEffect, useState } from 'react';

/** Current time, refreshed every minute so the step windows move on their own. */
export function useNow(refreshMs = 60_000): Date {
    const [now, setNow] = useState(() => new Date());

    useEffect(() => {
        const timer = setInterval(() => setNow(new Date()), refreshMs);
        return () => clearInterval(timer);
    }, [refreshMs]);

    return now;
}
