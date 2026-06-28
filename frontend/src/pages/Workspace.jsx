import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { 
    PlusIcon, ArrowPathIcon, ShieldCheckIcon, LinkIcon, XMarkIcon,
    ClipboardDocumentListIcon, CalendarIcon, UserCircleIcon, UserGroupIcon,
    ChartPieIcon, CheckCircleIcon, ShieldExclamationIcon, FunnelIcon,
    ChevronDownIcon, TrashIcon, UsersIcon, PencilSquareIcon, ArrowRightOnRectangleIcon
} from '@heroicons/react/24/outline';

const Workspace = () => {
    const [searchParams] = useSearchParams();
    const workspaceId = searchParams.get('id');
    const navigate = useNavigate();

    const [workspace, setWorkspace] = useState(null);
    const [members, setMembers] = useState([]);
    const [loading, setLoading] = useState(true);
    
    const [inviteEmail, setInviteEmail] = useState("");
    const [inviteLoading, setInviteLoading] = useState(false);

    const [tasks, setTasks] = useState([]);
    const [isFetchingTasks, setIsFetchingTasks] = useState(true);
    
    const [activeTab, setActiveTab] = useState('ALL'); 
    const [sortBy, setSortBy] = useState('CREATED_DESC'); 
    const [filterStatus, setFilterStatus] = useState('ALL');
    const [filterPriority, setFilterPriority] = useState('ALL');
    
    const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
    const [isMembersOpen, setIsMembersOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [isLeaveModalOpen, setIsLeaveModalOpen] = useState(false);
    const [isDeleteTaskModalOpen, setIsDeleteTaskModalOpen] = useState(false);
    const [isCreatingTask, setIsCreatingTask] = useState(false);
    const [deleteTaskLoading, setDeleteTaskLoading] = useState(false);
    const [taskToDelete, setTaskToDelete] = useState(null);
    const [approveLoading, setApproveLoading] = useState(null);
    
    // NEW: State for pending requests count
    const [pendingRequestsCount, setPendingRequestsCount] = useState(0);
    
    const [newTask, setNewTask] = useState({
        title: '', description: '', priority: 'MEDIUM', due_date: '', assignedTo: 'ALL'
    });
    
    const [editData, setEditData] = useState({ name: '', description: '' });

    const API_URL = import.meta.env.VITE_API_URL;
    const token = localStorage.getItem('token');

    const currentUserId = (() => {
        try {
            return token ? JSON.parse(atob(token.split('.')[1])).id : null;
        } catch {
            return null;
        }
    })();

    const fetchWorkspaceData = useCallback(async () => {
        if (!workspaceId) return;
        try {
            const [wsRes, memRes] = await Promise.all([
                axios.get(`${API_URL}/workspaces/${workspaceId}`, { headers: { Authorization: `Bearer ${token}` } }),
                axios.get(`${API_URL}/workspaces/${workspaceId}/members`, { headers: { Authorization: `Bearer ${token}` } })
            ]);
            
            setWorkspace(wsRes.data);
            setMembers(memRes.data);

            // NEW: Fetch requests count ONLY if the user is an Admin
            if (wsRes.data.current_user_role === 'ADMIN') {
                try {
                    const reqRes = await axios.get(`${API_URL}/workspaces/${workspaceId}/requests`, { 
                        headers: { Authorization: `Bearer ${token}` } 
                    });
                    console.log(reqRes);
                    setPendingRequestsCount(reqRes.data.length);
                } catch (reqError) {
                    console.log("hrrr");
                    console.error("Failed to load requests count", reqError);
                }
            }

        } catch (error) {
            toast.error('Failed to load workspace data');
            navigate('/dashboard');
        } finally {
            setLoading(false);
        }
    }, [workspaceId, API_URL, token, navigate]);

    const fetchTasks = useCallback(async () => {
        if (!workspaceId) return;
        setIsFetchingTasks(true);
        try {
            const res = await axios.get(`${API_URL}/todos?workspaceId=${workspaceId}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setTasks(res.data);
        } catch (error) {
            toast.error('Failed to load tasks');
        } finally {
            setIsFetchingTasks(false);
        }
    }, [workspaceId, API_URL, token]);

    useEffect(() => {
        fetchWorkspaceData();
        fetchTasks();
    }, [fetchWorkspaceData, fetchTasks]);

    const handleInvite = async (e) => {
        e.preventDefault();
        if (!inviteEmail) return;
        setInviteLoading(true);
        try {
            const res = await axios.post(`${API_URL}/workspaces/${workspaceId}/invite`,
                { email: inviteEmail },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            if (res.data.alreadyMember) {
                toast.error(res.data.message);
            } else if (res.data.reminder) {
                toast(res.data.message, { icon: '📩' });
            } else {
                toast.success('Invite sent successfully!');
            }
            setInviteEmail("");
        } catch (error) {
            toast.error(error.response?.data?.error || 'Failed to send invite');
        } finally {
            setInviteLoading(false);
        }
    };

    const handleCopyUniversalLink = () => {
        if (workspace?.join_code) {
            navigator.clipboard.writeText(`${window.location.origin}/join?token=${workspace.join_code}`);
            toast.success('Universal join link copied!');
        } else {
            toast.error('Universal link not available for this workspace.');
        }
    };

    const handleCreateTask = async (e) => {
        e.preventDefault();
        if (!newTask.title) {
            toast.error('Task title is required');
            return;
        }

        setIsCreatingTask(true);
        try {
            await axios.post(`${API_URL}/todos`, {
                ...newTask,
                workspaceId,
                assignAll: newTask.assignedTo === 'ALL',
                assignedTo: newTask.assignedTo === 'ALL' ? null : (newTask.assignedTo || null)
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });

            toast.success('Task created successfully!');
            setIsTaskModalOpen(false);
            setNewTask({ title: '', description: '', priority: 'MEDIUM', due_date: '', assignedTo: 'ALL' }); 
            fetchTasks();
        } catch (error) {
            toast.error(error.response?.data?.error || 'Failed to create task');
        } finally {
            setIsCreatingTask(false);
        }
    };

    const handleDeleteTask = (taskId) => {
        setTaskToDelete(taskId);
        setIsDeleteTaskModalOpen(true);
    };

    const confirmDeleteTask = async () => {
        if (!taskToDelete) return;
        
        setDeleteTaskLoading(true);
        try {
            await axios.delete(`${API_URL}/todos/${taskToDelete}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            toast.success('Task deleted');
            setIsDeleteTaskModalOpen(false);
            setTaskToDelete(null);
            fetchTasks();
        } catch (error) {
            toast.error(error.response?.data?.error || 'Failed to delete task');
        } finally {
            setDeleteTaskLoading(false);
        }
    };

    const handleApproveTask = async (taskId) => {
        setApproveLoading(taskId);
        try {
            await axios.put(`${API_URL}/todos/${taskId}/approve`, {}, {
                headers: { Authorization: `Bearer ${token}` }
            });
            toast.success('Task Approved');
            fetchTasks();
        } catch (error) {
            toast.error(error.response?.data?.error || 'Failed to approve task');
        } finally {
            setApproveLoading(null);
        }
    };

    const handleRemoveMember = async (memberId) => {
        try {
            await axios.delete(`${API_URL}/workspaces/${workspaceId}/members/${memberId}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            toast.success('Member removed');
            fetchWorkspaceData();
        } catch (error) {
            toast.error(error.response?.data?.error || 'Failed to remove member');
        }
    };

    const handleDeleteWorkspace = async () => {
        try {
            await axios.delete(`${API_URL}/workspaces/${workspaceId}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            toast.success('Workspace deleted permanently');
            navigate('/dashboard');
        } catch (error) {
            toast.error(error.response?.data?.error || 'Failed to delete workspace');
        }
    };

    const handleLeaveWorkspace = async () => {
        setIsLeaveModalOpen(false);
        try {
            await axios.delete(`${API_URL}/workspaces/${workspaceId}/leave`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            toast.success('You have left the workspace');
            navigate('/workspaces');
        } catch (error) {
            toast.error(error.response?.data?.error || 'Failed to leave workspace');
        }
    };

    const handleUpdateWorkspace = async (e) => {
        e.preventDefault();
        try {
            await axios.put(`${API_URL}/workspaces/${workspaceId}`, editData, {
                headers: { Authorization: `Bearer ${token}` }
            });
            toast.success('Workspace updated successfully');
            setIsEditModalOpen(false);
            fetchWorkspaceData();
        } catch (error) {
            toast.error(error.response?.data?.error || 'Failed to update workspace');
        }
    };

    const handleUpdateRole = async (memberId, newRole) => {
        try {
            await axios.patch(`${API_URL}/workspaces/${workspaceId}/members/${memberId}/role`, { role: newRole }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            toast.success('Role updated');
            fetchWorkspaceData();
        } catch (error) {
            toast.error(error.response?.data?.error || 'Failed to update role');
        }
    };

    const openEditModal = () => {
        setEditData({ name: workspace.name, description: workspace.description || '' });
        setIsEditModalOpen(true);
    };

    const getPriorityColor = (priority) => {
        switch (priority) {
            case 'HIGH': return 'bg-[#F43F5E]/15 text-[#F43F5E] border-[#F43F5E]/30';
            case 'MEDIUM': return 'bg-[#FBBF24]/15 text-[#FBBF24] border-[#FBBF24]/30';
            case 'LOW': return 'bg-[#00C2A8]/15 text-[#00C2A8] border-[#00C2A8]/30';
            default: return 'bg-[#94A3B8]/15 text-[#94A3B8] border-[#94A3B8]/30';
        }
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'COMPLETED': return 'text-[#22C55E] bg-[#22C55E]/15 border-[#22C55E]/30';
            case 'IN_PROGRESS': return 'text-[#8B5CF6] bg-[#8B5CF6]/15 border-[#8B5CF6]/30';
            default: return 'text-[#94A3B8] bg-[#121A2B] border-[#273449]';
        }
    };

    if (loading) {
        return (
            <div className="h-full flex flex-col items-center justify-center bg-[#0B1120]">
                <ArrowPathIcon className="h-10 w-10 text-[#00C2A8] animate-spin mb-4" />
                <p className="text-[#94A3B8] text-lg">Loading workspace...</p>
            </div>
        );
    }

    if (!workspace) return null;

    const isAdmin = workspace.current_user_role === 'ADMIN';
    const isOwner = workspace.owner_id === currentUserId;
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter(t => t.status === 'COMPLETED').length;
    const pendingApprovals = tasks.filter(t => !t.is_approved).length;
    const progressPercent = totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);
    const priorityWeight = { 'HIGH': 3, 'MEDIUM': 2, 'LOW': 1 };
    const statusWeight = { 'COMPLETED': 3, 'IN_PROGRESS': 2, 'PENDING': 1 };

    const displayedTasks = tasks
        .filter(task => {
            if (activeTab === 'MINE') {
                const isAssigned = task.assigned_to === currentUserId || task.assign_all;
                const isTaskOwner = task.owner_id === currentUserId;
                if (!isAssigned && !isTaskOwner) return false;
            }
            if (activeTab === 'PENDING' && task.is_approved) return false;
            if (filterStatus !== 'ALL' && task.status !== filterStatus) return false;
            if (filterPriority !== 'ALL' && task.priority !== filterPriority) return false;
            return true;
        })
        .sort((a, b) => {
            switch (sortBy) {
                case 'PRIORITY_DESC':
                    return (priorityWeight[b.priority] || 0) - (priorityWeight[a.priority] || 0);
                case 'DUE_DATE_ASC':
                    if (!a.due_date) return 1; 
                    if (!b.due_date) return -1;
                    return new Date(a.due_date) - new Date(b.due_date);
                case 'STATUS':
                    return (statusWeight[a.status] || 0) - (statusWeight[b.status] || 0);
                case 'CREATED_DESC':
                default:
                    return new Date(b.created_at) - new Date(a.created_at);
            }
        });

    const CustomSelect = ({ value, onChange, options, icon: Icon, label }) => (
        <div className="relative flex items-center gap-2 bg-[#121A2B] border border-[#273449] rounded-lg px-3 py-2 transition-all focus-within:border-[#00C2A8] focus-within:ring-2 focus-within:ring-[#00C2A8]/15">
            {Icon && <Icon className="h-4 w-4 text-[#94A3B8] shrink-0" />}
            {label && <span className="text-xs font-semibold text-[#94A3B8] uppercase tracking-wider hidden sm:block">{label}</span>}
            <select 
                value={value} 
                onChange={onChange}
                className="bg-transparent text-sm text-[#F8FAFC] outline-none cursor-pointer appearance-none pr-6 w-full"
            >
                {options.map(opt => (
                    <option key={opt.value} value={opt.value} className="bg-[#121A2B] text-[#F8FAFC]">{opt.label}</option>
                ))}
            </select>
            <ChevronDownIcon className="h-4 w-4 text-[#94A3B8] absolute right-3 pointer-events-none" />
        </div>
    );

    return (
        <div className="h-full flex bg-[#0B1120] relative">
            {/* Main Content */}
            <div className="flex-1 flex flex-col p-4 sm:p-6 max-w-7xl mx-auto w-full overflow-y-auto">
                <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-8 gap-4 pb-6 border-b border-[#273449]">
                    <div>
                        <div className="flex items-center gap-3 mb-1">
                            <span className="bg-[#8B5CF6]/15 text-[#8B5CF6] text-xs font-bold px-2.5 py-1 rounded-md uppercase tracking-wider border border-[#8B5CF6]/30">
                                Team Workspace
                            </span>
                            {isOwner && (
                                <span className="flex items-center text-[#00C2A8] text-xs font-bold px-2 py-1 bg-[#00C2A8]/10 rounded-md border border-[#00C2A8]/30">
                                    <ShieldCheckIcon className="h-3 w-3 mr-1" /> Owner
                                </span>
                            )}
                            {!isOwner && isAdmin && (
                                <span className="flex items-center text-[#3B82F6] text-xs font-bold px-2 py-1 bg-[#3B82F6]/10 rounded-md border border-[#3B82F6]/30">
                                    <ShieldCheckIcon className="h-3 w-3 mr-1" /> Admin
                                </span>
                            )}
                        </div>
                        <div className="flex items-center gap-3">
                            <h1 className="text-3xl font-extrabold text-[#F8FAFC]">{workspace.name}</h1>
                            {isAdmin && (
                                <button onClick={openEditModal} className="text-[#94A3B8] hover:text-[#00C2A8] transition-colors p-1">
                                    <PencilSquareIcon className="h-5 w-5" />
                                </button>
                            )}
                        </div>
                        <p className="text-[#94A3B8] mt-1">{workspace.description || 'Collaborate and manage team tasks here.'}</p>
                    </div>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto">
                        {isAdmin ? (
                            <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
                                <form onSubmit={handleInvite} className="flex bg-[#121A2B] border border-[#273449] rounded-lg overflow-hidden focus-within:border-[#00C2A8] focus-within:ring-2 focus-within:ring-[#00C2A8]/15 transition-all w-full sm:w-64">
                                    <input 
                                        type="text" 
                                        placeholder="email@example.com" 
                                        value={inviteEmail} 
                                        onChange={(e) => setInviteEmail(e.target.value)} 
                                        className="bg-transparent border-none outline-none text-[#F8FAFC] placeholder-[#64748B] px-3 py-2 text-sm w-full" 
                                    />
                                    <button 
                                        type="submit" 
                                        disabled={inviteLoading || !inviteEmail} 
                                        className="bg-[#00C2A8] hover:bg-[#00B096] text-white px-4 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center font-medium text-sm"
                                    >
                                        {inviteLoading ? <ArrowPathIcon className="h-4 w-4 animate-spin" /> : 'Invite'}
                                    </button>
                                </form>
                                <div className="flex gap-2">
                                    <button 
                                        onClick={handleCopyUniversalLink} 
                                        className="p-2.5 bg-[#121A2B] border border-[#273449] rounded-lg hover:bg-[#1A2436] hover:text-[#00C2A8] hover:border-[#00C2A8]/30 text-[#94A3B8] transition-all" 
                                        title="Copy Universal Join Link"
                                    >
                                        <LinkIcon className="h-5 w-5" />
                                    </button>
                                    <button 
                                        onClick={() => setIsMembersOpen(true)} 
                                        className="px-3 py-2.5 bg-[#121A2B] border border-[#273449] rounded-lg hover:bg-[#3B82F6]/10 hover:border-[#3B82F6]/30 hover:text-[#3B82F6] text-[#94A3B8] transition-all flex items-center font-medium text-sm"
                                    >
                                        <UsersIcon className="h-5 w-5 mr-1" />
                                        Members
                                    </button>

                                    {/* UPDATED: Requests Button with Notification Badge */}
                                    <button 
                                        onClick={() => navigate(`/workspace/requests?id=${workspaceId}`)} 
                                        className="px-3 py-2.5 bg-[#121A2B] border border-[#273449] rounded-lg hover:bg-[#8B5CF6]/10 hover:border-[#8B5CF6]/30 hover:text-[#8B5CF6] text-[#94A3B8] transition-all flex items-center font-medium text-sm gap-2"
                                    >
                                        Requests
                                        {pendingRequestsCount > 0 && (
                                            <span className="bg-[#8B5CF6] text-white text-[10px] font-bold px-1.5 py-0.5 rounded-md">
                                                {pendingRequestsCount}
                                            </span>
                                        )}
                                    </button>

                                    {isOwner && (
                                        <button 
                                            onClick={() => setIsDeleteModalOpen(true)} 
                                            className="p-2.5 bg-[#121A2B] border border-[#273449] rounded-lg hover:bg-[#F43F5E]/10 hover:border-[#F43F5E]/30 hover:text-[#F43F5E] text-[#94A3B8] transition-all"
                                            title="Delete Workspace"
                                        >
                                            <TrashIcon className="h-5 w-5" />
                                        </button>
                                    )}
                                    {!isOwner && (
                                        <button 
                                            onClick={() => setIsLeaveModalOpen(true)} 
                                            className="p-2.5 bg-[#121A2B] border border-[#273449] rounded-lg hover:bg-[#F43F5E]/10 hover:border-[#F43F5E]/30 hover:text-[#F43F5E] text-[#94A3B8] transition-all"
                                            title="Leave Workspace"
                                        >
                                            <ArrowRightOnRectangleIcon className="h-5 w-5" />
                                        </button>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <div className="flex items-center gap-3">
                                <button 
                                    onClick={() => setIsMembersOpen(true)} 
                                    className="px-3 py-2.5 bg-[#121A2B] border border-[#273449] rounded-lg hover:bg-[#3B82F6]/10 hover:border-[#3B82F6]/30 hover:text-[#3B82F6] text-[#94A3B8] transition-all flex items-center font-medium text-sm"
                                >
                                    <UsersIcon className="h-5 w-5 mr-1" />
                                    Members
                                </button>
                                <button 
                                    onClick={() => setIsLeaveModalOpen(true)} 
                                    className="px-3 py-2.5 bg-[#121A2B] border border-[#273449] rounded-lg hover:bg-[#F43F5E]/10 hover:border-[#F43F5E]/30 hover:text-[#F43F5E] text-[#94A3B8] transition-all flex items-center font-medium text-sm"
                                >
                                    <ArrowRightOnRectangleIcon className="h-5 w-5 mr-1" />
                                    Leave
                                </button>
                            </div>
                        )}

                        <button 
                            onClick={() => setIsTaskModalOpen(true)} 
                            className="bg-gradient-to-r from-[#00C2A8] to-[#00C2A8] hover:to-[#8B5CF6] text-white px-5 py-2.5 rounded-lg font-medium flex items-center shadow-lg shadow-[#00C2A8]/20 transition-all duration-300 active:scale-[0.98] hover:scale-[1.02] whitespace-nowrap w-full sm:w-auto justify-center"
                        >
                            <PlusIcon className="h-5 w-5 mr-2" /> New Task
                        </button>
                    </div>
                </div>

                {/* Analytics */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                    <div className="bg-[#121A2B] border border-[#273449] rounded-xl p-4 flex items-center gap-4 hover:border-[#8B5CF6]/30 transition-all">
                        <div className="w-12 h-12 rounded-lg bg-[#8B5CF6]/15 flex items-center justify-center border border-[#8B5CF6]/30">
                            <ClipboardDocumentListIcon className="h-6 w-6 text-[#8B5CF6]" />
                        </div>
                        <div>
                            <p className="text-[#94A3B8] text-xs font-semibold uppercase tracking-wider mb-1">Total Tasks</p>
                            <p className="text-2xl font-bold text-[#F8FAFC]">{totalTasks}</p>
                        </div>
                    </div>
                    <div className="bg-[#121A2B] border border-[#273449] rounded-xl p-4 flex items-center gap-4 hover:border-[#00C2A8]/30 transition-all">
                        <div className="w-12 h-12 rounded-lg bg-[#00C2A8]/15 flex items-center justify-center border border-[#00C2A8]/30">
                            <CheckCircleIcon className="h-6 w-6 text-[#00C2A8]" />
                        </div>
                        <div>
                            <p className="text-[#94A3B8] text-xs font-semibold uppercase tracking-wider mb-1">Completed</p>
                            <p className="text-2xl font-bold text-[#F8FAFC]">{completedTasks}</p>
                        </div>
                    </div>
                    <div className="bg-[#121A2B] border border-[#273449] rounded-xl p-4 flex items-center gap-4 hover:border-[#FBBF24]/30 transition-all">
                        <div className="w-12 h-12 rounded-lg bg-[#FBBF24]/15 flex items-center justify-center border border-[#FBBF24]/30">
                            <ChartPieIcon className="h-6 w-6 text-[#FBBF24]" />
                        </div>
                        <div className="flex-1">
                            <p className="text-[#94A3B8] text-xs font-semibold uppercase tracking-wider mb-1">Overall Progress</p>
                            <div className="flex items-center gap-3">
                                <div className="flex-1 bg-[#0F1724] h-2.5 rounded-full overflow-hidden border border-[#273449]">
                                    <div 
                                        className="bg-gradient-to-r from-[#00C2A8] to-[#8B5CF6] h-full rounded-full transition-all duration-500" 
                                        style={{ width: `${progressPercent}%` }}
                                    ></div>
                                </div>
                                <span className="text-sm font-bold text-[#F8FAFC]">{progressPercent}%</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Tabs & Filters */}
                <div className="flex flex-col xl:flex-row xl:items-center justify-between border-b border-[#273449] mb-6 gap-4 xl:gap-0 pb-4">
                    <div className="flex gap-2 overflow-x-auto hide-scrollbar">
                        <button 
                            onClick={() => setActiveTab('ALL')} 
                            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap rounded-t-lg ${
                                activeTab === 'ALL' 
                                    ? 'border-[#00C2A8] text-[#00C2A8] bg-[#00C2A8]/5' 
                                    : 'border-transparent text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#121A2B]'
                            }`}
                        >
                            All Tasks
                        </button>
                        <button 
                            onClick={() => setActiveTab('MINE')} 
                            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap rounded-t-lg ${
                                activeTab === 'MINE' 
                                    ? 'border-[#8B5CF6] text-[#8B5CF6] bg-[#8B5CF6]/5' 
                                    : 'border-transparent text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#121A2B]'
                            }`}
                        >
                            My Tasks
                        </button>
                        {isAdmin && (
                            <button 
                                onClick={() => setActiveTab('PENDING')} 
                                className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap rounded-t-lg ${
                                    activeTab === 'PENDING' 
                                        ? 'border-[#FBBF24] text-[#FBBF24] bg-[#FBBF24]/5' 
                                        : 'border-transparent text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#121A2B]'
                                }`}
                            >
                                Pending Approvals
                                {pendingApprovals > 0 && (
                                    <span className="bg-[#FBBF24] text-[#0B1120] text-xs font-bold px-1.5 py-0.5 rounded-md">
                                        {pendingApprovals}
                                    </span>
                                )}
                            </button>
                        )}
                    </div>
                    
                    <div className="flex flex-wrap items-center gap-3">
                        <CustomSelect 
                            value={filterStatus}
                            onChange={(e) => setFilterStatus(e.target.value)}
                            icon={FunnelIcon}
                            options={[
                                { value: 'ALL', label: 'All Statuses' },
                                { value: 'PENDING', label: 'To Do' },
                                { value: 'IN_PROGRESS', label: 'In Progress' },
                                { value: 'COMPLETED', label: 'Completed' }
                            ]}
                        />

                        <CustomSelect 
                            value={filterPriority}
                            onChange={(e) => setFilterPriority(e.target.value)}
                            icon={FunnelIcon}
                            options={[
                                { value: 'ALL', label: 'All Priorities' },
                                { value: 'HIGH', label: 'High Priority' },
                                { value: 'MEDIUM', label: 'Medium Priority' },
                                { value: 'LOW', label: 'Low Priority' }
                            ]}
                        />

                        <div className="h-6 w-px bg-[#273449] hidden lg:block"></div>

                        <CustomSelect 
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value)}
                            label="Sort:"
                            options={[
                                { value: 'CREATED_DESC', label: 'Newest First' },
                                { value: 'PRIORITY_DESC', label: 'Highest Priority' },
                                { value: 'DUE_DATE_ASC', label: 'Due Date' },
                                { value: 'STATUS', label: 'Status' }
                            ]}
                        />
                    </div>
                </div>

                {/* Tasks Grid */}
                <div className="flex-1 flex flex-col">
                    {isFetchingTasks ? (
                        <div className="flex-1 flex items-center justify-center">
                            <ArrowPathIcon className="h-8 w-8 text-[#00C2A8] animate-spin" />
                        </div>
                    ) : displayedTasks.length === 0 ? (
                        <div className="flex-1 flex flex-col items-center justify-center border-2 border-dashed border-[#273449] rounded-2xl bg-[#0F1724]/50 p-12">
                            <div className="w-16 h-16 bg-[#121A2B] rounded-2xl flex items-center justify-center border border-[#273449] mb-4 shadow-lg">
                                <ClipboardDocumentListIcon className="h-8 w-8 text-[#8B5CF6]" />
                            </div>
                            <h3 className="text-xl font-bold text-[#F8FAFC] mb-2">No tasks found</h3>
                            <p className="text-[#94A3B8] text-center max-w-md mb-6">
                                Try adjusting your filters, or create a new task to get started.
                            </p>
                            {activeTab === 'ALL' && filterStatus === 'ALL' && filterPriority === 'ALL' && (
                                <button 
                                    onClick={() => setIsTaskModalOpen(true)} 
                                    className="bg-[#121A2B] hover:bg-[#1E293B] border border-[#273449] text-[#F8FAFC] px-5 py-2.5 rounded-lg font-medium transition-all hover:scale-[1.02] active:scale-[0.98]"
                                >
                                    Create First Task
                                </button>
                            )}
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                            {displayedTasks.map(task => (
                                <div 
                                    key={task.id} 
                                    onClick={() => navigate(`/todo?id=${task.id}`)}
                                    className={`bg-[#121A2B] border rounded-xl p-5 transition-all flex flex-col shadow-sm relative overflow-hidden group cursor-pointer hover:-translate-y-1 hover:shadow-lg ${
                                        task.is_approved 
                                            ? 'border-[#273449] hover:border-[#8B5CF6]/50 hover:shadow-[#8B5CF6]/5' 
                                            : 'border-[#FBBF24]/50 border-dashed'
                                    }`}
                                >
                                    {!task.is_approved && (
                                        <div className="absolute top-0 right-0 bg-[#FBBF24]/15 text-[#FBBF24] text-[10px] font-bold px-3 py-1 rounded-bl-lg uppercase tracking-wider flex items-center border-b border-l border-[#FBBF24]/30">
                                            <ShieldExclamationIcon className="h-3 w-3 mr-1" /> Pending
                                        </div>
                                    )}

                                    <div className="flex justify-between items-start mb-3 pt-2">
                                        <span className={`text-[10px] font-bold px-2 py-1 rounded uppercase tracking-wider border ${getPriorityColor(task.priority)}`}>
                                            {task.priority}
                                        </span>
                                        {task.is_approved && (
                                            <span className={`text-[10px] font-bold px-2 py-1 rounded uppercase tracking-wider border ${getStatusColor(task.status)}`}>
                                                {task.status.replace('_', ' ')}
                                            </span>
                                        )}
                                    </div>
                                    
                                    <h4 className="text-lg font-bold text-[#F8FAFC] mb-2 group-hover:text-[#00C2A8] transition-colors">{task.title}</h4>
                                    {task.description && (
                                        <p className="text-sm text-[#94A3B8] mb-4 line-clamp-3 flex-1">{task.description}</p>
                                    )}
                                    
                                    <div className="mt-auto pt-4 border-t border-[#273449] flex flex-col gap-3">
                                        <div className="flex justify-between items-center">
                                            <div className={`flex items-center text-xs ${task.assign_all ? 'text-[#8B5CF6]' : task.assignee_name ? 'text-[#00C2A8]' : 'text-[#64748B]'}`} title="Assignee">
                                                {task.assign_all ? <UserGroupIcon className="h-4 w-4 mr-1.5" /> : <UserCircleIcon className="h-4 w-4 mr-1.5" />}
                                                <span className="truncate max-w-[100px] font-medium">
                                                    {task.assign_all ? 'All Members' : task.assignee_name || 'Unassigned'}
                                                </span>
                                            </div>
                                            
                                            {task.due_date && (
                                                <div className="flex items-center text-xs text-[#94A3B8]">
                                                    <CalendarIcon className="h-4 w-4 mr-1.5 text-[#8B5CF6]" />
                                                    {new Date(task.due_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                                                </div>
                                            )}
                                        </div>

                                        <div className="flex justify-end gap-2 mt-2">
                                            {(task.owner_id === currentUserId || isAdmin) && (
                                                <button 
                                                    onClick={(e) => { e.stopPropagation(); handleDeleteTask(task.id); }}
                                                    className="text-xs text-[#64748B] hover:text-[#F43F5E] hover:bg-[#F43F5E]/10 px-2 py-1 rounded transition-colors"
                                                >
                                                    Delete
                                                </button>
                                            )}

                                            {!task.is_approved && isAdmin && (
                                                <button 
                                                    onClick={(e) => { e.stopPropagation(); handleApproveTask(task.id); }}
                                                    disabled={approveLoading === task.id}
                                                    className="text-xs text-[#0B1120] bg-[#FBBF24] hover:bg-[#F59E0B] px-3 py-1 rounded font-medium transition-colors disabled:opacity-50 flex items-center gap-1"
                                                >
                                                    {approveLoading === task.id ? (
                                                        <>
                                                            <ArrowPathIcon className="animate-spin h-3 w-3" />
                                                            Approving...
                                                        </>
                                                    ) : (
                                                        'Approve'
                                                    )}
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Members Sidebar (Right) */}
            {isMembersOpen && (
                <>
                    <div 
                        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 transition-opacity"
                        onClick={() => setIsMembersOpen(false)}
                    ></div>
                    
                    <div className="fixed inset-y-0 right-0 z-50 shadow-2xl transform transition-transform duration-300 flex flex-col
                        w-full sm:w-[45%] lg:w-[400px]
                        bg-[#0F1724] border-l border-[#273449]"
                    >
                        <div className="flex items-center justify-between p-5 border-b border-[#273449] shrink-0">
                            <h2 className="text-lg font-bold text-[#F8FAFC] flex items-center gap-2">
                                <UsersIcon className="h-5 w-5 text-[#3B82F6]" />
                                Members ({members.length})
                            </h2>
                            <button 
                                onClick={() => setIsMembersOpen(false)} 
                                className="text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#1E293B] p-1.5 rounded-lg transition-all"
                            >
                                <XMarkIcon className="h-5 w-5" />
                            </button>
                        </div>
                        
                        <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
                            {members.length === 0 ? (
                                <div className="flex flex-col items-center justify-center py-12 text-center">
                                    <UsersIcon className="h-12 w-12 text-[#64748B] mb-3" />
                                    <p className="text-[#94A3B8] text-sm">No members found.</p>
                                </div>
                            ) : (
                                <ul className="space-y-3">
                                    {members.map(member => (
                                        <li key={member.id} className="flex items-center justify-between bg-[#121A2B] border border-[#273449] p-4 rounded-xl hover:border-[#3B82F6]/30 transition-all">
                                            <div className="flex items-center gap-3 min-w-0 flex-1">
                                                <div className="h-10 w-10 rounded-full bg-[#1E293B] flex items-center justify-center text-[#F8FAFC] font-bold text-sm shrink-0">
                                                    {member.name.charAt(0).toUpperCase()}
                                                </div>
                                                <div className="min-w-0 flex-1">
                                                    <div className="flex items-center gap-2 flex-wrap">
                                                        <p className="text-[#F8FAFC] font-medium text-sm truncate">
                                                            {member.name}
                                                        </p>
                                                        {member.id === currentUserId && (
                                                            <span className="text-[10px] bg-[#3B82F6]/15 text-[#3B82F6] px-1.5 py-0.5 rounded-full border border-[#3B82F6]/30 shrink-0">
                                                                You
                                                            </span>
                                                        )}
                                                        {member.id === workspace.owner_id && (
                                                            <span className="text-[10px] bg-[#00C2A8]/15 text-[#00C2A8] px-1.5 py-0.5 rounded-full border border-[#00C2A8]/30 shrink-0">
                                                                Owner
                                                            </span>
                                                        )}
                                                        {member.role === 'ADMIN' && member.id !== workspace.owner_id && (
                                                            <span className="text-[10px] bg-[#8B5CF6]/15 text-[#8B5CF6] px-1.5 py-0.5 rounded-full border border-[#8B5CF6]/30 shrink-0">
                                                                Admin
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p className="text-xs text-[#94A3B8] truncate mt-0.5">{member.email}</p>
                                                </div>
                                            </div>
                                            
                                            <div className="flex items-center gap-2 ml-3 shrink-0">
                                                {isAdmin && member.id !== workspace.owner_id && member.id !== currentUserId ? (
                                                    <div className="relative">
                                                        <select
                                                            value={member.role}
                                                            onChange={(e) => handleUpdateRole(member.id, e.target.value)}
                                                            className="bg-[#0F1724] border border-[#273449] text-xs text-[#94A3B8] rounded-lg px-2.5 py-1.5 outline-none cursor-pointer appearance-none pr-6 focus:border-[#00C2A8] focus:ring-1 focus:ring-[#00C2A8]/20 transition-all"
                                                        >
                                                            <option value="MEMBER">Member</option>
                                                            <option value="ADMIN">Admin</option>
                                                        </select>
                                                        <ChevronDownIcon className="h-3 w-3 text-[#94A3B8] absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                                                    </div>
                                                ) : (
                                                    <span className="text-xs font-semibold text-[#94A3B8] uppercase bg-[#0F1724] px-2.5 py-1.5 rounded-lg border border-[#273449]">
                                                        {member.role}
                                                    </span>
                                                )}

                                                {isAdmin && member.id !== currentUserId && member.id !== workspace.owner_id && (
                                                    <button 
                                                        onClick={() => handleRemoveMember(member.id)}
                                                        className="p-1.5 text-[#64748B] hover:text-[#F43F5E] hover:bg-[#F43F5E]/10 rounded-lg transition-all"
                                                        title="Remove Member"
                                                    >
                                                        <TrashIcon className="h-4 w-4" />
                                                    </button>
                                                )}
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    </div>
                </>
            )}

            {/* Create Task Modal */}
            {isTaskModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                    <div className="bg-[#182338] border border-[#273449] rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
                        <div className="flex justify-between items-center p-6 border-b border-[#273449]">
                            <h2 className="text-xl font-bold text-[#F8FAFC]">Create Team Task</h2>
                            <button 
                                onClick={() => setIsTaskModalOpen(false)} 
                                className="text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#121A2B] p-1.5 rounded-lg transition-all"
                            >
                                <XMarkIcon className="h-5 w-5" />
                            </button>
                        </div>
                        <form onSubmit={handleCreateTask} className="p-6 flex flex-col gap-5">
                            <div>
                                <label className="block text-sm font-medium text-[#94A3B8] mb-1.5">Task Title *</label>
                                <input 
                                    type="text" 
                                    required 
                                    value={newTask.title} 
                                    onChange={(e) => setNewTask({...newTask, title: e.target.value})} 
                                    className="w-full bg-[#121A2B] border border-[#273449] rounded-lg px-4 py-2.5 text-[#F8FAFC] focus:outline-none focus:border-[#00C2A8] focus:ring-2 focus:ring-[#00C2A8]/15 transition-all placeholder-[#64748B]" 
                                    placeholder="Enter task title"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-[#94A3B8] mb-1.5">Description (Optional)</label>
                                <textarea 
                                    rows="3" 
                                    value={newTask.description} 
                                    onChange={(e) => setNewTask({...newTask, description: e.target.value})} 
                                    className="w-full bg-[#121A2B] border border-[#273449] rounded-lg px-4 py-2.5 text-[#F8FAFC] focus:outline-none focus:border-[#00C2A8] focus:ring-2 focus:ring-[#00C2A8]/15 transition-all resize-none placeholder-[#64748B]" 
                                    placeholder="Add description..."
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-[#94A3B8] mb-1.5">Priority</label>
                                    <div className="relative">
                                        <select 
                                            value={newTask.priority} 
                                            onChange={(e) => setNewTask({...newTask, priority: e.target.value})} 
                                            className="w-full bg-[#121A2B] border border-[#273449] rounded-lg px-4 py-2.5 text-[#F8FAFC] focus:outline-none focus:border-[#00C2A8] focus:ring-2 focus:ring-[#00C2A8]/15 transition-all appearance-none cursor-pointer"
                                        >
                                            <option value="LOW" className="bg-[#121A2B] text-[#F8FAFC]">Low</option>
                                            <option value="MEDIUM" className="bg-[#121A2B] text-[#F8FAFC]">Medium</option>
                                            <option value="HIGH" className="bg-[#121A2B] text-[#F8FAFC]">High</option>
                                        </select>
                                        <ChevronDownIcon className="h-4 w-4 text-[#94A3B8] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-[#94A3B8] mb-1.5">Due Date</label>
                                    <input 
                                        type="date" 
                                        value={newTask.due_date} 
                                        onChange={(e) => setNewTask({...newTask, due_date: e.target.value})} 
                                        className="w-full bg-[#121A2B] border border-[#273449] rounded-lg px-4 py-2.5 text-[#F8FAFC] focus:outline-none focus:border-[#00C2A8] focus:ring-2 focus:ring-[#00C2A8]/15 transition-all" 
                                        style={{ colorScheme: 'dark' }} 
                                    />
                                </div>
                                <div className="col-span-2">
                                    <label className="block text-sm font-medium text-[#94A3B8] mb-1.5">Assign To</label>
                                    <div className="relative">
                                        <select 
                                            value={newTask.assignedTo} 
                                            onChange={(e) => setNewTask({...newTask, assignedTo: e.target.value})} 
                                            className="w-full bg-[#121A2B] border border-[#273449] rounded-lg px-4 py-2.5 text-[#F8FAFC] focus:outline-none focus:border-[#00C2A8] focus:ring-2 focus:ring-[#00C2A8]/15 transition-all appearance-none cursor-pointer"
                                        >
                                            <option value="ALL" className="bg-[#121A2B] text-[#F8FAFC]">All Members</option>
                                            <option value="" className="bg-[#121A2B] text-[#F8FAFC]">Unassigned</option>
                                            {members.map(member => (
                                                <option key={member.id} value={member.id} className="bg-[#121A2B] text-[#F8FAFC]">
                                                    {member.name} {member.role === 'ADMIN' ? '(Admin)' : ''}
                                                </option>
                                            ))}
                                        </select>
                                        <ChevronDownIcon className="h-4 w-4 text-[#94A3B8] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                                    </div>
                                </div>
                            </div>
                            <div className="mt-2 flex justify-end gap-3">
                                <button 
                                    type="button" 
                                    onClick={() => setIsTaskModalOpen(false)} 
                                    className="px-5 py-2.5 text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#121A2B] rounded-lg font-medium transition-all"
                                >
                                    Cancel
                                </button>
                                <button 
                                    type="submit" 
                                    disabled={isCreatingTask || !newTask.title} 
                                    className="bg-gradient-to-r from-[#00C2A8] to-[#00C2A8] hover:to-[#8B5CF6] text-white px-5 py-2.5 rounded-lg font-medium shadow-lg shadow-[#00C2A8]/20 transition-all duration-300 active:scale-[0.98] hover:scale-[1.02] disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:scale-100 flex items-center justify-center min-w-[120px]"
                                >
                                    {isCreatingTask ? <ArrowPathIcon className="h-5 w-5 animate-spin" /> : 'Create Task'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Edit Workspace Modal */}
            {isEditModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                    <div className="bg-[#182338] border border-[#273449] rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
                        <div className="flex justify-between items-center p-6 border-b border-[#273449]">
                            <h2 className="text-xl font-bold text-[#F8FAFC]">Edit Workspace</h2>
                            <button 
                                onClick={() => setIsEditModalOpen(false)} 
                                className="text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#121A2B] p-1.5 rounded-lg transition-all"
                            >
                                <XMarkIcon className="h-5 w-5" />
                            </button>
                        </div>
                        <form onSubmit={handleUpdateWorkspace} className="p-6 flex flex-col gap-5">
                            <div>
                                <label className="block text-sm font-medium text-[#94A3B8] mb-1.5">Workspace Name *</label>
                                <input 
                                    type="text" 
                                    required 
                                    value={editData.name} 
                                    onChange={(e) => setEditData({...editData, name: e.target.value})} 
                                    className="w-full bg-[#121A2B] border border-[#273449] rounded-lg px-4 py-2.5 text-[#F8FAFC] focus:outline-none focus:border-[#00C2A8] focus:ring-2 focus:ring-[#00C2A8]/15 transition-all placeholder-[#64748B]" 
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-[#94A3B8] mb-1.5">Description</label>
                                <textarea 
                                    rows="3" 
                                    value={editData.description} 
                                    onChange={(e) => setEditData({...editData, description: e.target.value})} 
                                    className="w-full bg-[#121A2B] border border-[#273449] rounded-lg px-4 py-2.5 text-[#F8FAFC] focus:outline-none focus:border-[#00C2A8] focus:ring-2 focus:ring-[#00C2A8]/15 transition-all resize-none placeholder-[#64748B]" 
                                />
                            </div>
                            <div className="mt-2 flex justify-end gap-3">
                                <button 
                                    type="button" 
                                    onClick={() => setIsEditModalOpen(false)} 
                                    className="px-5 py-2.5 text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#121A2B] rounded-lg font-medium transition-all"
                                >
                                    Cancel
                                </button>
                                <button 
                                    type="submit" 
                                    disabled={!editData.name.trim()} 
                                    className="bg-gradient-to-r from-[#00C2A8] to-[#00C2A8] hover:to-[#8B5CF6] text-white px-5 py-2.5 rounded-lg font-medium shadow-lg shadow-[#00C2A8]/20 transition-all duration-300 active:scale-[0.98] hover:scale-[1.02] disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:scale-100 flex items-center justify-center min-w-[120px]"
                                >
                                    Save Changes
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Delete Workspace Modal */}
            {isDeleteModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                    <div className="bg-[#182338] border border-[#F43F5E]/30 rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden text-center">
                        <div className="p-6">
                            <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-[#F43F5E]/10 mb-4 border border-[#F43F5E]/20">
                                <TrashIcon className="h-6 w-6 text-[#F43F5E]" />
                            </div>
                            <h3 className="text-lg font-bold text-[#F8FAFC] mb-2">Delete Workspace</h3>
                            <p className="text-sm text-[#94A3B8]">
                                Are you sure you want to delete this workspace? All tasks, members, and data will be permanently removed. This action cannot be undone.
                            </p>
                        </div>
                        <div className="flex border-t border-[#273449]">
                            <button 
                                onClick={() => setIsDeleteModalOpen(false)}
                                className="flex-1 px-4 py-3 text-sm font-medium text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#1E293B] transition-colors"
                            >
                                Cancel
                            </button>
                            <div className="w-px bg-[#273449]"></div>
                            <button 
                                onClick={handleDeleteWorkspace}
                                className="flex-1 px-4 py-3 text-sm font-bold text-[#F43F5E] hover:bg-[#F43F5E]/10 transition-colors"
                            >
                                Yes, Delete
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Leave Workspace Confirmation Modal */}
            {isLeaveModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                    <div className="bg-[#182338] border border-[#FBBF24]/30 rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden text-center">
                        <div className="p-6">
                            <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-[#FBBF24]/10 mb-4 border border-[#FBBF24]/20">
                                <ArrowRightOnRectangleIcon className="h-6 w-6 text-[#FBBF24]" />
                            </div>
                            <h3 className="text-lg font-bold text-[#F8FAFC] mb-2">Leave Workspace</h3>
                            <p className="text-sm text-[#94A3B8]">
                                Are you sure you want to leave this workspace? You'll lose access to all team tasks and discussions. You can be re-invited later if needed.
                            </p>
                        </div>
                        <div className="flex border-t border-[#273449]">
                            <button 
                                onClick={() => setIsLeaveModalOpen(false)}
                                className="flex-1 px-4 py-3 text-sm font-medium text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#1E293B] transition-colors"
                            >
                                Cancel
                            </button>
                            <div className="w-px bg-[#273449]"></div>
                            <button 
                                onClick={handleLeaveWorkspace}
                                className="flex-1 px-4 py-3 text-sm font-bold text-[#FBBF24] hover:bg-[#FBBF24]/10 transition-colors"
                            >
                                Yes, Leave
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Delete Task Confirmation Modal */}
            {isDeleteTaskModalOpen && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                    <div className="bg-[#182338] border border-[#F43F5E]/30 rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden text-center">
                        <div className="p-6">
                            <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-[#F43F5E]/10 mb-4 border border-[#F43F5E]/20">
                                <TrashIcon className="h-6 w-6 text-[#F43F5E]" />
                            </div>
                            <h3 className="text-lg font-bold text-[#F8FAFC] mb-2">Delete Task</h3>
                            <p className="text-sm text-[#94A3B8]">
                                Are you sure you want to delete this task? This action cannot be undone.
                            </p>
                        </div>
                        <div className="flex border-t border-[#273449]">
                            <button 
                                onClick={() => {
                                    setIsDeleteTaskModalOpen(false);
                                    setTaskToDelete(null);
                                }}
                                disabled={deleteTaskLoading}
                                className="flex-1 px-4 py-3 text-sm font-medium text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#1E293B] transition-colors disabled:opacity-50"
                            >
                                Cancel
                            </button>
                            <div className="w-px bg-[#273449]"></div>
                            <button 
                                onClick={confirmDeleteTask}
                                disabled={deleteTaskLoading}
                                className="flex-1 px-4 py-3 text-sm font-bold text-[#F43F5E] hover:bg-[#F43F5E]/10 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                            >
                                {deleteTaskLoading ? (
                                    <>
                                        <ArrowPathIcon className="animate-spin h-4 w-4" />
                                        Deleting...
                                    </>
                                ) : (
                                    'Yes, Delete'
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Workspace;