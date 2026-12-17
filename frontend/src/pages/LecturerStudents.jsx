import { useEffect, useMemo, useState } from "react";
import MainLayout from "../layout/MainLayout";
import { apiRequest } from "../services/auth";

const statusText = {
  active: "Đang hoạt động",
  pending: "Chờ kích hoạt",
  locked: "Đã khóa",
};

export default function LecturerStudents() {
  const [classes, setClasses] = useState([]);
  const [classId, setClassId] = useState("");
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    apiRequest("/api/academic/my-classes")
      .then((rows) => {
        if (!alive) return;
        setClasses(rows);
        if (rows.length) setClassId(String(rows[0].id));
        else setLoading(false);
      })
      .catch((e) => {
        if (alive) {
          setError(e.message);
          setLoading(false);
        }
      });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!classId) {
      setStudents([]);
      return;
    }
    let alive = true;
    setLoading(true);
    setError("");
    apiRequest(`/api/lecturer/students?class_id=${encodeURIComponent(classId)}`)
      .then((rows) => { if (alive) setStudents(rows); })
      .catch((e) => { if (alive) setError(e.message); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [classId]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return students;
    return students.filter((s) =>
      [s.id, s.name, s.email, s.account_email]
        .some((v) => String(v || "").toLowerCase().includes(q))
    );
  }, [students, search]);

  return (
    <MainLayout>
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-black text-slate-900">Tài khoản & hồ sơ sinh viên</h1>
          <p className="mt-1 text-slate-500">
            Chỉ hiển thị sinh viên thuộc các lớp được phân công cho bạn.
          </p>
        </div>

        {error && <div className="rounded-xl bg-rose-50 p-3 text-rose-700">{error}</div>}

        <section className="grid gap-3 rounded-2xl border bg-white p-4 shadow-sm md:grid-cols-[minmax(220px,1fr)_minmax(220px,2fr)]">
          <label className="text-sm font-semibold text-slate-700">
            Lớp được phân công
            <select
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
              className="mt-2 w-full rounded-xl border p-3 font-normal"
            >
              {classes.map((c) => (
                <option key={c.id} value={c.id}>{c.name} ({c.id})</option>
              ))}
            </select>
          </label>
          <label className="text-sm font-semibold text-slate-700">
            Tìm sinh viên
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Nhập mã SV, họ tên hoặc email..."
              className="mt-2 w-full rounded-xl border p-3 font-normal"
            />
          </label>
        </section>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border bg-white p-4">
            <p className="text-sm text-slate-500">Lớp đang xem</p>
            <p className="mt-1 text-xl font-black">{classes.find((c) => String(c.id) === classId)?.name || "—"}</p>
          </div>
          <div className="rounded-2xl border bg-white p-4">
            <p className="text-sm text-slate-500">Tổng sinh viên trong lớp</p>
            <p className="mt-1 text-2xl font-black">{students.length}</p>
          </div>
          <div className="rounded-2xl border bg-white p-4">
            <p className="text-sm text-slate-500">Tài khoản đã kích hoạt</p>
            <p className="mt-1 text-2xl font-black">{students.filter((s) => s.account_status === "active").length}</p>
          </div>
        </div>

        <section className="overflow-hidden rounded-2xl border bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b p-4">
            <h2 className="font-bold">Danh sách hồ sơ sinh viên</h2>
            <span className="text-sm text-slate-500">{filtered.length} kết quả</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-sm">
              <thead className="bg-slate-50 text-left text-slate-600">
                <tr>
                  {["Mã sinh viên", "Họ và tên", "Email hồ sơ", "Email tài khoản", "Trạng thái tài khoản", "Ảnh khuôn mặt"].map((x) =>
                    <th key={x} className="p-3 font-semibold">{x}</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {filtered.map((s) => (
                  <tr key={s.id} className="border-t hover:bg-slate-50">
                    <td className="p-3 font-semibold">{s.id}</td>
                    <td className="p-3">{s.name}</td>
                    <td className="p-3">{s.email || "—"}</td>
                    <td className="p-3">{s.account_email || "Chưa có tài khoản"}</td>
                    <td className="p-3">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                        s.account_status === "active" ? "bg-emerald-50 text-emerald-700" :
                        s.account_status === "locked" ? "bg-rose-50 text-rose-700" :
                        s.account_status === "pending" ? "bg-amber-50 text-amber-700" :
                        "bg-slate-100 text-slate-600"
                      }`}>{statusText[s.account_status] || "Chưa tạo"}</span>
                    </td>
                    <td className="p-3">{Number(s.image_count || 0)}</td>
                  </tr>
                ))}
                {!loading && filtered.length === 0 && (
                  <tr><td colSpan="6" className="p-8 text-center text-slate-500">Không có sinh viên trong lớp này.</td></tr>
                )}
                {loading && <tr><td colSpan="6" className="p-8 text-center text-slate-500">Đang tải dữ liệu...</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="border-t bg-slate-50 p-3 text-xs text-slate-500">
            Giảng viên được xem hồ sơ và trạng thái tài khoản trong lớp phụ trách. Tạo, kích hoạt, khóa hoặc xóa tài khoản vẫn do quản trị viên thực hiện.
          </div>
        </section>
      </div>
    </MainLayout>
  );
}
