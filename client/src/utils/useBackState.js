import { useCallback, useState } from 'react';
import { useLocation } from 'react-router-dom';

// State that belongs to one entry in the browser history: going back (or refreshing) brings back what
// that page had, e.g. its filters or the selected route. Kept in sessionStorage, so per browser tab.

const storeKey = (entryKey, name) => `back:${entryKey}:${name}`;

export function readEntry(entryKey, name) {
    try {
        const value = sessionStorage.getItem(storeKey(entryKey, name));
        return value === null ? undefined : JSON.parse(value);
    } catch { return undefined; }
}

export function writeEntry(entryKey, name, value) {
    try { sessionStorage.setItem(storeKey(entryKey, name), JSON.stringify(value)); } catch { /* not remembered */ }
}

// the first page of a visit always gets the key "default"; a fresh visit (not a refresh or a back)
// forgets what it had, so it starts clean
try {
    if (performance.getEntriesByType('navigation')[0]?.type === 'navigate') {
        Object.keys(sessionStorage).filter(k => k.startsWith('back:default:')).forEach(k => sessionStorage.removeItem(k));
    }
} catch { /* nothing to forget */ }

// Like useState, but per history entry. A new entry starts from navigate(..., { state: { [name]: value } })
// if given, otherwise from `initial`.
export default function useBackState(name, initial) {
    const location = useLocation();
    const load = () => {
        const saved = readEntry(location.key, name);
        if (saved !== undefined) return saved;
        return location.state?.[name] !== undefined ? location.state[name] : initial;
    };
    const [entry, setEntry] = useState(() => ({ key: location.key, value: load() }));

    // moved to another entry (back/forward, or a new one pushed) while staying on this page
    let current = entry;
    if (entry.key !== location.key) {
        current = { key: location.key, value: load() };
        setEntry(current);
    }

    const set = useCallback((next) => {
        setEntry(prev => {
            const value = typeof next === 'function' ? next(prev.value) : next;
            writeEntry(prev.key, name, value);
            return { key: prev.key, value };
        });
    }, [name]);

    return [current.value, set];
}
