import {
  AlertOctagon,
  AlertTriangle,
  ArrowDownToLine,
  ArrowRight,
  ArrowRightLeft,
  ArrowUpFromLine,
  Boxes,
  CheckCircle2,
  ClipboardList,
  Clock3,
  FileText,
  PackageCheck,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useStock } from "../store/StockContext";
import { useAuth } from "../store/AuthContext";
import { formatThaiDate } from "../utils/date";

export function DashboardPage() {
  const { items, locations, transactions } = useStock();
  const { user } = useAuth();
  const activeItems = items.filter((item) => item.isActive);
  const low = activeItems.filter(
    (item) => item.quantity > 0 && item.quantity <= item.minStock,
  );
  const out = activeItems.filter((item) => item.quantity === 0);
  const urgent = [...out, ...low];
  const normal = Math.max(0, activeItems.length - urgent.length);
  const healthyPct = activeItems.length
    ? Math.round((normal / activeItems.length) * 100)
    : 100;
  const canMoveStock =
    user?.role === "admin" ||
    user?.role === "staff" ||
    user?.role === "fulfiller";

  const time = (date: string) =>
    new Intl.DateTimeFormat("th-TH", {
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(date));
  const locationName = (id: string) =>
    locations.find((location) => location.id === id)?.name;

  return (
    <div className="essential-dashboard">
      {/* Slim Executive Command Strip with Integrated Stock Health Bar */}
      <section className="ops-exec-strip">
        <div className="ops-exec-greet">
          <div className="ops-exec-greet-row">
            <h2>สวัสดีคุณ {user?.name ?? "ผู้ใช้งาน"}</h2>
          </div>
          <p>
            ภาพรวมสต็อกวัสดุสำนักงาน •{" "}
            {formatThaiDate(new Date(), {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </p>
        </div>

        <div
          className="ops-exec-health"
          aria-label={`ความพร้อมคลังสินค้า ${healthyPct}% ปกติ ${normal} ใกล้หมด ${low.length} หมด ${out.length}`}
        >
          <div className="ops-exec-health-top">
            <span>ความพร้อมคลังสินค้า</span>
            <strong>พร้อมเบิก {healthyPct}%</strong>
          </div>
          <div className="ops-exec-health-bar">
            <i className="normal" style={{ flex: normal || 0.15 }} />
            <i className="low" style={{ flex: low.length || 0.08 }} />
            <i className="out" style={{ flex: out.length || 0.08 }} />
          </div>
          <div className="ops-exec-health-legend">
            <span>
              <b style={{ background: "#34d399" }} /> ปกติ {normal}
            </span>
            <span>
              <b style={{ background: "#fbbf24" }} /> ใกล้หมด {low.length}
            </span>
            <span>
              <b style={{ background: "#f87171" }} /> หมด {out.length}
            </span>
          </div>
        </div>

        <div className="ops-exec-actions">
          {canMoveStock && (
            <>
              <Link
                to="/stock-in"
                className="mwp-btn-hero-primary ops-exec-mobile-cta"
              >
                <ArrowDownToLine size={15} aria-hidden="true" />
                <span>รับเข้า</span>
              </Link>
              <Link
                to="/stock-out"
                className="mwp-btn-hero-glass ops-exec-mobile-cta"
              >
                <ArrowUpFromLine size={15} aria-hidden="true" />
                <span>เบิกออก</span>
              </Link>
            </>
          )}
          <Link to="/inventory" className="mwp-btn-hero-primary">
            <Boxes size={15} aria-hidden="true" />
            <span>ดูคลังสินค้า</span>
          </Link>
          <Link to="/low-stock" className="mwp-btn-hero-glass">
            <AlertTriangle size={15} aria-hidden="true" />
            <span>ต้องสั่งซื้อ ({urgent.length})</span>
          </Link>
        </div>
      </section>

      {/* Compact 4-Card KPI Strip */}
      <section className="mwp-stats-grid ops-kpi-grid">
        <Link to="/inventory" className="mwp-stat-card mwp-stat-blue ops-kpi-link">
          <div className="mwp-stat-top">
            <span className="mwp-stat-title">สินค้าทั้งหมด</span>
            <div className="mwp-stat-icon">
              <Boxes size={16} aria-hidden="true" />
            </div>
          </div>
          <div className="mwp-stat-val-row">
            <span className="mwp-stat-val tabular-nums">
              {activeItems.length.toLocaleString("th-TH")}
            </span>
            <span className="mwp-stat-unit">รายการ</span>
          </div>
          <div className="mwp-stat-hint">
            <span>เปิดคลังสินค้าทั้งหมด</span>
          </div>
        </Link>

        <Link to="/inventory" className="mwp-stat-card mwp-stat-teal ops-kpi-link">
          <div className="mwp-stat-top">
            <span className="mwp-stat-title">พร้อมเบิกปกติ</span>
            <div className="mwp-stat-icon">
              <PackageCheck size={16} aria-hidden="true" />
            </div>
          </div>
          <div className="mwp-stat-val-row">
            <span className="mwp-stat-val tabular-nums">
              {normal.toLocaleString("th-TH")}
            </span>
            <span className="mwp-stat-unit">รายการ</span>
          </div>
          <div className="mwp-stat-hint tone-teal">
            <CheckCircle2 size={12} aria-hidden="true" />
            <span>สต็อกเพียงพอใช้งาน</span>
          </div>
        </Link>

        <Link to="/low-stock" className="mwp-stat-card mwp-stat-orange ops-kpi-link">
          <div className="mwp-stat-top">
            <span className="mwp-stat-title">ใกล้หมดสต็อก</span>
            <div className="mwp-stat-icon">
              <AlertTriangle size={16} aria-hidden="true" />
            </div>
          </div>
          <div className="mwp-stat-val-row">
            <span className="mwp-stat-val tabular-nums">
              {low.length.toLocaleString("th-TH")}
            </span>
            <span className="mwp-stat-unit">รายการ</span>
          </div>
          <div className="mwp-stat-hint tone-warning">
            <AlertTriangle size={12} aria-hidden="true" />
            <span>ต่ำกว่าเกณฑ์ขั้นต่ำ</span>
          </div>
        </Link>

        <Link to="/low-stock" className="mwp-stat-card mwp-stat-red ops-kpi-link">
          <div className="mwp-stat-top">
            <span className="mwp-stat-title">หมดสต็อก (สั่งซื้อด่วน)</span>
            <div className="mwp-stat-icon">
              <AlertOctagon size={16} aria-hidden="true" />
            </div>
          </div>
          <div className="mwp-stat-val-row">
            <span className="mwp-stat-val tabular-nums">
              {out.length.toLocaleString("th-TH")}
            </span>
            <span className="mwp-stat-unit">รายการ</span>
          </div>
          <div className="mwp-stat-hint tone-danger">
            <AlertOctagon size={12} aria-hidden="true" />
            <span>ควรดำเนินการจัดซื้อทันที</span>
          </div>
        </Link>
      </section>

      {/* Primary Actionable Workspace (Above the Fold) */}
      <section className="essential-content-grid">
        <article className="essential-panel urgent-worklist">
          <header>
            <div className="essential-panel-title">
              <AlertTriangle aria-hidden="true" />
              <div>
                <h2>รายการที่ต้องดำเนินการด่วน</h2>
                <p>สินค้าที่หมดหรือต่ำกว่าขั้นต่ำ ({urgent.length} รายการ)</p>
              </div>
            </div>
            <Link to="/low-stock">
              ดูทั้งหมด <ArrowRight aria-hidden="true" />
            </Link>
          </header>
          <div className="table-wrap">
            <table className="essential-table">
              <thead>
                <tr>
                  <th>สินค้า</th>
                  <th>รหัส</th>
                  <th>คงเหลือ</th>
                  <th>ขั้นต่ำ</th>
                  <th>ตำแหน่ง</th>
                  <th>จัดการ</th>
                </tr>
              </thead>
              <tbody>
                {urgent.slice(0, 6).map((item) => (
                  <tr key={item.id}>
                    <td>
                      <b>{item.name}</b>
                    </td>
                    <td className="mono">{item.sku}</td>
                    <td>
                      <strong className="negative">
                        {item.quantity} {item.unit}
                      </strong>
                    </td>
                    <td>
                      {item.minStock} {item.unit}
                    </td>
                    <td>{locationName(item.locationId) ?? "-"}</td>
                    <td>
                      {user?.role === "viewer" ? (
                        <Link
                          className="order-btn"
                          to={`/inventory/${item.id}`}
                        >
                          รายละเอียด
                        </Link>
                      ) : (
                        <Link className="order-btn" to="/low-stock">
                          <FileText size={13} aria-hidden="true" />
                          ขอซื้อ
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
                {urgent.length === 0 && (
                  <tr>
                    <td className="essential-empty" colSpan={6}>
                      {activeItems.length
                        ? "สต็อกทุกรายการอยู่ในระดับปกติ"
                        : "ยังไม่มีสินค้าในระบบ"}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </article>

        <article className="essential-panel compact-activity">
          <header>
            <div className="essential-panel-title">
              <Clock3 aria-hidden="true" />
              <div>
                <h2>ความเคลื่อนไหวล่าสุด</h2>
                <p>รายการเคลื่อนไหวล่าสุดในคลัง</p>
              </div>
            </div>
            <Link to="/history">
              ดูทั้งหมด <ArrowRight aria-hidden="true" />
            </Link>
          </header>
          <div className="essential-activity-list">
            {transactions.length ? (
              transactions.slice(0, 6).map((transaction) => {
                const item = items.find(
                  (candidate) => candidate.id === transaction.itemId,
                );
                const incoming = transaction.type === "IN";
                const adjusting = transaction.type === "ADJUST";
                const transferring = transaction.type === "TRANSFER";
                const label = incoming
                  ? "รับสินค้าเข้า"
                  : transaction.type === "OUT"
                    ? "เบิกสินค้าออก"
                    : adjusting
                      ? "ปรับยอดสินค้า"
                      : "โอนย้ายสินค้า";
                return (
                  <div className="essential-activity" key={transaction.id}>
                    <i
                      className={
                        incoming
                          ? "in"
                          : adjusting || transferring
                            ? "edit"
                            : "out"
                      }
                    />
                    <span
                      className={`essential-activity-icon ${incoming ? "in" : adjusting || transferring ? "edit" : "out"}`}
                    >
                      {incoming ? (
                        <ArrowDownToLine aria-hidden="true" />
                      ) : adjusting ? (
                        <ClipboardList aria-hidden="true" />
                      ) : transferring ? (
                        <ArrowRightLeft aria-hidden="true" />
                      ) : (
                        <ArrowUpFromLine aria-hidden="true" />
                      )}
                    </span>
                    <div>
                      <b>{label}</b>
                      <p>
                        {item?.name} {transaction.quantity} {item?.unit}
                      </p>
                      <small>โดย {transaction.user}</small>
                    </div>
                    <time>{time(transaction.createdAt)}</time>
                  </div>
                );
              })
            ) : (
              <div className="essential-activity-empty">
                <Clock3 aria-hidden="true" />
                <span>ยังไม่มีความเคลื่อนไหววันนี้</span>
              </div>
            )}
          </div>
        </article>
      </section>
    </div>
  );
}
