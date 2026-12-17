import 'dart:convert';
import 'dart:io';

import 'package:file_picker/file_picker.dart';
import 'package:flutter/material.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:http/http.dart' as http;
import 'package:image_picker/image_picker.dart';

// Android emulator: http://10.0.2.2:5001
// Physical phone: http://<IPv4-address-of-PC>:5001
const apiBaseUrl = String.fromEnvironment(
  'API_BASE_URL',
  defaultValue: 'http://192.168.1.10:5001',
);
const secureStorage = FlutterSecureStorage();
const primary = Color(0xFF2457D6);
const ink = Color(0xFF17233C);
const canvas = Color(0xFFF4F7FC);

void main() => runApp(const SmartAttendanceApp());

class ApiClient {
  static Future<Map<String, dynamic>> request(
    String path, {
    String method = 'GET',
    Map<String, dynamic>? body,
    bool auth = true,
  }) async {
    final token = await secureStorage.read(key: 'access_token');
    final headers = <String, String>{'Content-Type': 'application/json'};
    if (auth && token != null) headers['Authorization'] = 'Bearer $token';
    final uri = Uri.parse('$apiBaseUrl$path');
    late http.Response response;
    if (method == 'POST') {
      response = await http
          .post(uri, headers: headers, body: jsonEncode(body ?? {}))
          .timeout(const Duration(seconds: 25));
    } else if (method == 'PATCH') {
      response = await http
          .patch(uri, headers: headers, body: jsonEncode(body ?? {}))
          .timeout(const Duration(seconds: 25));
    } else if (method == 'DELETE') {
      response = await http
          .delete(uri, headers: headers)
          .timeout(const Duration(seconds: 25));
    } else {
      response = await http
          .get(uri, headers: headers)
          .timeout(const Duration(seconds: 25));
    }
    final decoded = _decode(response.body);
    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw Exception(_error(decoded, response.statusCode));
    }
    if (decoded is Map<String, dynamic>) return decoded;
    return {'data': decoded};
  }

  static Future<List<dynamic>> list(String path) async {
    final result = await request(path);
    final value = result['data'] ?? result;
    if (value is List) return value;
    throw Exception('Dữ liệu máy chủ trả về không đúng định dạng.');
  }

  static Future<Map<String, dynamic>> uploadFile(
    String path,
    File file,
    String field,
  ) async {
    final token = await secureStorage.read(key: 'access_token');
    final req = http.MultipartRequest('POST', Uri.parse('$apiBaseUrl$path'));
    if (token != null) req.headers['Authorization'] = 'Bearer $token';
    req.files.add(await http.MultipartFile.fromPath(field, file.path));
    final streamed = await req.send().timeout(const Duration(seconds: 90));
    final response = await http.Response.fromStream(streamed);
    final decoded = _decode(response.body);
    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw Exception(_error(decoded, response.statusCode));
    }
    return decoded is Map<String, dynamic> ? decoded : {'data': decoded};
  }

  static Future<Map<String, dynamic>> faceAttendance(
    File image,
    String classId,
  ) async {
    final token = await secureStorage.read(key: 'access_token');
    final req = http.MultipartRequest(
      'POST',
      Uri.parse('$apiBaseUrl/api/student-portal/face-attendance'),
    );
    if (token != null) req.headers['Authorization'] = 'Bearer $token';
    req.fields['class_id'] = classId;
    req.files.add(await http.MultipartFile.fromPath('frame', image.path));
    final streamed = await req.send().timeout(const Duration(seconds: 90));
    final response = await http.Response.fromStream(streamed);
    final decoded = _decode(response.body);
    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw Exception(_error(decoded, response.statusCode));
    }
    return decoded is Map<String, dynamic> ? decoded : {'data': decoded};
  }

  static Future<Map<String, dynamic>> uploadLearningFile(File file) async {
    final token = await secureStorage.read(key: 'access_token');
    final req = http.MultipartRequest(
      'POST',
      Uri.parse('$apiBaseUrl/api/student-portal/documents'),
    );
    if (token != null) req.headers['Authorization'] = 'Bearer $token';
    req.fields['title'] = file.uri.pathSegments.isEmpty
        ? 'Tài liệu học tập'
        : file.uri.pathSegments.last;
    req.files.add(await http.MultipartFile.fromPath('file', file.path));
    final streamed = await req.send().timeout(const Duration(seconds: 90));
    final response = await http.Response.fromStream(streamed);
    final decoded = _decode(response.body);
    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw Exception(_error(decoded, response.statusCode));
    }
    return decoded is Map<String, dynamic> ? decoded : {'data': decoded};
  }

  static dynamic _decode(String body) {
    if (body.isEmpty) return <String, dynamic>{};
    try {
      return jsonDecode(body);
    } catch (_) {
      return {'error': body};
    }
  }

  static String _error(dynamic data, int status) {
    if (data is Map) return (data['error'] ?? data['message'] ?? 'Lỗi $status').toString();
    return 'Yêu cầu thất bại ($status).';
  }
}

class SmartAttendanceApp extends StatelessWidget {
  const SmartAttendanceApp({super.key});

  @override
  Widget build(BuildContext context) => MaterialApp(
        title: 'AI Smart Attendance',
        debugShowCheckedModeBanner: false,
        theme: ThemeData(
          useMaterial3: true,
          colorScheme: ColorScheme.fromSeed(seedColor: primary),
          scaffoldBackgroundColor: canvas,
          fontFamily: 'Roboto',
          appBarTheme: const AppBarTheme(
            backgroundColor: canvas,
            foregroundColor: ink,
            elevation: 0,
            centerTitle: false,
          ),
          cardTheme: CardThemeData(
            color: Colors.white,
            elevation: 0,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(18),
              side: const BorderSide(color: Color(0xFFE9EEF6)),
            ),
          ),
          inputDecorationTheme: InputDecorationTheme(
            filled: true,
            fillColor: const Color(0xFFF7F9FD),
            border: OutlineInputBorder(
              borderRadius: BorderRadius.circular(14),
              borderSide: const BorderSide(color: Color(0xFFE1E7F0)),
            ),
            enabledBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(14),
              borderSide: const BorderSide(color: Color(0xFFE1E7F0)),
            ),
          ),
        ),
        home: const SessionGate(),
      );
}

class SessionGate extends StatefulWidget {
  const SessionGate({super.key});
  @override
  State<SessionGate> createState() => _SessionGateState();
}

class _SessionGateState extends State<SessionGate> {
  bool loading = true;
  String? role;

  @override
  void initState() { super.initState(); _check(); }

  Future<void> _check() async {
    var token = await secureStorage.read(key: 'access_token');
    // Migrate sessions created by the earlier student-only app version.
    if (token == null) {
      final oldStudentToken = await secureStorage.read(key: 'student_token');
      if (oldStudentToken != null) {
        token = oldStudentToken;
        await secureStorage.write(key: 'access_token', value: oldStudentToken);
        await secureStorage.write(key: 'session_role', value: 'student');
        await secureStorage.delete(key: 'student_token');
      }
    }
    if (token != null) {
      try {
        final savedRole = await secureStorage.read(key: 'session_role');
        if (savedRole == 'student') {
          await ApiClient.request('/api/student-portal/me');
          role = 'student';
        } else {
          final me = await ApiClient.request('/api/auth/me');
          role = me['role']?.toString() ?? savedRole;
        }
      } catch (_) {
        // A token can belong to either staff or student; verify the other profile endpoint once.
        try {
          await ApiClient.request('/api/student-portal/me');
          role = 'student';
          await secureStorage.write(key: 'session_role', value: 'student');
        } catch (_) {
          await secureStorage.delete(key: 'access_token');
          await secureStorage.delete(key: 'session_role');
        }
      }
    }
    if (mounted) setState(() => loading = false);
  }

  void _signedIn() => setState(() { loading = true; role = null; _check(); });
  Future<void> _logout() async {
    await secureStorage.delete(key: 'access_token');
    await secureStorage.delete(key: 'session_role');
    if (mounted) setState(() => role = null);
  }

  @override
  Widget build(BuildContext context) {
    if (loading) return const LoadingScreen();
    if (role == 'student') return StudentShell(onLogout: _logout);
    if (role == 'admin' || role == 'lecturer') return RoleShell(role: role!, onLogout: _logout);
    return AuthScreen(onSignedIn: _signedIn);
  }
}

class RoleShell extends StatefulWidget {
  final String role;
  final Future<void> Function() onLogout;
  const RoleShell({super.key, required this.role, required this.onLogout});
  @override
  State<RoleShell> createState() => _RoleShellState();
}

