import { useEffect, useRef } from 'react';

/** Runs `onReturn` when the tab is shown again, to pick up what was changed on another device. */
export function useOnTabReturn(onReturn: () => void) {
    const latest = useRef(onReturn);
    useEffect(() => {
        latest.current = onReturn;
    });
    useEffect(() => {
        const handle = () => {
            if (document.visibilityState === 'visible') latest.current();
        };
        document.addEventListener('visibilitychange', handle);
        return () => document.removeEventListener('visibilitychange', handle);
    }, []);
}
