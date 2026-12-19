import { createContext, useContext, useMemo, useState, useCallback } from 'react';

const FilterContext = createContext(null);

/**
 * Shared filter state across all dashboard sections:
 * - selectedChannels: string[] of active channel keys
 * - timeRange: { startMs: number | null, endMs: number | null }
 * - selectedAlertId: string | null
 */
export function FilterProvider({ children, initialChannels = [] }) {
  const [selectedChannels, setSelectedChannels] = useState(initialChannels);
  const [timeRange, setTimeRange] = useState({ startMs: null, endMs: null });
  const [selectedAlertId, setSelectedAlertId] = useState(null);

  const toggleChannel = useCallback((key) => {
    setSelectedChannels((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  }, []);

  const resetFilters = useCallback(() => {
    setTimeRange({ startMs: null, endMs: null });
    setSelectedAlertId(null);
  }, []);

  const value = useMemo(
    () => ({
      selectedChannels,
      setSelectedChannels,
      toggleChannel,
      timeRange,
      setTimeRange,
      selectedAlertId,
      setSelectedAlertId,
      resetFilters,
    }),
    [selectedChannels, toggleChannel, timeRange, selectedAlertId, resetFilters]
  );

  return (
    <FilterContext.Provider value={value}>{children}</FilterContext.Provider>
  );
}

export function useFilters() {
  const ctx = useContext(FilterContext);
  if (!ctx) {
    throw new Error('useFilters must be used inside <FilterProvider>');
  }
  return ctx;
}