class _RoleShellState extends State<RoleShell> {
  int index = 0;
  int refreshVersion = 0;
  bool get isAdmin => widget.role == 'admin';
  late final List<_RoleMenu> menus = isAdmin ? [
    _RoleMenu('Tổng quan', Icons.dashboard_outlined, '/api/admin/dashboard'),
    _RoleMenu('Tài khoản sinh viên', Icons.school_outlined, '/api/admin/student-accounts'),
    _RoleMenu('Giảng viên', Icons.badge_outlined, '/api/admin/lecturers'),
    _RoleMenu('Phân công lớp', Icons.assignment_ind_outlined, '/api/admin/assignments'),
    _RoleMenu('Danh mục khoa', Icons.account_balance_outlined, '/api/admin/catalog/faculties'),
    _RoleMenu('Danh mục ngành', Icons.schema_outlined, '/api/admin/catalog/departments'),
    _RoleMenu('Danh mục môn học', Icons.menu_book_outlined, '/api/admin/catalog/subjects'),
    _RoleMenu('Lớp học phần', Icons.class_outlined, '/api/admin/catalog/sections'),
    _RoleMenu('Thời khóa biểu', Icons.calendar_month_outlined, '/api/academic/schedule'),
    _RoleMenu('Quản lý điểm', Icons.grade_outlined, '/api/academic/grades'),
    _RoleMenu('Yêu cầu điều chỉnh', Icons.fact_check_outlined, '/api/admin/corrections'),
    _RoleMenu('Thông báo', Icons.notifications_outlined, '/api/notifications'),
  ] : [
    _RoleMenu('Tổng quan', Icons.dashboard_outlined, '/api/lecturer/dashboard'),
    _RoleMenu('Lớp phụ trách', Icons.groups_outlined, '/api/academic/my-classes'),
    _RoleMenu('Thời khóa biểu', Icons.calendar_month_outlined, '/api/academic/schedule'),
    _RoleMenu('Phiên điểm danh', Icons.face_retouching_natural, '/api/lecturer/sessions'),
    _RoleMenu('Kết quả điểm danh', Icons.fact_check_outlined, '/api/lecturer/attendance'),
    _RoleMenu('Quản lý điểm', Icons.grade_outlined, '/api/academic/grades'),
    _RoleMenu('Thống kê chuyên cần', Icons.analytics_outlined, '/api/lecturer/statistics'),
    _RoleMenu('Yêu cầu điều chỉnh', Icons.edit_note, '/api/lecturer/corrections'),
    _RoleMenu('Thông báo', Icons.notifications_outlined, '/api/notifications'),
  ];

  String? get addKind {
    final path = menus[index].path;
    if (path == '/api/admin/lecturers') return 'lecturer';
    if (path == '/api/admin/assignments') return 'assignment';
    if (path.startsWith('/api/admin/catalog/')) return 'catalog_${path.split('/').last}';
    if (path == '/api/academic/schedule') return 'schedule';
    if (path == '/api/academic/grades') return 'grade';
    if (path == '/api/lecturer/sessions') return 'session';
    if (path == '/api/lecturer/attendance') return 'manual_attendance';
    if (path == '/api/notifications') return isAdmin ? 'notification_admin' : 'notification_teacher';
    return null;
  }

  @override
  Widget build(BuildContext context) {
    final menu = menus[index];
    return Scaffold(
      appBar: AppBar(
        title: Text(menu.title, style: const TextStyle(fontWeight: FontWeight.w800)),
        actions: [IconButton(tooltip: 'Đăng xuất', onPressed: () async => widget.onLogout(), icon: const Icon(Icons.logout))],
      ),
      drawer: Drawer(child: SafeArea(child: Column(children: [
        Container(width: double.infinity, padding: const EdgeInsets.all(22), color: primary, child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          const Icon(Icons.face_retouching_natural, color: Colors.white, size: 38), const SizedBox(height: 10),
          const Text('AI SMART ATTENDANCE', style: TextStyle(color: Colors.white, fontWeight: FontWeight.w900)),
          const SizedBox(height: 4), Text(isAdmin ? 'Quản trị viên' : 'Giảng viên', style: const TextStyle(color: Colors.white70)),
        ])),
        Expanded(child: ListView.builder(itemCount: menus.length, itemBuilder: (context, i) => ListTile(
          selected: i == index, leading: Icon(menus[i].icon, color: i == index ? primary : Colors.blueGrey), title: Text(menus[i].title),
          onTap: () { setState(() => index = i); Navigator.pop(context); },
        ))),
        const Padding(padding: EdgeInsets.all(14), child: Text('Dữ liệu đồng bộ với hệ thống Web qua Flask + MySQL dacn1', style: TextStyle(fontSize: 11, color: Colors.black45))),
      ]))),
      body: (menu.path.endsWith('/dashboard') || menu.path == '/api/lecturer/statistics')
          ? RoleOverviewPage(path: menu.path, role: widget.role)
          : StaffDataPage(key: ValueKey('${menu.path}-$refreshVersion'), menu: menu, addKind: addKind, role: widget.role),
      floatingActionButton: addKind == null ? null : FloatingActionButton.extended(
        onPressed: () => _showCreateDialog(context, addKind!), icon: const Icon(Icons.add), label: const Text('Thêm mới')),
    );
  }

  Future<void> _showCreateDialog(BuildContext context, String kind) async {
    final fields = _createFields(kind);
    final controllers = <String, TextEditingController>{
      for (final field in fields)
        field.key: TextEditingController(text: field.initial),
    };
    final formKey = GlobalKey<FormState>();

    final result = await showDialog<bool>(
      context: context,
      builder: (dialogContext) {
        return AlertDialog(
          title: Text(_createTitle(kind)),
          content: SizedBox(
            width: 420,
            child: SingleChildScrollView(
              child: Form(
                key: formKey,
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: fields.map((field) {
                    return Padding(
                      padding: const EdgeInsets.only(bottom: 10),
                      child: TextFormField(
                        controller: controllers[field.key],
                        keyboardType: field.keyboard,
                        decoration: InputDecoration(labelText: field.label),
                        validator: field.required
                            ? (value) => value == null || value.trim().isEmpty
                                ? 'Không được để trống'
                                : null
                            : null,
                      ),
                    );
                  }).toList(),
                ),
              ),
            ),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(dialogContext, false),
              child: const Text('Hủy'),
            ),
            FilledButton(
              onPressed: () {
                if (formKey.currentState!.validate()) {
                  Navigator.pop(dialogContext, true);
                }
              },
              child: const Text('Lưu'),
            ),
          ],
        );
      },
    );

    if (result == true) {
      try {
        final body = <String, dynamic>{};
        for (final field in fields) {
          final raw = controllers[field.key]!.text.trim();
          if (raw.isEmpty && !field.required) continue;
          body[field.key] = field.numeric ? (num.tryParse(raw) ?? 0) : raw;
        }
        final path = switch (kind) {
          'lecturer' => '/api/admin/lecturers',
          'assignment' => '/api/admin/assignments',
          'schedule' => '/api/academic/schedule',
          'grade' => '/api/academic/grades',
          'session' => '/api/lecturer/sessions',
          'notification_admin' => '/api/admin/notifications',
          'notification_teacher' => '/api/lecturer/notifications',
          'manual_attendance' => '/api/lecturer/attendance/manual',
          'catalog_faculties' => '/api/admin/catalog/faculties',
          'catalog_departments' => '/api/admin/catalog/departments',
          'catalog_subjects' => '/api/admin/catalog/subjects',
          'catalog_sections' => '/api/admin/catalog/sections',
          _ => '',
        };
        await ApiClient.request(path, method: 'POST', body: body);
        if (mounted) {
          setState(() => refreshVersion++);
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text('Đã lưu dữ liệu.')),
          );
        }
      } catch (error) {
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(content: Text(error.toString())),
          );
        }
      }
    }

    for (final controller in controllers.values) {
      controller.dispose();
    }
  }

}

class _RoleMenu { final String title, path; final IconData icon; const _RoleMenu(this.title, this.icon, this.path); }
class _CreateField { final String key, label, initial; final bool required, numeric; final TextInputType keyboard; const _CreateField(this.key,this.label,{this.initial='',this.required=true,this.numeric=false,this.keyboard=TextInputType.text}); }

