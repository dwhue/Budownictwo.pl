import { useEffect, useState } from 'react';
import type { DistributionsDataset, SalariesDataset } from '../types/salary';

interface SalaryDataState {
  salaries: SalariesDataset | null;
  distributions: DistributionsDataset | null;
  loading: boolean;
  error: string | null;
}

export function useSalaryData(): SalaryDataState {
  const [state, setState] = useState<SalaryDataState>({
    salaries: null,
    distributions: null,
    loading: true,
    error: null,
  });

  useEffect(() => {
    let cancelled = false;
    const base = import.meta.env.BASE_URL;

    async function load() {
      try {
        const [salRes, distRes] = await Promise.all([
          fetch(`${base}data/salaries_pl_2020_2025.json`),
          fetch(`${base}data/distributions_2025.json`),
        ]);

        if (!salRes.ok) {
          throw new Error(`Nie udało się wczytać salaries_pl_2020_2025.json (${salRes.status})`);
        }
        if (!distRes.ok) {
          throw new Error(`Nie udało się wczytać distributions_2025.json (${distRes.status})`);
        }

        const [salaries, distributions] = (await Promise.all([
          salRes.json(),
          distRes.json(),
        ])) as [SalariesDataset, DistributionsDataset];

        if (!cancelled) {
          setState({ salaries, distributions, loading: false, error: null });
        }
      } catch (err) {
        if (!cancelled) {
          setState({
            salaries: null,
            distributions: null,
            loading: false,
            error: err instanceof Error ? err.message : 'Nieznany błąd ładowania danych',
          });
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
