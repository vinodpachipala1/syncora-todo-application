import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';

// Layouts & Guards
import ProtectedRoute from './components/ProtectedRoute';
import MainLayout from './layouts/MainLayout';

// Pages
import Login from './pages/Login';
import Register from './pages/Register';
import Join from './pages/Join';
import Dashboard from './pages/Dashboard';
import MyTasks from './pages/MyTasks';
import TodoDetail from './pages/TodoDetail'; 
import Workspace from './pages/Workspace'; 
import WorkspaceRequests from './pages/WorkspaceRequests';
import Workspaces from './pages/Workspaces';

function App() {
  return (
    <Router>
      <Toaster position="top-right" />
      <Routes>
        {/* Public Routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/join" element={<Join />} />
        
        {/* Protected Application Routes */}
        <Route element={<ProtectedRoute />}>
          <Route element={<MainLayout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/my-tasks" element={<MyTasks />} />
            <Route path="/todo" element={<TodoDetail />} />
            <Route path="/workspace" element={<Workspace />} />

            <Route path="/workspaces" element={<Workspaces />} />
            <Route path="/workspace/requests" element={<WorkspaceRequests />} />
            
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
          </Route>
        </Route>

        {/* Fallback Catch-All */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </Router>
  );
}

export default App;