String _createTitle(String kind) => ({'lecturer':'Tạo tài khoản giảng viên','assignment':'Phân công giảng viên','schedule':'Tạo thời khóa biểu','grade':'Nhập điểm sinh viên','session':'Mở phiên điểm danh','notification_admin':'Gửi thông báo','notification_teacher':'Gửi thông báo lớp','manual_attendance':'Điểm danh thủ công','catalog_faculties':'Thêm khoa','catalog_departments':'Thêm ngành / bộ môn','catalog_subjects':'Thêm môn học','catalog_sections':'Tạo lớp học phần'})[kind] ?? 'Thêm dữ liệu';
List<_CreateField> _createFields(String kind) => switch (kind) {
  'lecturer' => const [_CreateField('full_name','Họ và tên'),_CreateField('email','Email'),_CreateField('lecturer_code','Mã giảng viên'),_CreateField('department','Khoa/Bộ môn',required:false),_CreateField('password','Mật khẩu (tối thiểu 8 ký tự')],
  'assignment' => const [_CreateField('lecturer_user_id','ID tài khoản giảng viên',numeric:true),_CreateField('class_id','Mã lớp')],
  'schedule' => const [_CreateField('class_id','Mã lớp'),_CreateField('subject_name','Tên môn học'),_CreateField('room','Phòng học',required:false),_CreateField('day_of_week','Thứ (1-7)',initial:'2',numeric:true),_CreateField('start_time','Giờ bắt đầu (HH:MM)',initial:'07:30'),_CreateField('end_time','Giờ kết thúc (HH:MM)',initial:'09:30'),_CreateField('lecturer_user_id','ID giảng viên (Admin, tùy chọn)',required:false,numeric:true)],
  'grade' => const [_CreateField('class_id','Mã lớp'),_CreateField('student_id','Mã sinh viên'),_CreateField('attendance','Điểm chuyên cần',initial:'8',numeric:true),_CreateField('midterm','Điểm giữa kỳ',initial:'8',numeric:true),_CreateField('final_exam','Điểm cuối kỳ',initial:'8',numeric:true)],
  'session' => const [_CreateField('class_id','Mã lớp được phân công'),_CreateField('title','Tên buổi học',initial:'Buổi học')],
  'notification_admin' => const [_CreateField('title','Tiêu đề'),_CreateField('body','Nội dung'),_CreateField('audience','Đối tượng: all/students/lecturers/class',initial:'all'),_CreateField('class_id','Mã lớp (nếu gửi lớp)',required:false)],
  'notification_teacher' => const [_CreateField('title','Tiêu đề'),_CreateField('body','Nội dung'),_CreateField('class_id','Mã lớp được phân công')],
  'manual_attendance' => const [_CreateField('class_id','Mã lớp được phân công'),_CreateField('student_id','Mã sinh viên'),_CreateField('session','Mã phiên điểm danh hoặc manual',initial:'manual'),_CreateField('status','Trạng thái: present/late/absent/excused',initial:'present')],
  'catalog_faculties' => const [_CreateField('code','Mã khoa'),_CreateField('name','Tên khoa')],
  'catalog_departments' => const [_CreateField('faculty_id','ID khoa (tùy chọn)',required:false,numeric:true),_CreateField('code','Mã ngành'),_CreateField('name','Tên ngành / bộ môn')],
  'catalog_subjects' => const [_CreateField('code','Mã môn'),_CreateField('name','Tên môn học'),_CreateField('credits','Số tín chỉ',initial:'3',numeric:true),_CreateField('description','Mô tả',required:false)],
  'catalog_sections' => const [_CreateField('subject_id','ID môn học',numeric:true),_CreateField('class_id','Mã lớp hành chính'),_CreateField('section_code','Mã lớp học phần'),_CreateField('semester','Học kỳ'),_CreateField('school_year','Năm học'),_CreateField('capacity','Sĩ số tối đa',initial:'60',numeric:true)],
  _ => const [],
};

class RoleOverviewPage extends StatefulWidget {
  final String path, role;
  const RoleOverviewPage({super.key, required this.path, required this.role});
  @override State<RoleOverviewPage> createState() => _RoleOverviewPageState();
}
class _RoleOverviewPageState extends State<RoleOverviewPage> {
  late Future<Map<String,dynamic>> future;
  @override void initState(){super.initState();future=ApiClient.request(widget.path);}
  @override Widget build(BuildContext context)=>RefreshIndicator(onRefresh:()async{setState(()=>future=ApiClient.request(widget.path));await future;},child:FutureBuilder<Map<String,dynamic>>(future:future,builder:(context,s){
    if(s.connectionState!=ConnectionState.done)return const Center(child:CircularProgressIndicator());
    if(s.hasError)return _ErrorCard(message:s.error.toString(),onRetry:()=>setState(()=>future=ApiClient.request(widget.path)));
    final d=s.data??{}; final labels={'students':'Sinh viên','lecturers':'Giảng viên','classes':'Lớp học','subjects':'Môn học','attendance':'Lượt điểm danh','pending_accounts':'Tài khoản chờ duyệt','pending_corrections':'Yêu cầu chờ xử lý','grade_records':'Bản ghi điểm','records':'Lượt ghi nhận','present':'Có mặt','late':'Đi trễ','absent':'Vắng mặt','excused':'Có phép','attendance_rate':'Tỷ lệ chuyên cần (%)'};
    return ListView(padding:const EdgeInsets.all(16),children:[Container(padding:const EdgeInsets.all(20),decoration:BoxDecoration(color:primary,borderRadius:BorderRadius.circular(20)),child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[Text(widget.role=='admin'?'Xin chào, Quản trị viên':'Xin chào, Giảng viên',style:const TextStyle(color:Colors.white,fontSize:20,fontWeight:FontWeight.bold)),const SizedBox(height:6),const Text('Tổng quan dữ liệu được tải trực tiếp từ MySQL.',style:TextStyle(color:Colors.white70))])),const SizedBox(height:14),GridView.count(shrinkWrap:true,physics:const NeverScrollableScrollPhysics(),crossAxisCount:2,childAspectRatio:1.65,crossAxisSpacing:10,mainAxisSpacing:10,children:d.entries.map((e)=>Card(child:Padding(padding:const EdgeInsets.all(14),child:Column(crossAxisAlignment:CrossAxisAlignment.start,mainAxisAlignment:MainAxisAlignment.center,children:[Text(labels[e.key]??e.key,style:const TextStyle(color:Colors.black54,fontSize:12)),const SizedBox(height:7),Text('${e.value}',style:const TextStyle(fontSize:25,fontWeight:FontWeight.w900,color:primary))])))).toList()),const SizedBox(height:12),const Card(child:ListTile(leading:Icon(Icons.sync,color:primary),title:Text('Đồng bộ Web – Mobile'),subtitle:Text('Mọi thay đổi được lưu trong cùng Backend Flask và database dacn1.')))]);
  }));
}

class StaffDataPage extends StatefulWidget {
  final _RoleMenu menu; final String? addKind; final String role;
  const StaffDataPage({super.key,required this.menu,required this.addKind,required this.role});
  @override State<StaffDataPage> createState()=>_StaffDataPageState();
}
class _StaffDataPageState extends State<StaffDataPage>{late Future<List<dynamic>> future;
  @override void initState(){super.initState();future=ApiClient.list(widget.menu.path);}
  void reload()=>setState(()=>future=ApiClient.list(widget.menu.path));
  Future<void> patch(String path,Map<String,dynamic> body)async{try{await ApiClient.request(path,method:'PATCH',body:body);reload();}catch(e){if(mounted)ScaffoldMessenger.of(context).showSnackBar(SnackBar(content:Text(e.toString())));}}
  Future<void> patchDelete(String path)async{try{await ApiClient.request(path,method:'DELETE');reload();}catch(e){if(mounted)ScaffoldMessenger.of(context).showSnackBar(SnackBar(content:Text(e.toString())));}}
  @override Widget build(BuildContext context)=>RefreshIndicator(onRefresh:()async{reload();await future;},child:FutureBuilder<List<dynamic>>(future:future,builder:(context,s){
    if(s.connectionState!=ConnectionState.done)return const Center(child:CircularProgressIndicator());
    if(s.hasError)return _ErrorCard(message:s.error.toString(),onRetry:reload);
    final rows=s.data??[]; if(rows.isEmpty)return _EmptyCard(message:'Chưa có dữ liệu ${widget.menu.title.toLowerCase()}.');
    return ListView(padding:const EdgeInsets.all(14),children:rows.map((raw){final d=Map<String,dynamic>.from(raw as Map);final title=_first(d,['student_name','full_name','lecturer_name','class_name','subject_name','title','name','student_id','class_id','id']);final details=d.entries.where((e)=>!['id','name','student_name','full_name','lecturer_name','class_name','subject_name','title'].contains(e.key)&&e.value!=null&&e.value.toString().isNotEmpty).take(5).map((e)=>'${_label(e.key)}: ${e.value}').join('\n');
      final actions=<Widget>[];
      if(widget.menu.path=='/api/admin/student-accounts'){final sid=d['student_id'];if(d['status']!='active')actions.add(TextButton(onPressed:()=>patch('/api/admin/student-accounts/${Uri.encodeComponent('$sid')}',{'status':'active'}),child:const Text('Kích hoạt')));if(d['status']!='locked')actions.add(TextButton(onPressed:()=>patch('/api/admin/student-accounts/${Uri.encodeComponent('$sid')}',{'status':'locked'}),child:const Text('Khóa')));}
      if(widget.menu.path=='/api/admin/lecturers'){final id=d['id'];final next=d['status']=='active'?'locked':'active';actions.add(TextButton(onPressed:()=>patch('/api/admin/lecturers/$id',{'status':next}),child:Text(next=='active'?'Mở khóa':'Khóa')));}
      if(widget.menu.path=='/api/admin/corrections'){final id=d['id'];actions.add(TextButton(onPressed:()=>patch('/api/admin/corrections/$id',{'status':'approved','reviewer_note':'Đã duyệt qua ứng dụng Mobile'}),child:const Text('Duyệt')));actions.add(TextButton(onPressed:()=>patch('/api/admin/corrections/$id',{'status':'rejected','reviewer_note':'Từ chối qua ứng dụng Mobile'}),child:const Text('Từ chối')));}
      if(widget.menu.path.startsWith('/api/admin/catalog/')){actions.add(TextButton(onPressed:()=>patchDelete('/api/admin/catalog/${widget.menu.path.split('/').last}/${d['id']}'),child:const Text('Xóa',style:TextStyle(color:Colors.red))));}
      if(widget.menu.path=='/api/lecturer/sessions'&&d['status']=='open'){actions.add(TextButton(onPressed:()=>patch('/api/lecturer/sessions/${d['id']}',{}),child:const Text('Đóng phiên')));}
      return Card(child:Padding(padding:const EdgeInsets.symmetric(vertical:5),child:Column(children:[ListTile(leading:CircleAvatar(backgroundColor:const Color(0xFFEAF0FF),child:Icon(widget.menu.icon,color:primary)),title:Text(title,style:const TextStyle(fontWeight:FontWeight.w700,fontSize:14)),subtitle:details.isEmpty?null:Text(details,style:const TextStyle(fontSize:12,height:1.5))),if(actions.isNotEmpty)Padding(padding:const EdgeInsets.only(left:12,right:12,bottom:8),child:Wrap(alignment:WrapAlignment.end,children:actions))])));
    }).toList());
  }));
}

