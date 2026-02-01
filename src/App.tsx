import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import { ChatProvider } from "@/contexts/ChatContext";
import { MaxProvider } from "@/contexts/MaxContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import Index from "./pages/Index";
import { AccessibilityFloatingButton } from "@/components/accessibility/AccessibilityFloatingButton";
import Auth from "./pages/Auth";
import ResetPassword from "./pages/ResetPassword";
import TeacherDashboard from "./pages/TeacherDashboard";
import NotFound from "./pages/NotFound";
import TopicsPlaylist from "./pages/student/TopicsPlaylist";
import TopicPage from "./pages/student/TopicPage";
import TaskGroupPage from "./pages/student/TaskGroupPage";
import TaskSubmissionPage from "./pages/student/TaskSubmissionPage";

// Admin pages
import UserManagementPage from "./pages/admin/UserManagementPage";
import TopicsManagementPage from "./pages/admin/TopicsManagementPage";
import DangerousMessagesPage from "./pages/admin/DangerousMessagesPage";
import TeacherStudentsPage from "./pages/teacher/TeacherStudentsPage";
import TeacherSubmissionsPage from "./pages/teacher/TeacherSubmissionsPage";
import TeacherReportsPage from "./pages/teacher/TeacherReportsPage";
import TeacherDangerousMessagesPage from "./pages/teacher/TeacherDangerousMessagesPage";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <ChatProvider>
        <MaxProvider>
          <Toaster />
          <Sonner position="top-center" dir="rtl" />
          <AccessibilityFloatingButton />
          <BrowserRouter>
            <AuthProvider>
              <Routes>
                <Route path="/" element={<Index />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            
            {/* Student Routes */}
            <Route
              path="/student"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <TopicsPlaylist />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/topic/:topicId"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <TopicPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/topic/:topicId/group/:groupId"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <TaskGroupPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/topic/:topicId/group/:groupId/task/:taskId"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <TaskSubmissionPage />
                </ProtectedRoute>
              }
            />
            
            {/* Teacher/Admin Routes */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute allowedRoles={['teacher', 'admin']}>
                  <TeacherDashboard />
                </ProtectedRoute>
              }
            />
            
            {/* Admin Only Routes */}
            <Route
              path="/admin/users"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <UserManagementPage />
                </ProtectedRoute>
              }
            />
        <Route
          path="/admin/topics"
          element={
            <ProtectedRoute allowedRoles={['admin', 'teacher']}>
              <TopicsManagementPage />
            </ProtectedRoute>
          }
        />

            {/* Teacher Routes */}
            <Route
              path="/teacher/students"
              element={
                <ProtectedRoute allowedRoles={['teacher', 'admin']}>
                  <TeacherStudentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/teacher/submissions"
              element={
                <ProtectedRoute allowedRoles={['teacher', 'admin']}>
                  <TeacherSubmissionsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/teacher/reports"
              element={
                <ProtectedRoute allowedRoles={['teacher', 'admin']}>
                  <TeacherReportsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/teacher/dangerous-messages"
              element={
                <ProtectedRoute allowedRoles={['teacher']}>
                  <TeacherDangerousMessagesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/dangerous-messages"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <DangerousMessagesPage />
                </ProtectedRoute>
              }
            />
                {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                <Route path="*" element={<NotFound />} />
              </Routes>
            </AuthProvider>
          </BrowserRouter>
        </MaxProvider>
      </ChatProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
