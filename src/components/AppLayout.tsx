import { useEffect, useMemo, useRef, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowDownToLine,
  ArrowRight,
  ArrowRightLeft,
  ArrowUpFromLine,
  BarChart3,
  Bell,
  Boxes,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  ClipboardList,
  DatabaseBackup,
  FileClock,
  FileText,
  Grid2X2,
  History,
  LogOut,
  MapPin,
  Menu,
  Moon,
  Palette,
  Sun,
  PackageCheck,
  PackageSearch,
  Search,
  Settings,
  SlidersHorizontal,
  LayoutDashboard,
  ShieldAlert,
  Tags,
  Users,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { daysUntil, useRenewals } from "../store/RenewalContext";
import { useAuth } from "../store/AuthContext";
import { bangkokDateKey, formatThaiDate } from "../utils/date";
import { defaultSettings, settingsService } from "../services/settingsService";
import { isSupabaseConfigured } from "../lib/supabase";
import { useIssueRequests } from "../store/IssueRequestContext";
import { prefetchRoute } from "../utils/routePrefetch";
import { formatThaiDateTime } from "../utils/date";
import { issueRequestService } from "../services/issueRequestService";
import { migrantWorkerService } from "../services/migrantWorkerService";

function IssueAlertSignature({
  path,
  requestNo,
}: {
  path?: string;
  requestNo: string;
}) {
  const [url, setUrl] = useState("");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!path) return;
    let active = true;
    setUrl("");
    setFailed(false);
    void issueRequestService
      .signatureUrl(path)
      .then((signedUrl) => {
        if (active) setUrl(signedUrl);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [path]);

  if (!path)
    return <span className="issue-alert-signature missing">ไม่พบลายเซ็น</span>;
  if (failed)
    return <span className="issue-alert-signature missing">เปิดลายเซ็นไม่ได้</span>;
  if (!url)
    return <span className="issue-alert-signature loading">กำลังโหลดลายเซ็น…</span>;
  return (
    <div className="issue-alert-signature">
      <small>ลายเซ็นหัวหน้าแผนก</small>
      <img src={url} alt={`ลายเซ็นหัวหน้าแผนกของคำขอ ${requestNo}`} />
    </div>
  );
}

const mainNav = [
  ["/", Grid2X2, "ภาพรวม"],
  ["/inventory", Boxes, "สินค้า"],
] as const;
const subNav = [
  ["/stock-in", ArrowDownToLine, "รับสินค้าเข้า"],
  ["/stock-out", ArrowUpFromLine, "เบิกสินค้าออก"],
  ["/stock-adjust", SlidersHorizontal, "ปรับยอดสต็อก"],
  ["/stock-transfer", ArrowRightLeft, "โอนย้ายสต็อก"],
  ["/history", History, "ประวัติ"],
] as const;
const trackingNav = [
  ["/issue-requests", ClipboardCheck, "คำขอเบิก"],
  ["/fulfillment", PackageCheck, "คำรอเบิก"],
  ["/reports", BarChart3, "รายงาน"],
  ["/low-stock", PackageSearch, "สินค้าใกล้หมด"],
  ["/purchase-requests", FileText, "ใบขอซื้อ"],
  ["/renewals", CalendarClock, "รายการต่ออายุ"],
] as const;
const adminNav = [
  ["/users", Users, "ผู้ใช้งาน"],
  ["/audit-log", FileClock, "บันทึกกิจกรรม"],
  ["/data-tools", DatabaseBackup, "สำรองข้อมูล"],
  ["/settings", Settings, "ตั้งค่า"],
] as const;
const titles: Record<string, string> = {
  "/": "Operations Cockpit",
  "/inventory": "คลังสินค้า",
  "/stock-in": "รับสินค้าเข้า",
  "/stock-out": "เบิกสินค้าออก",
  "/stock-adjust": "ปรับยอดสต็อก",
  "/stock-transfer": "โอนย้ายสต็อก",
  "/history": "ประวัติสต็อก",
  "/issue-requests": "คำขอเบิกสินค้า",
  "/fulfillment": "คำรอเบิก",
  "/my-issue-requests": "คำขอของฉัน",
  "/low-stock": "สินค้าใกล้หมด",
  "/purchase-requests": "ใบขอซื้อ",
  "/renewals": "รายการต่ออายุ",
  "/categories": "หมวดหมู่",
  "/locations": "ตำแหน่งจัดเก็บ",
  "/reports": "รายงาน",
  "/users": "ผู้ใช้งาน",
  "/audit-log": "บันทึกกิจกรรม",
  "/data-tools": "สำรองและกู้คืนข้อมูล",
  "/settings": "ตั้งค่า",
  "/migrant-workers": "เอกสารแรงงานต่างด้าว",
  "/migrant-dashboard": "Dashboard แรงงานต่างด้าว",
};
titles["/"] = "ระบบจัดการสำนักงาน CM";
const renewalDate = (date: string) =>
  new Intl.DateTimeFormat("th-TH", {
    day: "numeric",
    month: "short",
    year: "numeric",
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

type ThemePalette = "emerald" | "minimal" | "aurora";

const PALETTE_OPTIONS: ReadonlyArray<{
  id: ThemePalette;
  name: string;
  desc: string;
  swatch: string;
}> = [
  {
    id: "emerald",
    name: "Frozen Emerald",
    desc: "เขียวมรกต-ถนอมสายตา (CM)",
    swatch: "linear-gradient(135deg, #04231d 0%, #059669 60%, #0891b2 100%)",
  },
  {
    id: "minimal",
    name: "Emerald Minimal",
    desc: "Sidebar สว่างคลีนทั้งหน้า",
    swatch: "linear-gradient(135deg, #f8faf8 0%, #d1fae5 50%, #059669 100%)",
  },
  {
    id: "aurora",
    name: "Aurora Blue",
    desc: "น้ำเงินไฟฟ้า-ไซแอน 2026",
    swatch: "linear-gradient(135deg, #060c1d 0%, #2563eb 60%, #0891b2 100%)",
  },
];

export function AppLayout() {
  const { dueItems } = useRenewals();
  const { user, signOut } = useAuth();
  const todayKey = bangkokDateKey();
  const alertKey = `renewal-alert-dismissed-${todayKey}`;
  const alertSignature = dueItems
    .map((item) => `${item.id}:${item.expiryDate}`)
    .join("|");
  const { pending: pendingIssueRequests, ready: readyIssueRequests } =
    useIssueRequests();
  const issueAlertSignature = pendingIssueRequests
    .map((request) => `${request.id}:${request.updatedAt}`)
    .join("|");
  const issueAlertKey = `issue-request-alert:${user?.id ?? "guest"}`;
  const isIssuer = user?.role === "issuer";
  const isFulfiller = user?.role === "fulfiller";
  const isEmployeeDocumentOfficer = user?.role === "employee_document_officer";
  const isOperator = user?.role === "admin" || user?.role === "staff";
  const canViewStock = isOperator || isFulfiller;
  const roleLabel =
    user?.role === "admin"
      ? "ผู้ดูแลระบบ"
      : user?.role === "staff"
        ? "เจ้าหน้าที่พัสดุ"
        : isIssuer
          ? "ผู้ขอเบิกสินค้า"
          : isEmployeeDocumentOfficer
            ? "เจ้าหน้าที่เอกสารแรงงานต่างด้าว"
            : isFulfiller
              ? "เจ้าหน้าที่เบิกของ"
              : "ยังไม่ได้รับสิทธิ์";
  const [notifyMenuOpen, setNotifyMenuOpen] = useState(false);
  const [paletteMenuOpen, setPaletteMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true,
  );
  const [justReconnected, setJustReconnected] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let timer: number | undefined;
    const handleOffline = () => {
      if (timer) window.clearTimeout(timer);
      setIsOnline(false);
      setJustReconnected(false);
    };
    const handleOnline = () => {
      setIsOnline(true);
      setJustReconnected(true);
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(() => setJustReconnected(false), 3500);
    };
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      if (timer) window.clearTimeout(timer);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);
  const notifyWrapRef = useRef<HTMLDivElement>(null);
  const paletteWrapRef = useRef<HTMLDivElement>(null);
  const userWrapRef = useRef<HTMLDivElement>(null);
  const [renewalAlertsEnabled, setRenewalAlertsEnabled] = useState(() => {
    try {
      return (
        JSON.parse(localStorage.getItem("cm-office-settings-v1") ?? "{}")
          .renewals !== false
      );
    } catch {
      return defaultSettings.renewals;
    }
  });
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('cm_office_theme');
    if (saved === 'dark' || saved === 'light') return saved;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('cm_office_theme', theme);
  }, [theme]);

  const [palette, setPalette] = useState<ThemePalette>(() => {
    const saved = localStorage.getItem("cm_office_palette");
    if (saved === "emerald" || saved === "minimal" || saved === "aurora") return saved;
    return "emerald";
  });

  useEffect(() => {
    document.documentElement.setAttribute("data-palette", palette);
    localStorage.setItem("cm_office_palette", palette);
  }, [palette]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const [stockOpen, setStockOpen] = useState(true);
  const [query, setQuery] = useState("");
  const [showRenewalAlert, setShowRenewalAlert] = useState(false);
  const [showIssueAlert, setShowIssueAlert] = useState(false);
  const [migrantAlertItems, setMigrantAlertItems] = useState<Array<{
    workerName: string;
    employeeCode: string;
    department: string;
    docType: string;
    field: string;
    date: string;
    days: number;
  }>>([]);
  const [showMigrantAlert, setShowMigrantAlert] = useState(false);
  const migrantAlertSignature = useMemo(
    () => migrantAlertItems.map((item) => `${item.employeeCode}:${item.field}:${item.date}`).join("|"),
    [migrantAlertItems],
  );
  const migrantAlertKey = `migrant-alert-dismissed:${user?.id ?? "guest"}`;
  const loc = useLocation();
  const navigate = useNavigate();

  // Bind Ctrl+K / Cmd+K shortcut to focus global inventory search
  useEffect(() => {
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        if (searchInputRef.current) {
          e.preventDefault();
          searchInputRef.current.focus();
          searchInputRef.current.select();
        }
      } else if (e.key === "Escape") {
        setNotifyMenuOpen(false);
        setPaletteMenuOpen(false);
        setUserMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Close topbar popovers on outside click
  useEffect(() => {
    if (!notifyMenuOpen && !paletteMenuOpen && !userMenuOpen) return;
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (notifyWrapRef.current && !notifyWrapRef.current.contains(target)) {
        setNotifyMenuOpen(false);
      }
      if (paletteWrapRef.current && !paletteWrapRef.current.contains(target)) {
        setPaletteMenuOpen(false);
      }
      if (userWrapRef.current && !userWrapRef.current.contains(target)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onMouseDown);
    return () => document.removeEventListener("mousedown", onMouseDown);
  }, [notifyMenuOpen, paletteMenuOpen, userMenuOpen]);

  const totalAlertCount =
    (isOperator ? pendingIssueRequests.length : 0) +
    (canViewStock ? readyIssueRequests.length : 0) +
    (isOperator || isEmployeeDocumentOfficer ? migrantAlertItems.length : 0) +
    (isOperator && renewalAlertsEnabled ? dueItems.length : 0);
  useEffect(() => {
    if (!isSupabaseConfigured || !isOperator) return;
    void settingsService
      .load()
      .then((settings) => setRenewalAlertsEnabled(settings.renewals))
      .catch(console.error);
  }, [isOperator]);
  useEffect(() => {
    if (
      !isOperator ||
      pendingIssueRequests.length ||
      !renewalAlertsEnabled ||
      !alertSignature
    ) {
      setShowRenewalAlert(false);
      return;
    }
    const dismissed = sessionStorage.getItem(alertKey);
    const snoozedUntil = Number(
      localStorage.getItem("renewal-alert-snoozed-until") ?? 0,
    );
    if (dismissed !== alertSignature && Date.now() >= snoozedUntil)
      setShowRenewalAlert(true);
  }, [
    alertKey,
    alertSignature,
    isOperator,
    pendingIssueRequests.length,
    renewalAlertsEnabled,
  ]);
  useEffect(() => {
    if (!isOperator || !issueAlertSignature) {
      setShowIssueAlert(false);
      return;
    }
    try {
      const seen = new Set<string>(
        JSON.parse(sessionStorage.getItem(issueAlertKey) ?? "[]"),
      );
      if (pendingIssueRequests.some((request) => !seen.has(request.id)))
        setShowIssueAlert(true);
    } catch {
      setShowIssueAlert(true);
    }
  }, [isOperator, issueAlertKey, issueAlertSignature, pendingIssueRequests]);
  const closeRenewalAlert = () => {
    sessionStorage.setItem(alertKey, alertSignature);
    setShowRenewalAlert(false);
  };
  const snoozeRenewalAlert = () => {
    localStorage.setItem(
      "renewal-alert-snoozed-until",
      String(Date.now() + 4 * 60 * 60 * 1000),
    );
    setShowRenewalAlert(false);
  };
  // Load urgent migrant worker documents
  useEffect(() => {
    if (!isSupabaseConfigured || (!isEmployeeDocumentOfficer && !isOperator)) return;
    void migrantWorkerService
      .load()
      .then((snap) => {
        const workerMap = new Map(snap.workers.map((w) => [w.id, w]));
        const urgent: Array<{
          workerName: string;
          employeeCode: string;
          department: string;
          docType: string;
          field: string;
          date: string;
          days: number;
        }> = [];

        for (const doc of snap.documents) {
          if (!doc.isActive) continue;
          const worker = workerMap.get(doc.workerId);
          if (!worker || !worker.isActive) continue;
          const remindDays = doc.remindDays ?? 30;

          const checkField = (val: string | null, label: string) => {
            if (!val) return;
            const days = Math.ceil(
              (new Date(`${val}T00:00:00`).getTime() -
                new Date(new Date().toDateString()).getTime()) /
                86400000,
            );
            if (days <= remindDays) {
              urgent.push({
                workerName: worker.fullName,
                employeeCode: worker.employeeCode,
                department: worker.department,
                docType: doc.documentType,
                field: label,
                date: val,
                days,
              });
            }
          };

          checkField(
            doc.expiresOn,
            doc.documentType.includes("PASSPORT")
              ? "วันหมดอายุพาสปอร์ต"
              : "วันหมดอายุบัตร",
          );
          checkField(doc.visaExpiresOn, "วันหมดอายุวีซ่า");
          checkField(doc.workPermitExpiresOn, "วันหมดอายุใบอนุญาตทำงาน");
          checkField(doc.areaPermitExpiresOn, "วันหมดอายุใบออกนอกพื้นที่");
        }

        urgent.sort((a, b) => a.days - b.days);
        setMigrantAlertItems(urgent);
      })
      .catch(console.error);
  }, [isEmployeeDocumentOfficer, isOperator]);

  // Approach 1: Automatic Popup trigger for employee_document_officer ONLY!
  useEffect(() => {
    if (!isEmployeeDocumentOfficer || !migrantAlertItems.length || !migrantAlertSignature) {
      setShowMigrantAlert(false);
      return;
    }
    const dismissed = sessionStorage.getItem(migrantAlertKey);
    const snoozedUntil = Number(
      localStorage.getItem(`migrant-alert-snooze:${user?.id ?? "guest"}`) ?? 0,
    );
    if (dismissed !== migrantAlertSignature && Date.now() >= snoozedUntil) {
      setShowMigrantAlert(true);
    }
  }, [isEmployeeDocumentOfficer, migrantAlertItems.length, migrantAlertSignature, migrantAlertKey, user?.id]);

  const closeMigrantAlert = () => {
    sessionStorage.setItem(migrantAlertKey, migrantAlertSignature);
    setShowMigrantAlert(false);
  };

  const snoozeMigrantAlert = () => {
    localStorage.setItem(
      `migrant-alert-snooze:${user?.id ?? "guest"}`,
      String(Date.now() + 4 * 60 * 60 * 1000),
    );
    setShowMigrantAlert(false);
  };

  const closeIssueAlert = () => {
    sessionStorage.setItem(
      issueAlertKey,
      JSON.stringify(pendingIssueRequests.map((request) => request.id)),
    );
    setShowIssueAlert(false);
  };
  const title = loc.pathname.startsWith("/inventory/")
    ? "รายละเอียดสินค้า"
    : (titles[loc.pathname] ?? "ระบบสต็อก");
  const dashboard = loc.pathname === "/";
  return (
    <div className={`app-shell ops-shell ${dashboard ? "dashboard-page" : ""}`}>
      <a href="#main-content" className="skip-link">
        ข้ามไปยังเนื้อหาหลัก
      </a>
      {open && (
        <button
          className="mobile-overlay"
          aria-label="ปิดเมนู"
          onClick={() => setOpen(false)}
        />
      )}
      <aside className={`sidebar ops-sidebar ${open ? "open" : ""}`}>
        <div className="brand ops-brand">
          <img
            className="cm-brand-logo"
            src="/cm_logo.png"
            alt="โลโก้เชียงใหม่โฟรเซ่นฟูดส์"
          />
          <div className="brand-copy">
            <em className="ops-brand-tag">ENTERPRISE 2026</em>
            <strong>ระบบจัดการสำนักงาน</strong>
            <span>เชียงใหม่โฟรเซ่นฟูดส์</span>
          </div>
          <button
            className="icon-btn mobile-only"
            aria-label="ปิดเมนู"
            onClick={() => setOpen(false)}
          >
            <X size={20} />
          </button>
        </div>
        <nav
          className="ops-nav"
          onMouseOver={(event) => {
            const href = (event.target as HTMLElement | null)
              ?.closest("a")
              ?.getAttribute("href");
            if (href) prefetchRoute(href);
          }}
          onFocus={(event) => {
            const href = (event.target as HTMLElement | null)
              ?.closest("a")
              ?.getAttribute("href");
            if (href) prefetchRoute(href);
          }}
        >
          {isEmployeeDocumentOfficer && (
            <>
              <span className="nav-section-label">ต่อภาษีพนักงานต่างด้าว</span>
              <NavLink to="/migrant-dashboard" onClick={() => setOpen(false)}>
                <LayoutDashboard size={21} />
                <span>ภาพรวม Dashboard</span>
              </NavLink>
              <NavLink to="/migrant-workers" onClick={() => setOpen(false)}>
                <Users size={21} />
                <span>เอกสารแรงงานต่างด้าว</span>
              </NavLink>
            </>
          )}
          {isIssuer && (
            <>
              <NavLink to="/issue-requests" onClick={() => setOpen(false)}>
                <ClipboardCheck size={21} />
                <span>ขอเบิกสินค้า</span>
              </NavLink>
              <NavLink to="/my-issue-requests" onClick={() => setOpen(false)}>
                <History size={21} />
                <span>คำขอของฉัน</span>
              </NavLink>
            </>
          )}
          {isFulfiller && (
            <>
              {mainNav.map(([to, Icon, label]) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === "/"}
                  onClick={() => setOpen(false)}
                >
                  <Icon size={21} />
                  <span>{label}</span>
                </NavLink>
              ))}
              <button
                className="nav-group"
                onClick={() => setStockOpen((v) => !v)}
              >
                <ClipboardList size={21} />
                <span>รายการสต๊อค</span>
                {stockOpen ? (
                  <ChevronUp className="nav-tail" size={16} />
                ) : (
                  <ChevronDown className="nav-tail" size={16} />
                )}
              </button>
              {stockOpen && (
                <div className="sub-nav">
                  <NavLink to="/fulfillment" onClick={() => setOpen(false)}>
                    <PackageCheck size={19} />
                    <span>คำรอเบิก</span>
                    {readyIssueRequests.length > 0 && (
                      <em className="nav-count">{readyIssueRequests.length}</em>
                    )}
                  </NavLink>
                  {subNav.map(([to, Icon, label]) => (
                    <NavLink key={to} to={to} onClick={() => setOpen(false)}>
                      <Icon size={19} />
                      <span>{label}</span>
                    </NavLink>
                  ))}
                </div>
              )}
              <NavLink to="/reports" onClick={() => setOpen(false)}>
                <BarChart3 size={21} />
                <span>รายงาน</span>
              </NavLink>
              <NavLink to="/low-stock" onClick={() => setOpen(false)}>
                <PackageSearch size={21} />
                <span>สินค้าใกล้หมด</span>
              </NavLink>
              <NavLink to="/categories" onClick={() => setOpen(false)}>
                <Tags size={21} />
                <span>หมวดหมู่</span>
              </NavLink>
            </>
          )}
          {isOperator && (
            <>
              {mainNav.map(([to, Icon, label]) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === "/"}
                  onClick={() => setOpen(false)}
                >
                  <Icon size={21} />
                  <span>{label}</span>
                </NavLink>
              ))}
              <button
                className="nav-group"
                onClick={() => setStockOpen((v) => !v)}
              >
                <ClipboardList size={21} />
                <span>รายการสต็อก</span>
                {stockOpen ? (
                  <ChevronUp className="nav-tail" size={16} />
                ) : (
                  <ChevronDown className="nav-tail" size={16} />
                )}
              </button>
              {stockOpen && (
                <div className="sub-nav">
                  {subNav.map(([to, Icon, label]) => (
                    <NavLink key={to} to={to} onClick={() => setOpen(false)}>
                      <Icon size={19} />
                      <span>{label}</span>
                    </NavLink>
                  ))}
                </div>
              )}
              <div className="nav-separator" />
              <span className="nav-section-label">ติดตามและรายงาน</span>
              {trackingNav.map(([to, Icon, label]) => (
                <NavLink key={to} to={to} onClick={() => setOpen(false)}>
                  <Icon size={21} />
                  <span>{label}</span>
                  {to === "/issue-requests" &&
                    pendingIssueRequests.length > 0 && (
                      <em className="nav-count">
                        {pendingIssueRequests.length}
                      </em>
                    )}
                  {to === "/fulfillment" && readyIssueRequests.length > 0 && (
                    <em className="nav-count">{readyIssueRequests.length}</em>
                  )}
                </NavLink>
              ))}
              <div className="nav-separator" />
              <span className="nav-section-label">ข้อมูลสินค้า</span>
              <NavLink to="/categories" onClick={() => setOpen(false)}>
                <Tags size={21} />
                <span>หมวดหมู่</span>
              </NavLink>
              {user?.role === "admin" && (
                <NavLink to="/locations" onClick={() => setOpen(false)}>
                  <MapPin size={21} />
                  <span>ตำแหน่งจัดเก็บ</span>
                </NavLink>
              )}
              <div className="nav-separator" />
              <span className="nav-section-label">ต่อภาษีพนักงานต่างด้าว</span>
              <NavLink to="/migrant-dashboard" onClick={() => setOpen(false)}>
                <LayoutDashboard size={21} />
                <span>ภาพรวม Dashboard</span>
              </NavLink>
              <NavLink to="/migrant-workers" onClick={() => setOpen(false)}>
                <Users size={21} />
                <span>เอกสารแรงงานต่างด้าว</span>
              </NavLink>
              {user?.role === "admin" && (
                <>
                  <div className="nav-separator" />
                  <span className="nav-section-label">ผู้ดูแลระบบ</span>
                  {adminNav.map(([to, Icon, label]) => (
                    <NavLink key={to} to={to} onClick={() => setOpen(false)}>
                      <Icon size={21} />
                      <span>{label}</span>
                    </NavLink>
                  ))}
                </>
              )}
            </>
          )}
        </nav>
        <div className="side-profile ops-profile">
          <div className="avatar">{user?.name.slice(0, 2)}</div>
          <div>
            <strong>{user?.name}</strong>
            <span>{roleLabel}</span>
          </div>
        </div>
        <button
          className="logout"
          onClick={async () => {
            await signOut();
            navigate("/login");
          }}
        >
          <LogOut size={20} />
          ออกจากระบบ
        </button>
      </aside>
      <div className="main-area ops-main">
        <header className="topbar ops-topbar">
          <button
            type="button"
            className="icon-btn menu-btn"
            aria-label="เปิดเมนู"
            onClick={() => setOpen(true)}
          >
            <Menu size={20} aria-hidden="true" />
          </button>
          <div className="ops-heading">
            <h1>{title}</h1>
            <p>
              <span className="ops-heading-module">
                {loc.pathname.startsWith("/migrant")
                  ? "เอกสารแรงงานต่างด้าว"
                  : "คลังวัสดุสำนักงาน"}
              </span>
              <span className="ops-heading-dot" aria-hidden="true">·</span>
              <span>{formatThaiDate()}</span>
            </p>
          </div>
          <div className="ops-header-tools">
            {canViewStock && !loc.pathname.startsWith("/migrant") && (
              <label className="ops-search">
                <Search size={16} aria-hidden="true" />
                <input
                  ref={searchInputRef}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && query.trim())
                      navigate(
                        `/inventory?search=${encodeURIComponent(query.trim())}`,
                      );
                  }}
                  placeholder="ค้นหาสินค้า รหัส หรือบาร์โค้ด"
                />
                <kbd>Ctrl+K</kbd>
              </label>
            )}
            {dashboard && canViewStock && (
              <>
                <NavLink to="/stock-in" className="header-action receive">
                  <ArrowDownToLine size={16} aria-hidden="true" />
                  รับเข้า
                </NavLink>
                <NavLink to="/stock-out" className="header-action issue">
                  <ArrowUpFromLine size={16} aria-hidden="true" />
                  เบิกออก
                </NavLink>
              </>
            )}
            {(canViewStock || isEmployeeDocumentOfficer) && (
              <div className="ops-popover-wrap" ref={notifyWrapRef}>
                <button
                  type="button"
                  className="icon-btn notify"
                  aria-label="เปิดการแจ้งเตือน"
                  aria-expanded={notifyMenuOpen}
                  onClick={() => {
                    setNotifyMenuOpen((v) => !v);
                    setPaletteMenuOpen(false);
                    setUserMenuOpen(false);
                  }}
                >
                  <Bell size={22} />
                  {totalAlertCount > 0 && (
                    <span className="notify-count-badge">
                      {totalAlertCount > 99 ? "99+" : totalAlertCount}
                    </span>
                  )}
                </button>
                {notifyMenuOpen && (
                  <div className="ops-popover notify-popover" role="menu">
                    <div className="ops-popover-header">
                      <strong>ศูนย์แจ้งเตือน</strong>
                      <span className="ops-popover-pill">{totalAlertCount} รายการ</span>
                    </div>
                    {totalAlertCount === 0 ? (
                      <div className="ops-popover-empty">
                        ไม่มีการแจ้งเตือนค้างในขณะนี้
                      </div>
                    ) : (
                      <div className="ops-popover-list">
                        {isOperator && pendingIssueRequests.length > 0 && (
                          <button
                            type="button"
                            className="ops-popover-item"
                            onClick={() => {
                              setNotifyMenuOpen(false);
                              setShowIssueAlert(true);
                            }}
                          >
                            <ClipboardCheck size={17} />
                            <div>
                              <b>คำขอเบิกรออนุมัติ</b>
                              <small>{pendingIssueRequests.length} คำขอที่รอตรวจสอบ</small>
                            </div>
                            <span className="ops-popover-count">{pendingIssueRequests.length}</span>
                          </button>
                        )}
                        {canViewStock && readyIssueRequests.length > 0 && (
                          <button
                            type="button"
                            className="ops-popover-item"
                            onClick={() => {
                              setNotifyMenuOpen(false);
                              navigate("/fulfillment");
                            }}
                          >
                            <PackageCheck size={17} />
                            <div>
                              <b>คำขอรอจ่ายของ</b>
                              <small>{readyIssueRequests.length} รายการพร้อมจ่ายจากคลัง</small>
                            </div>
                            <span className="ops-popover-count">{readyIssueRequests.length}</span>
                          </button>
                        )}
                        {(isOperator || isEmployeeDocumentOfficer) &&
                          migrantAlertItems.length > 0 && (
                            <button
                              type="button"
                              className="ops-popover-item"
                              onClick={() => {
                                setNotifyMenuOpen(false);
                                setShowMigrantAlert(true);
                              }}
                            >
                              <ShieldAlert size={17} />
                              <div>
                                <b>เอกสารแรงงานต่างด้าว</b>
                                <small>{migrantAlertItems.length} รายการใกล้ครบกำหนด/หมดอายุ</small>
                              </div>
                              <span className="ops-popover-count">{migrantAlertItems.length}</span>
                            </button>
                          )}
                        {isOperator && renewalAlertsEnabled && dueItems.length > 0 && (
                          <button
                            type="button"
                            className="ops-popover-item"
                            onClick={() => {
                              setNotifyMenuOpen(false);
                              setShowRenewalAlert(true);
                            }}
                          >
                            <CalendarClock size={17} />
                            <div>
                              <b>รายการต่ออายุสำนักงาน</b>
                              <small>{dueItems.length} รายการใกล้ครบกำหนด</small>
                            </div>
                            <span className="ops-popover-count">{dueItems.length}</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
            {/* Palette Theme Switcher (2026) */}
            <div className="ops-popover-wrap" ref={paletteWrapRef}>
              <button
                type="button"
                className="icon-btn palette-toggle"
                aria-label="เปลี่ยนโทนสีธีม"
                title="เปลี่ยนโทนสีธีม (Frozen Emerald / Emerald Minimal / Aurora Blue)"
                aria-expanded={paletteMenuOpen}
                onClick={() => {
                  setPaletteMenuOpen((v) => !v);
                  setNotifyMenuOpen(false);
                  setUserMenuOpen(false);
                }}
              >
                <Palette size={20} />
              </button>
              {paletteMenuOpen && (
                <div className="ops-popover palette-popover" role="menu">
                  <div className="ops-popover-header">
                    <strong>โทนสีธีม 2026</strong>
                    <span className="ops-popover-pill">
                      {PALETTE_OPTIONS.find((p) => p.id === palette)?.name}
                    </span>
                  </div>
                  <div className="palette-list">
                    {PALETTE_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        role="menuitemradio"
                        aria-checked={palette === opt.id}
                        className={`palette-option ${palette === opt.id ? "active" : ""}`}
                        onClick={() => {
                          setPalette(opt.id);
                          setPaletteMenuOpen(false);
                        }}
                      >
                        <span
                          className="palette-swatch"
                          style={{ background: opt.swatch }}
                          aria-hidden="true"
                        />
                        <div className="palette-option-copy">
                          <b>{opt.name}</b>
                          <small>{opt.desc}</small>
                        </div>
                        {palette === opt.id && (
                          <Check size={16} className="palette-check" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
            {/* Theme Toggle Button (Light / Dark) */}
            <button
              type="button"
              className="icon-btn theme-toggle"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "เปลี่ยนเป็นโหมดสว่าง" : "เปลี่ยนเป็นโหมดมืด"}
              title={theme === "dark" ? "เปลี่ยนเป็นโหมดสว่าง (Light Mode)" : "เปลี่ยนเป็นโหมดมืด (Dark Mode)"}
            >
              {theme === "dark" ? (
                <Sun size={20} style={{ color: "#fbbf24" }} />
              ) : (
                <Moon size={20} style={{ color: "#475569" }} />
              )}
            </button>
            <div className="ops-popover-wrap" ref={userWrapRef}>
              <button
                type="button"
                className="top-user ops-user"
                aria-label="เปิดเมนูผู้ใช้งาน"
                aria-expanded={userMenuOpen}
                onClick={() => {
                  setUserMenuOpen((v) => !v);
                  setNotifyMenuOpen(false);
                  setPaletteMenuOpen(false);
                }}
              >
                <div className="avatar">{user?.name.slice(0, 2)}</div>
                <ChevronDown size={17} />
              </button>
              {userMenuOpen && (
                <div className="ops-popover user-popover" role="menu">
                  <div className="ops-user-summary">
                    <strong>{user?.name}</strong>
                    <span>{user?.email}</span>
                    <div className="ops-user-meta-pills">
                      {user?.department && (
                        <span className="ops-popover-pill">แผนก {user.department}</span>
                      )}
                      <span className="ops-popover-pill">{roleLabel}</span>
                    </div>
                  </div>
                  <div className="ops-popover-divider" />
                  <div className="palette-inline-section">
                    <span>โทนสี</span>
                    <div className="palette-inline-row">
                      {PALETTE_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          className={`palette-dot-btn ${palette === opt.id ? "active" : ""}`}
                          title={opt.name}
                          aria-label={`เลือกโทนสี ${opt.name}`}
                          onClick={() => setPalette(opt.id)}
                        >
                          <span
                            className="palette-swatch small"
                            style={{ background: opt.swatch }}
                          />
                          <em>{opt.name.split(" ")[0]}</em>
                        </button>
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="ops-popover-action"
                    onClick={() => {
                      toggleTheme();
                      setUserMenuOpen(false);
                    }}
                  >
                    {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
                    <span>{theme === "dark" ? "สลับเป็นโหมดสว่าง" : "สลับเป็นโหมดมืด"}</span>
                  </button>
                  <button
                    type="button"
                    className="ops-popover-action danger"
                    onClick={async () => {
                      setUserMenuOpen(false);
                      await signOut();
                      navigate("/login");
                    }}
                  >
                    <LogOut size={16} />
                    <span>ออกจากระบบ</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>
        <main id="main-content" tabIndex={-1}>
          {(!isOnline || justReconnected) && (
            <div
              className={`network-banner ${isOnline ? "is-online" : "is-offline"}`}
              role="status"
              aria-live="polite"
            >
              {isOnline ? <Wifi size={16} aria-hidden="true" /> : <WifiOff size={16} aria-hidden="true" />}
              <span>
                {isOnline
                  ? "เชื่อมต่ออินเทอร์เน็ตกลับมาแล้ว"
                  : "ขาดการเชื่อมต่ออินเทอร์เน็ต — กรุณาตรวจสอบเครือข่ายก่อนบันทึกข้อมูล"}
              </span>
            </div>
          )}
          <div key={loc.pathname} className="page-transition-shell">
            <Outlet />
          </div>
        </main>
      </div>
      {isOperator && showRenewalAlert && (
        <div className="renewal-news-backdrop" role="presentation">
          <section
            className="renewal-news-modal"
            role="dialog"
            aria-modal="true"
            aria-label="แจ้งเตือนรายการต่ออายุ"
          >
            <button
              className="renewal-news-close"
              onClick={closeRenewalAlert}
              aria-label="ปิด"
            >
              <X />
            </button>
            <header>
              <span>
                <Bell />
              </span>
              <div>
                <small>ข่าวแจ้งเตือน</small>
                <h2>มีรายการใกล้ถึงกำหนดต่ออายุ</h2>
                <p>พบ {dueItems.length} รายการที่ควรตรวจสอบและดำเนินการ</p>
              </div>
            </header>
            <div className="renewal-news-list">
              {dueItems.slice(0, 4).map((item) => {
                const days = daysUntil(item.expiryDate);
                return (
                  <article key={item.id}>
                    <span className={days < 0 ? "overdue" : "due"}>
                      <CalendarClock />
                    </span>
                    <div>
                      <b>{item.name}</b>
                      <p>
                        {item.owner} · ครบกำหนด {renewalDate(item.expiryDate)}
                      </p>
                    </div>
                    <strong className={days < 0 ? "overdue" : ""}>
                      {days < 0
                        ? `เกิน ${Math.abs(days)} วัน`
                        : days === 0
                          ? "วันนี้"
                          : `อีก ${days} วัน`}
                    </strong>
                  </article>
                );
              })}
            </div>
            <footer>
              <button className="btn secondary" onClick={snoozeRenewalAlert}>
                เตือนอีกครั้งใน 4 ชม.
              </button>
              <button className="btn secondary" onClick={closeRenewalAlert}>
                รับทราบ
              </button>
              <button
                className="btn primary"
                onClick={() => {
                  closeRenewalAlert();
                  navigate("/renewals");
                }}
              >
                ดูรายการทั้งหมด <ArrowRight size={17} />
              </button>
            </footer>
          </section>
        </div>
      )}
      {isOperator && showIssueAlert && (
        <div className="renewal-news-backdrop" role="presentation">
          <section
            className="renewal-news-modal"
            role="dialog"
            aria-modal="true"
            aria-label="แจ้งเตือนคำขอเบิก"
          >
            <button
              className="renewal-news-close"
              onClick={closeIssueAlert}
              aria-label="ปิด"
            >
              <X />
            </button>
            <header>
              <span>
                <ClipboardCheck />
              </span>
              <div>
                <small>คำขอใหม่</small>
                <h2>มีคำขอเบิกรออนุมัติ</h2>
                <p>พบ {pendingIssueRequests.length} คำขอที่ยังไม่ตัดสต็อก</p>
              </div>
            </header>
            <div className="renewal-news-list">
              {pendingIssueRequests.slice(0, 4).map((request) => (
                <article className="issue-alert-entry" key={request.id}>
                  <span className="due">
                    <CheckCircle2 />
                  </span>
                  <div>
                    <b>{request.requestNo}</b>
                    <p>
                      {request.requestedByName} · {request.lines.length} รายการ
                    </p>
                  </div>
                  <IssueAlertSignature
                    path={request.signaturePath}
                    requestNo={request.requestNo}
                  />
                  <strong>{formatThaiDateTime(request.createdAt)}</strong>
                </article>
              ))}
            </div>
            <footer>
              <button className="btn secondary" onClick={closeIssueAlert}>
                ไว้ภายหลัง
              </button>
              <button
                className="btn primary"
                onClick={() => {
                  closeIssueAlert();
                  navigate("/issue-requests");
                }}
              >
                ตรวจสอบคำขอ <ArrowRight size={17} />
              </button>
            </footer>
          </section>
        </div>
      )}

      {/* Migrant Worker Document Alert Modal */}
      {showMigrantAlert && (
        <div className="renewal-news-backdrop" role="presentation">
          <section
            className="renewal-news-modal"
            role="dialog"
            aria-modal="true"
            aria-label="แจ้งเตือนเอกสารแรงงานต่างด้าว"
          >
            <button
              className="renewal-news-close"
              onClick={closeMigrantAlert}
              aria-label="ปิด"
            >
              <X />
            </button>
            <header style={{ background: "linear-gradient(135deg, #071530 0%, #0e376d 100%)" }}>
              <span>
                <ShieldAlert size={26} />
              </span>
              <div>
                <small style={{ color: "#93c5fd", fontWeight: 700 }}>
                  {isEmployeeDocumentOfficer ? "แจ้งเตือนงานต่อภาษี/เอกสารแรงงานต่างด้าว" : "ภาพรวมเอกสารแรงงานต่างด้าว"}
                </small>
                <h2>เอกสารใกล้ครบกำหนด / หมดอายุ</h2>
                <p>พบ {migrantAlertItems.length} รายการที่ต้องติดตามและดำเนินการต่ออายุ</p>
              </div>
            </header>
            <div className="renewal-news-list">
              {migrantAlertItems.slice(0, 5).map((item, idx) => (
                <article key={`${item.employeeCode}-${item.field}-${idx}`}>
                  <span className={item.days < 0 ? "overdue" : "due"}>
                    <CalendarClock />
                  </span>
                  <div>
                    <b>{item.workerName} ({item.employeeCode})</b>
                    <p>
                      แผนก {item.department} · {item.field} · ครบกำหนด {renewalDate(item.date)}
                    </p>
                  </div>
                  <strong className={item.days < 0 ? "overdue" : ""}>
                    {item.days < 0
                      ? `เกิน ${formatDays(Math.abs(item.days))}`
                      : item.days === 0
                        ? "ครบกำหนดวันนี้"
                        : `อีก ${formatDays(item.days)}`}
                  </strong>
                </article>
              ))}
              {migrantAlertItems.length > 5 && (
                <div style={{ textAlign: "center", padding: "10px 0", fontSize: "0.82rem", color: "#64748b" }}>
                  และอีก {migrantAlertItems.length - 5} รายการที่ต้องดำเนินการ...
                </div>
              )}
            </div>
            <footer>
              <button className="btn secondary" onClick={snoozeMigrantAlert}>
                เตือนอีกครั้งใน 4 ชม.
              </button>
              <button className="btn secondary" onClick={closeMigrantAlert}>
                รับทราบ
              </button>
              <button
                className="btn primary"
                onClick={() => {
                  closeMigrantAlert();
                  navigate("/migrant-workers");
                }}
              >
                จัดการเอกสาร <ArrowRight size={17} />
              </button>
            </footer>
          </section>
        </div>
      )}
    </div>
  );
}