class LoadingScreen extends StatelessWidget {
  const LoadingScreen({super.key});
  @override
  Widget build(BuildContext context) => const Scaffold(
        body: Center(child: CircularProgressIndicator()),
      );
}

class AuthScreen extends StatefulWidget {
  final VoidCallback onSignedIn;
  const AuthScreen({super.key, required this.onSignedIn});
  @override
  State<AuthScreen> createState() => _AuthScreenState();
}

class _AuthScreenState extends State<AuthScreen> {
  final email = TextEditingController();
  final password = TextEditingController();
  final studentId = TextEditingController();
  bool register = false;
  bool busy = false;
  bool obscure = true;
  String? error;

  Future<void> submit() async {
    if (email.text.trim().isEmpty || password.text.isEmpty ||
        (register && studentId.text.trim().isEmpty)) {
      setState(() => error = 'Vui lòng nhập đầy đủ thông tin.');
      return;
    }
    setState(() { busy = true; error = null; });
    try {
      if (register) {
        await ApiClient.request(
          '/api/student-portal/register',
          method: 'POST',
          auth: false,
          body: {
            'student_id': studentId.text.trim(),
            'email': email.text.trim(),
            'password': password.text,
          },
        );
        if (!mounted) return;
        _message('Đăng ký thành công. Vui lòng chờ Admin kích hoạt tài khoản.');
        setState(() => register = false);
      } else {
        final result = await ApiClient.request(
          '/api/auth/login',
          method: 'POST',
          auth: false,
          body: {'email': email.text.trim(), 'password': password.text},
        );
        await secureStorage.write(key: 'access_token', value: result['token'] as String);
        final user = Map<String, dynamic>.from(result['user'] as Map);
        await secureStorage.write(key: 'session_role', value: user['role'].toString());
        widget.onSignedIn();
      }
    } catch (e) {
      setState(() => error = e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  void _message(String text) => ScaffoldMessenger.of(context)
      .showSnackBar(SnackBar(content: Text(text)));

  @override
  void dispose() {
    email.dispose(); password.dispose(); studentId.dispose(); super.dispose();
  }

  @override
  Widget build(BuildContext context) => Scaffold(
        body: Container(
          decoration: const BoxDecoration(
            gradient: LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: [Color(0xFFEAF1FF), canvas, Color(0xFFF8FAFF)],
            ),
          ),
          child: SafeArea(
            child: Center(
              child: SingleChildScrollView(
                padding: const EdgeInsets.all(22),
                child: ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 440),
                  child: Card(
                    child: Padding(
                      padding: const EdgeInsets.all(24),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          Container(
                            width: 72, height: 72,
                            decoration: BoxDecoration(color: primary.withValues(alpha: .1), borderRadius: BorderRadius.circular(22)),
                            child: const Icon(Icons.face_retouching_natural, color: primary, size: 42),
                          ),
                          const SizedBox(height: 18),
                          const Text('AI Smart Attendance', textAlign: TextAlign.center,
                              style: TextStyle(fontSize: 25, fontWeight: FontWeight.w800, color: ink)),
                          const SizedBox(height: 5),
                          Text(register ? 'Tạo tài khoản sinh viên' : 'Đăng nhập dành cho Admin, Giảng viên và Sinh viên',
                              textAlign: TextAlign.center, style: const TextStyle(color: Colors.black54)),
                          const SizedBox(height: 26),
                          if (register) ...[
                            TextField(controller: studentId, decoration: const InputDecoration(labelText: 'Mã sinh viên', prefixIcon: Icon(Icons.badge_outlined))),
                            const SizedBox(height: 13),
                          ],
                          TextField(controller: email, keyboardType: TextInputType.emailAddress,
                              decoration: const InputDecoration(labelText: 'Email tài khoản', prefixIcon: Icon(Icons.email_outlined))),
                          const SizedBox(height: 13),
                          TextField(controller: password, obscureText: obscure,
                              decoration: InputDecoration(labelText: 'Mật khẩu', prefixIcon: const Icon(Icons.lock_outline), suffixIcon: IconButton(icon: Icon(obscure ? Icons.visibility_outlined : Icons.visibility_off_outlined), onPressed: () => setState(() => obscure = !obscure)))),
                          if (error != null) ...[
                            const SizedBox(height: 12),
                            Text(error!, style: const TextStyle(color: Colors.red, fontSize: 13)),
                          ],
                          const SizedBox(height: 20),
                          FilledButton(
                            onPressed: busy ? null : submit,
                            style: FilledButton.styleFrom(padding: const EdgeInsets.symmetric(vertical: 16), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14))),
                            child: busy ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2)) : Text(register ? 'Đăng ký tài khoản' : 'Đăng nhập'),
                          ),
                          TextButton(onPressed: busy ? null : () => setState(() { register = !register; error = null; }),
                              child: Text(register ? 'Đã có tài khoản? Đăng nhập' : 'Chưa có tài khoản? Đăng ký')),
                          const SizedBox(height: 4),
                          const Text('Tài khoản phải khớp với hồ sơ sinh viên do nhà trường quản lý và được Admin kích hoạt.',
                              textAlign: TextAlign.center, style: TextStyle(fontSize: 11, color: Colors.black54, height: 1.45)),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      );
}

class StudentShell extends StatefulWidget {
  final VoidCallback onLogout;
  const StudentShell({super.key, required this.onLogout});
  @override
  State<StudentShell> createState() => _StudentShellState();
}

class _StudentShellState extends State<StudentShell> {
  int index = 0;
  late final List<Widget> pages = [
    HomeTab(onNavigate: (v) => setState(() => index = v)),
    const ScheduleTab(),
    const AttendanceTab(),
    const AssistantTab(),
    ProfileTab(onLogout: widget.onLogout),
  ];
  final titles = ['Tổng quan', 'Thời khóa biểu', 'Điểm danh', 'Trợ lý AI', 'Cá nhân'];

  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(
          title: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(titles[index], style: const TextStyle(fontSize: 19, fontWeight: FontWeight.w800, color: ink)),
            const Text('AI SMART ATTENDANCE', style: TextStyle(fontSize: 9, letterSpacing: 1.4, color: Colors.black45, fontWeight: FontWeight.w600)),
          ]),
          actions: [
            IconButton(tooltip: 'Thông báo', onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const NotificationsPage())), icon: const Icon(Icons.notifications_none_rounded)),
            const SizedBox(width: 6),
          ],
        ),
        body: IndexedStack(index: index, children: pages),
        bottomNavigationBar: NavigationBar(
          selectedIndex: index,
          onDestinationSelected: (v) => setState(() => index = v),
          destinations: const [
            NavigationDestination(icon: Icon(Icons.grid_view_rounded), selectedIcon: Icon(Icons.grid_view), label: 'Tổng quan'),
            NavigationDestination(icon: Icon(Icons.calendar_month_outlined), selectedIcon: Icon(Icons.calendar_month), label: 'Lịch học'),
            NavigationDestination(icon: Icon(Icons.fact_check_outlined), selectedIcon: Icon(Icons.fact_check), label: 'Điểm danh'),
            NavigationDestination(icon: Icon(Icons.auto_awesome_outlined), selectedIcon: Icon(Icons.auto_awesome), label: 'Trợ lý AI'),
            NavigationDestination(icon: Icon(Icons.person_outline), selectedIcon: Icon(Icons.person), label: 'Cá nhân'),
          ],
        ),
      );
}

