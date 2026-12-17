
import {useEffect,useState,useRef} from 'react';
import {useNavigate} from 'react-router-dom';
import {API} from '../services/api';
import {FaBars,FaSignOutAlt,FaFingerprint,FaTimes} from 'react-icons/fa';

const tabs=[
  ['overview','Tổng quan'],
  ['subjects','Danh sách môn học'],
  ['schedule','Thời khóa biểu'],
  ['attendance','Lịch sử điểm danh'],
  ['face','Điểm danh khuôn mặt'],
  ['grades','Kết quả học tập'],
  ['corrections','Yêu cầu điều chỉnh'],
  ['assistant','Trợ lý AI'],
  ['notifications','Thông báo'],
  ['documents','Tài liệu môn học'],
  ['profile','Thông tin cá nhân'],
  ['password','Đổi mật khẩu']
];

export default function StudentPortal(){
  const nav=useNavigate();

  const [tab,setTab]=useState('overview');
  const [collapsed,setCollapsed]=useState(false);
  const [mobileOpen,setMobileOpen]=useState(false);
  const [student,setStudent]=useState(JSON.parse(localStorage.getItem('student')||'{}'));
  const [data,setData]=useState([]);
  const [loading,setLoading]=useState(false);
  const [message,setMessage]=useState('');
  const [question,setQuestion]=useState('');
  const [answer,setAnswer]=useState('');
  const [ref,setRef]=useState('');
  const [reason,setReason]=useState('');
  const [oldPassword,OP]=useState('');
  const [newPassword,NP]=useState('');
  const [myClasses,MC]=useState([]);
  const [faceClass,FC]=useState('');
  const [cameraOn,CO]=useState(false);
  const [faceMsg,FM]=useState('');
  const [attendanceSummary,AS]=useState(null);
  const [chatHistory,CH]=useState([]);
  const [studyFile,SF]=useState(null);
  const [studyTool,STOOL]=useState('summary');
  const [studyText,STEXT]=useState('');
  const [studyResult,SRESULT]=useState('');
  const [chatInput,setChatInput]=useState('');
  const [chatSending,setChatSending]=useState(false);
  const [chatUploading,setChatUploading]=useState(false);
  const [chatTool,setChatTool]=useState('');

  const videoRef=useRef(null);
  const streamRef=useRef(null);
  const chatEndRef=useRef(null);
  const chatFileRef=useRef(null);

  const token=localStorage.getItem('studentToken');

  const api=async(path,opts={})=>{
    const headers={
      ...(opts.body instanceof FormData ? {} : {'Content-Type':'application/json'}),
      ...(token ? {Authorization:`Bearer ${token}`} : {}),
      ...opts.headers
    };

    const r=await fetch(API+path,{...opts,headers});
    const contentType=r.headers.get('content-type')||'';
    const responseText=await r.text();
    let d;

    if(contentType.includes('application/json')){
      try{
        d=responseText ? JSON.parse(responseText) : {};
      }catch{
        throw new Error(`API ${path} trả về JSON không hợp lệ (HTTP ${r.status}).`);
      }
    }else{
      console.error('API không trả về JSON:',path,r.status,responseText.slice(0,500));
      throw new Error(`API ${path} trả về dữ liệu không phải JSON (HTTP ${r.status}). Kiểm tra Request URL và Backend.`);
    }

    if(!r.ok) throw new Error(d.error||d.message||`Yêu cầu thất bại (HTTP ${r.status}).`);
    return d;
  };

  // Xem hoặc tải tài liệu do giảng viên chia sẻ
  const openStudentDocument=async(id,action,filename)=>{
    let popup=null;

    if(action==='view'){
      popup=window.open('','_blank');

      if(!popup){
        setMessage('Trình duyệt đang chặn cửa sổ xem tài liệu. Hãy cho phép popup.');
        return;
      }

      popup.document.write(`
        <html>
          <head><title>Đang tải tài liệu</title></head>
          <body style="font-family:Arial;text-align:center;padding:40px">
            <h3>Đang tải tài liệu...</h3>
            <p>Vui lòng chờ trong giây lát.</p>
          </body>
        </html>
      `);
    }

    try{
      const response=await fetch(
        `${API}/api/student-portal/documents/${id}/${action}`,
        {
          method:'GET',
          headers:{
            Authorization:`Bearer ${token}`
          }
        }
      );

      if(!response.ok){
        let error={};

        try{
          error=await response.json();
        }catch{}

        throw new Error(error.error||`Không thể lấy tài liệu (HTTP ${response.status}).`);
      }

      const blob=await response.blob();
      const fileUrl=URL.createObjectURL(blob);

      if(action==='view'){
        popup.location.href=fileUrl;
      }else{
        const link=document.createElement('a');
        link.href=fileUrl;
        link.download=filename||'tai-lieu';
        document.body.appendChild(link);
        link.click();
        link.remove();
      }

      setTimeout(()=>{
        URL.revokeObjectURL(fileUrl);
      },60000);

    }catch(error){
      if(popup&&!popup.closed) popup.close();
      setMessage(error.message);
    }
  };

  useEffect(()=>{
    if(!token) nav('/student-login');
  },[token,nav]);

  useEffect(()=>{
    if(tab==='assistant'){
      api('/api/student-portal/assistant/history')
        .then(x=>CH(Array.isArray(x)?x.reverse():[]))
        .catch(()=>CH([]));
    }
  },[tab]);

  useEffect(()=>{
    if(tab==='assistant'){
      chatEndRef.current?.scrollIntoView({behavior:'smooth',block:'end'});
    }
  },[chatHistory,chatSending,tab]);

  useEffect(()=>{
    if(tab==='attendance'){
      api('/api/student-portal/attendance-summary')
        .then(AS)
        .catch(()=>AS(null));
    }
  },[tab]);

  useEffect(()=>{
    if(tab==='face'){
      api('/api/student-portal/classes')
        .then(x=>{
          MC(x);
          if(x[0]) FC(String(x[0].id));
        })
        .catch(e=>FM(e.message));
    }
  },[tab]);

  useEffect(()=>{
    if(cameraOn&&videoRef.current&&streamRef.current){
      videoRef.current.srcObject=streamRef.current;
    }
  },[cameraOn]);

  useEffect(()=>{
    return ()=>{
      streamRef.current?.getTracks().forEach(t=>t.stop());
    };
  },[]);

  
  useEffect(()=>{
    let cancelled = false;

    const loadTabData = async () => {
      if (![
        'subjects','schedule','attendance','grades',
        'corrections','notifications','documents','profile'
      ].includes(tab)) {
        return;
      }

      setLoading(true);
      setMessage('');

      try {
        const endpoint =
          tab === 'subjects'
            ? '/api/student-portal/subjects'
            : tab === 'notifications'
            ? '/api/student-portal/notifications'
            : tab === 'documents'
            ? '/api/student-portal/documents'
            : tab === 'profile'
            ? '/api/student-portal/profile'
            : '/api/student-portal/' + tab;

        const result = await api(endpoint);

        if (cancelled) return;

        if (tab === 'documents') {
          const documents = Array.isArray(result)
            ? result
            : Array.isArray(result?.documents)
            ? result.documents
            : Array.isArray(result?.data)
            ? result.data
            : null;

          if (documents === null) {
            console.error('API documents trả về dữ liệu không hợp lệ:', result);
            setData([]);
            setMessage('Dữ liệu tài liệu không đúng định dạng. Vui lòng kiểm tra API.');
          } else {
            setData(documents);
          }
        } else {
          setData(result);
        }
      } catch (e) {
        if (!cancelled) {
          setMessage(e.message);
          if (tab === 'documents') setData([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadTabData();

    return () => {
      cancelled = true;
    };
  }, [tab]);


  const startCamera=async()=>{
    try{
      const st=await navigator.mediaDevices.getUserMedia({
        video:{facingMode:'user'}
      });

      streamRef.current=st;

      if(videoRef.current){
        videoRef.current.srcObject=st;
      }

      CO(true);
      FM('');
    }catch(e){
      FM('Không mở được camera: '+e.message);
    }
  };

  const stopCamera=()=>{
    streamRef.current?.getTracks().forEach(t=>t.stop());
    streamRef.current=null;
    CO(false);
  };

  const captureFace=async()=>{
    try{
      const v=videoRef.current;

      if(!v||!v.videoWidth){
        throw Error('Camera chưa sẵn sàng');
      }

      const c=document.createElement('canvas');
      c.width=v.videoWidth;
      c.height=v.videoHeight;
      c.getContext('2d').drawImage(v,0,0);

      const blob=await new Promise(ok=>c.toBlob(ok,'image/jpeg',.9));

      const fd=new FormData();
      fd.append('frame',blob,'student-face.jpg');
      fd.append('class_id',faceClass);

      const r=await fetch(API+'/api/student-portal/face-attendance',{
        method:'POST',
        headers:{Authorization:'Bearer '+token},
        body:fd
      });

      const d=await r.json();

      if(!r.ok) throw Error(d.error||'Điểm danh thất bại');

      FM(d.message);
      stopCamera();
    }catch(e){
      FM(e.message);
    }
  };

  const logout=()=>{
    localStorage.removeItem('studentToken');
    localStorage.removeItem('student');
    nav('/student-login');
  };

  const ask=async e=>{
    e?.preventDefault?.();

    const text=chatInput.trim()||question.trim();

    if(!text||chatSending) return;

    setChatInput('');
    setQuestion('');

    CH(prev=>[
      ...prev,
      {role:'user',content:text}
    ]);

    setChatSending(true);

    try{
      const d=await api('/api/student-portal/assistant/chat',{
        method:'POST',
        body:JSON.stringify({message:text})
      });

      const reply=d.answer||d.response||'Trợ lý chưa trả về nội dung.';

      CH(prev=>[
        ...prev,
        {role:'assistant',content:reply}
      ]);

      api('/api/student-portal/assistant/history')
        .then(x=>{
          if(Array.isArray(x)) CH(x.reverse());
        })
        .catch(()=>{});

    }catch(err){
      CH(prev=>[
        ...prev,
        {role:'assistant',content:'Xin lỗi, đã xảy ra lỗi: '+err.message}
      ]);
    }finally{
      setChatSending(false);
    }
  };

  const uploadStudyDoc=async e=>{
    e?.preventDefault?.();

    const file=studyFile;

    if(!file||chatUploading) return;

    const fd=new FormData();
    fd.append('file',file);
    fd.append('title',file.name);

    setChatUploading(true);

    CH(prev=>[
      ...prev,
      {role:'user',content:'📎 Đang tải tài liệu: '+file.name}
    ]);

    try{
      const r=await fetch(API+'/api/student-portal/documents',{
        method:'POST',
        headers:{Authorization:'Bearer '+token},
        body:fd
      });

      const d=await r.json();

      if(!r.ok) throw Error(d.error||'Tải tài liệu thất bại');

      CH(prev=>[
        ...prev,
        {
          role:'assistant',
          content:'Đã tải lên tài liệu “'+file.name+'” thành công. '+
          (d.characters!=null?'Hệ thống đã trích xuất '+d.characters+' ký tự. ':'')+
          'Bạn có thể đặt câu hỏi về nội dung tài liệu này.'
        }
      ]);

      SF(null);

      if(chatFileRef.current){
        chatFileRef.current.value='';
      }

      api('/api/student-portal/documents').then(setData);

    }catch(err){
      CH(prev=>[
        ...prev,
        {role:'assistant',content:'Không thể tải tài liệu: '+err.message}
      ]);
    }finally{
      setChatUploading(false);
    }
  };

  const runStudyTool=async(action=studyTool,text=studyText)=>{
    const content=(text||'').trim();

    if(!content) return;

    const labels={
      explain:'Giải thích kiến thức',
      summary:'Tóm tắt nội dung',
      quiz:'Tạo câu hỏi trắc nghiệm'
    };

    CH(prev=>[
      ...prev,
      {role:'user',content:'['+(labels[action]||'Công cụ học tập')+'] '+content}
    ]);

    setChatTool(action);

    try{
      const d=await api('/api/student-portal/assistant/tools',{
        method:'POST',
        body:JSON.stringify({action,text:content})
      });

      const result=d.answer||
        (Array.isArray(d.items)
          ? d.items.map((x,i)=>
              (i+1)+'. '+x.question+'\n'+
              (x.choices||[]).map((c,j)=>
                String.fromCharCode(65+j)+'. '+c
              ).join('\n')+
              '\nĐáp án: '+x.answer
            ).join('\n\n')
          :'Đã hoàn thành.'
        );

      CH(prev=>[
        ...prev,
        {role:'assistant',content:result}
      ]);

    }catch(err){
      CH(prev=>[
        ...prev,
        {role:'assistant',content:'Không thể thực hiện công cụ: '+err.message}
      ]);
    }finally{
      setChatTool('');
    }
  };

  const send=async e=>{
    e.preventDefault();

    try{
      await api('/api/student-portal/corrections',{
        method:'POST',
        body:JSON.stringify({
          attendance_reference:ref,
          reason
        })
      });

      setMessage('Đã gửi yêu cầu.');
      setRef('');
      setReason('');
      setTab('corrections');

    }catch(e){
      setMessage(e.message);
    }
  };

  const title=tabs.find(t=>t[0]===tab)?.[1]||'Tổng quan';

  return (
    <div className="min-h-screen overflow-x-hidden bg-slate-100 text-slate-800">

      <aside className={`fixed inset-y-0 left-0 z-50 flex flex-col bg-[#102b55] text-white shadow-2xl transition-all duration-300 ${collapsed?'lg:w-20':'lg:w-64'} ${mobileOpen?'translate-x-0':'-translate-x-full lg:translate-x-0'} w-64`}>
        <div className="flex h-[76px] shrink-0 items-center gap-3 border-b border-white/10 px-5">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-500 text-xl">
            <FaFingerprint/>
          </div>

          {!collapsed&&(
            <div className="min-w-0">
              <p className="font-extrabold tracking-wide">AI SMART</p>
              <p className="text-xs text-blue-200">STUDENT PORTAL</p>
            </div>
          )}

          <button
            onClick={()=>setMobileOpen(false)}
            className="ml-auto rounded-lg p-2 text-blue-100 hover:bg-white/10 lg:hidden"
            aria-label="Đóng menu"
          >
            <FaTimes/>
          </button>
        </div>

        <div className={`px-4 py-5 text-xs font-bold uppercase tracking-widest text-blue-300 ${collapsed?'lg:hidden':''}`}>
          Không gian sinh viên
        </div>

        <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3 pb-4">
          {tabs.map(([id,label])=>(
            <button
              key={id}
              onClick={()=>{
                setTab(id);
                setMessage('');
                setMobileOpen(false);
              }}
              title={collapsed?label:undefined}
              className={`mb-1 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold transition ${tab===id?'bg-white text-blue-800 shadow':'text-blue-100 hover:bg-white/10'} ${collapsed?'lg:justify-center':''}`}
            >
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-white/10 text-xs">
                {label.slice(0,1)}
              </span>
              <span className={collapsed?'lg:hidden':''}>{label}</span>
            </button>
          ))}
        </nav>

        <div className="shrink-0 border-t border-white/10 p-3">
          <div className={`truncate px-3 py-2 text-xs text-blue-200 ${collapsed?'lg:hidden':''}`}>
            {student.name||'Sinh viên'} · Sinh viên
          </div>

          <button
            onClick={logout}
            className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-blue-100 hover:bg-rose-500/20 ${collapsed?'lg:justify-center':''}`}
          >
            <FaSignOutAlt/>
            <span className={collapsed?'lg:hidden':''}>Đăng xuất</span>
          </button>
        </div>
      </aside>

      {mobileOpen&&(
        <button
          aria-label="Đóng menu"
          className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden"
          onClick={()=>setMobileOpen(false)}
        />
      )}

      <div className={`min-h-screen min-w-0 transition-all duration-300 ${collapsed?'lg:ml-20':'lg:ml-64'}`}>

        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-xl">
          <div className="flex min-h-[76px] items-center gap-3 px-4 sm:px-6">
            <button
              onClick={()=>{
                if(window.innerWidth<1024) setMobileOpen(v=>!v);
                else setCollapsed(v=>!v);
              }}
              className="shrink-0 rounded-xl border border-slate-200 p-3 text-slate-600 hover:bg-slate-50"
              aria-label="Thu gọn menu"
            >
              <FaBars/>
            </button>

            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold uppercase tracking-[.18em] text-blue-600">
                VKU · SMART CAMPUS
              </p>
              <h1 className="truncate text-lg font-bold text-slate-900 sm:text-xl">
                {title}
              </h1>
              <p className="hidden text-xs text-slate-500 sm:block">
                Không gian học tập và quản lý thông tin cá nhân
              </p>
            </div>

            <div className="hidden min-w-0 items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 sm:flex">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
                {(student.name||'S').slice(0,1).toUpperCase()}
              </span>
              <div className="min-w-0">
                <p className="max-w-36 truncate text-sm font-semibold text-slate-800">
                  {student.name||'Sinh viên'}
                </p>
                <p className="text-xs text-slate-500">Sinh viên</p>
              </div>
            </div>

            <button
              onClick={logout}
              className="flex shrink-0 items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-600 hover:bg-rose-50 hover:text-rose-600"
            >
              <FaSignOutAlt/>
              <span className="hidden sm:inline">Đăng xuất</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full min-w-0 max-w-[1600px] p-4 sm:p-6 lg:p-8">

          <div className="mb-6">
            <div className="text-sm font-semibold text-blue-700">TRANG SINH VIÊN</div>
            <h1 className="mt-1 text-3xl font-black">{title}</h1>
            <p className="mt-2 text-slate-500">
              Thông tin học tập được đồng bộ từ hệ thống quản lý.
            </p>
          </div>

          {message&&(
            <div className="mb-4 rounded-xl bg-blue-50 p-3 text-sm text-blue-800">
              {message}
            </div>
          )}

          {tab==='overview'&&(
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl bg-gradient-to-br from-blue-700 to-cyan-500 p-7 text-white sm:col-span-2">
                <div className="text-sm text-blue-100">Xin chào</div>
                <div className="mt-2 text-3xl font-black">
                  {student.name||'Sinh viên'}
                </div>
                <div className="mt-2 text-blue-100">
                  Mã sinh viên: {student.id||'—'} · {student.email||''}
                </div>
              </div>

              {tabs.slice(1).map(([id,label])=>(
                <button
                  key={id}
                  onClick={()=>setTab(id)}
                  className="rounded-2xl border bg-white p-6 text-left shadow-sm hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div className="text-lg font-bold">{label}</div>
                  <div className="mt-2 text-sm text-slate-500">
                    Mở thông tin và quản lý {label.toLowerCase()}
                  </div>
                </button>
              ))}
            </div>
          )}

          {['subjects','schedule','attendance','grades','corrections','notifications'].includes(tab)&&(
            <div className="overflow-hidden rounded-2xl border bg-white shadow-sm">
              {loading?(
                <p className="p-6">Đang tải dữ liệu...</p>
              ):data.length===0?(
                <p className="p-8 text-center text-slate-500">
                  Chưa có dữ liệu để hiển thị.
                </p>
              ):(
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-slate-600">
                      <tr>
                        {Object.keys(data[0]).map(k=>(
                          <th key={k} className="whitespace-nowrap px-4 py-3">
                            {({
                              subject_name:'Môn học',
                              class_name:'Lớp',
                              room:'Phòng',
                              day_of_week:'Thứ',
                              start_time:'Bắt đầu',
                              end_time:'Kết thúc',
                              attendance_time:'Thời gian',
                              status:'Trạng thái',
                              attendance:'Chuyên cần',
                              midterm:'Giữa kỳ',
                              final_exam:'Cuối kỳ',
                              total_score:'Tổng kết',
                              reason:'Lý do',
                              reviewer_note:'Phản hồi',
                              created_at:'Ngày gửi'
                            }[k]||k)}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {data.map((row,i)=>(
                        <tr key={i} className="border-t">
                          {Object.entries(row).map(([k,v])=>(
                            <td key={k} className="whitespace-nowrap px-4 py-3">
                              {v==null?'—':String(v)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {tab==='corrections'&&(
            <form
              onSubmit={send}
              className="mt-5 grid gap-3 rounded-2xl border bg-white p-5 sm:grid-cols-2"
            >
              <h3 className="font-bold sm:col-span-2">
                Gửi yêu cầu điều chỉnh điểm danh
              </h3>
              <input
                required
                value={ref}
                onChange={e=>setRef(e.target.value)}
                placeholder="Mã bản ghi / thời điểm điểm danh"
                className="rounded-xl border p-3"
              />
              <input
                required
                value={reason}
                onChange={e=>setReason(e.target.value)}
                placeholder="Lý do cần điều chỉnh"
                className="rounded-xl border p-3"
              />
              <button className="rounded-xl bg-blue-700 p-3 font-bold text-white sm:col-span-2">
                Gửi yêu cầu
              </button>
            </form>
          )}

          {tab==='assistant'&&(
            <section className="flex h-[calc(100vh-190px)] min-h-[620px] flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">

              <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-100 bg-white px-5 py-4 sm:px-7">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-blue-600 to-cyan-500 text-xl text-white shadow-lg shadow-blue-200">
                    <span>✦</span>
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-extrabold text-slate-900">Trợ lý học tập AI</h2>
                    <p className="flex items-center gap-1.5 text-xs text-slate-500">
                      <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
                      Sẵn sàng hỗ trợ học tập
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={()=>{
                    CH([]);
                    api('/api/student-portal/assistant/history')
                      .then(x=>CH(Array.isArray(x)?x.reverse():[]))
                      .catch(()=>{});
                  }}
                  className="shrink-0 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                >
                  Làm mới đoạn chat
                </button>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto bg-slate-50/80 px-4 py-5 sm:px-7">
                {chatHistory.length===0?(
                  <div className="mx-auto flex min-h-full max-w-2xl flex-col items-center justify-center py-8 text-center">
                    <div className="mb-5 grid h-20 w-20 place-items-center rounded-[28px] bg-gradient-to-br from-blue-100 to-cyan-100 text-4xl text-blue-700">
                      ✦
                    </div>
                    <h3 className="text-xl font-extrabold text-slate-900">
                      Xin chào {student.name||'bạn'}!
                    </h3>
                    <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
                      Mình là trợ lý học tập AI. Bạn có thể hỏi về môn học, thời khóa biểu, điểm số, điểm danh hoặc gửi tài liệu để cùng phân tích.
                    </p>

                    <div className="mt-7 grid w-full gap-3 text-left sm:grid-cols-2">
                      {[
                        'Giải thích cho tôi một kiến thức khó',
                        'Tóm tắt nội dung tài liệu học tập',
                        'Hướng dẫn xem kết quả học tập',
                        'Tạo câu hỏi trắc nghiệm để ôn tập'
                      ].map((s,i)=>(
                        <button
                          key={i}
                          type="button"
                          onClick={()=>setChatInput(s)}
                          className="rounded-2xl border border-slate-200 bg-white p-4 text-sm font-semibold text-slate-700 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md"
                        >
                          <span className="mb-2 block text-lg">
                            {['💡','📚','📊','✍️'][i]}
                          </span>
                          {s}
                          <span className="mt-2 block text-xs font-medium text-blue-600">
                            Nhấn để nhập câu hỏi →
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                ):(
                  <div className="mx-auto max-w-3xl space-y-5">
                    {chatHistory.map((m,i)=>{
                      const isUser=m.role==='user';

                      return (
                        <div
                          key={m.id||i}
                          className={`flex items-end gap-2.5 ${isUser?'justify-end':'justify-start'}`}
                        >
                          {!isUser&&(
                            <div className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-blue-600 to-cyan-500 text-sm text-white">
                              ✦
                            </div>
                          )}

                          <div className={`max-w-[88%] rounded-2xl px-4 py-3 shadow-sm sm:max-w-[78%] ${isUser?'rounded-br-md bg-blue-700 text-white':'rounded-bl-md border border-slate-200 bg-white text-slate-700'}`}>
                            <div className={`mb-1 text-[11px] font-bold ${isUser?'text-blue-100':'text-blue-700'}`}>
                              {isUser?'Bạn':'Trợ lý AI'}
                            </div>
                            <p className="whitespace-pre-wrap break-words text-sm leading-7">
                              {m.content||m.message||''}
                            </p>
                          </div>

                          {isUser&&(
                            <div className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-slate-200 text-xs font-bold text-slate-600">
                              {(student.name||'B').slice(0,1).toUpperCase()}
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {chatSending&&(
                      <div className="flex items-end gap-2.5">
                        <div className="grid h-8 w-8 place-items-center rounded-xl bg-gradient-to-br from-blue-600 to-cyan-500 text-sm text-white">
                          ✦
                        </div>
                        <div className="rounded-2xl rounded-bl-md border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500 shadow-sm">
                          <span className="mr-2 inline-flex gap-1 align-middle">
                            <i className="h-1.5 w-1.5 animate-bounce rounded-full bg-blue-500"></i>
                            <i className="h-1.5 w-1.5 animate-bounce rounded-full bg-blue-500 [animation-delay:120ms]"></i>
                            <i className="h-1.5 w-1.5 animate-bounce rounded-full bg-blue-500 [animation-delay:240ms]"></i>
                          </span>
                          AI đang suy nghĩ...
                        </div>
                      </div>
                    )}

                    {chatTool&&(
                      <p className="text-center text-xs text-slate-400">
                        Đang xử lý công cụ học tập...
                      </p>
                    )}

                    <div ref={chatEndRef}/>
                  </div>
                )}
              </div>

              <div className="shrink-0 border-t border-slate-200 bg-white px-4 py-4 sm:px-7">
                <div className="mx-auto max-w-3xl">
                  <div className="mb-3 flex flex-wrap items-center gap-2">
                    <span className="mr-1 text-xs font-semibold text-slate-500">
                      Công cụ nhanh:
                    </span>

                    {[
                      ['explain','Giải thích'],
                      ['summary','Tóm tắt'],
                      ['quiz','Tạo trắc nghiệm']
                    ].map(([value,label])=>(
                      <button
                        key={value}
                        type="button"
                        onClick={()=>{
                          setStudyTool(value);
                          setChatInput(v=>v||(
                            value==='explain'
                              ?'Hãy giải thích nội dung sau: '
                              :value==='summary'
                              ?'Hãy tóm tắt nội dung sau: '
                              :'Hãy tạo câu hỏi trắc nghiệm từ nội dung sau: '
                          ));
                        }}
                        className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                      >
                        {label}
                      </button>
                    ))}

                    <button
                      type="button"
                      onClick={()=>chatFileRef.current?.click()}
                      className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                    >
                      ＋ Tài liệu
                    </button>
                  </div>

                  {studyFile&&(
                    <div className="mb-2 flex items-center justify-between rounded-xl bg-indigo-50 px-3 py-2 text-xs text-indigo-800">
                      <span className="min-w-0 truncate">📎 {studyFile.name}</span>
                      <button
                        type="button"
                        onClick={()=>{
                          SF(null);
                          if(chatFileRef.current) chatFileRef.current.value='';
                        }}
                        className="ml-3 font-bold"
                      >
                        ✕
                      </button>
                    </div>
                  )}

                  <form
                    onSubmit={e=>{
                      e.preventDefault();

                      if(studyFile){
                        uploadStudyDoc(e);
                        return;
                      }

                      if(
                        ['explain','summary','quiz'].includes(studyTool)&&
                        chatInput.trim()&&
                        chatInput!==question
                      ){
                        const prefixes=[
                          'Hãy giải thích nội dung sau: ',
                          'Hãy tóm tắt nội dung sau: ',
                          'Hãy tạo câu hỏi trắc nghiệm từ nội dung sau: '
                        ];

                        const idx=['explain','summary','quiz'].indexOf(studyTool);

                        if(prefixes.some(p=>chatInput.startsWith(p))){
                          runStudyTool(
                            studyTool,
                            chatInput.replace(prefixes[idx],'')
                          );
                          setChatInput('');
                          return;
                        }
                      }

                      ask(e);
                    }}
                    className="flex items-end gap-2 rounded-2xl border border-slate-300 bg-white p-2 shadow-sm transition focus-within:border-blue-400 focus-within:ring-4 focus-within:ring-blue-100"
                  >
                    <input
                      ref={chatFileRef}
                      type="file"
                      accept=".txt,.md,.csv,.pdf,.docx"
                      className="hidden"
                      onChange={e=>SF(e.target.files?.[0]||null)}
                    />

                    <button
                      type="button"
                      onClick={()=>chatFileRef.current?.click()}
                      title="Đính kèm tài liệu"
                      className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-xl text-slate-400 transition hover:bg-slate-100 hover:text-indigo-600"
                    >
                      ＋
                    </button>

                    <textarea
                      rows="1"
                      value={chatInput}
                      onChange={e=>setChatInput(e.target.value)}
                      onKeyDown={e=>{
                        if(e.key==='Enter'&&!e.shiftKey){
                          e.preventDefault();
                          if(studyFile) uploadStudyDoc(e);
                          else ask(e);
                        }
                      }}
                      placeholder="Nhập câu hỏi của bạn..."
                      className="max-h-32 min-h-10 min-w-0 flex-1 resize-y bg-transparent px-1 py-2.5 text-sm text-slate-800 outline-none placeholder:text-slate-400"
                    />

                    <button
                      type="submit"
                      disabled={chatSending||chatUploading||(!chatInput.trim()&&!studyFile)}
                      className="flex h-10 shrink-0 items-center gap-2 rounded-xl bg-blue-700 px-4 text-sm font-bold text-white shadow-sm transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <span className="hidden sm:inline">
                        {studyFile?(chatUploading?'Đang tải...':'Tải lên'):'Gửi'}
                      </span>
                      <span>➤</span>
                    </button>
                  </form>

                  <p className="mt-2 text-center text-[11px] text-slate-400">
                    AI có thể mắc lỗi. Không chia sẻ mật khẩu hoặc thông tin nhạy cảm trong cuộc trò chuyện.
                  </p>
                </div>
              </div>
            </section>
          )}

          {tab==='attendance'&&attendanceSummary&&(
            <div className="mb-4 grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border bg-white p-4">
                <div className="text-sm text-slate-500">Tổng phiên đã kết thúc</div>
                <b className="text-2xl">{attendanceSummary.total_sessions}</b>
              </div>

              <div className="rounded-xl border bg-white p-4">
                <div className="text-sm text-slate-500">Số phiên có mặt / đi trễ</div>
                <b className="text-2xl">{attendanceSummary.attended}</b>
              </div>

              <div className="rounded-xl border bg-white p-4">
                <div className="text-sm text-slate-500">Tỷ lệ chuyên cần</div>
                <b className="text-2xl">{attendanceSummary.rate}%</b>
              </div>
            </div>
          )}

          {/* TÀI LIỆU MÔN HỌC */}
          {tab==='documents'&&(
            <div className="space-y-5">

              <div className="rounded-2xl bg-gradient-to-r from-blue-700 to-cyan-600 p-6 text-white shadow-sm">
                <h2 className="text-xl font-extrabold">
                  Tài liệu học tập
                </h2>

                <p className="mt-2 text-sm text-blue-100">
                  Xem và tải xuống tài liệu do giảng viên chia sẻ cho các lớp học của bạn.
                </p>

                <div className="mt-4 text-sm font-semibold">
                  Tổng số tài liệu: {data.length}
                </div>
              </div>

              {loading?(
                <div className="rounded-2xl border bg-white p-8 text-center text-slate-500">
                  Đang tải danh sách tài liệu...
                </div>
              ):(!Array.isArray(data) || data.length===0)?(
                <div className="rounded-2xl border bg-white p-10 text-center">
                  <div className="text-5xl">📚</div>

                  <h3 className="mt-4 font-bold text-slate-700">
                    Chưa có tài liệu được chia sẻ
                  </h3>

                  <p className="mt-2 text-sm text-slate-500">
                    Tài liệu sẽ xuất hiện tại đây khi giảng viên tải lên.
                  </p>
                </div>
              ):(
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {(Array.isArray(data) ? data : []).map(d=>(
                    <div
                      key={d.id}
                      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                    >
                      <div className="flex items-start gap-3">
                        <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-blue-50 text-2xl">
                          📄
                        </div>

                        <div className="min-w-0 flex-1">
                          <h3 className="break-words font-bold text-slate-800">
                            {d.title||'Tài liệu chưa có tên'}
                          </h3>

                          <p className="mt-1 break-all text-xs text-slate-500">
                            {d.original_name||'Không rõ tên tệp'}
                          </p>

                          <p className="mt-2 text-xs text-slate-400">
                            Ngày tải lên: {d.created_at||'—'}
                          </p>
                        </div>
                      </div>

                      <div className="mt-5 flex flex-wrap gap-2">
                        {d.source==='class'?(
                          <>
                            <button
                              type="button"
                              onClick={()=>openStudentDocument(
                                d.id,
                                'view',
                                d.original_name
                              )}
                              className="flex-1 rounded-xl bg-blue-600 px-3 py-2.5 text-sm font-bold text-white transition hover:bg-blue-700"
                            >
                              👁 Xem tài liệu
                            </button>

                            <button
                              type="button"
                              onClick={()=>openStudentDocument(
                                d.id,
                                'download',
                                d.original_name
                              )}
                              className="flex-1 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2.5 text-sm font-bold text-blue-700 transition hover:bg-blue-100"
                            >
                              ⬇ Tải xuống
                            </button>
                          </>
                        ):(
                          <div className="w-full rounded-xl bg-slate-50 px-3 py-2 text-center text-xs text-slate-500">
                            Tài liệu cá nhân
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab==='profile'&&(
            <div className="rounded-2xl border bg-white p-6">
              <h3 className="font-bold">Thông tin cá nhân</h3>
              <p className="mt-3">Mã sinh viên: {student.id}</p>
              <p>Họ tên: {student.name}</p>
              <p>Email: {student.email}</p>
            </div>
          )}

          {tab==='password'&&(
            <form
              onSubmit={async e=>{
                e.preventDefault();

                try{
                  const r=await api('/api/student-portal/password',{
                    method:'POST',
                    body:JSON.stringify({
                      old_password:oldPassword,
                      new_password:newPassword
                    })
                  });

                  setMessage(r.message);
                  OP('');
                  NP('');

                }catch(e){
                  setMessage(e.message);
                }
              }}
              className="space-y-3 rounded-2xl border bg-white p-6"
            >
              <h3 className="font-bold">Đổi mật khẩu</h3>

              <input
                type="password"
                required
                value={oldPassword}
                onChange={e=>OP(e.target.value)}
                placeholder="Mật khẩu hiện tại"
                className="w-full rounded-xl border p-3"
              />

              <input
                type="password"
                minLength={8}
                required
                value={newPassword}
                onChange={e=>NP(e.target.value)}
                placeholder="Mật khẩu mới (ít nhất 8 ký tự)"
                className="w-full rounded-xl border p-3"
              />

              <button className="rounded-xl bg-blue-700 px-5 py-3 font-bold text-white">
                Cập nhật mật khẩu
              </button>
            </form>
          )}

        </main>

        <footer className="border-t border-slate-200 bg-white px-4 py-4 text-center text-xs text-slate-500">
          © 2026 AI Smart Attendance · Cổng thông tin sinh viên
        </footer>

      </div>
    </div>
  );
}
