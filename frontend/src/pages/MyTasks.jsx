import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { 
    PlusIcon, CalendarIcon, FlagIcon, ArrowPathIcon, 
    EllipsisVerticalIcon, XMarkIcon, FunnelIcon
} from '@heroicons/react/24/outline';

const MyTasks = () => {
    const [todos, setTodos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [createLoading, setCreateLoading] = useState(false);
    const [newTask, setNewTask] = useState({ title: '', description: '', priority: 'MEDIUM', due_date: '' });
    const [activeMenuId, setActiveMenuId] = useState(null);
    
    // Sort & Filter State
    const [sortBy, setSortBy] = useState('CREATED_DESC');
    const [filterPriority, setFilterPriority] = useState('ALL');
    const [filterStatus, setFilterStatus] = useState('ALL');
    
    const navigate = useNavigate();
    const API_URL = import.meta.env.VITE_API_URL;
    const token = localStorage.getItem('token');

    const fetchTodos = useCallback(async () => {
        try {
            const res = await axios.get(`${API_URL}/todos`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setTodos(res.data);
        } catch (error) {
            toast.error('Failed to load tasks');
        } finally {
            setLoading(false);
        }
    }, [API_URL, token]);

    useEffect(() => {
        fetchTodos();
    }, [fetchTodos]);

    const handleCreateTask = async (e) => {
        e.preventDefault();
        if (!newTask.title.trim()) {
            toast.error('Task title is required');
            return;
        }
        
        setCreateLoading(true);
        try {
            await axios.post(`${API_URL}/todos`, newTask, {
                headers: { Authorization: `Bearer ${token}` }
            });
            toast.success('Task created!');
            setShowModal(false);
            setNewTask({ title: '', description: '', priority: 'MEDIUM', due_date: '' });
            fetchTodos();
        } catch (error) {
            toast.error('Failed to create task');
        } finally {
            setCreateLoading(false);
        }
    };

    const handleUpdateStatus = async (id, newStatus, e) => {
        e.stopPropagation();
        setActiveMenuId(null);
        setTodos(prev => prev.map(t => t.id === id ? { ...t, status: newStatus } : t));
        
        try {
            await axios.put(`${API_URL}/todos/${id}`, { status: newStatus }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            toast.success('Status updated');
        } catch (error) {
            toast.error('Failed to update status');
            fetchTodos(); 
        }
    };

    const handleDeleteTask = async (id, e) => {
        e.stopPropagation();
        setActiveMenuId(null);
        
        if (!window.confirm('Are you sure you want to delete this task?')) return;
        
        setTodos(prev => prev.filter(t => t.id !== id));
        
        try {
            await axios.delete(`${API_URL}/todos/${id}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            toast.success('Task deleted');
        } catch (error) {
            toast.error('Failed to delete task');
            fetchTodos(); 
        }
    };

    const getPriorityStyles = (priority) => {
        switch(priority) {
            case 'HIGH': return { bg: 'bg-[#F43F5E]/15', text: 'text-[#F43F5E]', icon: 'text-[#F43F5E]', border: 'border-[#F43F5E]/30' };
            case 'MEDIUM': return { bg: 'bg-[#FBBF24]/15', text: 'text-[#FBBF24]', icon: 'text-[#FBBF24]', border: 'border-[#FBBF24]/30' };
            case 'LOW': return { bg: 'bg-[#00C2A8]/15', text: 'text-[#00C2A8]', icon: 'text-[#00C2A8]', border: 'border-[#00C2A8]/30' };
            default: return { bg: 'bg-[#94A3B8]/15', text: 'text-[#94A3B8]', icon: 'text-[#94A3B8]', border: 'border-[#94A3B8]/30' };
        }
    };

    const getStatusStyles = (status) => {
        switch(status) {
            case 'COMPLETED': return { bg: 'bg-[#22C55E]/15', text: 'text-[#22C55E]', border: 'border-[#22C55E]/30' };
            case 'IN_PROGRESS': return { bg: 'bg-[#8B5CF6]/15', text: 'text-[#8B5CF6]', border: 'border-[#8B5CF6]/30' };
            case 'PENDING': return { bg: 'bg-[#00C2A8]/15', text: 'text-[#00C2A8]', border: 'border-[#00C2A8]/30' };
            default: return { bg: 'bg-[#94A3B8]/15', text: 'text-[#94A3B8]', border: 'border-[#94A3B8]/30' };
        }
    };

    // Sorting & Filtering Logic
    const priorityWeight = { 'HIGH': 3, 'MEDIUM': 2, 'LOW': 1 };
    
    const filteredAndSortedTodos = todos
        .filter(task => {
            if (filterPriority !== 'ALL' && task.priority !== filterPriority) return false;
            if (filterStatus !== 'ALL' && task.status !== filterStatus) return false;
            return true;
        })
        .sort((a, b) => {
            switch (sortBy) {
                case 'PRIORITY_DESC':
                    return (priorityWeight[b.priority] || 0) - (priorityWeight[a.priority] || 0);
                case 'PRIORITY_ASC':
                    return (priorityWeight[a.priority] || 0) - (priorityWeight[b.priority] || 0);
                case 'DUE_DATE_ASC':
                    if (!a.due_date) return 1;
                    if (!b.due_date) return -1;
                    return new Date(a.due_date) - new Date(b.due_date);
                case 'DUE_DATE_DESC':
                    if (!a.due_date) return 1;
                    if (!b.due_date) return -1;
                    return new Date(b.due_date) - new Date(a.due_date);
                case 'TITLE_ASC':
                    return (a.title || '').localeCompare(b.title || '');
                case 'CREATED_ASC':
                    return new Date(a.created_at || 0) - new Date(b.created_at || 0);
                case 'CREATED_DESC':
                default:
                    return new Date(b.created_at || 0) - new Date(a.created_at || 0);
            }
        });

    // Kanban Column Configuration
    const kanbanColumns = [
        { id: 'PENDING', title: 'To Do', border: 'border-l-[#00C2A8]', badge: 'bg-[#00C2A8]/15 text-[#00C2A8] border-[#00C2A8]/30' },
        { id: 'IN_PROGRESS', title: 'In Progress', border: 'border-l-[#8B5CF6]', badge: 'bg-[#8B5CF6]/15 text-[#8B5CF6] border-[#8B5CF6]/30' },
        { id: 'COMPLETED', title: 'Completed', border: 'border-l-[#22C55E]', badge: 'bg-[#22C55E]/15 text-[#22C55E] border-[#22C55E]/30' }
    ];

    if (loading) {
        return (
            <div className="h-full flex flex-col items-center justify-center bg-[#0B1120]">
                <ArrowPathIcon className="h-10 w-10 text-[#00C2A8] animate-spin mb-4" />
                <p className="text-[#94A3B8] text-lg">Loading your tasks...</p>
            </div>
        );
    }

    return (
        <div className="h-full flex flex-col bg-[#0B1120] p-4 sm:p-6 max-w-7xl mx-auto w-full">
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4 border-b border-[#273449] pb-6">
                <div>
                    <h1 className="text-3xl font-extrabold text-[#F8FAFC]">My Tasks</h1>
                    <p className="text-[#94A3B8] mt-1">Manage your personal to-do list.</p>
                </div>
                <button 
                    onClick={() => setShowModal(true)}
                    className="bg-gradient-to-r from-[#00C2A8] to-[#00C2A8] hover:to-[#8B5CF6] text-white px-5 py-2.5 rounded-lg font-medium flex items-center shadow-lg shadow-[#00C2A8]/20 transition-all duration-300 active:scale-[0.98] hover:scale-[1.02]"
                >
                    <PlusIcon className="h-5 w-5 mr-2" /> New Task
                </button>
            </div>

            {/* Sort & Filter Controls */}
            <div className="flex flex-wrap items-center gap-3 mb-6">
                <div className="flex items-center gap-2 bg-[#121A2B] border border-[#273449] rounded-lg px-3 py-2 transition-all focus-within:border-[#00C2A8] focus-within:ring-2 focus-within:ring-[#00C2A8]/15">
                    <FunnelIcon className="h-4 w-4 text-[#94A3B8] shrink-0" />
                    <select 
                        value={filterStatus} 
                        onChange={(e) => setFilterStatus(e.target.value)}
                        className="bg-transparent text-sm text-[#F8FAFC] outline-none cursor-pointer appearance-none pr-6"
                    >
                        <option value="ALL" className="bg-[#121A2B] text-[#F8FAFC]">All Statuses</option>
                        <option value="PENDING" className="bg-[#121A2B] text-[#F8FAFC]">To Do</option>
                        <option value="IN_PROGRESS" className="bg-[#121A2B] text-[#F8FAFC]">In Progress</option>
                        <option value="COMPLETED" className="bg-[#121A2B] text-[#F8FAFC]">Completed</option>
                    </select>
                    <svg className="h-4 w-4 text-[#94A3B8] shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                </div>

                <div className="flex items-center gap-2 bg-[#121A2B] border border-[#273449] rounded-lg px-3 py-2 transition-all focus-within:border-[#00C2A8] focus-within:ring-2 focus-within:ring-[#00C2A8]/15">
                    <FunnelIcon className="h-4 w-4 text-[#94A3B8] shrink-0" />
                    <select 
                        value={filterPriority} 
                        onChange={(e) => setFilterPriority(e.target.value)}
                        className="bg-transparent text-sm text-[#F8FAFC] outline-none cursor-pointer appearance-none pr-6"
                    >
                        <option value="ALL" className="bg-[#121A2B] text-[#F8FAFC]">All Priorities</option>
                        <option value="HIGH" className="bg-[#121A2B] text-[#F8FAFC]">High Priority</option>
                        <option value="MEDIUM" className="bg-[#121A2B] text-[#F8FAFC]">Medium Priority</option>
                        <option value="LOW" className="bg-[#121A2B] text-[#F8FAFC]">Low Priority</option>
                    </select>
                    <svg className="h-4 w-4 text-[#94A3B8] shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                </div>

                <div className="h-6 w-px bg-[#273449] hidden sm:block"></div>

                <div className="flex items-center gap-2 bg-[#121A2B] border border-[#273449] rounded-lg px-3 py-2 transition-all focus-within:border-[#00C2A8] focus-within:ring-2 focus-within:ring-[#00C2A8]/15">
                    <span className="text-xs font-semibold text-[#94A3B8] uppercase tracking-wider hidden sm:block">Sort:</span>
                    <select 
                        value={sortBy} 
                        onChange={(e) => setSortBy(e.target.value)}
                        className="bg-transparent text-sm text-[#F8FAFC] outline-none cursor-pointer appearance-none pr-6"
                    >
                        <option value="CREATED_DESC" className="bg-[#121A2B] text-[#F8FAFC]">Newest First</option>
                        <option value="CREATED_ASC" className="bg-[#121A2B] text-[#F8FAFC]">Oldest First</option>
                        <option value="PRIORITY_DESC" className="bg-[#121A2B] text-[#F8FAFC]">Highest Priority</option>
                        <option value="PRIORITY_ASC" className="bg-[#121A2B] text-[#F8FAFC]">Lowest Priority</option>
                        <option value="DUE_DATE_ASC" className="bg-[#121A2B] text-[#F8FAFC]">Due Date (Earliest)</option>
                        <option value="DUE_DATE_DESC" className="bg-[#121A2B] text-[#F8FAFC]">Due Date (Latest)</option>
                        <option value="TITLE_ASC" className="bg-[#121A2B] text-[#F8FAFC]">Title (A-Z)</option>
                    </select>
                    <svg className="h-4 w-4 text-[#94A3B8] shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                </div>

                {/* Active Filters Display */}
                {(filterStatus !== 'ALL' || filterPriority !== 'ALL') && (
                    <>
                        <div className="h-6 w-px bg-[#273449] hidden sm:block"></div>
                        <button 
                            onClick={() => { setFilterStatus('ALL'); setFilterPriority('ALL'); }}
                            className="text-xs text-[#F43F5E] hover:text-[#F43F5E]/80 font-medium transition-colors flex items-center gap-1"
                        >
                            <XMarkIcon className="h-3.5 w-3.5" />
                            Clear Filters
                        </button>
                    </>
                )}
            </div>

            {/* Kanban Board - Fixed Height with Scroll */}
            <div className="flex-1 min-h-0 flex gap-4 sm:gap-6 overflow-x-auto pb-4">
                {kanbanColumns.map(col => {
                    const columnTasks = filteredAndSortedTodos.filter(t => t.status === col.id);
                    
                    return (
                        <div key={col.id} className={`flex-1 min-w-[280px] sm:min-w-[300px] bg-[#121A2B] rounded-xl border border-[#273449] ${col.border} border-l-4 flex flex-col max-h-full`}>
                            <div className="flex justify-between items-center p-4 pb-3 shrink-0">
                                <h3 className="font-bold text-[#F8FAFC] text-sm sm:text-base">{col.title}</h3>
                                <span className={`text-[10px] sm:text-xs font-bold px-2 sm:px-2.5 py-1 rounded-full border ${col.badge}`}>
                                    {columnTasks.length}
                                </span>
                            </div>
                            
                            <div className="flex-1 overflow-y-auto px-4 pb-4 space-y-3 custom-scrollbar">
                                {columnTasks.map(task => {
                                    const priorityStyle = getPriorityStyles(task.priority);
                                    const statusStyle = getStatusStyles(task.status);
                                    
                                    return (
                                        <div 
                                            key={task.id} 
                                            onClick={() => navigate(`/todo?id=${task.id}`)}
                                            className="relative bg-[#182338] p-3 sm:p-4 rounded-lg border border-[#273449] cursor-pointer hover:border-[#00C2A8]/30 hover:shadow-lg transition-all duration-200 group"
                                        >
                                            <div className="flex justify-between items-start gap-2">
                                                <div className="flex-1 min-w-0">
                                                    <h4 className="font-semibold text-[#F8FAFC] text-sm truncate group-hover:text-[#00C2A8] transition-colors">
                                                        {task.title}
                                                    </h4>
                                                </div>
                                                
                                                <div className="relative shrink-0">
                                                    <button 
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            setActiveMenuId(activeMenuId === task.id ? null : task.id);
                                                        }}
                                                        className="p-1 rounded-md text-[#94A3B8] hover:bg-[#273449] hover:text-[#F8FAFC] transition-colors"
                                                    >
                                                        <EllipsisVerticalIcon className="h-4 w-4 sm:h-5 sm:w-5" />
                                                    </button>

                                                    {activeMenuId === task.id && (
                                                        <>
                                                            <div className="fixed inset-0 z-10" onClick={(e) => { e.stopPropagation(); setActiveMenuId(null); }}></div>
                                                            <div className="absolute right-0 mt-1 w-44 bg-[#121A2B] border border-[#273449] rounded-lg shadow-xl z-20 overflow-hidden py-1">
                                                                {task.status !== 'PENDING' && (
                                                                    <button onClick={(e) => handleUpdateStatus(task.id, 'PENDING', e)} className="w-full text-left px-4 py-2 text-sm text-[#94A3B8] hover:bg-[#1A2436] hover:text-[#F8FAFC] transition-colors">
                                                                        Move to To Do
                                                                    </button>
                                                                )}
                                                                {task.status !== 'IN_PROGRESS' && (
                                                                    <button onClick={(e) => handleUpdateStatus(task.id, 'IN_PROGRESS', e)} className="w-full text-left px-4 py-2 text-sm text-[#94A3B8] hover:bg-[#1A2436] hover:text-[#F8FAFC] transition-colors">
                                                                        Move to In Progress
                                                                    </button>
                                                                )}
                                                                {task.status !== 'COMPLETED' && (
                                                                    <button onClick={(e) => handleUpdateStatus(task.id, 'COMPLETED', e)} className="w-full text-left px-4 py-2 text-sm text-[#94A3B8] hover:bg-[#1A2436] hover:text-[#F8FAFC] transition-colors">
                                                                        Mark as Completed
                                                                    </button>
                                                                )}
                                                                <div className="border-t border-[#273449] my-1"></div>
                                                                <button onClick={(e) => handleDeleteTask(task.id, e)} className="w-full text-left px-4 py-2 text-sm text-[#F43F5E] hover:bg-[#1A2436] transition-colors">
                                                                    Delete Task
                                                                </button>
                                                            </div>
                                                        </>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="flex items-center flex-wrap mt-3 text-xs gap-2">
                                                <span className={`flex items-center px-2 py-1 rounded-full border ${priorityStyle.bg} ${priorityStyle.border}`}>
                                                    <FlagIcon className={`h-3 w-3 mr-1 ${priorityStyle.icon}`} />
                                                    <span className={`${priorityStyle.text} font-medium`}>{task.priority}</span>
                                                </span>
                                                {task.due_date && (
                                                    <span className="flex items-center text-[#94A3B8]">
                                                        <CalendarIcon className="h-3 w-3 mr-1" />
                                                        {new Date(task.due_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                                {columnTasks.length === 0 && (
                                    <div className="flex flex-col items-center justify-center py-8 text-center">
                                        <p className="text-sm text-[#64748B] italic">No tasks</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Create Task Modal */}
            {showModal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-[#182338] border border-white/[0.08] w-full max-w-md rounded-2xl shadow-2xl overflow-hidden">
                        <div className="flex justify-between items-center p-6 border-b border-[#273449]">
                            <h2 className="text-xl font-bold text-[#F8FAFC]">Create Personal Task</h2>
                            <button 
                                onClick={() => setShowModal(false)} 
                                disabled={createLoading}
                                className="text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#121A2B] p-1.5 rounded-lg transition-all disabled:opacity-50"
                            >
                                <XMarkIcon className="h-5 w-5" />
                            </button>
                        </div>
                        <form onSubmit={handleCreateTask} className="p-6 space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-[#94A3B8] mb-1.5">Task Title *</label>
                                <input 
                                    type="text" 
                                    required 
                                    value={newTask.title} 
                                    onChange={e => setNewTask({...newTask, title: e.target.value})} 
                                    disabled={createLoading} 
                                    placeholder="Enter task title"
                                    className="w-full px-4 py-2.5 rounded-lg bg-[#121A2B] border border-[#273449] focus:border-[#00C2A8] focus:ring-2 focus:ring-[#00C2A8]/15 outline-none transition-all text-[#F8FAFC] placeholder-[#64748B] disabled:opacity-50" 
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-[#94A3B8] mb-1.5">Description</label>
                                <textarea 
                                    rows="3" 
                                    value={newTask.description} 
                                    onChange={e => setNewTask({...newTask, description: e.target.value})} 
                                    disabled={createLoading} 
                                    placeholder="Add description..."
                                    className="w-full px-4 py-2.5 rounded-lg bg-[#121A2B] border border-[#273449] focus:border-[#00C2A8] focus:ring-2 focus:ring-[#00C2A8]/15 outline-none transition-all text-[#F8FAFC] placeholder-[#64748B] resize-none disabled:opacity-50"
                                ></textarea>
                            </div>
                            <div className="flex gap-4">
                                <div className="w-1/2">
                                    <label className="block text-sm font-medium text-[#94A3B8] mb-1.5">Priority</label>
                                    <div className="relative">
                                        <select 
                                            value={newTask.priority} 
                                            onChange={e => setNewTask({...newTask, priority: e.target.value})} 
                                            disabled={createLoading} 
                                            className="w-full px-4 py-2.5 rounded-lg bg-[#121A2B] border border-[#273449] focus:border-[#00C2A8] focus:ring-2 focus:ring-[#00C2A8]/15 outline-none transition-all text-[#F8FAFC] appearance-none cursor-pointer disabled:opacity-50"
                                        >
                                            <option value="LOW" className="bg-[#121A2B] text-[#F8FAFC]">Low</option>
                                            <option value="MEDIUM" className="bg-[#121A2B] text-[#F8FAFC]">Medium</option>
                                            <option value="HIGH" className="bg-[#121A2B] text-[#F8FAFC]">High</option>
                                        </select>
                                        <svg className="h-4 w-4 text-[#94A3B8] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                        </svg>
                                    </div>
                                </div>
                                <div className="w-1/2">
                                    <label className="block text-sm font-medium text-[#94A3B8] mb-1.5">Due Date</label>
                                    <input 
                                        type="date" 
                                        value={newTask.due_date} 
                                        onChange={e => setNewTask({...newTask, due_date: e.target.value})} 
                                        disabled={createLoading} 
                                        className="w-full px-4 py-2.5 rounded-lg bg-[#121A2B] border border-[#273449] focus:border-[#00C2A8] focus:ring-2 focus:ring-[#00C2A8]/15 outline-none transition-all text-[#F8FAFC] disabled:opacity-50 [color-scheme:dark]" 
                                    />
                                </div>
                            </div>
                            <div className="flex justify-end gap-3 pt-4 border-t border-[#273449] mt-6">
                                <button 
                                    type="button" 
                                    onClick={() => setShowModal(false)} 
                                    disabled={createLoading} 
                                    className="px-5 py-2.5 text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#121A2B] rounded-lg font-medium transition-all disabled:opacity-50"
                                >
                                    Cancel
                                </button>
                                <button 
                                    type="submit" 
                                    disabled={createLoading || !newTask.title.trim()} 
                                    className="px-5 py-2.5 bg-gradient-to-r from-[#00C2A8] to-[#00C2A8] hover:to-[#8B5CF6] text-white font-medium rounded-lg transition-all duration-300 shadow-lg shadow-[#00C2A8]/20 active:scale-[0.98] hover:scale-[1.02] disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:scale-100 disabled:hover:to-[#00C2A8] flex items-center min-w-[120px] justify-center gap-2"
                                >
                                    {createLoading ? (
                                        <>
                                            <ArrowPathIcon className="animate-spin h-5 w-5" />
                                            Creating...
                                        </>
                                    ) : (
                                        'Create Task'
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default MyTasks;