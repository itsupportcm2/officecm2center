import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Modal, PanelSkeleton } from "../components/ui";
import { bangkokDateKey } from "../utils/date";
import { computeRetirementSummary } from "../utils/migrantRetirement";
import {
  AlertOctagon,
  AlertTriangle,
  Building2,
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  FileText,
  Filter,
  Globe2,
  RefreshCw,
  Search,
  ShieldAlert,
  User,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import {
  migrantWorkerService,
  getWorkerGender,
  getWorkerAge,
  type ForeignWorker,
  type MigrantDocumentType,
  type MigrantWorkerDocument,
  type WorkerGender,
} from "../services/migrantWorkerService";

const labels: Record<MigrantDocumentType, string> = {
  PASSPORT_RED: "พาสปอร์ตเล่มแดง",
  PASSPORT_GREEN: "พาสปอร์ตเล่มเขียว",
  PINK_CARD: "บัตรชมพู",
  TEN_YEAR_CARD: "บัตร 10 ปี",
};

const DOC_COLORS: Record<MigrantDocumentType, string> = {
  PASSPORT_RED: "#ef4444",
  PASSPORT_GREEN: "#10b981",
  PINK_CARD: "#ec4899",
  TEN_YEAR_CARD: "#8b5cf6",
};

const daysUntil = (date: string) =>
  Math.ceil(
    (new Date(`${date}T00:00:00`).getTime() -
      new Date(new Date().toDateString()).getTime()) /
      86400000,
  );

const thaiDate = (date: string) =>
  new Intl.DateTimeFormat("th-TH", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(`${date}T00:00:00`));

const formatDays = (absDays: number): string => {
  if (absDays < 30) return `${absDays} วัน`;
  const years = Math.floor(absDays / 365);
  const rem = absDays % 365;
  const months = Math.floor(rem / 30);
  const days = rem % 30;
  if (years > 0) {
    return months > 0 ? `${years} ปี ${months} เดือน` : `${years} ปี`;
  }
  return days > 0 ? `${months} เดือน ${days} วัน` : `${months} เดือน`;
};

interface ExpiryRow {
  worker: ForeignWorker;
  doc: MigrantWorkerDocument;
  fieldKey: "expiresOn" | "visaExpiresOn" | "workPermitExpiresOn" | "areaPermitExpiresOn";
  field: string;
  date: string;
  days: number;
}

export function MigrantDashboardPage() {
  const navigate = useNavigate();
  const [workers, setWorkers] = useState<ForeignWorker[]>([]);
  const [docs, setDocs] = useState<MigrantWorkerDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filter & pagination states
  const [activeTab, setActiveTab] = useState<"urgent" | "expired" | "due" | "ten_year_wp" | "all">("urgent");
  const [searchQuery, setSearchQuery] = useState("");
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [deptFilter, setDeptFilter] = useState("all");
  const [genderFilter, setGenderFilter] = useState<"all" | "MALE" | "FEMALE">("all");
  const [docTypeFilter, setDocTypeFilter] = useState<"all" | MigrantDocumentType>("all");
  const [hoveredDocType, setHoveredDocType] = useState<MigrantDocumentType | null>(null);
  const [watchPage, setWatchPage] = useState(1);
  const [watchPageSize, setWatchPageSize] = useState(20);
  const [retirementModal, setRetirementModal] = useState<number | null>(null);

  const scrollToWatchlist = () => {
    document.getElementById("mdb-watchlist")?.scrollIntoView({ behavior: "smooth" });
  };

  const load = async (force = false) => {
    try {
      setLoading(true);
      setError(null);
      const snapshot = await migrantWorkerService.load(force);
      setWorkers(snapshot.workers);
      setDocs(snapshot.documents);
    } catch (e) {
      setError(e instanceof Error ? e.message : "โหลดข้อมูลไม่สำเร็จ");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load(false);
  }, []);

  const activeWorkers = useMemo(() => workers.filter((w) => w.isActive), [workers]);
  const activeWorkerMap = useMemo(() => new Map(activeWorkers.map((w) => [w.id, w])), [activeWorkers]);
  const activeDocs = useMemo(
    () => docs.filter((d) => d.isActive && activeWorkerMap.has(d.workerId)),
    [docs, activeWorkerMap],
  );

  // Departments list for filter
  const departments = useMemo(() => {
    const set = new Set<string>();
    for (const w of activeWorkers) {
      if (w.department) set.add(w.department);
    }
    return Array.from(set).sort();
  }, [activeWorkers]);

  // Gender statistics
  const genderStats = useMemo(() => {
    let male = 0;
    let female = 0;
    let other = 0;
    for (const w of activeWorkers) {
      const g = getWorkerGender(w);
      if (g === "MALE") male++;
      else if (g === "FEMALE") female++;
      else other++;
    }
    const total = activeWorkers.length || 1;
    return {
      male,
      female,
      other,
      malePct: Math.round((male / total) * 100),
      femalePct: Math.round((female / total) * 100),
      otherPct: Math.round((other / total) * 100),
    };
  }, [activeWorkers]);

  const expiryRows = useMemo(() => {
    const list: ExpiryRow[] = [];
    const fields: Array<{ key: ExpiryRow["fieldKey"]; label: string }> = [
      { key: "expiresOn", label: "วันหมดอายุเอกสาร/พาสปอร์ต" },
      { key: "visaExpiresOn", label: "วันหมดอายุ Visa" },
      { key: "workPermitExpiresOn", label: "วันหมดอายุใบอนุญาตทำงาน" },
      { key: "areaPermitExpiresOn", label: "รายงานตัว / พื้นที่" },
    ];

    for (const doc of activeDocs) {
      const worker = activeWorkerMap.get(doc.workerId);
      if (!worker) continue;
      for (const f of fields) {
        const val = doc[f.key];
        if (typeof val === "string" && val) {
          const days = daysUntil(val);
          list.push({ worker, doc, fieldKey: f.key, field: f.label, date: val, days });
        }
      }
    }
    return list.sort((a, b) => a.days - b.days);
  }, [activeDocs, activeWorkerMap]);

  // Breakdown buckets (using each document's configured remindDays)
  const expired = useMemo(() => expiryRows.filter((r) => r.days < 0), [expiryRows]);
  const dueSoon = useMemo(
    () => expiryRows.filter((r) => r.days >= 0 && r.days <= (r.doc.remindDays ?? 30)),
    [expiryRows],
  );
  const allPassportExpiryRows = useMemo(
    () =>
      expiryRows.filter(
        (r) =>
          r.doc.documentType === "PASSPORT_RED" ||
          r.doc.documentType === "PASSPORT_GREEN",
      ),
    [expiryRows],
  );
  const passportDueSoon30 = useMemo(
    () => allPassportExpiryRows.filter((r) => r.days >= 0 && r.days <= 30),
    [allPassportExpiryRows],
  );
  const passportDueSummary = useMemo(() => {
    const redIds = new Set<string>();
    const greenIds = new Set<string>();
    for (const r of passportDueSoon30) {
      if (r.doc.documentType === "PASSPORT_RED") redIds.add(r.doc.id);
      else if (r.doc.documentType === "PASSPORT_GREEN") greenIds.add(r.doc.id);
    }
    const redCards = redIds.size;
    const greenCards = greenIds.size;
    const redRows = allPassportExpiryRows.filter(
      (r) => r.doc.documentType === "PASSPORT_RED",
    );
    const greenRows = allPassportExpiryRows.filter(
      (r) => r.doc.documentType === "PASSPORT_GREEN",
    );
    const redNearest = redRows.find((r) => r.days >= 0) ?? redRows[0] ?? null;
    const greenNearest =
      greenRows.find((r) => r.days >= 0) ?? greenRows[0] ?? null;
    const redWpRows = redRows.filter(
      (r) => r.fieldKey === "workPermitExpiresOn",
    );
    const greenWpRows = greenRows.filter(
      (r) => r.fieldKey === "workPermitExpiresOn",
    );
    const redWorkPermitNearest =
      redWpRows.find((r) => r.days >= 0) ?? redWpRows[0] ?? null;
    const greenWorkPermitNearest =
      greenWpRows.find((r) => r.days >= 0) ?? greenWpRows[0] ?? null;
    const nearest =
      allPassportExpiryRows.find((r) => r.days >= 0) ??
      allPassportExpiryRows[0] ??
      null;
    return {
      redCards,
      greenCards,
      totalCards: redCards + greenCards,
      nearest,
      redNearest,
      greenNearest,
      redWorkPermitNearest,
      greenWorkPermitNearest,
    };
  }, [passportDueSoon30, allPassportExpiryRows]);

  const tenYearWorkPermitRows = useMemo(
    () =>
      expiryRows.filter(
        (r) =>
          r.doc.documentType === "TEN_YEAR_CARD" &&
          r.fieldKey === "workPermitExpiresOn",
      ),
    [expiryRows],
  );
  const tenYearCardFallbackRows = useMemo(
    () =>
      expiryRows.filter(
        (r) =>
          r.doc.documentType === "TEN_YEAR_CARD" && r.fieldKey === "expiresOn",
      ),
    [expiryRows],
  );
  const tenYearWorkPermitSummary = useMemo(() => {
    const total = tenYearWorkPermitRows.length;
    const expiredCount = tenYearWorkPermitRows.filter((r) => r.days < 0).length;
    const due30Count = tenYearWorkPermitRows.filter(
      (r) => r.days >= 0 && r.days <= 30,
    ).length;
    const wpNearest =
      tenYearWorkPermitRows.find((r) => r.days >= 0) ??
      tenYearWorkPermitRows[0] ??
      null;
    const cardNearest =
      tenYearCardFallbackRows.find((r) => r.days >= 0) ??
      tenYearCardFallbackRows[0] ??
      null;
    const nearest = wpNearest ?? cardNearest;
    return { total, expiredCount, due30Count, nearest, wpNearest, cardNearest };
  }, [tenYearWorkPermitRows, tenYearCardFallbackRows]);

  const retirementSummary = useMemo(
    () => computeRetirementSummary(workers, bangkokDateKey(), 3),
    [workers],
  );

  // Document types distribution
  const docTypeStats = useMemo(() => {
    const counts = new Map<MigrantDocumentType, number>();
    for (const d of activeDocs) counts.set(d.documentType, (counts.get(d.documentType) ?? 0) + 1);
    const total = activeDocs.length || 1;
    return (Object.keys(labels) as MigrantDocumentType[]).map((t) => {
      const count = counts.get(t) ?? 0;
      const pct = Math.round((count / total) * 100);
      return { type: t, label: labels[t], count, pct, color: DOC_COLORS[t] };
    });
  }, [activeDocs]);

  // Department ranking (all active departments)
  const deptStats = useMemo(() => {
    const counts = new Map<string, number>();
    for (const w of activeWorkers) {
      const dept = w.department || "ไม่ระบุ";
      counts.set(dept, (counts.get(dept) ?? 0) + 1);
    }
    const max = Math.max(1, ...Array.from(counts.values()));
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([name, count]) => ({ name, count, max }));
  }, [activeWorkers]);

  // Nationality stats
  const natStats = useMemo(() => {
    const counts = new Map<string, number>();
    for (const w of activeWorkers) {
      const nat = w.nationality || "ไม่ระบุ";
      counts.set(nat, (counts.get(nat) ?? 0) + 1);
    }
    const total = activeWorkers.length || 1;
    const colors = ["#175cd3", "#0d9488", "#ea580c", "#8b5cf6", "#ec4899", "#64748b"];
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([name, count], i) => ({
        name,
        count,
        pct: Math.round((count / total) * 100),
        color: colors[i % colors.length],
      }));
  }, [activeWorkers]);

  // Filtered rows for watchlist
  const filteredRows = useMemo(() => {
    let list = expiryRows;
    if (activeTab === "urgent") {
      list = list.filter((r) => r.days <= (r.doc.remindDays ?? 30));
    } else if (activeTab === "expired") {
      list = expired;
    } else if (activeTab === "due") {
      list = passportDueSoon30;
    } else if (activeTab === "ten_year_wp") {
      list = tenYearWorkPermitRows;
    }

    if (deptFilter !== "all") {
      list = list.filter((r) => (r.worker.department || "ไม่ระบุ") === deptFilter);
    }

    if (genderFilter !== "all") {
      list = list.filter((r) => getWorkerGender(r.worker) === genderFilter);
    }

    if (docTypeFilter !== "all") {
      list = list.filter((r) => r.doc.documentType === docTypeFilter);
    }

    if (deferredSearchQuery.trim()) {
      const q = deferredSearchQuery.toLowerCase().trim();
      list = list.filter(
        (r) =>
          r.worker.fullName.toLowerCase().includes(q) ||
          r.worker.employeeCode.toLowerCase().includes(q) ||
          r.worker.department.toLowerCase().includes(q) ||
          (r.worker.nationality || "ไม่ระบุ").toLowerCase().includes(q) ||
          r.doc.documentNumber.toLowerCase().includes(q) ||
          r.field.toLowerCase().includes(q),
      );
    }

    return list;
  }, [
    expiryRows,
    activeTab,
    deptFilter,
    genderFilter,
    docTypeFilter,
    deferredSearchQuery,
    expired,
    passportDueSoon30,
    tenYearWorkPermitRows,
  ]);

  useEffect(() => {
    setWatchPage(1);
  }, [activeTab, deptFilter, genderFilter, docTypeFilter, searchQuery, watchPageSize]);

  const watchPages = Math.max(1, Math.ceil(filteredRows.length / watchPageSize));
  const pagedRows = useMemo(
    () =>
      filteredRows.slice(
        (watchPage - 1) * watchPageSize,
        watchPage * watchPageSize,
      ),
    [filteredRows, watchPage, watchPageSize],
  );

  const activeFilterCount =
    (deptFilter !== "all" ? 1 : 0) +
    (genderFilter !== "all" ? 1 : 0) +
    (docTypeFilter !== "all" ? 1 : 0) +
    (searchQuery.trim() !== "" ? 1 : 0);

  const statusBadge =
    expired.length > 0
      ? {
          cls: "exec-status-badge is-danger",
          text: `หมดอายุแล้ว ${expired.length} รายการ`,
        }
      : dueSoon.length > 0
        ? {
            cls: "exec-status-badge is-warning",
            text: `ใกล้ครบกำหนด ${dueSoon.length} รายการ`,
          }
        : {
            cls: "exec-status-badge",
            text: "เอกสารอยู่ในเกณฑ์ปกติ",
          };

  return (
    <div className="mdb-container">
      {/* Airy Swiss Executive Header */}
      <section className="exec-page-header">
        <div className="exec-page-title-block">
          <div className="exec-page-title-row">
            <h1>ภาพรวมแรงงานต่างด้าวและเอกสาร</h1>
            {!loading && (
              <span className={statusBadge.cls}>
                <i aria-hidden="true" />
                {statusBadge.text}
              </span>
            )}
          </div>
          <p className="exec-page-subtitle">
            ติดตามวันหมดอายุพาสปอร์ต วีซ่า ใบอนุญาตทำงาน และกำหนดเกษียณอายุ 60 ปี
          </p>
        </div>

        <div className="exec-page-actions">
          <button
            type="button"
            className="exec-btn-secondary"
            onClick={() => void load(true)}
            disabled={loading}
            title="รีเฟรชข้อมูล"
          >
            <RefreshCw size={15} className={loading ? "spin" : ""} aria-hidden="true" />
            <span>{loading ? "กำลังโหลด..." : "รีเฟรช"}</span>
          </button>
          <button
            type="button"
            className="exec-btn-primary"
            onClick={() => navigate("/migrant-workers")}
          >
            <span>จัดการเอกสาร</span>
            <ExternalLink size={15} aria-hidden="true" />
          </button>
        </div>
      </section>

      {error && <div className="mdb-error">{error}</div>}

      {/* 6 Key Performance Indicator Cards */}
      <section className="mdb-kpi-grid">
        <div
          className="mdb-kpi-card mdb-kpi-primary mdb-kpi-clickable"
          role="button"
          tabIndex={0}
          onClick={() => navigate("/migrant-workers")}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              navigate("/migrant-workers");
            }
          }}
          title="คลิกเพื่อไปยังหน้าจัดการรายชื่อพนักงาน"
        >
          <div className="mdb-kpi-top">
            <span className="mdb-kpi-title">จำนวนพนักงานทั้งหมด</span>
            <div className="mdb-kpi-icon-wrap">
              <Users size={20} />
            </div>
          </div>
          <div className="mdb-kpi-val-row">
            <span className="mdb-kpi-val">{activeWorkers.length.toLocaleString("th-TH")}</span>
            <span className="mdb-kpi-unit">คน</span>
          </div>
          <div className="mdb-kpi-footer">
            <span style={{ fontWeight: 600 }} className="mdb-kpi-subtext">
              <span className="gender-dot is-male" aria-hidden="true" />
              ชาย {genderStats.male}
              <span className="gender-sep" aria-hidden="true">·</span>
              <span className="gender-dot is-female" aria-hidden="true" />
              หญิง {genderStats.female}
            </span>
            <span className="mdb-kpi-pill mdb-pill-info">
              ใช้งานอยู่
            </span>
          </div>
        </div>

        <div
          className="mdb-kpi-card mdb-kpi-teal mdb-kpi-clickable"
          role="button"
          tabIndex={0}
          onClick={() => navigate("/migrant-workers")}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              navigate("/migrant-workers");
            }
          }}
          title="คลิกเพื่อไปยังหน้าจัดการเอกสารทั้งหมด"
        >
          <div className="mdb-kpi-top">
            <span className="mdb-kpi-title">เอกสารทั้งหมด</span>
            <div className="mdb-kpi-icon-wrap">
              <FileText size={20} />
            </div>
          </div>
          <div className="mdb-kpi-val-row">
            <span className="mdb-kpi-val">{activeDocs.length.toLocaleString("th-TH")}</span>
            <span className="mdb-kpi-unit">ฉบับ</span>
          </div>
          <div className="mdb-kpi-footer">
            <span>เอกสารสถานะปกติ</span>
            <span className="mdb-kpi-pill mdb-pill-teal">
              Active
            </span>
          </div>
        </div>

        <div
          className={`mdb-kpi-card mdb-kpi-danger mdb-kpi-clickable ${activeTab === "expired" ? "is-active" : ""}${expired.length > 0 ? " is-alert-active" : ""}`}
          role="button"
          tabIndex={0}
          onClick={() => {
            setActiveTab("expired");
            document.getElementById("mdb-watchlist")?.scrollIntoView({ behavior: "smooth" });
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setActiveTab("expired");
              document.getElementById("mdb-watchlist")?.scrollIntoView({ behavior: "smooth" });
            }
          }}
          title="คลิกเพื่อกรองเฉพาะเอกสารที่หมดอายุแล้ว"
        >
          <div className="mdb-kpi-top">
            <span className="mdb-kpi-title">หมดอายุแล้ว</span>
            <div className="mdb-kpi-icon-wrap">
              <AlertOctagon size={20} />
            </div>
          </div>
          <div className="mdb-kpi-val-row">
            <span className="mdb-kpi-val val-danger">
              {expired.length.toLocaleString("th-TH")}
            </span>
            <span className="mdb-kpi-unit">รายการ</span>
          </div>
          <div className="mdb-kpi-footer">
            <span>เกินกำหนดระยะเวลา</span>
            <span className="mdb-kpi-pill mdb-pill-danger">
              ต้องต่ออายุด่วน
            </span>
          </div>
        </div>

        <div
          className={`mdb-kpi-card mdb-kpi-warning mdb-kpi-wide mdb-kpi-clickable ${activeTab === "due" ? "is-active" : ""}`}
          role="button"
          tabIndex={0}
          onClick={() => {
            setActiveTab("due");
            document.getElementById("mdb-watchlist")?.scrollIntoView({ behavior: "smooth" });
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setActiveTab("due");
              document.getElementById("mdb-watchlist")?.scrollIntoView({ behavior: "smooth" });
            }
          }}
          title="คลิกเพื่อกรองเฉพาะพาสปอร์ตแดงและเขียวที่ใกล้หมดอายุ ≤ 30 วัน"
        >
          <div className="mdb-kpi-top">
            <span className="mdb-kpi-title">ใกล้หมดอายุ ≤ 30 วัน</span>
            <div className="mdb-kpi-icon-wrap">
              <AlertTriangle size={20} />
            </div>
          </div>
          <div className="mdb-kpi-val-row">
            <span className="mdb-kpi-val val-warning">
              {passportDueSummary.totalCards.toLocaleString("th-TH")}
            </span>
            <span className="mdb-kpi-unit">ฉบับ</span>
            {passportDueSoon30.length > passportDueSummary.totalCards && (
              <span className="mdb-kpi-subcount">
                ({passportDueSoon30.length} รายการ)
              </span>
            )}
          </div>
          <div className="mdb-compact-kv-list">
            <div
              className="mdb-compact-kv-row mdb-chip-red"
              title={`พาสแดง — ใกล้หมดสุด: ${passportDueSummary.redNearest ? thaiDate(passportDueSummary.redNearest.date) : "ไม่มีข้อมูล"} | ใบอนุญาตทำงานใกล้สุด: ${passportDueSummary.redWorkPermitNearest ? thaiDate(passportDueSummary.redWorkPermitNearest.date) : "ไม่มีข้อมูล"}`}
            >
              <span className="mdb-compact-kv-left">
                <i /> พาสแดง {passportDueSummary.redCards}
              </span>
              <span className="mdb-compact-kv-right">
                {passportDueSummary.redNearest
                  ? thaiDate(passportDueSummary.redNearest.date)
                  : "ไม่มีข้อมูล"}
              </span>
            </div>
            <div
              className="mdb-compact-kv-row mdb-chip-green"
              title={`พาสเขียว — ใกล้หมดสุด: ${passportDueSummary.greenNearest ? thaiDate(passportDueSummary.greenNearest.date) : "ไม่มีข้อมูล"} | ใบอนุญาตทำงานใกล้สุด: ${passportDueSummary.greenWorkPermitNearest ? thaiDate(passportDueSummary.greenWorkPermitNearest.date) : "ไม่มีข้อมูล"}`}
            >
              <span className="mdb-compact-kv-left">
                <i /> พาสเขียว {passportDueSummary.greenCards}
              </span>
              <span className="mdb-compact-kv-right">
                {passportDueSummary.greenNearest
                  ? thaiDate(passportDueSummary.greenNearest.date)
                  : "ไม่มีข้อมูล"}
              </span>
            </div>
          </div>
          <div className="mdb-kpi-footer">
            <span>
              {passportDueSummary.nearest
                ? `ใกล้สุด: ${thaiDate(passportDueSummary.nearest.date)}`
                : "ไม่มีข้อมูลพาสแดง/เขียว"}
            </span>
            <span
              className={`mdb-kpi-pill ${
                !passportDueSummary.nearest
                  ? "mdb-pill-neutral"
                  : passportDueSummary.nearest.days < 0
                    ? "mdb-pill-danger"
                    : passportDueSummary.nearest.days <= 30
                      ? "mdb-pill-warning"
                      : "mdb-pill-success"
              }`}
            >
              {!passportDueSummary.nearest
                ? "ไม่มีข้อมูล"
                : passportDueSummary.nearest.days < 0
                  ? `เกินกำหนด ${formatDays(Math.abs(passportDueSummary.nearest.days))}`
                  : passportDueSummary.nearest.days === 0
                    ? "หมดวันนี้"
                    : `อีก ${formatDays(passportDueSummary.nearest.days)}`}
            </span>
          </div>
        </div>

        <div
          className={`mdb-kpi-card mdb-kpi-caution mdb-kpi-wide mdb-kpi-clickable ${activeTab === "ten_year_wp" ? "is-active" : ""}`}
          role="button"
          tabIndex={0}
          onClick={() => {
            setActiveTab("ten_year_wp");
            document.getElementById("mdb-watchlist")?.scrollIntoView({ behavior: "smooth" });
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setActiveTab("ten_year_wp");
              document.getElementById("mdb-watchlist")?.scrollIntoView({ behavior: "smooth" });
            }
          }}
          title="คลิกเพื่อดูรายการวันหมดอายุใบอนุญาตทำงานของบัตร 10 ปีทั้งหมด"
        >
          <div className="mdb-kpi-top">
            <span className="mdb-kpi-title">บัตร 10 ปี (ใบอนุญาตทำงาน)</span>
            <div className="mdb-kpi-icon-wrap">
              <CalendarClock size={20} />
            </div>
          </div>
          <div className="mdb-kpi-val-row">
            <span className="mdb-kpi-val val-amber">
              {tenYearWorkPermitSummary.total.toLocaleString("th-TH")}
            </span>
            <span className="mdb-kpi-unit">ฉบับ</span>
          </div>
          <div className="mdb-compact-kv-list">
            <div className="mdb-compact-kv-row mdb-chip-amber">
              <span className="mdb-compact-kv-left">บัตร 10 ปีใกล้สุด</span>
              <span className="mdb-compact-kv-right">
                {tenYearWorkPermitSummary.cardNearest
                  ? thaiDate(tenYearWorkPermitSummary.cardNearest.date)
                  : "ไม่มีข้อมูล"}
              </span>
            </div>
            <div className="mdb-compact-kv-row mdb-chip-amber">
              <span className="mdb-compact-kv-left">ใบอนุญาตทำงาน</span>
              <span className="mdb-compact-kv-right">
                {tenYearWorkPermitSummary.wpNearest
                  ? thaiDate(tenYearWorkPermitSummary.wpNearest.date)
                  : "ไม่มีข้อมูล"}
              </span>
            </div>
          </div>
          <div className="mdb-kpi-footer">
            <span>
              {tenYearWorkPermitSummary.expiredCount > 0
                ? `หมดอายุแล้ว ${tenYearWorkPermitSummary.expiredCount} ฉบับ`
                : tenYearWorkPermitSummary.due30Count > 0
                  ? `ใกล้หมด ≤ 30 วัน: ${tenYearWorkPermitSummary.due30Count} ฉบับ`
                  : "วันหมดอายุใบอนุญาตทำงาน"}
            </span>
            <span
              className={`mdb-kpi-pill ${
                !tenYearWorkPermitSummary.nearest
                  ? "mdb-pill-neutral"
                  : tenYearWorkPermitSummary.nearest.days < 0
                    ? "mdb-pill-danger"
                    : tenYearWorkPermitSummary.nearest.days <= 30
                      ? "mdb-pill-warning"
                      : "mdb-pill-success"
              }`}
            >
              {!tenYearWorkPermitSummary.nearest
                ? "ไม่มีข้อมูล"
                : tenYearWorkPermitSummary.nearest.days < 0
                  ? `เกินกำหนด ${formatDays(Math.abs(tenYearWorkPermitSummary.nearest.days))}`
                  : tenYearWorkPermitSummary.nearest.days === 0
                    ? "หมดวันนี้"
                    : `อีก ${formatDays(tenYearWorkPermitSummary.nearest.days)}`}
            </span>
          </div>
        </div>
      </section>

      {/* Compact Retirement Tracker Ribbon Bar (Age 60: This Year + 3 Years Ahead) */}
      <section className="mdb-retirement-bar">
        <div className="mdb-retire-brand">
          <div className="mdb-retire-brand-icon">
            <UserCheck size={17} />
          </div>
          <div>
            <div className="mdb-retire-brand-title">ติดตามเกษียณอายุ 60 ปี</div>
            <div className="mdb-retire-brand-sub">
              {retirementSummary.missingBirthDateCount > 0
                ? `ไม่ระบุวันเกิด ${retirementSummary.missingBirthDateCount} คน`
                : "ปีนี้ + ล่วงหน้า 3 ปี"}
            </div>
          </div>
        </div>

        <div className="mdb-retire-tiles">
          {retirementSummary.years.map((bucket) => {
            const prefix =
              bucket.offset === 0
                ? "ปีนี้"
                : bucket.offset === 1
                  ? "ปีหน้า"
                  : `อีก ${bucket.offset} ปี`;
            return (
              <button
                key={bucket.year}
                type="button"
                className={`mdb-retire-tile is-y${bucket.offset}`}
                onClick={() => setRetirementModal(bucket.offset)}
                title={`คลิกเพื่อดูรายชื่อพนักงานเกษียณอายุ 60 ปี ประจำปี พ.ศ. ${bucket.yearBE}`}
              >
                <div className="mdb-retire-tile-info">
                  <div className="mdb-retire-tile-head">
                    <span className="mdb-retire-tile-dot" aria-hidden="true" />
                    <span>
                      {prefix} {bucket.yearBE}
                    </span>
                    {bucket.offset === 0 && bucket.over60Count > 0 && (
                      <span className="mdb-kpi-pill mdb-pill-danger">
                        เกิน 60: {bucket.over60Count}
                      </span>
                    )}
                  </div>
                  <div className="mdb-retire-tile-sub">
                    {bucket.entries.length > 0
                      ? `แรกสุด: ${thaiDate(bucket.entries[0].retirementDate)}`
                      : "ไม่มีผู้เกษียณ"}
                  </div>
                </div>
                <div className="mdb-retire-tile-stat">
                  <span className="mdb-retire-tile-val">
                    {bucket.entries.length.toLocaleString("th-TH")}
                  </span>
                  <span className="mdb-retire-tile-unit">คน</span>
                  <ExternalLink size={13} className="mdb-retire-tile-icon" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Visual Analytics Grid: 4 Interactive Drill-Down Panels */}
      <section className="mdb-analytics-grid">
        {/* Panel 1: Gender Distribution */}
        <div className="mdb-panel">
          <div className="mdb-panel-header">
            <div className="mdb-panel-title">
              <div className="mdb-panel-title-icon mdb-panel-icon-pink">
                <Users size={18} aria-hidden="true" />
              </div>
              <div>
                <h2>สัดส่วนเพศ (ชาย / หญิง)</h2>
                <p>จำนวนแรงงานจำแนกตามเพศ</p>
              </div>
            </div>
            <span className="mdb-panel-drill-hint">คลิกกรอง</span>
          </div>

          <div className="mdb-gender-box">
            <div className="mdb-gender-bar-container">
              <div className="mdb-gender-dual-track">
                <div
                  className="mdb-gender-bar-male"
                  style={{ width: `${genderStats.malePct}%` }}
                  title={`ชาย ${genderStats.male} คน (${genderStats.malePct}%)`}
                />
                <div
                  className="mdb-gender-bar-female"
                  style={{ width: `${genderStats.femalePct}%` }}
                  title={`หญิง ${genderStats.female} คน (${genderStats.femalePct}%)`}
                />
                {genderStats.otherPct > 0 && (
                  <div
                    className="mdb-gender-bar-other"
                    style={{ width: `${genderStats.otherPct}%` }}
                    title={`ไม่ระบุ ${genderStats.other} คน (${genderStats.otherPct}%)`}
                  />
                )}
              </div>
            </div>

            <div className="mdb-gender-stat-grid">
              <button
                type="button"
                className={`mdb-gender-stat-card mdb-gender-stat-male is-clickable${genderFilter === "MALE" ? " is-active" : ""}`}
                onClick={() => {
                  const next = genderFilter === "MALE" ? "all" : "MALE";
                  setGenderFilter(next);
                  if (next !== "all") setActiveTab("all");
                  scrollToWatchlist();
                }}
                aria-pressed={genderFilter === "MALE"}
                title="คลิกเพื่อกรองรายการเฉพาะพนักงานชาย"
              >
                <div className="mdb-gender-stat-icon">
                  <User size={20} aria-hidden="true" />
                </div>
                <div className="mdb-gender-stat-info">
                  <span className="mdb-gender-stat-label">พนักงานชาย</span>
                  <span className="mdb-gender-stat-val">{genderStats.male} คน</span>
                  <span className="mdb-gender-stat-pct">{genderStats.malePct}% ของทั้งหมด</span>
                </div>
              </button>

              <button
                type="button"
                className={`mdb-gender-stat-card mdb-gender-stat-female is-clickable${genderFilter === "FEMALE" ? " is-active" : ""}`}
                onClick={() => {
                  const next = genderFilter === "FEMALE" ? "all" : "FEMALE";
                  setGenderFilter(next);
                  if (next !== "all") setActiveTab("all");
                  scrollToWatchlist();
                }}
                aria-pressed={genderFilter === "FEMALE"}
                title="คลิกเพื่อกรองรายการเฉพาะพนักงานหญิง"
              >
                <div className="mdb-gender-stat-icon">
                  <User size={20} aria-hidden="true" />
                </div>
                <div className="mdb-gender-stat-info">
                  <span className="mdb-gender-stat-label">พนักงานหญิง</span>
                  <span className="mdb-gender-stat-val">{genderStats.female} คน</span>
                  <span className="mdb-gender-stat-pct">{genderStats.femalePct}% ของทั้งหมด</span>
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* Panel 2: Document Type Breakdown with Interactive SVG Donut Ring */}
        <div className="mdb-panel">
          <div className="mdb-panel-header">
            <div className="mdb-panel-title">
              <div className="mdb-panel-title-icon">
                <FileText size={18} aria-hidden="true" />
              </div>
              <div>
                <h2>ประเภทเอกสาร</h2>
                <p>สัดส่วนเอกสารทั้งหมดที่ใช้งาน</p>
              </div>
            </div>
            <span className="mdb-panel-drill-hint">ชี้ดู • คลิกกรอง</span>
          </div>

          {(() => {
            const activeHighlightType =
              hoveredDocType ?? (docTypeFilter !== "all" ? docTypeFilter : null);
            const activeSlice = activeHighlightType
              ? docTypeStats.find((s) => s.type === activeHighlightType) ?? null
              : null;
            return (
              <div className="mdb-donut-container">
                <div className="mdb-donut-graphic">
                  <svg viewBox="0 0 42 42" role="img" aria-label="แผนภูมิสัดส่วนประเภทเอกสาร">
                    <circle
                      cx="21"
                      cy="21"
                      r="15.91549430918954"
                      fill="transparent"
                      className="mdb-donut-track"
                      strokeWidth="5"
                    />
                    {(() => {
                      let accumulated = 0;
                      return docTypeStats.map((item) => {
                        const strokeDasharray = `${item.pct} ${100 - item.pct}`;
                        const strokeDashoffset = -accumulated;
                        accumulated += item.pct;
                        const isHighlighted = activeHighlightType === item.type;
                        return (
                          <circle
                            key={item.type}
                            cx="21"
                            cy="21"
                            r="15.91549430918954"
                            fill="transparent"
                            className="mdb-donut-slice"
                            stroke={item.color}
                            strokeWidth={isHighlighted ? 6.2 : 5}
                            opacity={activeHighlightType && !isHighlighted ? 0.35 : 1}
                            strokeDasharray={strokeDasharray}
                            strokeDashoffset={strokeDashoffset}
                            onMouseEnter={() => setHoveredDocType(item.type)}
                            onMouseLeave={() => setHoveredDocType(null)}
                            onClick={() => {
                              const next = docTypeFilter === item.type ? "all" : item.type;
                              setDocTypeFilter(next);
                              if (next !== "all") setActiveTab("all");
                              scrollToWatchlist();
                            }}
                          >
                            <title>{`${item.label}: ${item.count} ฉบับ (${item.pct}%)`}</title>
                          </circle>
                        );
                      });
                    })()}
                  </svg>
                  <div className="mdb-donut-center">
                    {activeSlice ? (
                      <>
                        <span className="mdb-donut-center-val">{activeSlice.count}</span>
                        <span className="mdb-donut-center-label">{activeSlice.pct}%</span>
                        <span className="mdb-donut-center-sub">{activeSlice.label}</span>
                      </>
                    ) : (
                      <>
                        <span className="mdb-donut-center-val">{activeDocs.length}</span>
                        <span className="mdb-donut-center-label">ฉบับ</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="mdb-donut-list">
                  {docTypeStats.map((item) => (
                    <button
                      key={item.type}
                      type="button"
                      className={`mdb-donut-item is-clickable${hoveredDocType === item.type ? " is-hovered" : ""}${docTypeFilter === item.type ? " is-active" : ""}`}
                      onMouseEnter={() => setHoveredDocType(item.type)}
                      onMouseLeave={() => setHoveredDocType(null)}
                      onClick={() => {
                        const next = docTypeFilter === item.type ? "all" : item.type;
                        setDocTypeFilter(next);
                        if (next !== "all") setActiveTab("all");
                        scrollToWatchlist();
                      }}
                      aria-pressed={docTypeFilter === item.type}
                      title={`คลิกเพื่อกรองเฉพาะ ${item.label}`}
                    >
                      <div className="mdb-donut-item-meta">
                        <span className="mdb-donut-item-name">
                          <span className="mdb-donut-dot" style={{ background: item.color }} />
                          <span>{item.label}</span>
                        </span>
                        <span className="mdb-donut-item-val">{item.count} ฉบับ ({item.pct}%)</span>
                      </div>
                      <div className="mdb-donut-item-track">
                        <div
                          className="mdb-donut-item-bar"
                          style={{ width: `${item.pct}%`, background: item.color }}
                        />
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            );
          })()}
        </div>

        {/* Panel 3: Department Rankings */}
        <div className="mdb-panel">
          <div className="mdb-panel-header">
            <div className="mdb-panel-title">
              <div className="mdb-panel-title-icon">
                <Building2 size={18} aria-hidden="true" />
              </div>
              <div>
                <h2>พนักงานตามแผนก</h2>
                <p>จำนวนแรงงานต่างด้าวแยกตามแผนก (ทั้งหมด {deptStats.length} แผนก)</p>
              </div>
            </div>
            <span className="mdb-panel-drill-hint">คลิกกรอง</span>
          </div>

          <div className="mdb-dept-list">
            {deptStats.length === 0 ? (
              <div className="mdb-empty-state">ไม่มีข้อมูลแผนก</div>
            ) : (
              deptStats.map((item, idx) => {
                const fillPct = Math.round((item.count / item.max) * 100);
                return (
                  <button
                    key={item.name}
                    type="button"
                    className={`mdb-dept-row is-clickable${deptFilter === item.name ? " is-active" : ""}`}
                    onClick={() => {
                      const next = deptFilter === item.name ? "all" : item.name;
                      setDeptFilter(next);
                      if (next !== "all") setActiveTab("all");
                      scrollToWatchlist();
                    }}
                    aria-pressed={deptFilter === item.name}
                    title={`คลิกเพื่อกรองเฉพาะแผนก ${item.name}`}
                  >
                    <span className={`mdb-dept-rank ${idx < 3 ? "mdb-dept-rank-top" : ""}`}>
                      #{idx + 1}
                    </span>
                    <span className="mdb-dept-badge">{item.name}</span>
                    <div className="mdb-dept-bar-wrap">
                      <div className="mdb-dept-bar-fill" style={{ width: `${fillPct}%` }} />
                    </div>
                    <span className="mdb-dept-count">{item.count} คน</span>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Panel 4: Nationality Distribution */}
        <div className="mdb-panel">
          <div className="mdb-panel-header">
            <div className="mdb-panel-title">
              <div className="mdb-panel-title-icon">
                <Globe2 size={18} aria-hidden="true" />
              </div>
              <div>
                <h2>สัญชาติแรงงาน</h2>
                <p>สัดส่วนตามสัญชาติต่างด้าว</p>
              </div>
            </div>
            <span className="mdb-panel-drill-hint">คลิกกรอง</span>
          </div>

          <div className="mdb-nat-grid">
            {natStats.length === 0 ? (
              <div className="mdb-empty-state">ไม่มีข้อมูลสัญชาติ</div>
            ) : (
              natStats.map((item) => (
                <button
                  key={item.name}
                  type="button"
                  className={`mdb-nat-card is-clickable${searchQuery.trim() === item.name ? " is-active" : ""}`}
                  onClick={() => {
                    const next = searchQuery.trim() === item.name ? "" : item.name;
                    setSearchQuery(next);
                    if (next !== "") setActiveTab("all");
                    scrollToWatchlist();
                  }}
                  aria-pressed={searchQuery.trim() === item.name}
                  title={`คลิกเพื่อกรองสัญชาติ ${item.name}`}
                >
                  <div className="mdb-nat-name">
                    <span className="mdb-nat-pill" style={{ background: item.color }} />
                    <span>{item.name}</span>
                  </div>
                  <div className="mdb-nat-stats">
                    <span className="mdb-nat-count">{item.count}</span>
                    <span className="mdb-nat-pct">({item.pct}%)</span>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Expiry Watchlist Section */}
      <section className="mdb-watchlist-card" id="mdb-watchlist">
        <div className="mdb-watchlist-header">
          <div className="mdb-watchlist-title">
            <div className="mdb-watchlist-title-icon">
              <ShieldAlert size={22} />
            </div>
            <div>
              <h2>ศูนย์ติดตามและต่ออายุเอกสารเร่งด่วน</h2>
              <p>เรียงตามวันครบกำหนดที่ใกล้ที่สุด เพื่อให้ดำเนินการต่ออายุได้ทันเวลา</p>
            </div>
          </div>

          <div className="mdb-tabs">
            <button
              type="button"
              className={`mdb-tab-btn ${activeTab === "urgent" ? "active" : ""}`}
              onClick={() => setActiveTab("urgent")}
            >
              <span>เร่งด่วนทั้งหมด</span>
              <span className="mdb-tab-badge">{expired.length + dueSoon.length}</span>
            </button>
            <button
              type="button"
              className={`mdb-tab-btn ${activeTab === "expired" ? "active" : ""}`}
              onClick={() => setActiveTab("expired")}
            >
              <span>หมดอายุแล้ว</span>
              <span
                className={`mdb-tab-badge${activeTab !== "expired" && expired.length > 0 ? " mwp-tab-badge-alert" : ""}`}
              >
                {expired.length}
              </span>
            </button>
            <button
              type="button"
              className={`mdb-tab-btn ${activeTab === "due" ? "active" : ""}`}
              onClick={() => setActiveTab("due")}
            >
              <span>พาสแดง/เขียว ≤ 30 วัน</span>
              <span className="mdb-tab-badge">{passportDueSoon30.length}</span>
            </button>
            <button
              type="button"
              className={`mdb-tab-btn ${activeTab === "ten_year_wp" ? "active" : ""}`}
              onClick={() => setActiveTab("ten_year_wp")}
            >
              <span>บัตร 10 ปี (ใบอนุญาตทำงาน)</span>
              <span className="mdb-tab-badge">{tenYearWorkPermitRows.length}</span>
            </button>
            <button
              type="button"
              className={`mdb-tab-btn ${activeTab === "all" ? "active" : ""}`}
              onClick={() => setActiveTab("all")}
            >
              <span>ทั้งหมด</span>
              <span className="mdb-tab-badge">{expiryRows.length}</span>
            </button>
          </div>
        </div>

        {/* Filter Controls Bar with Gender Filter */}
        <div className="mdb-controls-bar">
          <div className="mdb-search-box">
            <Search size={16} className="mdb-search-icon" />
            <input
              type="text"
              placeholder="ค้นหาชื่อพนักงาน, รหัส, แผนก หรือเลขเอกสาร..."
              className="mdb-search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <Building2 size={15} color="#64748b" />
            <select
              className="mdb-select"
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
            >
              <option value="all">ทุกแผนก ({departments.length})</option>
              {departments.map((d) => (
                <option key={d} value={d}>
                  แผนก {d}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <Users size={15} color="#64748b" aria-hidden="true" />
            <select
              className="mdb-select"
              value={genderFilter}
              onChange={(e) => setGenderFilter(e.target.value as "all" | "MALE" | "FEMALE")}
              aria-label="กรองตามเพศ"
            >
              <option value="all">ทุกเพศ (ชาย/หญิง)</option>
              <option value="MALE">เฉพาะชาย ({genderStats.male})</option>
              <option value="FEMALE">เฉพาะหญิง ({genderStats.female})</option>
            </select>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <Filter size={15} color="#64748b" aria-hidden="true" />
            <select
              className="mdb-select"
              value={docTypeFilter}
              onChange={(e) => setDocTypeFilter(e.target.value as "all" | MigrantDocumentType)}
              aria-label="กรองตามประเภทเอกสาร"
            >
              <option value="all">ทุกประเภทเอกสาร</option>
              {(Object.keys(labels) as MigrantDocumentType[]).map((t) => (
                <option key={t} value={t}>
                  {labels[t]}
                </option>
              ))}
            </select>
          </div>

          {(searchQuery !== "" ||
            deptFilter !== "all" ||
            genderFilter !== "all" ||
            docTypeFilter !== "all" ||
            activeTab !== "urgent") && (
            <button
              type="button"
              className="mdb-clear-btn"
              onClick={() => {
                setSearchQuery("");
                setDeptFilter("all");
                setGenderFilter("all");
                setDocTypeFilter("all");
                setActiveTab("urgent");
              }}
            >
              ล้างตัวกรอง
            </button>
          )}

          <div style={{ fontSize: "0.78rem", marginLeft: "auto" }} className="mdb-count-text">
            แสดงผล <b>{filteredRows.length}</b> รายการ
          </div>
        </div>

        {/* Active Filter Chips for Instant Visibility & One-Click Removal */}
        {activeFilterCount > 0 && (
          <div className="mdb-active-chips" role="region" aria-label="ตัวกรองที่กำลังใช้งาน">
            <span className="mdb-active-chips-label">กรองอยู่:</span>
            {deptFilter !== "all" && (
              <button
                type="button"
                className="mdb-filter-chip"
                onClick={() => setDeptFilter("all")}
              >
                <span>แผนก: {deptFilter}</span>
                <X size={12} aria-hidden="true" />
              </button>
            )}
            {genderFilter !== "all" && (
              <button
                type="button"
                className="mdb-filter-chip"
                onClick={() => setGenderFilter("all")}
              >
                <span>เพศ: {genderFilter === "MALE" ? "ชาย" : "หญิง"}</span>
                <X size={12} aria-hidden="true" />
              </button>
            )}
            {docTypeFilter !== "all" && (
              <button
                type="button"
                className="mdb-filter-chip"
                onClick={() => setDocTypeFilter("all")}
              >
                <span>เอกสาร: {labels[docTypeFilter]}</span>
                <X size={12} aria-hidden="true" />
              </button>
            )}
            {searchQuery.trim() !== "" && (
              <button
                type="button"
                className="mdb-filter-chip"
                onClick={() => setSearchQuery("")}
              >
                <span>ค้นหา: {searchQuery.trim()}</span>
                <X size={12} aria-hidden="true" />
              </button>
            )}
          </div>
        )}

        {/* Watchlist Table */}
        <div className="mdb-table-wrap">
          {loading ? (
            <PanelSkeleton rows={6} />
          ) : filteredRows.length === 0 ? (
            <div className="mdb-empty-state">
              <div className="mdb-empty-icon">
                <CheckCircle2 size={28} />
              </div>
              <span className="mdb-empty-title">ไม่พบรายการเอกสารในเงื่อนไขนี้</span>
              <span className="mdb-empty-desc">
                {activeTab === "expired"
                  ? "ยินดีด้วย! ไม่มีเอกสารที่หมดอายุในขณะนี้"
                  : "ไม่มีรายการที่ตรงกับคำค้นหาหรือตัวกรองที่เลือก"}
              </span>
            </div>
          ) : (
            <table className="mdb-table">
              <thead>
                <tr>
                  <th>พนักงาน</th>
                  <th>เพศ / อายุ</th>
                  <th>แผนก</th>
                  <th>ประเภทเอกสาร</th>
                  <th>รายการที่ต้องต่ออายุ</th>
                  <th>วันครบกำหนด</th>
                  <th>ระยะเวลาคงเหลือ</th>
                  <th style={{ textAlign: "right" }}>การจัดการ</th>
                </tr>
              </thead>
              <tbody>
                {pagedRows.map((r) => {
                  const remind = r.doc.remindDays ?? 30;
                  const isExp = r.days < 0;
                  const isDue = r.days >= 0 && r.days <= remind;
                  const isCaution = r.days > remind && r.days <= Math.max(90, remind);
                  const initial = r.worker.fullName.trim() ? r.worker.fullName.trim()[0] : "W";
                  const gender = getWorkerGender(r.worker);
                  const workerAge = getWorkerAge(r.worker.birthDate);

                  let statusClass = "mdb-status-pill-normal";
                  let statusText = `อีก ${formatDays(r.days)}`;
                  if (isExp) {
                    statusClass = "mdb-status-pill-expired";
                    statusText = `เกิน ${formatDays(Math.abs(r.days))}`;
                  } else if (r.days === 0) {
                    statusClass = "mdb-status-pill-due";
                    statusText = "ครบกำหนดวันนี้!";
                  } else if (isDue) {
                    statusClass = "mdb-status-pill-due";
                    statusText = `อีก ${formatDays(r.days)}`;
                  } else if (isCaution) {
                    statusClass = "mdb-status-pill-caution";
                    statusText = `อีก ${formatDays(r.days)}`;
                  }

                  return (
                    <tr
                      key={`${r.doc.id}-${r.field}`}
                      className={isExp ? "mdb-row-expired-highlight" : ""}
                    >
                      <td>
                        <div className="mdb-worker-cell">
                          <div className="mdb-avatar">{initial}</div>
                          <div className="mdb-worker-info">
                            <span className="mdb-worker-name">{r.worker.fullName}</span>
                            <span className="mdb-worker-sub">
                              <span>รหัส: {r.worker.employeeCode}</span>
                              {r.worker.nationality && <span>• {r.worker.nationality}</span>}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td>
                        <div style={{ display: "inline-flex", flexDirection: "column", gap: "2px", alignItems: "flex-start" }}>
                          {gender === "MALE" ? (
                            <span className="mwp-gender-badge mwp-gender-male">
                              <User size={12} aria-hidden="true" />
                              ชาย
                            </span>
                          ) : gender === "FEMALE" ? (
                            <span className="mwp-gender-badge mwp-gender-female">
                              <User size={12} aria-hidden="true" />
                              หญิง
                            </span>
                          ) : (
                            <span className="mwp-gender-badge mwp-gender-unknown">-</span>
                          )}
                          {workerAge !== null && (
                            <span style={{ fontSize: "0.76rem", color: "var(--text-muted, #64748b)", fontWeight: 600 }}>
                              อายุ {workerAge} ปี
                            </span>
                          )}
                        </div>
                      </td>

                      <td>
                        <span className="mdb-dept-pill">{r.worker.department || "-"}</span>
                      </td>

                      <td>
                        <div style={{ display: "inline-flex", flexDirection: "column", gap: "3px", alignItems: "flex-start" }}>
                          <span
                            className="mono"
                            style={{
                              fontWeight: 700,
                              fontSize: "0.84rem",
                              color: "var(--text-primary, #0f172a)",
                              lineHeight: 1.2,
                            }}
                          >
                            {r.field === "วันหมดอายุใบอนุญาตทำงาน"
                              ? r.doc.workPermitNumber || r.doc.documentNumber || "-"
                              : r.doc.documentNumber || "-"}
                          </span>
                          <span
                            className="mdb-doc-tag"
                            style={{
                              background: `${DOC_COLORS[r.doc.documentType]}15`,
                              color: DOC_COLORS[r.doc.documentType],
                              border: `1px solid ${DOC_COLORS[r.doc.documentType]}40`,
                              fontSize: "0.72rem",
                              padding: "2px 6px",
                              lineHeight: 1.3,
                            }}
                          >
                            <span
                              style={{
                                width: 6,
                                height: 6,
                                borderRadius: "50%",
                                background: DOC_COLORS[r.doc.documentType],
                              }}
                            />
                            {labels[r.doc.documentType]}
                          </span>
                        </div>
                      </td>

                      <td>
                        <span className="mdb-field-tag">{r.field}</span>
                      </td>

                      <td>
                        <span style={{ fontWeight: 600, color: "var(--text-primary, #1e293b)" }}>{thaiDate(r.date)}</span>
                      </td>

                      <td>
                        <span className={`mdb-status-pill ${statusClass}`}>{statusText}</span>
                      </td>

                      <td style={{ textAlign: "right" }}>
                        <button
                          type="button"
                          className="mdb-action-btn"
                          onClick={() =>
                            navigate(
                              `/migrant-workers?worker=${encodeURIComponent(r.worker.employeeCode)}&doc=${encodeURIComponent(r.doc.id)}`,
                            )
                          }
                          title="ไปที่หน้าเอกสารของพนักงานคนนี้"
                        >
                          <span>จัดการ</span>
                          <ExternalLink size={13} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
        {!loading && filteredRows.length > 0 && (
          <div className="pagination">
            <label className="page-size-control">
              แสดง
              <select
                value={watchPageSize}
                onChange={(e) => setWatchPageSize(Number(e.target.value))}
              >
                <option value={20}>20</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
              แถว/หน้า
            </label>
            <button
              type="button"
              disabled={watchPage === 1}
              onClick={() => setWatchPage((p) => p - 1)}
            >
              ก่อนหน้า
            </button>
            <span className="tabular-nums">
              หน้า {watchPage} / {watchPages} ({filteredRows.length.toLocaleString("th-TH")} รายการ)
            </span>
            <button
              type="button"
              disabled={watchPage >= watchPages}
              onClick={() => setWatchPage((p) => p + 1)}
            >
              ถัดไป
            </button>
          </div>
        )}
      </section>

      {retirementModal !== null && (() => {
        const bucket = retirementSummary.years[retirementModal];
        if (!bucket) return null;
        const list = bucket.entries;
        const modalTitle =
          bucket.offset === 0 && bucket.over60Count > 0
            ? `รายชื่อพนักงานเกษียณ ปี พ.ศ. ${bucket.yearBE} (รวมเกิน 60 ปี) — ${list.length} คน`
            : `รายชื่อพนักงานเกษียณ ปี พ.ศ. ${bucket.yearBE} (${list.length} คน)`;
        const pillToneByOffset = [
          "mdb-pill-purple",
          "mdb-pill-info",
          "mdb-pill-success",
          "mdb-pill-warning",
        ] as const;
        return (
          <Modal title={modalTitle} className="modal-wide" onClose={() => setRetirementModal(null)}>
            <div className="modal-body">
              {list.length === 0 ? (
                <p className="muted">ไม่มีรายชื่อพนักงานในเงื่อนไขนี้</p>
              ) : (
                <div className="table-wrap mdb-retire-modal-wrap">
                  <table className="mdb-retire-table">
                    <thead>
                      <tr>
                        <th>ลำดับ</th>
                        <th>รหัส</th>
                        <th>ชื่อ-สกุล</th>
                        <th>แผนก</th>
                        <th>วันเกิด</th>
                        <th>อายุ</th>
                        <th>วันครบ 60 ปี</th>
                        <th>สถานะ</th>
                        <th style={{ textAlign: "right" }}>จัดการ</th>
                      </tr>
                    </thead>
                    <tbody>
                      {list.map((entry, idx) => (
                        <tr key={entry.worker.id}>
                          <td className="mono">{idx + 1}</td>
                          <td className="mono">
                            <b>{entry.worker.employeeCode}</b>
                          </td>
                          <td>{entry.worker.fullName}</td>
                          <td>{entry.worker.department || "-"}</td>
                          <td className="mono">{thaiDate(entry.birthDate)}</td>
                          <td className="mono">{entry.currentAge} ปี</td>
                          <td className="mono">{thaiDate(entry.retirementDate)}</td>
                          <td>
                            <span
                              className={`mdb-kpi-pill ${
                                entry.isOver60Year
                                  ? "mdb-pill-danger"
                                  : pillToneByOffset[bucket.offset] ?? "mdb-pill-info"
                              }`}
                            >
                              {entry.isOver60Year
                                ? "เกิน 60 ปี"
                                : `ครบ 60 ปี พ.ศ. ${bucket.yearBE}`}
                            </span>
                          </td>
                          <td style={{ textAlign: "right" }}>
                            <button
                              type="button"
                              className="mdb-btn-inspect"
                              onClick={() => {
                                setRetirementModal(null);
                                navigate(
                                  `/migrant-workers?worker=${encodeURIComponent(entry.worker.employeeCode)}`,
                                );
                              }}
                            >
                              <ExternalLink size={13} />
                              <span>ดูข้อมูล</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {retirementSummary.missingBirthDateCount > 0 && (
                <p className="mdb-retire-note">
                  หมายเหตุ: มีพนักงานที่ยังไม่ได้ระบุวันเกิดในระบบ {retirementSummary.missingBirthDateCount} คน (ไม่ได้รวมในยอดนี้)
                </p>
              )}
            </div>
            <div className="modal-actions">
              <button
                type="button"
                className="btn secondary"
                onClick={() => setRetirementModal(null)}
              >
                ปิด
              </button>
            </div>
          </Modal>
        );
      })()}
    </div>
  );
}
