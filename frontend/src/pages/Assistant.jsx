
import { useCallback, useEffect, useRef, useState } from 'react';
import MainLayout from '../layout/MainLayout';
import { apiRequest } from '../services/auth';
import { API } from '../services/api';

const QUICK_PROMPTS = [
  {
    label: 'Giải thích kiến thức',
    action: 'explain',
    prompt: 'Hãy giải thích kiến thức sau một cách dễ hiểu, có ví dụ minh họa: ',
  },
  {
    label: 'Tóm tắt tài liệu',
    action: 'summary',
    prompt: 'Hãy tóm tắt nội dung sau thành các ý chính: ',
  },
  {
    label: 'Tạo câu hỏi ôn tập',
    action: 'quiz',
    prompt: 'Hãy tạo câu hỏi ôn tập từ nội dung sau: ',
  },
];

export default function Assistant() {
  const [q, Q] = useState('');
  const [messages, M] = useState([]);
  const [busy, B] = useState(false);
  const [uploading, U] = useState(false);
  const [file, F] = useState(null);
  const [docs, D] = useState([]);
  const [tool, T] = useState(null);
  const [classes, C] = useState([]);
  const [classId, CI] = useState('');
  const [notice, N] = useState('');

  const chatEndRef = useRef(null);
  const fileInputRef = useRef(null);

  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const isLecturer = user.role === 'lecturer';
  const isAdmin = user.role === 'admin';

  const roleLabel = isAdmin
    ? 'Quản trị viên'
    : isLecturer
      ? 'Giảng viên'
      : 'Người dùng';

  const load = useCallback(async () => {
    try {
      const [history, documents] = await Promise.all([
        apiRequest('/api/assistant/history'),
        apiRequest('/api/learning/documents'),
      ]);

      M(
        (history || [])
          .slice()
          .reverse()
          .map((item) => ({
            role: item.role,
            text: item.content,
          }))
      );

      D(Array.isArray(documents) ? documents : []);
    } catch (error) {
      N(error.message || 'Không thể tải dữ liệu trợ lý AI.');
    }
  }, []);

  useEffect(() => {
    load();

    if (isLecturer) {
      apiRequest('/api/academic/my-classes')
        .then((items) => {
          C(Array.isArray(items) ? items : []);

          if (items?.[0]) {
            CI(String(items[0].id));
          }
        })
        .catch(() => C([]));
    }
  }, [load, isLecturer]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'end',
    });
  }, [messages, busy, uploading]);

  // Gửi tin nhắn hoặc sử dụng công cụ AI
  const send = async (event) => {
    event.preventDefault();

    const text = q.trim();

    if (!text || busy) return;

    const selectedTool = tool;

    M((current) => [
      ...current,
      {
        role: 'user',
        text,
      },
    ]);

    Q('');
    B(true);
    N('');

    try {
      let response;
      let answer = '';

      if (selectedTool) {
        // Gọi công cụ AI
        response = await apiRequest('/api/assistant/tools', {
          method: 'POST',
          body: JSON.stringify({
            action: selectedTool,
            text,
          }),
        });

        answer =
          response.answer ||
          (response.items || [])
            .map((item, index) => {
              const choices = (item.choices || [])
                .map(
                  (choice, choiceIndex) =>
                    `${String.fromCharCode(65 + choiceIndex)}. ${choice}`
                )
                .join('\n');

              return (
                `Câu ${index + 1}: ${item.question}\n` +
                `${choices}\n` +
                `Đáp án đúng: ${item.answer}`
              );
            })
            .join('\n\n');

        T(null);
      } else {
        // Chat thông thường
        response = await apiRequest('/api/assistant/chat', {
          method: 'POST',
          body: JSON.stringify({
            message: text,
          }),
        });

        answer = response.answer || 'AI chưa trả về nội dung.';

        if (response.sources?.length) {
          answer += `\n\nNguồn: ${response.sources.join(', ')}`;
        } else if (response.mode) {
          answer += `\n\nChế độ: ${response.mode}`;
        }
      }

      M((current) => [
        ...current,
        {
          role: 'assistant',
          text: answer || 'AI chưa trả về kết quả.',
        },
      ]);
    } catch (error) {
      M((current) => [
        ...current,
        {
          role: 'assistant',
          text: error.message || 'Không thể xử lý yêu cầu.',
        },
      ]);
    } finally {
      B(false);
    }
  };

  // Tải tài liệu trực tiếp trong khung chat
  const upload = async () => {
    if (!file || uploading) return;

    const selectedFile = file;
    const formData = new FormData();

    formData.append('file', selectedFile);
    formData.append('title', selectedFile.name);

    if (classId) {
      formData.append('class_id', classId);
    }

    U(true);
    N('');

    try {
      const response = await fetch(`${API}/api/learning/documents`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: formData,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || 'Tải tài liệu thất bại.'
        );
      }

      M((current) => [
        ...current,
        {
          role: 'user',
          text: `Đã tải lên tài liệu: ${selectedFile.name}`,
        },
        {
          role: 'assistant',
          text:
            `Đã tiếp nhận tài liệu "${selectedFile.name}".\n\n` +
            `Hệ thống đã trích xuất ${result.characters ?? 0} ký tự. ` +
            'Bạn có thể đặt câu hỏi về nội dung tài liệu này.',
        },
      ]);

      F(null);

      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }

      const documents = await apiRequest('/api/learning/documents');
      D(Array.isArray(documents) ? documents : []);
    } catch (error) {
      N(error.message || 'Không thể tải tài liệu lên.');
    } finally {
      U(false);
    }
  };

  // Chọn công cụ AI
  const chooseQuickPrompt = (item) => {
    T(item.action);

    Q((current) =>
      current.trim() ? current : item.prompt
    );
  };

  // Enter để gửi, Shift + Enter để xuống dòng
  const handleComposerKeyDown = (event) => {
    if (
      event.key === 'Enter' &&
      !event.shiftKey
    ) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  };

  return (
    <MainLayout>
      <div className="mx-auto max-w-[1500px] space-y-5">

        {/* HEADER */}
        <section className="overflow-hidden rounded-3xl bg-gradient-to-r from-[#12356b] via-blue-700 to-cyan-600 p-6 text-white shadow-lg sm:p-7">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-blue-50">
                <span className="h-2 w-2 rounded-full bg-emerald-300" />
                AI SMART ATTENDANCE · {roleLabel.toUpperCase()}
              </div>

              <h1 className="text-2xl font-black tracking-tight sm:text-3xl">
                Trợ lý AI thông minh
              </h1>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-blue-100">
                Trao đổi với AI, khai thác học liệu, giải thích kiến thức
                và hỗ trợ công việc giảng dạy, quản lý.
              </p>
            </div>

            <div className="hidden h-16 w-16 items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-3xl sm:flex">
              ✦
            </div>
          </div>
        </section>

        {notice && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            {notice}
          </div>
        )}

        {/* CHAT FULL WIDTH */}
        <section className="flex min-h-[720px] flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">

          {/* CHAT HEADER */}
          <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4">
            <div className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-blue-700 to-cyan-500 text-xl font-black text-white">
              ✦
            </div>

            <div className="min-w-0 flex-1">
              <h2 className="font-bold text-slate-900">
                AI Assistant
              </h2>
              <p className="text-xs text-slate-500">
                Trợ lý AI · Hỗ trợ hỏi đáp và xử lý tài liệu
              </p>
            </div>

            <div className="hidden items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 sm:flex">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Sẵn sàng
            </div>
          </div>

          {/* MESSAGE AREA */}
          <div className="flex-1 space-y-5 overflow-y-auto bg-slate-50/80 px-4 py-6 sm:px-8">

            {messages.length === 0 && (
              <div className="mx-auto flex min-h-[450px] max-w-2xl flex-col items-center justify-center text-center">
                <div className="mb-5 grid h-20 w-20 place-items-center rounded-3xl bg-gradient-to-br from-blue-100 to-cyan-100 text-4xl text-blue-700">
                  ✦
                </div>

                <h3 className="text-2xl font-bold text-slate-900">
                  Xin chào {user.name || roleLabel}!
                </h3>

                <p className="mt-3 max-w-lg text-sm leading-7 text-slate-500">
                  Tôi có thể hỗ trợ bạn tra cứu thông tin, phân tích tài liệu,
                  giải thích kiến thức và trả lời các câu hỏi.
                </p>

                <div className="mt-7 grid w-full max-w-xl gap-3 sm:grid-cols-2">
                  {[
                    {
                      title: 'Tra cứu thông tin',
                      description: 'Đặt câu hỏi và tìm kiếm thông tin cần thiết.',
                      icon: '💬',
                      prompt: 'Tôi có thể hỏi bạn những thông tin gì?',
                    },
                    {
                      title: 'Tóm tắt tài liệu',
                      description: 'Phân tích và tổng hợp nội dung tài liệu.',
                      icon: '📄',
                      prompt: 'Hãy giúp tôi tóm tắt tài liệu.',
                    },
                    {
                      title: 'Giải thích kiến thức',
                      description: 'Giải thích khái niệm bằng ví dụ dễ hiểu.',
                      icon: '💡',
                      prompt: 'Hãy giải thích cho tôi một kiến thức khó.',
                    },
                    {
                      title: 'Tạo câu hỏi ôn tập',
                      description: 'Tạo bộ câu hỏi để kiểm tra kiến thức.',
                      icon: '✍️',
                      prompt: 'Hãy tạo câu hỏi ôn tập cho tôi.',
                    },
                  ].map((item) => (
                    <button
                      key={item.title}
                      type="button"
                      onClick={() => Q(item.prompt)}
                      className="rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md"
                    >
                      <div className="mb-2 text-2xl">
                        {item.icon}
                      </div>

                      <p className="text-sm font-bold text-slate-800">
                        {item.title}
                      </p>

                      <p className="mt-1 text-xs leading-5 text-slate-500">
                        {item.description}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* CHAT MESSAGES */}
            {messages.map((message, index) => (
              <div
                key={`${index}-${message.role}`}
                className={`flex ${
                  message.role === 'user'
                    ? 'justify-end'
                    : 'justify-start'
                }`}
              >
                {message.role !== 'user' && (
                  <div className="mr-3 mt-1 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-blue-700 text-sm font-bold text-white">
                    ✦
                  </div>
                )}

                <div
                  className={`max-w-[88%] whitespace-pre-wrap break-words rounded-2xl px-5 py-3.5 text-sm leading-7 shadow-sm sm:max-w-[80%] ${
                    message.role === 'user'
                      ? 'rounded-br-md bg-blue-700 text-white'
                      : 'rounded-bl-md border border-slate-100 bg-white text-slate-700'
                  }`}
                >
                  {message.text}
                </div>

                {message.role === 'user' && (
                  <div className="ml-3 mt-1 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-slate-200 text-xs font-bold text-slate-600">
                    {(user.name || 'U').slice(0, 1).toUpperCase()}
                  </div>
                )}
              </div>
            ))}

            {busy && (
              <div className="flex items-center gap-3">
                <div className="grid h-9 w-9 place-items-center rounded-xl bg-blue-100 text-blue-700">
                  ✦
                </div>

                <div className="rounded-2xl rounded-bl-md border border-slate-200 bg-white px-5 py-3 text-sm text-slate-500">
                  <span className="animate-pulse">
                    Trợ lý đang suy nghĩ...
                  </span>
                </div>
              </div>
            )}

            {uploading && (
              <div className="flex items-center gap-3 text-sm text-slate-500">
                <div className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-100 text-indigo-700">
                  📄
                </div>
                Đang tải và xử lý tài liệu...
              </div>
            )}

            <div ref={chatEndRef} />
          </div>

          {/* COMPOSER */}
          <div className="border-t border-slate-100 bg-white px-4 py-4 sm:px-6 sm:py-5">

            {/* AI TOOLS */}
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className="mr-1 text-xs font-semibold text-slate-400">
                Công cụ AI:
              </span>

              {QUICK_PROMPTS.map((item) => {
                const active = tool === item.action;

                return (
                  <button
                    key={item.action}
                    type="button"
                    onClick={() => chooseQuickPrompt(item)}
                    className={`rounded-full border px-3 py-2 text-xs font-semibold transition ${
                      active
                        ? 'border-blue-600 bg-blue-600 text-white shadow-sm'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700'
                    }`}
                  >
                    {item.action === 'explain' && '💡 '}
                    {item.action === 'summary' && '📄 '}
                    {item.action === 'quiz' && '✍️ '}
                    {item.label}
                  </button>
                );
              })}

              {tool && (
                <button
                  type="button"
                  onClick={() => T(null)}
                  className="rounded-full px-2 py-1 text-xs text-slate-400 transition hover:text-red-500"
                >
                  Hủy chế độ
                </button>
              )}
            </div>

            {/* CLASS SELECTOR */}
            {isLecturer && (
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-slate-500">
                  📚 Phạm vi tài liệu:
                </span>

                <select
                  value={classId}
                  onChange={(event) => CI(event.target.value)}
                  className="max-w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 outline-none focus:border-blue-400"
                >
                  <option value="">
                    Chọn lớp được phân công
                  </option>

                  {classes.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* SELECTED FILE */}
            {file && (
              <div className="mb-3 flex items-center gap-3 rounded-xl border border-indigo-100 bg-indigo-50 px-3 py-2">
                <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white text-lg">
                  📄
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-indigo-800">
                    {file.name}
                  </p>
                  <p className="text-[11px] text-indigo-500">
                    {(file.size / 1024).toFixed(1)} KB
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    F(null);
                    if (fileInputRef.current) {
                      fileInputRef.current.value = '';
                    }
                  }}
                  className="rounded-lg px-2 py-1 text-xs font-bold text-slate-400 hover:bg-white hover:text-red-500"
                >
                  ✕
                </button>
              </div>
            )}

            {/* CHAT INPUT */}
            <form
              onSubmit={send}
              className="rounded-3xl border border-slate-200 bg-slate-50 p-2 shadow-sm transition focus-within:border-blue-400 focus-within:ring-4 focus-within:ring-blue-100"
            >
              <textarea
                value={q}
                onChange={(event) => Q(event.target.value)}
                onKeyDown={handleComposerKeyDown}
                rows={2}
                placeholder={
                  tool
                    ? 'Nhập nội dung để AI xử lý...'
                    : 'Nhập câu hỏi của bạn...'
                }
                className="max-h-40 min-h-[65px] w-full resize-y bg-transparent px-4 py-3 text-sm text-slate-800 outline-none placeholder:text-slate-400"
              />

              <div className="flex flex-wrap items-center justify-between gap-2 px-2 pb-1">

                <div className="flex flex-wrap items-center gap-2">

                  {/* ATTACH FILE */}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-slate-500 transition hover:bg-white hover:text-blue-700"
                  >
                    <span className="text-lg">＋</span>
                    Đính kèm
                  </button>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".txt,.md,.csv,.pdf,.docx"
                    className="hidden"
                    onChange={(event) =>
                      F(event.target.files?.[0] || null)
                    }
                  />

                  {/* UPLOAD */}
                  {file && (
                    <button
                      type="button"
                      disabled={uploading}
                      onClick={upload}
                      className="rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100 disabled:opacity-50"
                    >
                      {uploading ? 'Đang tải...' : 'Tải tài liệu lên'}
                    </button>
                  )}

                  <span className="hidden text-xs text-slate-400 sm:inline">
                    {docs.length} tài liệu
                  </span>
                </div>

                {/* SEND */}
                <button
                  type="submit"
                  disabled={busy || !q.trim()}
                  className="flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {busy ? 'Đang xử lý...' : 'Gửi'}
                  <span>↗</span>
                </button>
              </div>
            </form>

            <p className="mt-3 text-center text-[11px] leading-5 text-slate-400">
              AI có thể đưa ra thông tin chưa chính xác. Hãy kiểm tra lại
              các thông tin quan trọng.
            </p>

            <p className="mt-1 text-center text-[11px] text-slate-400">
              AI chỉ truy xuất dữ liệu và tài liệu mà tài khoản hiện tại
              được backend cấp quyền.
            </p>
          </div>
        </section>
      </div>
    </MainLayout>
  );
}