class HomeTab extends StatefulWidget {
  final ValueChanged<int> onNavigate;
  const HomeTab({super.key, required this.onNavigate});
  @override
  State<HomeTab> createState() => _HomeTabState();
}

class _HomeTabState extends State<HomeTab> {
  late Future<List<dynamic>> schedule;
  late Future<List<dynamic>> classes;
  late Future<Map<String, dynamic>> profile;
  late Future<Map<String, dynamic>> summary;
  late Future<List<dynamic>> notifications;

  @override
  void initState() { super.initState(); _load(); }
  void _load() {
    schedule = ApiClient.list('/api/student-portal/schedule');
    classes = ApiClient.list('/api/student-portal/classes');
    profile = ApiClient.request('/api/student-portal/me');
    summary = ApiClient.request('/api/student-portal/attendance-summary');
    notifications = ApiClient.list('/api/student-portal/notifications');
  }

  Future<void> _refresh() async {
    setState(_load);
    await Future.wait<void>([
      schedule.then((_) {}).catchError((_) {}),
      classes.then((_) {}).catchError((_) {}),
      profile.then((_) {}).catchError((_) {}),
      summary.then((_) {}).catchError((_) {}),
      notifications.then((_) {}).catchError((_) {}),
    ]);
  }

  @override
  Widget build(BuildContext context) => RefreshIndicator(
        onRefresh: _refresh,
        child: ListView(padding: const EdgeInsets.fromLTRB(18, 8, 18, 28), children: [
          FutureBuilder<Map<String, dynamic>>(future: profile, builder: (c, s) => _WelcomeCard(name: s.data?['name']?.toString() ?? 'Sinh viên')),
          const SizedBox(height: 16),
          FutureBuilder<Map<String, dynamic>>(future: summary, builder: (c, s) {
            final rate = (s.data?['rate'] as num?)?.toDouble() ?? 0;
            final attended = s.data?['attended'] ?? 0;
            final total = s.data?['total_sessions'] ?? 0;
            return Row(children: [
              Expanded(child: _MetricCard(label: 'Chuyên cần', value: '${rate.toStringAsFixed(1)}%', icon: Icons.insights_rounded, color: const Color(0xFF168A62))),
              const SizedBox(width: 10),
              Expanded(child: _MetricCard(label: 'Buổi tham gia', value: '$attended/$total', icon: Icons.fact_check_outlined, color: primary)),
            ]);
          }),
          const SizedBox(height: 10),
          FutureBuilder<List<dynamic>>(future: classes, builder: (c, s) => _MetricCard(label: 'Lớp học đang tham gia', value: '${s.data?.length ?? 0}', icon: Icons.school_outlined, color: const Color(0xFF8B5CF6), wide: true)),
          const SizedBox(height: 22),
          _SectionHeader(title: 'Truy cập nhanh', action: 'Xem lịch', onTap: () => widget.onNavigate(1)),
          const SizedBox(height: 10),
          GridView.count(
            crossAxisCount: 2, shrinkWrap: true, physics: const NeverScrollableScrollPhysics(), mainAxisSpacing: 10, crossAxisSpacing: 10, childAspectRatio: 1.65,
            children: [
              _QuickAction(icon: Icons.calendar_month, label: 'Thời khóa biểu', color: primary, onTap: () => widget.onNavigate(1)),
              _QuickAction(icon: Icons.fact_check, label: 'Điểm danh khuôn mặt', color: const Color(0xFF168A62), onTap: () => widget.onNavigate(2)),
              _QuickAction(icon: Icons.auto_awesome, label: 'Trợ lý học tập AI', color: const Color(0xFF8B5CF6), onTap: () => widget.onNavigate(3)),
              _QuickAction(icon: Icons.notifications_active_outlined, label: 'Thông báo', color: const Color(0xFFEA8A26), onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const NotificationsPage()))),
              _QuickAction(icon: Icons.school_outlined, label: 'Môn học của tôi', color: const Color(0xFF0891B2), onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const SubjectsPage()))),
              _QuickAction(icon: Icons.grade_outlined, label: 'Kết quả học tập', color: const Color(0xFFDB5A78), onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const GradesPage()))),
            ],
          ),
          const SizedBox(height: 22),
          _SectionHeader(title: 'Lịch học sắp tới', action: 'Tất cả', onTap: () => widget.onNavigate(1)),
          const SizedBox(height: 8),
          FutureBuilder<List<dynamic>>(future: schedule, builder: (c, s) {
            if (s.connectionState != ConnectionState.done) return const _LoadingCard();
            if (s.hasError) return _ErrorCard(message: s.error.toString(), onRetry: () => setState(_load));
            final items = s.data!.take(3).toList();
            if (items.isEmpty) return const _EmptyCard(message: 'Chưa có lịch học được cập nhật.');
            return Column(children: items.map((e) => _ScheduleTile(data: e as Map<String, dynamic>)).toList());
          }),
          const SizedBox(height: 14),
          FutureBuilder<List<dynamic>>(future: notifications, builder: (c, s) {
            if (!s.hasData || s.data!.isEmpty) return const SizedBox.shrink();
            final n = s.data!.first as Map<String, dynamic>;
            return Card(child: ListTile(leading: const CircleAvatar(backgroundColor: Color(0xFFFFF2DE), child: Icon(Icons.campaign_outlined, color: Color(0xFFCF7A18))), title: Text(n['title']?.toString() ?? 'Thông báo', maxLines: 1, overflow: TextOverflow.ellipsis), subtitle: Text(n['body']?.toString() ?? '', maxLines: 2, overflow: TextOverflow.ellipsis), onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const NotificationsPage()))));
          }),
        ]),
      );
}

class _WelcomeCard extends StatelessWidget {
  final String name;
  const _WelcomeCard({required this.name});
  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.all(20),
        decoration: BoxDecoration(borderRadius: BorderRadius.circular(22), gradient: const LinearGradient(colors: [Color(0xFF1E4FC5), Color(0xFF3979EA)])),
        child: Row(children: [
          Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            const Text('Xin chào,', style: TextStyle(color: Colors.white70, fontSize: 13)),
            const SizedBox(height: 4), Text(name, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Colors.white, fontSize: 21, fontWeight: FontWeight.w800)),
            const SizedBox(height: 9), const Text('Chúc bạn có một ngày học tập hiệu quả!', style: TextStyle(color: Colors.white, fontSize: 12)),
          ])),
          const Icon(Icons.auto_awesome, color: Colors.white70, size: 42),
        ]),
      );
}

class _MetricCard extends StatelessWidget {
  final String label, value;
  final IconData icon;
  final Color color;
  final bool wide;
  const _MetricCard({required this.label, required this.value, required this.icon, required this.color, this.wide = false});
  @override
  Widget build(BuildContext context) => Card(child: Padding(padding: const EdgeInsets.all(15), child: Row(children: [
    Container(width: 40, height: 40, decoration: BoxDecoration(color: color.withValues(alpha: .1), borderRadius: BorderRadius.circular(13)), child: Icon(icon, color: color)),
    const SizedBox(width: 11), Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(value, style: const TextStyle(fontSize: 19, fontWeight: FontWeight.w800, color: ink)), Text(label, maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 11, color: Colors.black54))])),
  ])));
}

class _QuickAction extends StatelessWidget {
  final IconData icon; final String label; final Color color; final VoidCallback onTap;
  const _QuickAction({required this.icon, required this.label, required this.color, required this.onTap});
  @override
  Widget build(BuildContext context) => InkWell(onTap: onTap, borderRadius: BorderRadius.circular(17), child: Card(child: Padding(padding: const EdgeInsets.all(13), child: Row(children: [Container(width: 37, height: 37, decoration: BoxDecoration(color: color.withValues(alpha: .1), borderRadius: BorderRadius.circular(12)), child: Icon(icon, color: color, size: 20)), const SizedBox(width: 9), Expanded(child: Text(label, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: ink)))]))));
}

class _SectionHeader extends StatelessWidget {
  final String title; final String? action; final VoidCallback? onTap;
  const _SectionHeader({required this.title, this.action, this.onTap});
  @override
  Widget build(BuildContext context) => Row(children: [Expanded(child: Text(title, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800, color: ink))), if (action != null) TextButton(onPressed: onTap, child: Text(action!))]);
}

