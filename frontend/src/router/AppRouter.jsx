import {Routes,Route} from 'react-router-dom';
import Login from '../pages/Login';import RoleHome from '../pages/RoleHome';import Students from '../pages/Students';import Attendance from '../pages/Attendance';import RoleHistory from '../pages/RoleHistory';import Classes from '../pages/Classes';import Training from '../pages/TrainingModel';import RoleStatistics from '../pages/RoleStatistics';import Lecturers from '../pages/Lecturers';import Schedule from '../pages/Schedule';import Grades from '../pages/Grades';import Assistant from '../pages/Assistant';import ProtectedRoute from './ProtectedRoute';import StudentLogin from '../pages/StudentLogin';import StudentPortal from '../pages/StudentPortal';import StudentAccounts from '../pages/StudentAccounts';import Corrections from '../pages/Corrections';import AcademicCatalog from '../pages/AcademicCatalog';import LecturerWorkspace from '../pages/LecturerWorkspace';import Notifications from '../pages/Notifications';import LecturerStudents from '../pages/LecturerStudents';
const protect=(el,roles)=> <ProtectedRoute roles={roles}>{el}</ProtectedRoute>;
export default function AppRouter(){return <Routes>
<Route path="/login" element={<Login/>}/><Route path="/student-login" element={<StudentLogin/>}/><Route path="/student" element={<StudentPortal/>}/>
<Route path="/" element={protect(<RoleHome/>,['admin','lecturer'])}/>
<Route path="/students" element={protect(<Students/>,['admin'])}/><Route path="/classes" element={protect(<Classes/>,['admin'])}/>
<Route path="/attendance" element={protect(<Attendance/>,['admin','lecturer'])}/><Route path="/training" element={protect(<Training/>,['admin'])}/>
<Route path="/history" element={protect(<RoleHistory/>,['admin','lecturer'])}/><Route path="/statistics" element={protect(<RoleStatistics/>,['admin','lecturer'])}/>
<Route path="/lecturers" element={protect(<Lecturers/>,['admin'])}/><Route path="/student-accounts" element={protect(<StudentAccounts/>,['admin'])}/>
<Route path="/corrections" element={protect(<Corrections/>,['admin','lecturer'])}/><Route path="/schedule" element={protect(<Schedule/>,['admin','lecturer'])}/>
<Route path="/grades" element={protect(<Grades/>,['admin','lecturer'])}/><Route path="/assistant" element={protect(<Assistant/>,['admin','lecturer'])}/>
<Route path="/academic" element={protect(<AcademicCatalog/>,['admin'])}/><Route path="/lecturer-workspace" element={protect(<LecturerWorkspace/>,['lecturer'])}/><Route path="/lecturer-students" element={protect(<LecturerStudents/>,['lecturer'])}/>
<Route path="/notifications" element={protect(<Notifications/>,['admin'])}/>
</Routes>}
