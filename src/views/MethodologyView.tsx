import { AlertTriangle, BookOpen, CheckCircle2, ExternalLink, ShieldCheck } from 'lucide-react';
import type { DistributionsDataset, SalariesDataset } from '../types/salary';
import { formatInt, formatPct } from '../utils/formatters';

interface MethodologyViewProps {
  salaries: SalariesDataset;
  distributions: DistributionsDataset;
}

interface AuditRow {
  id: number;
  area: string;
  description: string;
  status: string;
  kind: 'fixed' | 'gap';
}

function renderSourceWithLinks(text: string) {
  const doiMatch = text.match(/DOI\s+(10\.\S+?)(?=[,)\s]|$)/i);
  if (doiMatch) {
    const doi = doiMatch[1];
    const start = text.indexOf(doiMatch[0]);
    const end = start + doiMatch[0].length;
    return (
      <>
        {text.slice(0, start)}
        <a
          href={`https://doi.org/${doi}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-0.5 font-medium text-[#3B82F6] underline decoration-[#3B82F6]/40 underline-offset-2 hover:decoration-[#3B82F6]"
        >
          DOI {doi}
          <ExternalLink className="h-3 w-3 shrink-0" />
        </a>
        {text.slice(end)}
      </>
    );
  }

  if (text.includes('ela.nauka.gov.pl')) {
    const parts = text.split('ela.nauka.gov.pl');
    return (
      <>
        {parts[0]}
        <a
          href="https://ela.nauka.gov.pl"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-0.5 font-medium text-[#3B82F6] underline decoration-[#3B82F6]/40 underline-offset-2 hover:decoration-[#3B82F6]"
        >
          ela.nauka.gov.pl
          <ExternalLink className="h-3 w-3 shrink-0" />
        </a>
        {parts[1]}
      </>
    );
  }

  return text;
}

export function MethodologyView({ salaries, distributions }: MethodologyViewProps) {
  const { metadata, overall_2025_net_pln: overall } = salaries;
  const piibPct = (overall.licensed_piib.n / overall.all_engineers.n) * 100;
  const unlicPct = (overall.implied_unlicensed.n / overall.all_engineers.n) * 100;

  const auditRows: AuditRow[] = [
    {
      id: 1,
      area: 'Builder 03/2026 · Tab. 17',
      description: metadata.audit_corrections[0],
      status: 'Skorygowano wzór dynamiki',
      kind: 'fixed',
    },
    {
      id: 2,
      area: 'Builder 03/2026 · Tab. 10 (WKO)',
      description: metadata.audit_corrections[1],
      status: 'Przeliczono na realnych n=122',
      kind: 'fixed',
    },
    {
      id: 3,
      area: 'Builder 03/2026 · Tab. 9 & Tab. 13',
      description: metadata.audit_corrections[2],
      status: 'Poprawiono literówki PDF',
      kind: 'fixed',
    },
    {
      id: 4,
      area: 'Geotechnika (BG) · 2025',
      description: metadata.audit_corrections[3],
      status: 'Przerwa w serii (bez ekstrapolacji)',
      kind: 'gap',
    },
    {
      id: 5,
      area: 'distributions_2025.json (rozkłady)',
      description: distributions.notes.join(' '),
      status: 'Zapisano null / korekta 10%→100%',
      kind: 'gap',
    },
  ];

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <section className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-md border border-[#10B981]/35 bg-[#10B981]/10 px-2 py-0.5 text-[11px] font-semibold tracking-wide text-[#047857] dark:text-[#34D399]">
            Wersja danych: {metadata.version}
          </span>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F4F4F5] sm:text-[26px]">
          Metodologia &amp; Audyt źródeł
        </h1>
        <p className="max-w-3xl text-sm text-zinc-600 dark:text-[#A1A1AA]">
          Zasady porównywalności danych, relacja raportów Builder/PIIB oraz dziennik wszystkich korekt i luk zidentyfikowanych w publikacjach PDF.
        </p>
      </section>

      {/* Top 2 summary cards */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Unit warning */}
        <div className="rounded-lg border border-[#F59E0B]/40 bg-[#FFFFFF] p-5 dark:border-[#F59E0B]/35 dark:bg-[#121215]">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#B45309] dark:text-[#FBBF24]">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            Zastrzeżenie jednostek (NETTO vs BRUTTO)
          </div>
          <p className="mt-2.5 text-sm leading-relaxed text-[#0F172A] dark:text-[#F4F4F5]">
            {metadata.warning_units}
          </p>
        </div>

        {/* PIIB subset card */}
        <div className="rounded-lg border border-[#10B981]/35 bg-[#FFFFFF] p-5 dark:border-[#10B981]/30 dark:bg-[#121215]">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#047857] dark:text-[#34D399]">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            Relacja podzbioru PIIB 2026 wobec Builder 03/2026
          </div>
          <p className="mt-2.5 text-sm leading-relaxed text-[#0F172A] dark:text-[#F4F4F5]">
            {metadata.piib_subset_note}
          </p>

          {/* Visual proportion bar */}
          <div className="mt-4 space-y-2">
            <div className="flex h-2.5 w-full overflow-hidden rounded-sm bg-zinc-200 dark:bg-zinc-800">
              <div
                className="bg-[#10B981]"
                style={{ width: `${piibPct}%` }}
                title={`Uprawnieni PIIB: ${formatInt(overall.licensed_piib.n)}`}
              />
              <div
                className="bg-zinc-400 dark:bg-zinc-600"
                style={{ width: `${unlicPct}%` }}
                title={`Implikowani bez uprawnień: ${formatInt(overall.implied_unlicensed.n)}`}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500 tabular-nums dark:text-[#A1A1AA]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-[2px] bg-[#10B981]" />
                Uprawnieni PIIB: <strong className="text-[#0F172A] dark:text-[#F4F4F5]">{formatInt(overall.licensed_piib.n)}</strong> ({formatPct(piibPct, 1)})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-[2px] bg-zinc-400 dark:bg-zinc-600" />
                Bez uprawnień: <strong className="text-[#0F172A] dark:text-[#F4F4F5]">{formatInt(overall.implied_unlicensed.n)}</strong> ({formatPct(unlicPct, 1)})
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Audit corrections table (5 rows) */}
      <section className="rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] p-5 dark:border-[#27272A] dark:bg-[#121215] sm:p-6">
        <div className="border-b border-[#E2E8F0] pb-3.5 dark:border-[#27272A]">
          <h2 className="text-lg font-semibold tracking-tight text-[#0F172A] dark:text-[#F4F4F5]">
            Rejestr wykrytych i poprawionych błędów źródłowych ({auditRows.length})
          </h2>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-[#A1A1AA]">
            Zestawienie weryfikacji z <code className="rounded bg-zinc-200/70 px-1 text-[11px] dark:bg-zinc-800">metadata.audit_corrections</code> oraz uwag z <code className="rounded bg-zinc-200/70 px-1 text-[11px] dark:bg-zinc-800">distributions_2025.json</code>.
          </p>
        </div>

        <div className="mt-4 overflow-x-auto rounded-lg border border-[#E2E8F0] dark:border-[#27272A]">
          <table className="w-full min-w-[720px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wide text-zinc-500 dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#A1A1AA]">
                <th className="w-10 px-3.5 py-2.5 text-center">#</th>
                <th className="w-56 px-3.5 py-2.5">Obszar / Tabela</th>
                <th className="px-3.5 py-2.5">Opis błędu lub luki w źródle PDF</th>
                <th className="w-52 px-3.5 py-2.5">Status / Korekta</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#27272A]">
              {auditRows.map((row) => (
                <tr key={row.id} className="bg-[#FFFFFF] dark:bg-[#121215]">
                  <td className="px-3.5 py-3 text-center font-semibold text-zinc-500 tabular-nums dark:text-[#A1A1AA]">
                    {row.id}
                  </td>
                  <td className="px-3.5 py-3 font-semibold text-[#0F172A] dark:text-[#F4F4F5]">
                    {row.area}
                  </td>
                  <td className="px-3.5 py-3 leading-relaxed text-zinc-700 tabular-nums dark:text-zinc-300">
                    {row.description}
                  </td>
                  <td className="px-3.5 py-3">
                    {row.kind === 'fixed' ? (
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-[#10B981]/35 bg-[#10B981]/10 px-2 py-1 text-[11px] font-medium text-[#047857] dark:text-[#34D399]">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                        {row.status}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-[#F59E0B]/35 bg-[#F59E0B]/10 px-2 py-1 text-[11px] font-medium text-[#B45309] dark:text-[#FBBF24]">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                        {row.status}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Sources list */}
      <section className="rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] p-5 dark:border-[#27272A] dark:bg-[#121215] sm:p-6">
        <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-3.5 dark:border-[#27272A]">
          <BookOpen className="h-4 w-4 text-[#3B82F6]" />
          <h2 className="text-lg font-semibold tracking-tight text-[#0F172A] dark:text-[#F4F4F5]">
            Źródła pierwotne ({metadata.sources.length})
          </h2>
        </div>

        <ol className="mt-4 space-y-2.5">
          {metadata.sources.map((src, idx) => (
            <li
              key={src}
              className="flex items-start gap-3 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-xs leading-relaxed text-zinc-700 tabular-nums dark:border-[#27272A] dark:bg-[#18181B] dark:text-zinc-300"
            >
              <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-zinc-200 text-[11px] font-semibold text-[#0F172A] dark:bg-zinc-800 dark:text-[#F4F4F5]">
                {idx + 1}
              </span>
              <span>{renderSourceWithLinks(src)}</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
