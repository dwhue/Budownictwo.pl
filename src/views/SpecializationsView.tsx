import { useMemo, useState } from 'react';
import type {
  DistributionsDataset,
  ExperienceKey,
  SalariesDataset,
} from '../types/salary';
import { BellCurveSection } from '../components/BellCurveSection';
import { CareerCurveSection } from '../components/CareerCurveSection';
import { KpiBar } from '../components/KpiBar';
import { MultiYearRankingSection } from '../components/MultiYearRankingSection';
import { TrendAndRankingSection } from '../components/TrendAndRankingSection';

interface SpecializationsViewProps {
  salaries: SalariesDataset;
  distributions: DistributionsDataset;
}

export function SpecializationsView({
  salaries,
  distributions,
}: SpecializationsViewProps) {
  const allSpecs = salaries.specializations_unified_net_pln;

  const [hideLowSample, setHideLowSample] = useState(false);
  const [primaryCode, setPrimaryCode] = useState<string>('WK');
  const [compareCode, setCompareCode] = useState<string | null>(null);
  const [experience, setExperience] = useState<ExperienceKey>('5-10');
  const [userSalary, setUserSalary] = useState<number>(11500);
  const [showPiibOverlay, setShowPiibOverlay] = useState(false);

  const visibleSpecs = useMemo(
    () => (hideLowSample ? allSpecs.filter((s) => !s.low_sample) : allSpecs),
    [allSpecs, hideLowSample]
  );

  const handleToggleHideLowSample = () => {
    const next = !hideLowSample;
    setHideLowSample(next);
    if (next) {
      const primary = allSpecs.find((s) => s.code === primaryCode);
      if (primary?.low_sample) {
        setPrimaryCode('WK');
      }
      if (compareCode) {
        const cmp = allSpecs.find((s) => s.code === compareCode);
        if (cmp?.low_sample) {
          setCompareCode(null);
        }
      }
    }
  };

  const handleSelectSpecFromTable = (code: string) => {
    setPrimaryCode(code);
    if (compareCode === code) {
      setCompareCode(null);
    }
    const target = document.getElementById('section-a');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <KpiBar
        overall={salaries.overall_2025_net_pln}
        allSpecs={allSpecs}
        visibleSpecs={visibleSpecs}
        hideLowSample={hideLowSample}
        onToggleHideLowSample={handleToggleHideLowSample}
      />

      <BellCurveSection
        visibleSpecs={visibleSpecs}
        allSpecs={allSpecs}
        distributions={distributions}
        primaryCode={primaryCode}
        compareCode={compareCode}
        experience={experience}
        userSalary={userSalary}
        onPrimaryChange={setPrimaryCode}
        onCompareChange={setCompareCode}
        onExperienceChange={setExperience}
        onUserSalaryChange={setUserSalary}
      />

      <CareerCurveSection
        allSpecs={allSpecs}
        primaryCode={primaryCode}
        compareCode={compareCode}
        experience={experience}
        showPiibOverlay={showPiibOverlay}
        onTogglePiibOverlay={() => setShowPiibOverlay((prev) => !prev)}
      />

      <TrendAndRankingSection
        visibleSpecs={visibleSpecs}
        selectedPrimaryCode={primaryCode}
        hideLowSample={hideLowSample}
        onSelectSpec={handleSelectSpecFromTable}
      />

      <MultiYearRankingSection
        allSpecs={allSpecs}
        hideLowSample={hideLowSample}
        selectedPrimaryCode={primaryCode}
        onSelectSpec={handleSelectSpecFromTable}
      />
    </div>
  );
}