class _ScheduleTile extends StatelessWidget {
  final Map<String, dynamic> data;
  const _ScheduleTile({required this.data});
  @override
  Widget build(BuildContext context) {
    final day = data['day_of_week']?.toString() ?? '?';
    final dayLabel = day == '1' ? 'Thứ 2' : day == '7' ? 'Chủ nhật' : 'Thứ $day';
    return Card(child: ListTile(leading: Container(width: 45, height: 45, decoration: BoxDecoration(color: const Color(0xFFEAF0FF), borderRadius: BorderRadius.circular(13)), child: const Icon(Icons.menu_book_outlined, color: primary)), title: Text(data['subject_name']?.toString() ?? data['class_name']?.toString() ?? 'Buổi học', style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13)), subtitle: Text('$dayLabel • ${data['start_time'] ?? '--:--'} - ${data['end_time'] ?? '--:--'}\n${data['room'] ?? 'Chưa có phòng'}', style: const TextStyle(height: 1.5, fontSize: 11)), isThreeLine: true));
  }
}

class DataPage extends StatefulWidget {
  final String title, path; final IconData icon; final List<String> preferredKeys;
  const DataPage({super.key, required this.title, required this.path, required this.icon, this.preferredKeys = const []});
  @override
  State<DataPage> createState() => _DataPageState();
}

class _DataPageState extends State<DataPage> {
  late Future<List<dynamic>> future;
  @override
  void initState() { super.initState(); future = ApiClient.list(widget.path); }
  Future<void> reload() async { setState(() => future = ApiClient.list(widget.path)); await future; }
  @override
  Widget build(BuildContext context) => RefreshIndicator(onRefresh: reload, child: FutureBuilder<List<dynamic>>(future: future, builder: (context, s) {
    if (s.connectionState != ConnectionState.done) return const Center(child: CircularProgressIndicator());
    if (s.hasError) return _ErrorCard(message: s.error.toString(), onRetry: () => setState(() => future = ApiClient.list(widget.path)));
    final rows = s.data ?? [];
    if (rows.isEmpty) return _EmptyCard(message: 'Chưa có dữ liệu ${widget.title.toLowerCase()}.');
    return ListView(padding: const EdgeInsets.fromLTRB(16, 8, 16, 24), children: rows.map((raw) {
      final item = Map<String, dynamic>.from(raw as Map);
      final title = _first(item, ['subject_name', 'class_name', 'name', 'title', 'code', 'class_id', 'attendance_reference']);
      final excluded = {'id', 'name', 'subject_name', 'class_name', 'title', 'code'};
      final details = item.entries.where((e) => !excluded.contains(e.key) && e.value != null && e.value.toString().isNotEmpty).map((e) => '${_label(e.key)}: ${e.value}').take(5).join('\n');
      return Card(child: ListTile(leading: CircleAvatar(backgroundColor: const Color(0xFFEAF0FF), child: Icon(widget.icon, color: primary)), title: Text(title, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14)), subtitle: details.isEmpty ? null : Text(details, style: const TextStyle(height: 1.5, fontSize: 12)), isThreeLine: details.contains('\n')));
    }).toList());
  }));
}

String _first(Map<String, dynamic> data, List<String> keys) {
  for (final key in keys) { final v = data[key]; if (v != null && v.toString().isNotEmpty) return v.toString(); }
  return 'Thông tin';
}
String _label(String key) => ({
  'class_id':'Mã lớp', 'room':'Phòng học', 'day_of_week':'Thứ', 'start_time':'Bắt đầu', 'end_time':'Kết thúc',
  'teacher_name':'Giảng viên', 'attendance_time':'Thời gian', 'status':'Trạng thái', 'attendance':'Điểm chuyên cần',
  'midterm':'Điểm giữa kỳ', 'final_exam':'Điểm cuối kỳ', 'total_score':'Tổng kết', 'reviewer_note':'Phản hồi',
  'reason':'Lý do', 'created_at':'Ngày tạo', 'updated_at':'Cập nhật', 'credits':'Số tín chỉ', 'section_code':'Lớp học phần',
}[key] ?? key);

class ScheduleTab extends StatelessWidget {
  const ScheduleTab({super.key});
  @override
  Widget build(BuildContext context) => const DataPage(title: 'thời khóa biểu', path: '/api/student-portal/schedule', icon: Icons.event_note);
}

class SubjectsPage extends StatelessWidget {
  const SubjectsPage({super.key});
  @override
  Widget build(BuildContext context) => const _SimplePage(title: 'Môn học của tôi', child: DataPage(title: 'môn học', path: '/api/student-portal/subjects', icon: Icons.menu_book_outlined));
}

class GradesPage extends StatelessWidget {
  const GradesPage({super.key});
  @override
  Widget build(BuildContext context) => const _SimplePage(title: 'Kết quả học tập', child: DataPage(title: 'điểm học tập', path: '/api/student-portal/grades', icon: Icons.grade_outlined));
}

class _SimplePage extends StatelessWidget {
  final String title; final Widget child;
  const _SimplePage({required this.title, required this.child});
  @override
  Widget build(BuildContext context) => Scaffold(appBar: AppBar(title: Text(title)), body: child);
}

class AttendanceTab extends StatefulWidget {
  const AttendanceTab({super.key});
  @override
  State<AttendanceTab> createState() => _AttendanceTabState();
}

class _AttendanceTabState extends State<AttendanceTab> {
  late Future<List<dynamic>> history;
  late Future<List<dynamic>> classes;
  late Future<Map<String, dynamic>> summary;
  final picker = ImagePicker();
  String? selectedClass;
  bool busy = false;
  @override
  void initState() { super.initState(); _load(); }
  void _load() { history = ApiClient.list('/api/student-portal/attendance'); classes = ApiClient.list('/api/student-portal/classes'); summary = ApiClient.request('/api/student-portal/attendance-summary'); }
  Future<void> refresh() async { setState(_load); await Future.wait([history, classes, summary]); }

  Future<void> markByFace() async {
    final available = await classes;
    if (!mounted) return;
    if (available.isEmpty) { _toast('Bạn chưa được xếp vào lớp nào.'); return; }
    String? classId = selectedClass;
    if (classId == null || !available.any((e) => (e as Map)['id'].toString() == classId)) classId = (available.first as Map)['id'].toString();
    final picked = await showModalBottomSheet<String>(context: context, showDragHandle: true, builder: (ctx) => SafeArea(child: Padding(padding: const EdgeInsets.all(18), child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [const Text('Chọn lớp để điểm danh', style: TextStyle(fontSize: 17, fontWeight: FontWeight.bold)), const SizedBox(height: 12), ...available.map((e) { final m = e as Map; return ListTile(title: Text(m['name']?.toString() ?? m['id'].toString()), trailing: (m['id'].toString() == classId) ? const Icon(Icons.check_circle, color: primary) : null, onTap: () => Navigator.pop(ctx, m['id'].toString())); })]))));
    if (picked == null || !mounted) return;
    setState(() { selectedClass = picked; busy = true; });
    try {
      final photo = await picker.pickImage(source: ImageSource.camera, imageQuality: 82, maxWidth: 1280);
      if (photo == null) return;
      final result = await ApiClient.faceAttendance(File(photo.path), picked);
      if (mounted) { _toast(result['message']?.toString() ?? 'Đã gửi ảnh điểm danh.'); await refresh(); }
    } catch (e) { if (mounted) _toast(e.toString().replaceFirst('Exception: ', '')); }
    finally { if (mounted) setState(() => busy = false); }
  }

  Future<void> requestCorrection(Map<String, dynamic> item) async {
    final reason = TextEditingController();
    final ref = item['session']?.toString() ?? item['attendance_time']?.toString() ?? item['id']?.toString() ?? '';
    final ok = await showDialog<bool>(context: context, builder: (ctx) => AlertDialog(title: const Text('Yêu cầu điều chỉnh điểm danh'), content: Column(mainAxisSize: MainAxisSize.min, children: [Text('Bản ghi: $ref'), const SizedBox(height: 12), TextField(controller: reason, maxLines: 4, decoration: const InputDecoration(hintText: 'Nhập lý do cần điều chỉnh'))]), actions: [TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Hủy')), FilledButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Gửi yêu cầu'))]));
    if (ok != true || reason.text.trim().isEmpty) return;
    try { await ApiClient.request('/api/student-portal/corrections', method: 'POST', body: {'attendance_reference': ref, 'reason': reason.text.trim()}); if (mounted) _toast('Đã gửi yêu cầu đến giảng viên.'); }
    catch (e) { if (mounted) _toast(e.toString()); }
    finally { reason.dispose(); }
  }

  void _toast(String text) => ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(text)));

  @override
  Widget build(BuildContext context) => RefreshIndicator(onRefresh: refresh, child: ListView(padding: const EdgeInsets.fromLTRB(16, 8, 16, 24), children: [
    Card(child: Padding(padding: const EdgeInsets.all(17), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      const Text('Điểm danh khuôn mặt', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 17, color: ink)),
      const SizedBox(height: 5), const Text('Chụp ảnh khuôn mặt khi giảng viên đang mở phiên điểm danh của lớp.', style: TextStyle(color: Colors.black54, fontSize: 12, height: 1.4)),
      const SizedBox(height: 14), SizedBox(width: double.infinity, child: FilledButton.icon(onPressed: busy ? null : markByFace, icon: busy ? const SizedBox(width: 17, height: 17, child: CircularProgressIndicator(strokeWidth: 2)) : const Icon(Icons.camera_alt_outlined), label: Text(busy ? 'Đang xử lý...' : 'Mở camera điểm danh'))),
    ]))),
    const SizedBox(height: 10),
    FutureBuilder<Map<String, dynamic>>(future: summary, builder: (c, s) { final rate = (s.data?['rate'] as num?)?.toDouble() ?? 0; return Card(child: Padding(padding: const EdgeInsets.all(16), child: Row(children: [const Icon(Icons.insights, color: primary, size: 32), const SizedBox(width: 13), Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [const Text('Tỷ lệ chuyên cần', style: TextStyle(color: Colors.black54, fontSize: 12)), Text('${rate.toStringAsFixed(1)}%', style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 23, color: ink))])), SizedBox(width: 70, height: 70, child: CircularProgressIndicator(value: (rate / 100).clamp(0, 1), strokeWidth: 8, backgroundColor: const Color(0xFFE7ECF5)))]))); }),
    const SizedBox(height: 18), const _SectionHeader(title: 'Lịch sử điểm danh'),
    FutureBuilder<List<dynamic>>(future: history, builder: (c, s) {
      if (s.connectionState != ConnectionState.done) return const _LoadingCard();
      if (s.hasError) return _ErrorCard(message: s.error.toString(), onRetry: () => setState(_load));
      if (s.data!.isEmpty) return const _EmptyCard(message: 'Chưa có bản ghi điểm danh.');
      return Column(children: s.data!.map((raw) { final item = Map<String, dynamic>.from(raw as Map); final status = item['status']?.toString() ?? 'present'; final color = status == 'present' ? const Color(0xFF168A62) : status == 'late' ? const Color(0xFFCB841D) : const Color(0xFFD34B55); return Card(child: ListTile(leading: CircleAvatar(backgroundColor: color.withValues(alpha: .1), child: Icon(Icons.fact_check_outlined, color: color)), title: Text(item['class_name']?.toString() ?? 'Lớp ${item['class_id'] ?? ''}', style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13)), subtitle: Text('${item['attendance_time'] ?? item['time'] ?? 'Chưa rõ thời gian'}\nTrạng thái: ${_status(status)}', style: const TextStyle(fontSize: 11, height: 1.5)), isThreeLine: true, trailing: IconButton(tooltip: 'Yêu cầu điều chỉnh', icon: const Icon(Icons.edit_note_outlined), onPressed: () => requestCorrection(item)))); }).toList());
    }),
    const SizedBox(height: 12), TextButton.icon(onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const CorrectionsPage())), icon: const Icon(Icons.history), label: const Text('Xem các yêu cầu điều chỉnh đã gửi')),
  ]));
}

