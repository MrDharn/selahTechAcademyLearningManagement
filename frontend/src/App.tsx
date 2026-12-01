import { Link, Route, Routes, useLocation } from 'react-router-dom';
import { StudentAreaLayout } from './components/StudentAreaLayout';
import { NavigationBar } from './components/NavigationBar';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { CertificatesPage } from './pages/CertificatesPage';
import { CourseCatalogPage } from './pages/CourseCatalogPage';
import { CourseDetailPage } from './pages/CourseDetailPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { InstructorCloudinarySettingsPage } from './pages/InstructorCloudinarySettingsPage';
import { CourseAnalyticsPage } from './pages/CourseAnalyticsPage';
import { InstructorAnalyticsPage } from './pages/InstructorAnalyticsPage';
import { InstructorCourseEditorPage } from './pages/InstructorCourseEditorPage';
import { InstructorDashboardPage } from './pages/InstructorDashboardPage';
import { LandingPage } from './pages/LandingPage';
import { LessonPlayerPage } from './pages/LessonPlayerPage';
import { LoginPage } from './pages/LoginPage';
import { PaymentCallbackPage } from './pages/PaymentCallbackPage';
import { RegisterPage } from './pages/RegisterPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { ScholarshipApplicationPage } from './pages/ScholarshipApplicationPage';
import { SettingsPage } from './pages/SettingsPage';
import { StudentDashboardPage } from './pages/StudentDashboardPage';
import { VerifyCertificatePage } from './pages/VerifyCertificatePage';

function PageNotFound() {
  return (
    <div className="page-container narrow-page">
      <div className="card centered-card">
        <h1>Page not found</h1>
        <Link to="/" className="button button--primary">
          Back to home
        </Link>
      </div>
    </div>
  );
}

export function App() {
  // The page fades in when the visitor moves to a different area. Switching lessons or course ids stays inside one area,
  // so the video page is not rebuilt (and its progress not reloaded) on every lesson change.
  const currentAreaOfSite = useLocation().pathname.split('/')[1] || 'home';
  return (
    <>
      <NavigationBar />
      <div key={currentAreaOfSite} className="page-transition">
      <Routes>
        {/* Public */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/courses" element={<CourseCatalogPage />} />
        <Route path="/scholarship" element={<ScholarshipApplicationPage />} />
        <Route path="/courses/:courseId" element={<CourseDetailPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/verify" element={<VerifyCertificatePage />} />
        <Route path="/verify/:certificateNumber" element={<VerifyCertificatePage />} />

        {/* Student journey: pay -> learn -> certificate */}
        <Route path="/payment/callback" element={<ProtectedRoute><PaymentCallbackPage /></ProtectedRoute>} />
        <Route path="/my-learning" element={<ProtectedRoute allowedUserRoles={['STUDENT']}><StudentAreaLayout><StudentDashboardPage /></StudentAreaLayout></ProtectedRoute>} />
        <Route path="/my-certificates" element={<ProtectedRoute allowedUserRoles={['STUDENT']}><StudentAreaLayout><CertificatesPage /></StudentAreaLayout></ProtectedRoute>} />
        <Route path="/learn/:courseId" element={<ProtectedRoute><LessonPlayerPage /></ProtectedRoute>} />
        <Route path="/learn/:courseId/lessons/:lessonId" element={<ProtectedRoute><LessonPlayerPage /></ProtectedRoute>} />

        <Route path="/settings" element={<ProtectedRoute><StudentAreaLayout><SettingsPage /></StudentAreaLayout></ProtectedRoute>} />

        {/* Instructor studio */}
        <Route path="/instructor" element={<ProtectedRoute allowedUserRoles={['INSTRUCTOR', 'ADMIN']}><InstructorDashboardPage /></ProtectedRoute>} />
        <Route path="/instructor/analytics" element={<ProtectedRoute allowedUserRoles={['INSTRUCTOR', 'ADMIN']}><InstructorAnalyticsPage /></ProtectedRoute>} />
        <Route path="/instructor/analytics/:courseId" element={<ProtectedRoute allowedUserRoles={['INSTRUCTOR', 'ADMIN']}><CourseAnalyticsPage /></ProtectedRoute>} />
        <Route path="/instructor/cloudinary" element={<ProtectedRoute allowedUserRoles={['INSTRUCTOR']}><InstructorCloudinarySettingsPage /></ProtectedRoute>} />
        <Route path="/instructor/courses/:courseId" element={<ProtectedRoute allowedUserRoles={['INSTRUCTOR', 'ADMIN']}><InstructorCourseEditorPage /></ProtectedRoute>} />

        {/* Administration */}
        <Route path="/admin" element={<ProtectedRoute allowedUserRoles={['ADMIN']}><AdminDashboardPage /></ProtectedRoute>} />

        <Route path="*" element={<PageNotFound />} />
      </Routes>
      </div>
    </>
  );
}
