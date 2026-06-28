import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { 
    ArrowPathIcon, BriefcaseIcon, ArrowRightIcon, 
    ClipboardDocumentListIcon, CheckCircleIcon, 
    ClockIcon, PlusIcon, CalendarIcon
} from '@heroicons/react/24/outline';

const Dashboard = () => {
    const [workspaces, setWorkspaces] = useState([]);
    const [recentTasks, setRecentTasks] = useState([]);
    const [analytics, setAnalytics] = useState({ activeTasks: 0, completedTasks: 0 });
    const [loading, setLoading] = useState(true);
    
    const navigate = useNavigate();
    const API_URL = import.meta.env.VITE_API_URL;

    const fetchData = useCallback(async () => {
        try {
            const token = localStorage.getItem('token');
            
            const [wsRes, todosRes] = await Promise.all([
                axios.get(`${API_URL}/workspaces`, { headers: { Authorization: `Bearer ${token}` } }),
                axios.get(`${API_URL}/todos`, { headers: { Authorization: `Bearer ${token}` } })
            ]);
            
            setWorkspaces(wsRes.data);
            
            const tasks = todosRes.data;
            const active = tasks.filter(t => t.status !== 'COMPLETED').length;
            const completed = tasks.filter(t => t.status === 'COMPLETED').length;
            
            setAnalytics({ activeTasks: active, completedTasks: completed });
            
            const sortedTasks = [...tasks].sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
            setRecentTasks(sortedTasks);

        } catch (error) {
            toast.error('Failed to load dashboard data');
        } finally {
            setLoading(false);
        }
    }, [API_URL]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const getStatusStyles = (status) => {
        switch(status) {
            case 'COMPLETED': return 'bg-[#22C55E]/15 text-[#22C55E] border-[#22C55E]/30';
            case 'IN_PROGRESS': return 'bg-[#8B5CF6]/15 text-[#8B5CF6] border-[#8B5CF6]/30';
            case 'PENDING': return 'bg-[#00C2A8]/15 text-[#00C2A8] border-[#00C2A8]/30';
            default: return 'bg-[#273449] text-[#94A3B8] border-[#273449]';
        }
    };

    if (loading) {
        return (
            <div className="h-full flex flex-col items-center justify-center bg-[#0B1120]">
                <ArrowPathIcon className="h-10 w-10 text-[#00C2A8] animate-spin mb-4" />
                <p className="text-[#94A3B8] text-lg">Loading your dashboard...</p>
            </div>
        );
    }

    // Limit to 4 for display
    const displayedWorkspaces = workspaces.slice(0, 4);
    const displayedTasks = recentTasks.slice(0, 4);

    return (
        <div className="h-full flex flex-col bg-[#0B1120] p-4 sm:p-6 max-w-7xl mx-auto w-full overflow-y-auto">
            
            {/* Header */}
            <div className="mb-8">
                <h1 className="text-3xl font-extrabold text-[#F8FAFC]">Global Overview</h1>
                <p className="text-[#94A3B8] mt-1">Here is a summary of your personal tasks and active workspaces.</p>
            </div>

            {/* Analytics Banner */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                <div className="bg-[#121A2B] border border-[#273449] rounded-xl p-5 flex items-center gap-4 hover:border-[#8B5CF6]/30 transition-all">
                    <div className="w-12 h-12 rounded-lg bg-[#8B5CF6]/15 flex items-center justify-center border border-[#8B5CF6]/30 shrink-0">
                        <BriefcaseIcon className="h-6 w-6 text-[#8B5CF6]" />
                    </div>
                    <div>
                        <p className="text-[#94A3B8] text-xs font-semibold uppercase tracking-wider mb-1">Total Workspaces</p>
                        <p className="text-2xl font-bold text-[#F8FAFC]">{workspaces.length}</p>
                    </div>
                </div>
                
                <div className="bg-[#121A2B] border border-[#273449] rounded-xl p-5 flex items-center gap-4 hover:border-[#00C2A8]/30 transition-all">
                    <div className="w-12 h-12 rounded-lg bg-[#00C2A8]/15 flex items-center justify-center border border-[#00C2A8]/30 shrink-0">
                        <ClipboardDocumentListIcon className="h-6 w-6 text-[#00C2A8]" />
                    </div>
                    <div>
                        <p className="text-[#94A3B8] text-xs font-semibold uppercase tracking-wider mb-1">Active Personal Tasks</p>
                        <p className="text-2xl font-bold text-[#F8FAFC]">{analytics.activeTasks}</p>
                    </div>
                </div>
                
                <div className="bg-[#121A2B] border border-[#273449] rounded-xl p-5 flex items-center gap-4 hover:border-[#22C55E]/30 transition-all">
                    <div className="w-12 h-12 rounded-lg bg-[#22C55E]/15 flex items-center justify-center border border-[#22C55E]/30 shrink-0">
                        <CheckCircleIcon className="h-6 w-6 text-[#22C55E]" />
                    </div>
                    <div>
                        <p className="text-[#94A3B8] text-xs font-semibold uppercase tracking-wider mb-1">Completed Personal Tasks</p>
                        <p className="text-2xl font-bold text-[#F8FAFC]">{analytics.completedTasks}</p>
                    </div>
                </div>
            </div>

            {/* Split Content Area */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 pb-8">
                
                {/* Left Column: Workspaces */}
                <div className="flex flex-col">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-lg font-bold text-[#F8FAFC] flex items-center">
                            <BriefcaseIcon className="h-5 w-5 mr-2 text-[#8B5CF6]" /> My Workspaces
                        </h2>
                        {workspaces.length > 4 && (
                            <button 
                                onClick={() => navigate('/workspaces')} 
                                className="text-xs font-semibold text-[#8B5CF6] hover:text-[#A78BFA] transition-colors"
                            >
                                View All ({workspaces.length})
                            </button>
                        )}
                    </div>
                    
                    {workspaces.length === 0 ? (
                        <div className="flex-1 bg-[#121A2B] border border-[#273449] border-dashed rounded-xl p-8 flex flex-col items-center justify-center text-center min-h-[250px]">
                            <BriefcaseIcon className="h-12 w-12 text-[#64748B] mb-3" />
                            <h3 className="text-[#F8FAFC] font-bold text-lg mb-2">No Workspaces Yet</h3>
                            <p className="text-[#94A3B8] text-sm max-w-xs mb-6">
                                You haven't joined or created any team workspaces. Start collaborating by creating one!
                            </p>
                            <p className="text-xs font-medium text-[#00C2A8] bg-[#00C2A8]/10 px-3 py-1.5 rounded-lg border border-[#00C2A8]/20">
                                Tip: Click the + button next to "Workspaces" in your sidebar.
                            </p>
                        </div>
                    ) : (
                        <div className="flex flex-col gap-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                {displayedWorkspaces.map(ws => (
                                    <div 
                                        key={ws.id} 
                                        onClick={() => navigate(`/workspace?id=${ws.id}`)}
                                        className="bg-[#121A2B] border border-[#273449] hover:border-[#8B5CF6]/50 rounded-xl p-5 cursor-pointer transition-all group flex flex-col justify-between hover:-translate-y-1 hover:shadow-lg hover:shadow-[#8B5CF6]/5"
                                    >
                                        <div>
                                            <div className="flex justify-between items-start mb-2 gap-2">
                                                <h3 className="font-bold text-[#F8FAFC] truncate group-hover:text-[#8B5CF6] transition-colors">{ws.name}</h3>
                                                <span className={`text-[9px] font-bold px-2 py-0.5 rounded uppercase tracking-wider shrink-0 border ${
                                                    ws.current_user_role === 'ADMIN' 
                                                        ? 'bg-[#00C2A8]/15 text-[#00C2A8] border-[#00C2A8]/30' 
                                                        : 'bg-[#94A3B8]/15 text-[#94A3B8] border-[#94A3B8]/30'
                                                }`}>
                                                    {ws.current_user_role}
                                                </span>
                                            </div>
                                            <p className="text-xs text-[#64748B] line-clamp-2 leading-relaxed">
                                                {ws.description || 'No description provided.'}
                                            </p>
                                        </div>
                                        <div className="mt-4 flex justify-end">
                                            <ArrowRightIcon className="h-4 w-4 text-[#8B5CF6] opacity-0 group-hover:opacity-100 transition-all duration-300 -translate-x-2 group-hover:translate-x-0" />
                                        </div>
                                    </div>
                                ))}
                            </div>
                            
                            {/* View All Workspaces Button */}
                            {workspaces.length > 4 && (
                                <button 
                                    onClick={() => navigate('/workspaces')}
                                    className="w-full py-2.5 bg-[#121A2B] hover:bg-[#1A2436] border border-[#273449] hover:border-[#8B5CF6]/30 rounded-xl text-sm font-medium text-[#94A3B8] hover:text-[#F8FAFC] transition-all flex items-center justify-center gap-2 group"
                                >
                                    View All Workspaces ({workspaces.length})
                                    <ArrowRightIcon className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                                </button>
                            )}
                        </div>
                    )}
                </div>

                {/* Right Column: Recent Personal Tasks */}
                <div className="flex flex-col">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-lg font-bold text-[#F8FAFC] flex items-center">
                            <ClockIcon className="h-5 w-5 mr-2 text-[#00C2A8]" /> Recent Personal Tasks
                        </h2>
                        {recentTasks.length > 4 && (
                            <button 
                                onClick={() => navigate('/my-tasks')} 
                                className="text-xs font-semibold text-[#00C2A8] hover:text-[#00A891] transition-colors"
                            >
                                View All ({recentTasks.length})
                            </button>
                        )}
                    </div>

                    {recentTasks.length === 0 ? (
                        <div className="flex-1 bg-[#121A2B] border border-[#273449] border-dashed rounded-xl p-8 flex flex-col items-center justify-center text-center min-h-[250px]">
                            <ClipboardDocumentListIcon className="h-12 w-12 text-[#64748B] mb-3" />
                            <h3 className="text-[#F8FAFC] font-bold text-lg mb-2">No Tasks Found</h3>
                            <p className="text-[#94A3B8] text-sm max-w-xs mb-6">
                                Your personal to-do list is completely empty. Add a task to start organizing your day.
                            </p>
                            <button 
                                onClick={() => navigate('/my-tasks')}
                                className="bg-gradient-to-r from-[#00C2A8] to-[#00C2A8] hover:to-[#8B5CF6] text-white px-5 py-2.5 rounded-lg font-medium text-sm transition-all duration-300 flex items-center shadow-lg shadow-[#00C2A8]/20 active:scale-[0.98] hover:scale-[1.02]"
                            >
                                <PlusIcon className="h-4 w-4 mr-2" /> Start First Task
                            </button>
                        </div>
                    ) : (
                        <div className="flex flex-col gap-4">
                            <div className="bg-[#121A2B] border border-[#273449] rounded-xl overflow-hidden">
                                {displayedTasks.map((task, index) => (
                                    <div 
                                        key={task.id}
                                        onClick={() => navigate(`/todo?id=${task.id}`)}
                                        className={`p-4 hover:bg-[#182338] transition-all cursor-pointer flex items-center justify-between gap-4 group ${
                                            index !== displayedTasks.length - 1 ? 'border-b border-[#273449]' : ''
                                        }`}
                                    >
                                        <div className="flex-1 min-w-0">
                                            <h4 className="text-sm font-semibold text-[#F8FAFC] truncate group-hover:text-[#00C2A8] transition-colors">
                                                {task?.title || 'Untitled Task'}
                                            </h4>
                                            
                                            {task?.due_date && (
                                                <p className="text-xs text-[#64748B] mt-1 flex items-center">
                                                    <CalendarIcon className="h-3 w-3 mr-1" />
                                                    Due: {new Date(task.due_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                                                </p>
                                            )}
                                        </div>
                                        
                                        <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full border uppercase tracking-wider shrink-0 ${getStatusStyles(task?.status || 'PENDING')}`}>
                                            {(task?.status || 'PENDING').replace('_', ' ')}
                                        </span>
                                    </div>
                                ))}
                            </div>
                            
                            {/* View All Tasks Button */}
                            {recentTasks.length > 4 && (
                                <button 
                                    onClick={() => navigate('/my-tasks')}
                                    className="w-full py-2.5 bg-[#121A2B] hover:bg-[#1A2436] border border-[#273449] hover:border-[#00C2A8]/30 rounded-xl text-sm font-medium text-[#94A3B8] hover:text-[#F8FAFC] transition-all flex items-center justify-center gap-2 group"
                                >
                                    View All Tasks ({recentTasks.length})
                                    <ArrowRightIcon className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                                </button>
                            )}
                            
                            {/* Bottom footer for tasks */}
                            {recentTasks.length <= 4 && recentTasks.length > 0 && (
                                <div className="bg-[#0F1724] border border-[#273449] rounded-xl p-3 text-center">
                                    <button 
                                        onClick={() => navigate('/my-tasks')}
                                        className="text-xs font-semibold text-[#94A3B8] hover:text-[#F8FAFC] transition-colors"
                                    >
                                        Manage all tasks in My Tasks →
                                    </button>
                                </div>
                            )}
                        </div>
                    )}
                </div>

            </div>
        </div>
    );
};

export default Dashboard;