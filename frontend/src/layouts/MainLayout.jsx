import React, { useState, useEffect, useCallback } from 'react';
import { Outlet, useNavigate, Link, useLocation } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { 
  Bars3Icon, ArrowRightOnRectangleIcon, HomeIcon, 
  UsersIcon, PlusIcon, ArrowPathIcon, CheckIcon,
  BriefcaseIcon, ChevronDownIcon
} from '@heroicons/react/24/outline';

const MainLayout = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const API_URL = import.meta.env.VITE_API_URL;
  const token = localStorage.getItem('token');
  
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [workspaces, setWorkspaces] = useState([]);
  const [loadingWorkspaces, setLoadingWorkspaces] = useState(true);
  
  const [showWorkspaceModal, setShowWorkspaceModal] = useState(false);
  const [newWorkspace, setNewWorkspace] = useState({ name: '', description: '' });
  const [createLoading, setCreateLoading] = useState(false);
  
  const [isWorkspacesExpanded, setIsWorkspacesExpanded] = useState(true);

  // Extract current user ID and Name from the token
  const { currentUserId, userName } = (() => {
    try {
      if (token) {
        const payload = JSON.parse(atob(token.split('.')[1]));
        return {
          currentUserId: payload.id,
          // Fallback to 'User' if name isn't in the token payload
          userName: payload.name || payload.username || 'User' 
        };
      }
      return { currentUserId: null, userName: 'User' };
    } catch {
      return { currentUserId: null, userName: 'User' };
    }
  })();

  const fetchWorkspaces = useCallback(async () => {
    try {
      const res = await axios.get(`${API_URL}/workspaces`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setWorkspaces(res.data);
    } catch (error) {
      console.error('Failed to load workspaces', error);
    } finally {
      setLoadingWorkspaces(false);
    }
  }, [API_URL, token]);

  useEffect(() => {
    fetchWorkspaces();
  }, [fetchWorkspaces]);

  const handleCreateWorkspace = async (e) => {
    e.preventDefault();
    if (!newWorkspace.name.trim()) return;
    
    setCreateLoading(true);
    try {
      await axios.post(`${API_URL}/workspaces`, newWorkspace, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Workspace created!');
      setShowWorkspaceModal(false);
      setNewWorkspace({ name: '', description: '' });
      fetchWorkspaces(); 
      setIsWorkspacesExpanded(true); 
    } catch (error) {
      toast.error('Failed to create workspace');
    } finally {
      setCreateLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    toast.success('Logged out successfully');
    navigate('/login');
  };

  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);
  const closeSidebar = () => setIsSidebarOpen(false);

  const ownedWorkspaces = workspaces.filter(ws => ws.owner_id === currentUserId);

  return (
    <div className="flex flex-col h-screen bg-[#0B1120] overflow-hidden">
      
      {/* Top Header */}
      <header className="w-full h-16 sm:h-20 bg-[#0F1724] border-b border-[#273449] flex items-center justify-between px-4 sm:px-6 z-40 shrink-0 relative">
        
        {/* Left Side: Logo & Brand */}
        <div className="flex items-center gap-3 sm:gap-4 cursor-pointer z-10" onClick={() => navigate('/dashboard')}>
          <div className="w-9 h-9 sm:w-11 sm:h-11 bg-gradient-to-br from-[#00C2A8] to-[#8B5CF6] rounded-xl flex items-center justify-center shadow-lg shadow-[#00C2A8]/20">
            <svg className="w-5 h-5 sm:w-6 sm:h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
            </svg>
          </div>
          <div className="flex flex-col justify-center">
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#F8FAFC] leading-none tracking-tight">
              Syncora
            </h1>
            <p className="hidden sm:block text-xs font-medium text-[#94A3B8] mt-1.5">
              Organize Your Work. Together or Solo.
            </p>
          </div>
        </div>

        {/* Center: Welcome Note (Hidden on smaller screens to prevent overlap) */}
        <div className="hidden md:flex absolute left-1/2 -translate-x-1/2 flex-col items-center justify-center pointer-events-none">
          <p className="text-sm font-medium text-[#94A3B8]">
            Welcome back, <span className="text-[#F8FAFC] font-bold">{userName}</span>!
          </p>
        </div>

        {/* Right Side: User Avatar */}
        <div className="flex items-center z-10">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#121A2B] border border-[#273449] flex items-center justify-center text-[#00C2A8] font-bold text-sm sm:text-base shadow-sm hover:border-[#00C2A8]/50 transition-colors cursor-pointer">
            {userName.charAt(0).toUpperCase()}
          </div>
        </div>

      </header>

      {/* Main Body */}
      <div className="flex flex-1 overflow-hidden relative">
        
        {/* Hamburger Button */}
        <button 
          onClick={toggleSidebar}
          className={`absolute top-4 left-4 z-20 p-2 text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#121A2B] rounded-lg transition-all duration-200 ${
            isSidebarOpen ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        >
          <Bars3Icon className="h-6 w-6" />
        </button>

        {/* Sidebar Overlay - Closes sidebar when clicked anywhere outside */}
        {isSidebarOpen && (
          <div 
            className="absolute inset-0 bg-black/50 backdrop-blur-sm z-20 transition-opacity cursor-pointer"
            onClick={closeSidebar}
          ></div>
        )}

        {/* Sidebar */}
        <aside className={`
          absolute inset-y-0 left-0 z-30 bg-[#0F1724] transform transition-all duration-300 ease-in-out flex flex-col
          ${isSidebarOpen ? 'translate-x-0 w-64 border-r border-[#273449] shadow-2xl' : '-translate-x-full w-64'}
        `}>
          <div className="flex-1 overflow-y-auto py-6 px-4 hide-scrollbar">
            <nav className="space-y-6">
              
              {/* Main Navigation */}
              <div className="space-y-1">
                <Link 
                  to="/dashboard" 
                  onClick={closeSidebar}
                  className={`flex items-center w-full px-4 py-3 rounded-xl font-medium transition-all duration-200 ${
                    location.pathname === '/dashboard' 
                      ? 'bg-[#00C2A8]/10 text-[#00C2A8] border-l-2 border-[#00C2A8]' 
                      : 'text-[#94A3B8] hover:bg-[#121A2B] hover:text-[#F8FAFC] border-l-2 border-transparent'
                  }`}
                >
                  <HomeIcon className={`h-5 w-5 mr-3 ${location.pathname === '/dashboard' ? 'text-[#00C2A8]' : ''}`} /> 
                  Dashboard
                </Link>

                <Link 
                  to="/my-tasks" 
                  onClick={closeSidebar}
                  className={`flex items-center w-full px-4 py-3 rounded-xl font-medium transition-all duration-200 ${
                    location.pathname === '/my-tasks' 
                      ? 'bg-[#00C2A8]/10 text-[#00C2A8] border-l-2 border-[#00C2A8]' 
                      : 'text-[#94A3B8] hover:bg-[#121A2B] hover:text-[#F8FAFC] border-l-2 border-transparent'
                  }`}
                >
                  <CheckIcon className={`h-5 w-5 mr-3 ${location.pathname === '/my-tasks' ? 'text-[#00C2A8]' : ''}`} /> 
                  My Tasks
                </Link>

                <Link 
                  to="/workspaces" 
                  onClick={closeSidebar}
                  className={`flex items-center w-full px-4 py-3 rounded-xl font-medium transition-all duration-200 ${
                    location.pathname === '/workspaces' 
                      ? 'bg-[#00C2A8]/10 text-[#00C2A8] border-l-2 border-[#00C2A8]' 
                      : 'text-[#94A3B8] hover:bg-[#121A2B] hover:text-[#F8FAFC] border-l-2 border-transparent'
                  }`}
                >
                  <BriefcaseIcon className={`h-5 w-5 mr-3 ${location.pathname === '/workspaces' ? 'text-[#00C2A8]' : ''}`} /> 
                  All Workspaces
                </Link>
              </div>

              {/* Owned Workspaces Collapsible Section */}
              <div>
                {/* Clickable Header for Accordion */}
                <div 
                  className="flex items-center justify-between px-4 mb-2 cursor-pointer group"
                  onClick={() => setIsWorkspacesExpanded(!isWorkspacesExpanded)}
                >
                  <div className="flex items-center text-xs font-semibold text-[#64748B] uppercase tracking-wider group-hover:text-[#94A3B8] transition-colors">
                    <ChevronDownIcon className={`h-3 w-3 mr-1 transition-transform duration-200 ${isWorkspacesExpanded ? '' : '-rotate-90'}`} />
                    My Workspaces
                  </div>
                  
                  {/* Plus button with stopPropagation so it doesn't trigger the accordion */}
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowWorkspaceModal(true);
                    }}
                    className="text-[#94A3B8] hover:text-[#00C2A8] p-1 rounded-md hover:bg-[#121A2B] transition-colors"
                    title="Create Workspace"
                  >
                    <PlusIcon className="h-4 w-4" />
                  </button>
                </div>
                
                {/* Accordion Body */}
                <div className={`space-y-1 overflow-hidden transition-all duration-300 ease-in-out ${isWorkspacesExpanded ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'}`}>
                  {loadingWorkspaces ? (
                    <div className="px-4 py-2 text-sm text-[#64748B] flex items-center">
                      <ArrowPathIcon className="h-4 w-4 mr-2 animate-spin" /> Loading...
                    </div>
                  ) : ownedWorkspaces.length === 0 ? (
                    <div className="px-8 py-2 text-xs text-[#64748B]">You haven't created any workspaces.</div>
                  ) : (
                    ownedWorkspaces.map(ws => (
                      <Link 
                        key={ws.id}
                        to={`/workspace?id=${ws.id}`} 
                        onClick={closeSidebar}
                        className={`flex items-center w-full px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
                          location.search.includes(`id=${ws.id}`) 
                            ? 'bg-[#8B5CF6]/10 text-[#8B5CF6] border-l-2 border-[#8B5CF6]' 
                            : 'text-[#94A3B8] hover:bg-[#121A2B] hover:text-[#F8FAFC] border-l-2 border-transparent'
                        }`}
                      >
                        <UsersIcon className="h-4 w-4 mr-3 opacity-70" />
                        <span className="truncate">{ws.name}</span>
                      </Link>
                    ))
                  )}
                </div>
              </div>

            </nav>
          </div>

          <div className="p-4 border-t border-[#273449] bg-[#0F1724]">
            <button 
              onClick={handleLogout} 
              className="flex items-center w-full px-4 py-3 rounded-xl text-[#F43F5E] hover:bg-[#F43F5E]/10 font-medium transition-all duration-200 border-l-2 border-transparent hover:border-[#F43F5E]"
            >
              <ArrowRightOnRectangleIcon className="h-5 w-5 mr-3" /> Logout
            </button>
          </div>
        </aside>

        {/* Dynamic Page Content */}
        <main className="flex-1 overflow-y-auto bg-[#0B1120] relative hide-scrollbar">
          <div className="p-4 md:p-8 max-w-7xl mx-auto h-full">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Create Workspace Modal */}
      {showWorkspaceModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-[#182338] w-full max-w-md p-6 sm:p-8 rounded-2xl shadow-2xl border border-[#273449]">
            <h2 className="text-2xl font-bold text-[#F8FAFC] mb-6">Create Workspace</h2>
            
            <form onSubmit={handleCreateWorkspace} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#94A3B8] mb-1.5">Workspace Name *</label>
                <input 
                  type="text" 
                  placeholder="e.g., Engineering Team" 
                  required 
                  value={newWorkspace.name} 
                  onChange={e => setNewWorkspace({...newWorkspace, name: e.target.value})}
                  disabled={createLoading}
                  className="w-full px-4 py-2.5 rounded-lg bg-[#121A2B] border border-[#273449] focus:border-[#00C2A8] focus:ring-2 focus:ring-[#00C2A8]/15 outline-none transition-all text-[#F8FAFC] placeholder-[#64748B] text-sm disabled:opacity-50" 
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-[#94A3B8] mb-1.5">Description (Optional)</label>
                <textarea 
                  placeholder="What is this workspace for?" 
                  rows="3" 
                  value={newWorkspace.description} 
                  onChange={e => setNewWorkspace({...newWorkspace, description: e.target.value})}
                  disabled={createLoading}
                  className="w-full px-4 py-2.5 rounded-lg bg-[#121A2B] border border-[#273449] focus:border-[#00C2A8] focus:ring-2 focus:ring-[#00C2A8]/15 outline-none transition-all text-[#F8FAFC] placeholder-[#64748B] text-sm resize-none disabled:opacity-50"
                ></textarea>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-[#273449] mt-6">
                <button 
                  type="button" 
                  onClick={() => setShowWorkspaceModal(false)}
                  disabled={createLoading}
                  className="px-5 py-2.5 text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#121A2B] rounded-lg font-medium transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  disabled={createLoading || !newWorkspace.name.trim()}
                  className="px-5 py-2.5 bg-gradient-to-r from-[#00C2A8] to-[#00C2A8] hover:to-[#8B5CF6] text-white font-medium rounded-lg shadow-lg shadow-[#00C2A8]/20 transition-all duration-300 active:scale-[0.98] hover:scale-[1.02] disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:scale-100 flex items-center min-w-[120px] justify-center"
                >
                  {createLoading ? <ArrowPathIcon className="animate-spin h-5 w-5" /> : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default MainLayout;