import { useCallback, useState } from 'react';

export const checkedStepsStorageKey = (mobilityId: string) => `studafly.jourj.${mobilityId}`;

function readChecked(mobilityId: string | undefined): Set<string> {
    if (!mobilityId) return new Set();
    try {
        const stored: unknown = JSON.parse(localStorage.getItem(checkedStepsStorageKey(mobilityId)) ?? '[]');
        return new Set(Array.isArray(stored) ? stored.filter((id): id is string => typeof id === 'string') : []);
    } catch {
        return new Set();
    }
}

function writeChecked(mobilityId: string, checked: Set<string>) {
    try {
        localStorage.setItem(checkedStepsStorageKey(mobilityId), JSON.stringify([...checked]));
    } catch {
        // Storage full or disabled: the ticks only last for this visit.
    }
}

/** Ticked Jour J steps, kept in this browser only (the API stores nothing). */
export function useCheckedSteps(mobilityId: string | undefined) {
    const [state, setState] = useState(() => ({ mobilityId, checked: readChecked(mobilityId) }));
    if (state.mobilityId !== mobilityId) setState({ mobilityId, checked: readChecked(mobilityId) });

    const toggle = useCallback(
        (stepId: string) => {
            if (!mobilityId) return;
            setState((current) => {
                const checked = new Set(current.checked);
                if (checked.has(stepId)) checked.delete(stepId);
                else checked.add(stepId);
                writeChecked(mobilityId, checked);
                return { mobilityId, checked };
            });
        },
        [mobilityId],
    );

    return { checked: state.checked, toggle };
}
