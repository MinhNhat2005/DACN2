import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import MainLayout from "../layout/MainLayout";
import { API } from "../services/api";
import { apiRequest } from "../services/auth";
import { FaUserGraduate, FaChalkboard, FaClipboardCheck, FaCamera, FaArrowRight, FaChartLine, FaSyncAlt, FaExclamationTriangle } from "react-icons/fa";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

const quickLinks = [
  { to: "/students", title: "Quản lý sinh viên", desc: "Hồ sơ, lớp học và ảnh khuôn mặt", icon: FaUserGraduate, tone: "blue" },
  { to: "/classes", title: "Quản lý lớp học", desc: "Tạo lớp và quản lý danh sách", icon: FaChalkboard, tone: "violet" },
  { to: "/attendance", title: "Điểm danh AI", desc: "Mở camera và nhận diện trực tiếp", icon: FaCamera, tone: "cyan" },
  { to: "/history", title: "Lịch sử điểm danh", desc: "Tra cứu và xuất dữ liệu Excel", icon: FaClipboardCheck, tone: "emerald" }
];

export default function Dashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState({ total_students: 0, total_classes: 0, total_attendance: 0, chart: [] });
  const [latest, setLatest] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = async () => {
    setLoading(true); setError("");
    try {
      const [summary, s, h] = await Promise.all([
        apiRequest("/api/admin/dashboard"),
        fetch(`${API}/attendance/stats`),
        fetch(`${API}/attendance/history`)
      ]);
      const statData = s.ok ? await s.json() : {};
      setStats({ total_students: summary.students, total_classes: summary.classes, total_attendance: summary.attendance,
        total_lecturers: summary.lecturers, total_subjects: summary.subjects, pending_accounts: summary.pending_accounts,
        pending_corrections: summary.pending_corrections, chart: [], ...statData });
      if (h.ok) {
        const history = await h.json();
        setLatest(Array.isArray(history) ? history.slice(0, 6) : []);
      } else setLatest([]);
    } catch (e) {
      setError(e.message || "Không kết nối được backend Flask.");
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);
  const chart = useMemo(() => {
    const source = Array.isArray(stats.chart) ? stats.chart : [];
    return source.map(x => ({ ...x, label: x.date ? new Date(`${x.date}T00:00:00`).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" }) : x.name, count: Number(x.count ?? x.attendance ?? 0) }));
  }, [stats.chart]);

  const cards = [
    { label: "Tổng sinh viên", value: stats.total_students, icon: FaUserGraduate, color: "blue", note: "Hồ sơ trong hệ thống" },
    { label: "Lớp học", value: stats.total_classes, icon: FaChalkboard, color: "violet", note: "Lớp đang quản lý" },
    { label: "Lượt điểm danh", value: stats.total_attendance, icon: FaClipboardCheck, color: "emerald", note: "Tổng bản ghi đã lưu" },
    { label: "Giảng viên", value: stats.total_lecturers, icon: FaUserGraduate, color: "blue", note: "Tài khoản giảng viên" },
    { label: "Tài khoản chờ duyệt", value: stats.pending_accounts, icon: FaClipboardCheck, color: "violet", note: "Sinh viên đăng ký mới" },
    { label: "Yêu cầu điều chỉnh", value: stats.pending_corrections, icon: FaClipboardCheck, color: "emerald", note: "Đang chờ xử lý" }
  ];
  const colors = { blue: "bg-blue-50 text-blue-600", violet: "bg-violet-50 text-violet-600", emerald: "bg-emerald-50 text-emerald-600" };

  return <MainLayout>
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#12366b] via-blue-700 to-cyan-600 p-6 text-white shadow-xl sm:p-8">
        <div className="relative z-10 max-w-2xl">
          <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide"><FaChartLine /> BẢNG ĐIỀU KHIỂN QUẢN TRỊ</p>
          <h2 className="text-2xl font-extrabold leading-tight sm:text-3xl">Chào mừng trở lại!</h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-blue-100 sm:text-base">Theo dõi dữ liệu sinh viên, quản lý lớp học và vận hành quy trình điểm danh bằng nhận diện khuôn mặt tại một nơi.</p>
          <button onClick={() => navigate("/attendance")} className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-blue-800 shadow-lg transition hover:-translate-y-0.5 hover:bg-blue-50">Bắt đầu điểm danh <FaArrowRight /></button>
        </div>
        <div className="pointer-events-none absolute -right-10 -top-20 h-72 w-72 rounded-full border-[36px] border-white/10" />
        <div className="pointer-events-none absolute -bottom-36 right-24 h-72 w-72 rounded-full border-[36px] border-white/10" />
        <FaCamera className="pointer-events-none absolute bottom-8 right-12 hidden text-[150px] text-white/10 md:block" />
      </section>

      {error && <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"><FaExclamationTriangle className="mt-0.5 shrink-0" /><div><p className="font-bold">Chưa lấy được dữ liệu trực tiếp</p><p>{error} Hãy kiểm tra app.py và kết nối MySQL.</p></div></div>}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map(({ label, value, icon: Icon, color, note }) => <div key={label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-start justify-between"><div><p className="text-sm font-medium text-slate-500">{label}</p><p className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">{loading ? "—" : Number(value || 0).toLocaleString("vi-VN")}</p><p className="mt-1 text-xs text-slate-400">{note}</p></div><div className={`grid h-12 w-12 place-items-center rounded-2xl ${colors[color]}`}><Icon className="text-xl" /></div></div>
        </div>)}
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between"><div><h3 className="font-bold text-slate-900">Truy cập nhanh</h3><p className="text-xs text-slate-500">Các nghiệp vụ thường dùng</p></div></div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {quickLinks.map(({ to, title, desc, icon: Icon, tone }) => <button key={to} onClick={() => navigate(to)} className="group flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:-translate-y-1 hover:border-blue-200 hover:shadow-md">
            <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl ${tone === "blue" ? "bg-blue-50 text-blue-600" : tone === "violet" ? "bg-violet-50 text-violet-600" : tone === "cyan" ? "bg-cyan-50 text-cyan-600" : "bg-emerald-50 text-emerald-600"}`}><Icon className="text-xl" /></span>
            <span className="min-w-0 flex-1"><span className="block font-bold text-slate-800">{title}</span><span className="mt-1 block text-xs leading-5 text-slate-500">{desc}</span></span><FaArrowRight className="text-xs text-slate-300 transition group-hover:translate-x-1 group-hover:text-blue-600" />
          </button>)}
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-5 flex items-center justify-between"><div><h3 className="font-bold text-slate-900">Hoạt động điểm danh</h3><p className="text-xs text-slate-500">Dữ liệu thống kê do backend cung cấp</p></div><button onClick={load} className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-50" title="Tải lại"><FaSyncAlt /></button></div>
          {loading ? <div className="grid h-64 place-items-center text-sm text-slate-400">Đang tải dữ liệu...</div> : chart.length ? <ResponsiveContainer width="100%" height={260}><BarChart data={chart} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="label" tick={{ fontSize: 12 }} /><YAxis allowDecimals={false} tick={{ fontSize: 12 }} /><Tooltip /><Bar dataKey="count" name="Lượt điểm danh" fill="#2563eb" radius={[7, 7, 0, 0]} /></BarChart></ResponsiveContainer> : <div className="grid h-64 place-items-center text-sm text-slate-400">Chưa có dữ liệu thống kê trong khoảng thời gian này.</div>}
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between"><div><h3 className="font-bold text-slate-900">Điểm danh gần đây</h3><p className="text-xs text-slate-500">Các bản ghi mới nhất</p></div><button onClick={() => navigate("/history")} className="text-xs font-semibold text-blue-600 hover:underline">Xem tất cả</button></div>
          {loading ? <p className="py-10 text-center text-sm text-slate-400">Đang tải...</p> : latest.length ? <div className="divide-y divide-slate-100">{latest.map((row, i) => <div key={row.id ?? i} className="flex items-center gap-3 py-3"><div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-emerald-50 text-emerald-600"><FaUserGraduate /></div><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-slate-800">{row.student_name || "Sinh viên"}</p><p className="text-xs text-slate-500">{row.student_id || "—"} · Lớp {row.class_name || row.class_id || "—"}</p></div><span className="whitespace-nowrap text-[11px] text-slate-400">{row.time || ""}</span></div>)}</div> : <p className="py-10 text-center text-sm text-slate-400">Chưa có bản ghi điểm danh.</p>}
        </div>
      </section>
    </div>
  </MainLayout>;
}
