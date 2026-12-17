import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import { FaBars, FaBell, FaCircle, FaWifi } from "react-icons/fa";
import { API } from "../services/api";

const titles = {
  "/": ["Tổng quan", "Theo dõi nhanh tình hình hoạt động của hệ thống"],
  "/academic": ["Danh mục học vụ", "Quản lý khoa, ngành, môn học và lớp học phần"],
  "/lecturer-workspace": ["Không gian giảng viên", "Lớp được phân công và nghiệp vụ giảng dạy"],
  "/notifications": ["Thông báo hệ thống", "Gửi thông báo đến các nhóm người dùng"],
  "/classes": ["Quản lý lớp học", "Tổ chức lớp học và phân công sinh viên"],
  "/students": ["Quản lý sinh viên", "Hồ sơ sinh viên và dữ liệu khuôn mặt"],
  "/attendance": ["Điểm danh khuôn mặt", "Nhận diện và ghi nhận chuyên cần trực tiếp"],
  "/history": ["Lịch sử điểm danh", "Tra cứu, lọc và xuất dữ liệu điểm danh"],
  "/training": ["Huấn luyện AI", "Cập nhật mô hình nhận diện khuôn mặt"],
  "/statistics": ["Thống kê báo cáo", "Phân tích tình hình chuyên cần"],
  "/lecturers": ["Quản lý giảng viên", "Cấp và quản lý tài khoản giảng viên"],
  "/student-accounts": ["Tài khoản sinh viên", "Duyệt đăng ký và quản lý quyền truy cập sinh viên"],
  "/corrections": ["Yêu cầu điều chỉnh", "Xử lý yêu cầu điều chỉnh điểm danh của sinh viên"],
  "/schedule": ["Thời khóa biểu", "Quản lý lịch giảng dạy"],
  "/grades": ["Quản lý điểm", "Theo dõi và cập nhật kết quả học tập"],
  "/assistant": ["Trợ lý AI học vụ", "Tra cứu dữ liệu theo quyền truy cập"]
};

export default function MainLayout({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [time, setTime] = useState(new Date());
  const [apiOnline, setApiOnline] = useState(null);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [title, subtitle] = titles[location.pathname] || ["AI Smart Attendance", "Hệ thống quản lý điểm danh thông minh"];

  useEffect(() => {
    if (!localStorage.getItem("token")) navigate("/login");
  }, [navigate]);

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let active = true;
    const check = async () => {
      try {
        const response = await fetch(`${API}/api/health`, { signal: AbortSignal.timeout(4000) });
        if (active) setApiOnline(response.ok);
      } catch {
        if (active) setApiOnline(false);
      }
    };
    check();
    const timer = setInterval(check, 30000);
    return () => { active = false; clearInterval(timer); };
  }, []);

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800">
      <Sidebar collapsed={collapsed} mobileOpen={mobileMenu} onNavigate={() => setMobileMenu(false)} />
      <div className={`min-h-screen transition-all duration-300 ${collapsed ? "lg:ml-20" : "lg:ml-64"}`}>
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-xl">
          <div className="flex min-h-[76px] items-center gap-4 px-4 sm:px-6">
            <button onClick={() => { if (window.innerWidth < 1024) setMobileMenu(v => !v); else setCollapsed(v => !v); }}
              className="rounded-xl border border-slate-200 p-3 text-slate-600 hover:bg-slate-50" aria-label="Thu gọn menu">
              <FaBars />
            </button>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold uppercase tracking-[.18em] text-blue-600">AI SMART ATTENDANCE</p>
              <h1 className="truncate text-lg font-bold text-slate-900 sm:text-xl">{title}</h1>
              <p className="hidden text-xs text-slate-500 sm:block">{subtitle}</p>
            </div>
            <div className="hidden items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs font-medium sm:flex">
              <FaCircle className={apiOnline === null ? "text-amber-400" : apiOnline ? "text-emerald-500" : "text-rose-500"} />
              <span>{apiOnline === null ? "Đang kiểm tra API" : apiOnline ? "Backend đang hoạt động" : "Backend ngoại tuyến"}</span>
            </div>
            <div className="text-right">
              <p className="font-bold tabular-nums text-slate-800">{time.toLocaleTimeString("vi-VN")}</p>
              <p className="text-xs text-slate-500">{time.toLocaleDateString("vi-VN", { weekday: "long", day: "2-digit", month: "2-digit", year: "numeric" })}</p>
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1600px] p-4 sm:p-6 lg:p-8">{children}</main>
        <footer className="border-t border-slate-200 bg-white px-6 py-4 text-center text-xs text-slate-500">
          © 2026 AI Smart Attendance · Quản lý điểm danh bằng nhận diện khuôn mặt
        </footer>
      </div>
    </div>
  );
}