String _status(String value) => ({'present':'Có mặt', 'late':'Đi trễ', 'absent':'Vắng', 'excused':'Có phép', 'pending':'Đang chờ', 'approved':'Đã duyệt', 'rejected':'Từ chối'}[value] ?? value);

class CorrectionsPage extends StatelessWidget {
  const CorrectionsPage({super.key});
  @override
  Widget build(BuildContext context) => const _SimplePage(title: 'Yêu cầu điều chỉnh', child: DataPage(title: 'yêu cầu điều chỉnh', path: '/api/student-portal/corrections', icon: Icons.edit_note));
}

class NotificationsPage extends StatelessWidget {
  const NotificationsPage({super.key});
  @override
  Widget build(BuildContext context) => const _SimplePage(title: 'Thông báo', child: DataPage(title: 'thông báo', path: '/api/student-portal/notifications', icon: Icons.notifications_active_outlined));
}

class AssistantTab extends StatefulWidget {
  const AssistantTab({super.key});
  @override
  State<AssistantTab> createState() => _AssistantTabState();
}

class _AssistantTabState extends State<AssistantTab> {
  final input = TextEditingController();
  final scroll = ScrollController();
  final picker = FilePicker.platform;
  final messages = <Map<String, String>>[];
  bool sending = false;
  bool uploading = false;

