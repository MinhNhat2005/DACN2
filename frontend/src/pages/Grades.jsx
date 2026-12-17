    import { useEffect, useMemo, useState } from 'react';
import MainLayout from '../layout/MainLayout';
import { apiRequest } from '../services/auth';

const scoreFields = [['attendance', 'Chuyên cần'], ['midterm', 'Giữa kỳ'], ['final_exam', 'Cuối kỳ']];
const asInput = (value) => value === null || value === undefined ? '' : String(value);
const totalOf = (row) => {
  const values = scoreFields.map(([key]) => row[key]);
  if (values.some((value) => value === '' || value === null || value === undefined)) return '—';
  const [attendance, midterm, finalExam] = values.map(Number);
  if (values.some((value) => !Number.isFinite(Number(value)))) return '—';
  return (attendance * 0.1 + midterm * 0.3 + finalExam * 0.6).toFixed(2);
};

export default function Grades() {
  const [rows, setRows] = useState([]);
  const [classes, setClasses] = useState([]);
  const [classId, setClassId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    apiRequest('/api/academic/my-classes')
      .then((data) => { if (active) setClasses(data); })
      .catch((e) => { if (active) setError(e.message || 'Không tải được danh sách lớp.'); });
    return () => { active = false; };
  }, []);

  const loadRows = async (selectedClass) => {
    if (!selectedClass) { setRows([]); return; }
    setLoading(true); setError(''); setNotice('');
    try {
      const data = await apiRequest(`/api/academic/grades?class_id=${encodeURIComponent(selectedClass)}`);
      setRows(data.map((student) => ({ ...student, attendance: asInput(student.attendance), midterm: asInput(student.midterm), final_exam: asInput(student.final_exam) })));
    } catch (e) {
      setRows([]); setError(e.message || 'Không tải được danh sách sinh viên.');
    } finally { setLoading(false); }
  };

  const changeClass = (value) => { setClassId(value); loadRows(value); };
  const updateScore = (studentId, field, value) => {
    setRows((current) => current.map((row) => String(row.student_id) === String(studentId) ? { ...row, [field]: value } : row));
    setNotice('');
  };
  const completedCount = useMemo(() => rows.filter((row) => scoreFields.every(([key]) => row[key] !== '')).length, [rows]);

  const saveAll = async () => {
    if (!classId || !rows.length) return;
    const incomplete = rows.filter((row) => scoreFields.some(([key]) => row[key] === '' || row[key] === null || row[key] === undefined));
    if (incomplete.length) { setError(`Còn ${incomplete.length} sinh viên chưa nhập đủ 3 cột điểm.`); return; }
    const invalid = rows.find((row) => scoreFields.some(([key]) => !Number.isFinite(Number(row[key])) || Number(row[key]) < 0 || Number(row[key]) > 10));
    if (invalid) { setError(`Điểm của sinh viên ${invalid.student_id} không hợp lệ. Điểm phải từ 0 đến 10.`); return; }
    setSaving(true); setError(''); setNotice('');
    try {
      const result = await apiRequest('/api/academic/grades/bulk', {
        method: 'POST',
        body: JSON.stringify({ class_id: classId, grades: rows.map((row) => ({
          student_id: row.student_id, attendance: Number(row.attendance), midterm: Number(row.midterm), final_exam: Number(row.final_exam),
        })) }),
      });
      setNotice(result.message || `Đã lưu điểm cho ${rows.length} sinh viên.`);
      await loadRows(classId);
    } catch (e) { setError(e.message || 'Không thể lưu điểm. Dữ liệu chưa được cập nhật.'); }
    finally { setSaving(false); }
  };

  const selectedClass = classes.find((item) => String(item.id) === String(classId));
  return <MainLayout>
    <div className="space-y-5 pb-8">
      <div><h2 className="text-2xl font-bold text-slate-900">Quản lý điểm</h2><p className="mt-1 text-slate-500">Nhập điểm cho toàn bộ sinh viên trong lớp. Tổng kết tạm tính: 10% chuyên cần + 30% giữa kỳ + 60% cuối kỳ.</p></div>
      {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
      {notice && <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</div>}
      <section className="rounded-2xl bg-white p-5 shadow-sm">
        <label className="mb-2 block text-sm font-medium text-slate-700" htmlFor="grade-class">Lớp học phần</label>
        <select id="grade-class" value={classId} onChange={(event) => changeClass(event.target.value)} className="w-full max-w-xl rounded-xl border border-slate-200 bg-white p-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100">
          <option value="">Chọn lớp cần nhập điểm</option>{classes.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
        {selectedClass && <p className="mt-2 text-sm text-slate-500">Đang nhập điểm cho lớp <strong className="text-slate-700">{selectedClass.name}</strong>.</p>}
      </section>
      {classId && <>
        <section className="grid grid-cols-2 gap-3 md:grid-cols-3">
          <div className="rounded-2xl bg-white p-4 shadow-sm"><p className="text-sm text-slate-500">Tổng sinh viên</p><p className="mt-1 text-2xl font-bold text-slate-900">{rows.length}</p></div>
          <div className="rounded-2xl bg-white p-4 shadow-sm"><p className="text-sm text-slate-500">Đã đủ điểm</p><p className="mt-1 text-2xl font-bold text-emerald-600">{completedCount}/{rows.length}</p></div>
          <div className="col-span-2 rounded-2xl bg-white p-4 shadow-sm md:col-span-1"><p className="text-sm text-slate-500">Chưa đủ điểm</p><p className="mt-1 text-2xl font-bold text-blue-700">{rows.length - completedCount}</p></div>
        </section>
        <section className="overflow-hidden rounded-2xl bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 p-4"><div><h3 className="font-semibold text-slate-900">Danh sách điểm sinh viên</h3><p className="text-xs text-slate-500">Nhập trực tiếp vào từng ô. Điểm hợp lệ từ 0 đến 10.</p></div><span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">{rows.length} sinh viên</span></div>
          {loading ? <div className="p-10 text-center text-slate-500">Đang tải danh sách sinh viên...</div> : rows.length === 0 ? <div className="p-10 text-center text-slate-500">Lớp này chưa có sinh viên đăng ký.</div> : <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] border-collapse text-sm"><thead className="bg-slate-50 text-left text-slate-700"><tr>
              <th className="whitespace-nowrap px-4 py-4">STT</th><th className="px-4 py-4">Mã sinh viên</th><th className="min-w-52 px-4 py-4">Họ tên</th>
              {scoreFields.map(([key, label]) => <th key={key} className="min-w-36 px-4 py-4">{label}</th>)}<th className="whitespace-nowrap px-4 py-4">Tổng kết</th>
            </tr></thead><tbody>{rows.map((row, index) => <tr key={row.student_id} className="border-t border-slate-100 hover:bg-slate-50/70">
              <td className="px-4 py-3 text-slate-500">{index + 1}</td><td className="px-4 py-3 font-medium text-slate-800">{row.student_id}</td><td className="px-4 py-3 text-slate-700">{row.student_name}</td>
              {scoreFields.map(([key]) => <td key={key} className="px-3 py-2"><input aria-label={`${key} của ${row.student_id}`} type="number" min="0" max="10" step="0.1" inputMode="decimal" value={row[key]} onChange={(event) => updateScore(row.student_id, key, event.target.value)} className="w-28 rounded-lg border border-slate-200 px-3 py-2 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100" placeholder="0–10" /></td>)}
              <td className="px-4 py-3 font-bold text-slate-900">{totalOf(row)}</td>
            </tr>)}</tbody></table>
          </div>}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/80 p-4"><p className="text-sm text-slate-500">{rows.length ? `Đã nhập đủ điểm cho ${completedCount}/${rows.length} sinh viên.` : 'Chọn lớp để hiển thị danh sách.'}</p>
            <button type="button" onClick={saveAll} disabled={saving || loading || !rows.length} className="min-w-56 rounded-xl bg-blue-700 px-6 py-3 font-semibold text-white shadow-sm transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50">{saving ? 'Đang lưu điểm...' : `Lưu điểm toàn bộ (${rows.length})`}</button>
          </div>
        </section>
      </>}
    </div>
  </MainLayout>;
}