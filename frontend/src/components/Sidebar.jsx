import { NavLink, useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import {
  FaHome, FaUsers, FaChalkboardTeacher, FaHistory, FaCamera, FaBrain,
  FaChartBar, FaSignOutAlt, FaFingerprint, FaCalendarAlt, FaBook,
  FaRobot, FaLayerGroup, FaBell, FaClipboardList
} from "react-icons/fa";

export default function Sidebar({ collapsed, mobileOpen = false, onNavigate = () => {} }) {
  const nav = useNavigate();
  let user = {};
  try { user = JSON.parse(localStorage.getItem("user") || "{}"); } catch {}
  const admin = user.role === "admin";

  const adminItems = [
    { to: "/", label: "Dashboard tổng quan", icon: FaHome },
    { to: "/students", label: "Tài khoản & hồ sơ SV", icon: FaUsers },
    { to: "/lecturers", label: "Tài khoản giảng viên", icon: FaChalkboardTeacher },
    { to: "/academic", label: "Khoa · Ngành · Môn học", icon: FaLayerGroup },
    { to: "/classes", label: "Quản lý lớp", icon: FaUsers },
    { to: "/schedule", label: "Quản lý lịch học", icon: FaCalendarAlt },
    { to: "/attendance", label: "Điểm danh khuôn mặt", icon: FaCamera },
    { to: "/history", label: "Lịch sử điểm danh", icon: FaHistory },
    { to: "/statistics", label: "Thống kê & báo cáo", icon: FaChartBar },
    { to: "/notifications", label: "Thông báo hệ thống", icon: FaBell },
    { to: "/student-accounts", label: "Kích hoạt tài khoản SV", icon: FaUsers },
    { to: "/corrections", label: "Duyệt điều chỉnh", icon: FaClipboardList },
    { to: "/assistant", label: "Trợ lý AI học tập", icon: FaRobot },
    { to: "/training", label: "Huấn luyện nhận diện", icon: FaBrain }
  ];

  const lecturerItems = [
    { to: "/", label: "Tổng quan giảng viên", icon: FaHome },
    { to: "/lecturer-students", label: "Tài khoản & hồ sơ sinh viên", icon: FaUsers },
    { to: "/lecturer-workspace", label: "Quản lý lớp", icon: FaClipboardList },
    { to: "/schedule", label: "Quản lý lịch học", icon: FaCalendarAlt },
    { to: "/attendance", label: "Điểm danh khuôn mặt", icon: FaCamera },
    { to: "/history", label: "Lịch sử điểm danh", icon: FaHistory },
    { to: "/statistics", label: "Thống kê & báo cáo", icon: FaChartBar },
    { to: "/grades", label: "Quản lý điểm", icon: FaBook },
    { to: "/corrections", label: "Yêu cầu điều chỉnh", icon: FaClipboardList },
    { to: "/assistant", label: "Trợ lý AI học tập", icon: FaRobot }
  ];

  const items = admin ? adminItems : lecturerItems;
  const logout = async () => {
    const r = await Swal.fire({
      title: "Đăng xuất?", icon: "question", showCancelButton: true,
      confirmButtonText: "Đăng xuất", cancelButtonText: "Ở lại"
    });
    if (r.isConfirmed) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      nav("/login");
    }
  };

  return <>
    <div className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-[#102b55] text-white shadow-2xl transition-all ${collapsed ? "lg:w-20" : "lg:w-64"} ${mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}>
      <div className="flex h-[76px] items-center gap-3 border-b border-white/10 px-5">
        <div className="grid h-10 w-10 place-items-center rounded-xl bg-blue-500 text-xl"><FaFingerprint /></div>
        {!collapsed && <div><p className="font-extrabold">AI SMART</p><p className="text-xs text-blue-200">ATTENDANCE SYSTEM</p></div>}
      </div>
      <div className="px-4 py-5 text-xs font-bold uppercase tracking-widest text-blue-300">
        {admin ? "Không gian quản trị" : "Không gian giảng viên"}
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto px-3">
        {items.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === "/"} onClick={onNavigate} title={collapsed ? label : undefined}
            className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-3 text-sm ${isActive ? "bg-white text-blue-800" : "text-blue-100 hover:bg-white/10"} ${collapsed ? "lg:justify-center" : ""}`}>
            <Icon /><span className={collapsed ? "lg:hidden" : ""}>{label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-white/10 p-3">
        <div className="px-3 py-2 text-xs text-blue-200">{user.full_name || "Người dùng"} · {admin ? "Admin" : "Giảng viên"}</div>
        <button onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-blue-100 hover:bg-rose-500/20"><FaSignOutAlt />Đăng xuất</button>
      </div>
    </div>
    {mobileOpen && <button className="fixed inset-0 z-40 bg-black/30 lg:hidden" onClick={onNavigate} />}
  </>;
}