  @override
  void initState() { super.initState(); _loadHistory(); }
  Future<void> _loadHistory() async {
    try { final rows = await ApiClient.list('/api/student-portal/assistant/history'); if (!mounted) return; setState(() { messages.addAll(rows.reversed.map((e) => {'role': e['role'].toString(), 'content': e['content'].toString()})); }); _scrollDown(); } catch (_) {}
  }
  void _scrollDown() { WidgetsBinding.instance.addPostFrameCallback((_) { if (scroll.hasClients) scroll.animateTo(scroll.position.maxScrollExtent, duration: const Duration(milliseconds: 250), curve: Curves.easeOut); }); }
  Future<void> send([String? preset]) async {
    final text = (preset ?? input.text).trim(); if (text.isEmpty || sending) return;
    input.clear(); setState(() { messages.add({'role':'user','content':text}); sending = true; }); _scrollDown();
    try { final result = await ApiClient.request('/api/student-portal/assistant/chat', method: 'POST', body: {'message': text}); setState(() => messages.add({'role':'assistant','content': result['answer']?.toString() ?? 'Chưa có câu trả lời.'})); }
    catch (e) { setState(() => messages.add({'role':'assistant','content':'Mình chưa thể xử lý câu hỏi: $e'})); }
    finally { if (mounted) { setState(() => sending = false); _scrollDown(); } }
  }
  Future<void> tool(String action) async {
    final text = input.text.trim(); if (text.isEmpty) { _snack('Hãy nhập nội dung hoặc chủ đề trước.'); return; }
    setState(() { sending = true; messages.add({'role':'user','content':'${action == 'explain' ? 'Giải thích' : action == 'summary' ? 'Tóm tắt' : 'Tạo trắc nghiệm'}: $text'}); }); input.clear();
    try { final result = await ApiClient.request('/api/student-portal/assistant/tools', method: 'POST', body: {'action':action,'text':text}); final answer = result['answer']?.toString() ?? (result['items'] is List ? (result['items'] as List).map((e) => '${e['question']}\n${(e['choices'] as List).join('\n')}\nĐáp án: ${e['answer']}').join('\n\n') : 'Đã xử lý.'); setState(() => messages.add({'role':'assistant','content':answer})); }
    catch (e) { setState(() => messages.add({'role':'assistant','content':'Không thể thực hiện: $e'})); }
    finally { if (mounted) { setState(() => sending = false); _scrollDown(); } }
  }
  Future<void> upload() async {
    final result = await picker.pickFiles(type: FileType.custom, allowedExtensions: ['txt','md','csv','pdf','docx']);
    if (result == null || result.files.single.path == null) return;
    setState(() => uploading = true);
    try { final r = await ApiClient.uploadLearningFile(File(result.files.single.path!)); _snack(r['message']?.toString() ?? 'Đã tải tài liệu.'); }
    catch (e) { _snack(e.toString()); }
    finally { if (mounted) setState(() => uploading = false); }
  }
  void _snack(String text) => ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(text)));
  @override
  void dispose() { input.dispose(); scroll.dispose(); super.dispose(); }

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Container(
          margin: const EdgeInsets.fromLTRB(16, 6, 16, 10),
          padding: const EdgeInsets.all(13),
          decoration: BoxDecoration(
            color: const Color(0xFFEDEBFF),
            borderRadius: BorderRadius.circular(16),
          ),
          child: Row(
            children: [
              const CircleAvatar(
                backgroundColor: Colors.white,
                child: Icon(Icons.auto_awesome, color: Color(0xFF7954D6)),
              ),
              const SizedBox(width: 10),
              const Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('Trợ lý AI học tập', style: TextStyle(fontWeight: FontWeight.w800, color: ink)),
                    Text('Hỏi đáp, giải thích và hỗ trợ tài liệu môn học', style: TextStyle(fontSize: 11, color: Colors.black54)),
                  ],
                ),
              ),
              IconButton(
                onPressed: uploading ? null : upload,
                icon: uploading
                    ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2))
                    : const Icon(Icons.attach_file, color: Color(0xFF7954D6)),
              ),
            ],
          ),
        ),
        Expanded(
          child: messages.isEmpty
              ? Center(
                  child: Padding(
                    padding: const EdgeInsets.all(24),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const Icon(Icons.forum_outlined, size: 48, color: Color(0xFF9B8AD6)),
                        const SizedBox(height: 12),
                        const Text('Bạn muốn học gì hôm nay?', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w800, color: ink)),
                        const SizedBox(height: 14),
                        Wrap(
                          spacing: 8,
                          runSpacing: 8,
                          alignment: WrapAlignment.center,
                          children: [
                            ActionChip(label: const Text('Giải thích một khái niệm'), onPressed: () => send('Hãy giúp tôi giải thích một khái niệm khó trong môn học.')),
                            ActionChip(label: const Text('Cách học hiệu quả'), onPressed: () => send('Gợi ý cho tôi cách học và ôn tập hiệu quả.')),
                          ],
                        ),
                      ],
                    ),
                  ),
                )
              : ListView.builder(
                  controller: scroll,
                  padding: const EdgeInsets.symmetric(horizontal: 15, vertical: 8),
                  itemCount: messages.length + (sending ? 1 : 0),
                  itemBuilder: (context, i) {
                    if (i == messages.length) {
                      return const Align(
                        alignment: Alignment.centerLeft,
                        child: Padding(
                          padding: EdgeInsets.all(12),
                          child: SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2)),
                        ),
                      );
                    }
                    final message = messages[i];
                    final mine = message['role'] == 'user';
                    return Align(
                      alignment: mine ? Alignment.centerRight : Alignment.centerLeft,
                      child: Container(
                        constraints: BoxConstraints(maxWidth: MediaQuery.of(context).size.width * .82),
                        margin: const EdgeInsets.only(bottom: 10),
                        padding: const EdgeInsets.all(13),
                        decoration: BoxDecoration(
                          color: mine ? primary : Colors.white,
                          borderRadius: BorderRadius.circular(16),
                        ),
                        child: SelectableText(
                          message['content'] ?? '',
                          style: TextStyle(color: mine ? Colors.white : ink, height: 1.45, fontSize: 13),
                        ),
                      ),
                    );
                  },
                ),
        ),
        if (messages.isNotEmpty)
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: 12),
            child: Row(
              children: [
                ActionChip(label: const Text('Giải thích'), onPressed: sending ? null : () => tool('explain')),
                const SizedBox(width: 6),
                ActionChip(label: const Text('Tóm tắt'), onPressed: sending ? null : () => tool('summary')),
                const SizedBox(width: 6),
                ActionChip(label: const Text('Tạo trắc nghiệm'), onPressed: sending ? null : () => tool('quiz')),
              ],
            ),
          ),
        SafeArea(
          top: false,
          child: Padding(
            padding: const EdgeInsets.fromLTRB(12, 8, 12, 10),
            child: Row(
              children: [
                Expanded(
                  child: TextField(
                    controller: input,
                    minLines: 1,
                    maxLines: 4,
                    textInputAction: TextInputAction.send,
                    onSubmitted: (_) => send(),
                    decoration: const InputDecoration(
                      hintText: 'Nhập câu hỏi của bạn...',
                      contentPadding: EdgeInsets.symmetric(horizontal: 15, vertical: 12),
                    ),
                  ),
                ),
                const SizedBox(width: 8),
                IconButton.filled(
                  onPressed: sending ? null : () => send(),
                  icon: const Icon(Icons.send_rounded),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}

class ProfileTab extends StatefulWidget {
  final VoidCallback onLogout;
  const ProfileTab({super.key, required this.onLogout});
  @override
  State<ProfileTab> createState() => _ProfileTabState();
}

class _ProfileTabState extends State<ProfileTab> {
  late Future<Map<String, dynamic>> profile;
  @override
  void initState() { super.initState(); profile = ApiClient.request('/api/student-portal/me'); }
  Future<void> changePassword() async {
    final old = TextEditingController(); final next = TextEditingController();
    final ok = await showDialog<bool>(context: context, builder: (ctx) => AlertDialog(title: const Text('Đổi mật khẩu'), content: Column(mainAxisSize: MainAxisSize.min, children: [TextField(controller: old, obscureText: true, decoration: const InputDecoration(labelText: 'Mật khẩu hiện tại')), const SizedBox(height: 10), TextField(controller: next, obscureText: true, decoration: const InputDecoration(labelText: 'Mật khẩu mới (ít nhất 8 ký tự'))]), actions: [TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Hủy')), FilledButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Cập nhật'))]));
    if (ok == true) { try { final r = await ApiClient.request('/api/student-portal/password', method: 'POST', body: {'old_password':old.text,'new_password':next.text}); if (mounted) _snack(r['message']?.toString() ?? 'Đã đổi mật khẩu.'); } catch (e) { if (mounted) _snack(e.toString()); } }
    old.dispose(); next.dispose();
  }
  void _snack(String s) => ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(s)));
  @override
  Widget build(BuildContext context) => ListView(padding: const EdgeInsets.fromLTRB(18, 8, 18, 26), children: [
    FutureBuilder<Map<String, dynamic>>(future: profile, builder: (c, s) {
      if (s.connectionState != ConnectionState.done) return const _LoadingCard();
      if (s.hasError) return _ErrorCard(message: s.error.toString(), onRetry: () => setState(() => profile = ApiClient.request('/api/student-portal/me')));
      final d = s.data!;
      return Card(child: Padding(padding: const EdgeInsets.all(22), child: Column(children: [const CircleAvatar(radius: 38, backgroundColor: Color(0xFFEAF0FF), child: Icon(Icons.person, color: primary, size: 42)), const SizedBox(height: 12), Text(d['name']?.toString() ?? 'Sinh viên', style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w800, color: ink)), Text(d['id']?.toString() ?? '', style: const TextStyle(color: Colors.black54)), const SizedBox(height: 15), const Divider(), _ProfileLine(icon: Icons.email_outlined, label: 'Email', value: d['email']?.toString() ?? '—'), _ProfileLine(icon: Icons.verified_user_outlined, label: 'Trạng thái', value: _status(d['status']?.toString() ?? '')), ])));
    }),
    const SizedBox(height: 10),
    Card(child: Column(children: [ListTile(leading: const Icon(Icons.grade_outlined, color: primary), title: const Text('Kết quả học tập'), trailing: const Icon(Icons.chevron_right), onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const GradesPage()))), const Divider(height: 1), ListTile(leading: const Icon(Icons.menu_book_outlined, color: primary), title: const Text('Môn học của tôi'), trailing: const Icon(Icons.chevron_right), onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const SubjectsPage()))), const Divider(height: 1), ListTile(leading: const Icon(Icons.notifications_outlined, color: primary), title: const Text('Thông báo'), trailing: const Icon(Icons.chevron_right), onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const NotificationsPage()))), const Divider(height: 1), ListTile(leading: const Icon(Icons.lock_outline, color: primary), title: const Text('Đổi mật khẩu'), trailing: const Icon(Icons.chevron_right), onTap: changePassword), const Divider(height: 1), ListTile(leading: const Icon(Icons.edit_note, color: primary), title: const Text('Yêu cầu điều chỉnh điểm danh'), trailing: const Icon(Icons.chevron_right), onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const CorrectionsPage())))])),
    const SizedBox(height: 16), OutlinedButton.icon(onPressed: () async { await secureStorage.delete(key: 'access_token'); await secureStorage.delete(key: 'session_role'); widget.onLogout(); }, icon: const Icon(Icons.logout), label: const Text('Đăng xuất'), style: OutlinedButton.styleFrom(foregroundColor: Colors.red, padding: const EdgeInsets.symmetric(vertical: 14))),
    const SizedBox(height: 14), const Center(child: Text('AI Smart Attendance • Student App', style: TextStyle(fontSize: 11, color: Colors.black38))),
  ]);
}

class _ProfileLine extends StatelessWidget {
  final IconData icon; final String label, value;
  const _ProfileLine({required this.icon, required this.label, required this.value});
  @override
  Widget build(BuildContext context) => Padding(padding: const EdgeInsets.symmetric(vertical: 7), child: Row(children: [Icon(icon, size: 18, color: Colors.black45), const SizedBox(width: 10), SizedBox(width: 82, child: Text(label, style: const TextStyle(color: Colors.black54, fontSize: 12))), Expanded(child: Text(value, textAlign: TextAlign.end, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)))]));
}

class _LoadingCard extends StatelessWidget { const _LoadingCard(); @override Widget build(BuildContext context) => const Card(child: Padding(padding: EdgeInsets.all(28), child: Center(child: CircularProgressIndicator()))); }
class _EmptyCard extends StatelessWidget { final String message; const _EmptyCard({required this.message}); @override Widget build(BuildContext context) => Card(child: Padding(padding: const EdgeInsets.all(24), child: Center(child: Text(message, textAlign: TextAlign.center, style: const TextStyle(color: Colors.black54))))); }
class _ErrorCard extends StatelessWidget { final String message; final VoidCallback onRetry; const _ErrorCard({required this.message, required this.onRetry}); @override Widget build(BuildContext context) => Card(child: Padding(padding: const EdgeInsets.all(18), child: Column(children: [const Icon(Icons.cloud_off_outlined, color: Colors.orange, size: 30), const SizedBox(height: 8), Text(message, textAlign: TextAlign.center, style: const TextStyle(fontSize: 12)), TextButton(onPressed: onRetry, child: const Text('Thử tải lại'))]))); }
