import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import MainLayout from './components/MainLayout';
import Splash from './components/Splash';

// Pages
import Home from './pages/Home';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Attendance from './pages/Attendance';
import Notes from './pages/Notes';
import Department from './pages/Department';
import Placements from './pages/Placements';
import Marketplace from './pages/Marketplace';
import LostFound from './pages/LostFound';
import Profile from './pages/Profile';
import Faculty from './pages/Faculty';
import Notices from './pages/Notices';
import Quizzes from './pages/Quizzes';
import Library from './pages/Library';
import Fees from './pages/Fees';
import Complaints from './pages/Complaints';
import Chat from './pages/Chat';
import AiAssistant from './pages/AiAssistant';
import Events from './pages/Events';
import AdminPanel from './pages/AdminPanel';

export default function App() {
  const [showSplash, setShowSplash] = useState(true);

  if (showSplash) {
    return <Splash onComplete={() => setShowSplash(false)} />;
  }

  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          
          <Route path="/" element={
            <ProtectedRoute>
              <MainLayout />
            </ProtectedRoute>
          }>
            <Route index element={<Home />} />
            <Route path="department" element={<Department />} />
            <Route path="attendance" element={<Attendance />} />
            <Route path="notes" element={<Notes />} />
            <Route path="placements" element={<Placements />} />
            <Route path="marketplace" element={<Marketplace />} />
            <Route path="lost-found" element={<LostFound />} />
            <Route path="profile" element={<Profile />} />
            <Route path="faculty" element={<Faculty />} />
            <Route path="notices" element={<Notices />} />
            <Route path="quizzes" element={<Quizzes />} />
            <Route path="library" element={<Library />} />
            <Route path="fees" element={<Fees />} />
            <Route path="complaints" element={<Complaints />} />
            <Route path="chat" element={<Chat />} />
            <Route path="ai-assistant" element={<AiAssistant />} />
            
            {/* Placeholder for other academic modules */}
            <Route path="curriculum" element={<div className="p-4 text-center text-slate-500">Curriculum Coming Soon</div>} />
            <Route path="events" element={<Events />} />
            <Route path="admin" element={<AdminPanel />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}
