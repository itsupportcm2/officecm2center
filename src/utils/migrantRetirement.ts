import type { ForeignWorker } from "../services/migrantWorkerService";

export const RETIREMENT_AGE = 60;

export interface RetirementWorkerEntry {
  worker: ForeignWorker;
  birthDate: string;
  retirementDate: string;
  retirementYear: number;
  currentAge: number;
  isOver60Year: boolean;
}

export interface RetirementSummary {
  currentYear: number;
  nextYear: number;
  thisYearList: RetirementWorkerEntry[];
  over60Count: number;
  nextYearList: RetirementWorkerEntry[];
  missingBirthDateCount: number;
}

function parseIsoYmd(iso?: string | null): { year: number; month: number; day: number } | null {
  if (!iso) return null;
  const match = iso.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (!Number.isInteger(year) || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  return { year, month, day };
}

function buildClampedIso(year: number, month: number, day: number): string {
  const maxDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const clampedDay = Math.min(day, maxDay);
  return `${year}-${String(month).padStart(2, "0")}-${String(clampedDay).padStart(2, "0")}`;
}

function compareEntries(a: RetirementWorkerEntry, b: RetirementWorkerEntry): number {
  if (a.retirementDate !== b.retirementDate) {
    return a.retirementDate.localeCompare(b.retirementDate);
  }
  return (a.worker.employeeCode ?? "")
    .trim()
    .localeCompare((b.worker.employeeCode ?? "").trim(), undefined, {
      numeric: true,
      sensitivity: "base",
    });
}

/**
 * Compute active workers reaching age 60 (or already past age 60) in the reference year,
 * and workers reaching age 60 in the following year.
 */
export function computeRetirementSummary(
  workers: ForeignWorker[],
  referenceIsoDate: string,
): RetirementSummary {
  const ref = parseIsoYmd(referenceIsoDate);
  const currentYear = ref?.year ?? new Date().getFullYear();
  const refMonth = ref?.month ?? new Date().getMonth() + 1;
  const refDay = ref?.day ?? new Date().getDate();
  const nextYear = currentYear + 1;

  const thisYearList: RetirementWorkerEntry[] = [];
  const nextYearList: RetirementWorkerEntry[] = [];
  let over60Count = 0;
  let missingBirthDateCount = 0;

  for (const worker of workers) {
    if (!worker.isActive) continue;
    const birth = parseIsoYmd(worker.birthDate);
    if (!birth) {
      missingBirthDateCount += 1;
      continue;
    }

    const retirementYear = birth.year + RETIREMENT_AGE;
    const retirementDate = buildClampedIso(retirementYear, birth.month, birth.day);
    const beforeBirthday =
      refMonth < birth.month || (refMonth === birth.month && refDay < birth.day);
    const currentAge = Math.max(0, currentYear - birth.year - (beforeBirthday ? 1 : 0));

    if (retirementYear <= currentYear) {
      const isOver60Year = retirementYear < currentYear;
      if (isOver60Year) over60Count += 1;
      thisYearList.push({
        worker,
        birthDate: worker.birthDate!,
        retirementDate,
        retirementYear,
        currentAge,
        isOver60Year,
      });
    } else if (retirementYear === nextYear) {
      nextYearList.push({
        worker,
        birthDate: worker.birthDate!,
        retirementDate,
        retirementYear,
        currentAge,
        isOver60Year: false,
      });
    }
  }

  thisYearList.sort(compareEntries);
  nextYearList.sort(compareEntries);

  return {
    currentYear,
    nextYear,
    thisYearList,
    over60Count,
    nextYearList,
    missingBirthDateCount,
  };
}
