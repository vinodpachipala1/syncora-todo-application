import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { 
    ArrowLeftIcon, TrashIcon, ClockIcon, CheckCircleIcon, 
    ArrowPathIcon, PaperAirplaneIcon, ShieldExclamationIcon 
} from '@heroicons/react/24/outline';

const TodoDetail = () => {
    const [searchParams] = useSearchParams();
    const id = searchParams.get('id');
    const navigate = useNavigate();
    
    const [task, setTask] = useState(null);
    const [isAdmin, setIsAdmin] = useState(false);
    const [loading, setLoading] = useState(true);
    const [deleteLoading, setDeleteLoading] = useState(false);
    const [updateLoading, setUpdateLoading] = useState(false);
    
    const [editedTitle, setEditedTitle] = useState('');
    const [editedDesc, setEditedDesc] = useState('');
    const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

    const [comments, setComments] = useState([]);
    const [newComment, setNewComment] = useState('');
    const [commentLoading, setCommentLoading] = useState(false);
    
    const API_URL = import.meta.env.VITE_API_URL;
    const token = localStorage.getItem('token');

    const currentUserId = (() => {
        try {
            return token ? JSON.parse(atob(token.split('.')[1])).id : null;
        } catch {
            return null;
        }
    })();

    useEffect(() => {
        const fetchTaskAndComments = async () => {
            try {
                const taskRes = await axios.get(`${API_URL}/todos/${id}`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                const fetchedTask = taskRes.data;
                
                setTask(fetchedTask);
                setEditedTitle(fetchedTask.title);
                setEditedDesc(fetchedTask.description || '');

                if (fetchedTask.workspace_id) {
                    try {
                        const wsRes = await axios.get(`${API_URL}/workspaces/${fetchedTask.workspace_id}`, {
                            headers: { Authorization: `Bearer ${token}` }
                        });
                        setIsAdmin(wsRes.data.current_user_role === 'ADMIN');
                    } catch (e) {
                        console.error("Could not fetch workspace role");
                    }
                }

                const commentsRes = await axios.get(`${API_URL}/comments/${id}`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setComments(commentsRes.data);

            } catch (error) {
                toast.error('Failed to load task details');
                navigate('/dashboard');
            } finally {
                setLoading(false);
            }
        };
        
        if (id) fetchTaskAndComments();
    }, [id, API_URL, token, navigate]);

    useEffect(() => {
        if (task) {
            const isChanged = editedTitle !== task.title || editedDesc !== (task.description || '');
            setHasUnsavedChanges(isChanged);
        }
    }, [editedTitle, editedDesc, task]);

    const handleUpdate = async (field, value) => {
        const updatedTask = { ...task, [field]: value };
        setTask(updatedTask);
        setUpdateLoading(true);
        
        try {
            await axios.put(`${API_URL}/todos/${id}`, { [field]: value }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            toast.success('Task updated');

            // Auto-generate a comment when the status is updated
            if (field === 'status') {
                const statusName = value === 'PENDING' ? 'To Do' : value === 'IN_PROGRESS' ? 'In Progress' : 'Completed';
                const res = await axios.post(`${API_URL}/comments`, {
                    todoId: id,
                    content: `Changed status to: ${statusName} 📌` 
                }, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setComments(res.data);
            }
        } catch (error) {
            toast.error('Failed to update task');
            setTask(task);
        } finally {
            setUpdateLoading(false);
        }
    };

    const handleTextSave = async () => {
        if (!editedTitle.trim()) { 
            toast.error('Title cannot be empty'); 
            return; 
        }
        
        setUpdateLoading(true);
        try {
            await axios.put(`${API_URL}/todos/${id}`, { title: editedTitle, description: editedDesc }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setTask({ ...task, title: editedTitle, description: editedDesc });
            setHasUnsavedChanges(false);
            toast.success('Changes saved');
        } catch (error) {
            toast.error('Failed to save changes');
        } finally {
            setUpdateLoading(false);
        }
    };

    const handleTextCancel = () => {
        setEditedTitle(task.title);
        setEditedDesc(task.description || '');
        setHasUnsavedChanges(false);
    };

    const handleDelete = async () => {
        if (!window.confirm('Are you sure you want to delete this task?')) return;
        
        setDeleteLoading(true);
        try {
            await axios.delete(`${API_URL}/todos/${id}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            toast.success('Task deleted');
            navigate(task.workspace_id ? `/workspace?id=${task.workspace_id}` : '/dashboard');
        } catch (error) {
            toast.error(error.response?.data?.error || 'Failed to delete task');
            setDeleteLoading(false);
        }
    };

    const handleApprove = async () => {
        setUpdateLoading(true);
        try {
            await axios.put(`${API_URL}/todos/${id}/approve`, {}, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setTask({ ...task, is_approved: true });
            toast.success('Task Approved');
            
            const res = await axios.post(`${API_URL}/comments`, {
                todoId: id,
                content: `Approved this task ✅`
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setComments(res.data);
        } catch (error) {
            toast.error('Failed to approve task');
        } finally {
            setUpdateLoading(false);
        }
    };

    const handlePostComment = async (e) => {
        e.preventDefault();
        if (!newComment.trim()) return;

        setCommentLoading(true);
        try {
            const res = await axios.post(`${API_URL}/comments`, {
                todoId: id,
                content: newComment
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setComments(res.data);
            setNewComment('');
        } catch (error) {
            toast.error('Failed to post comment');
        } finally {
            setCommentLoading(false);
        }
    };

    const getPriorityStyles = (priority) => {
        switch(priority) {
            case 'HIGH': return { bg: 'bg-[#F43F5E]/15', text: 'text-[#F43F5E]', border: 'border-[#F43F5E]/30' };
            case 'MEDIUM': return { bg: 'bg-[#FBBF24]/15', text: 'text-[#FBBF24]', border: 'border-[#FBBF24]/30' };
            case 'LOW': return { bg: 'bg-[#00C2A8]/15', text: 'text-[#00C2A8]', border: 'border-[#00C2A8]/30' };
            default: return { bg: 'bg-[#94A3B8]/15', text: 'text-[#94A3B8]', border: 'border-[#94A3B8]/30' };
        }
    };

    const getStatusStyles = (status) => {
        switch(status) {
            case 'COMPLETED': return { bg: 'bg-[#22C55E]/15', text: 'text-[#22C55E]' };
            case 'IN_PROGRESS': return { bg: 'bg-[#8B5CF6]/15', text: 'text-[#8B5CF6]' };
            case 'PENDING': return { bg: 'bg-[#00C2A8]/15', text: 'text-[#00C2A8]' };
            default: return { bg: 'bg-[#94A3B8]/15', text: 'text-[#94A3B8]' };
        }
    };

    if (loading) {
        return (
            <div className="max-w-5xl mx-auto h-full flex flex-col items-center justify-center">
                <ArrowPathIcon className="h-10 w-10 text-[#00C2A8] animate-spin mb-4" />
                <p className="text-[#94A3B8] text-lg">Loading task details...</p>
            </div>
        );
    }
    
    if (!task) return null;

    const priorityStyle = getPriorityStyles(task.priority);
    const statusStyle = getStatusStyles(task.status);
    
    // Permission Lock: Only the task owner or a workspace admin can edit core details and delete
    const isOwnerOrAdmin = task.workspace_id ? (task.owner_id === currentUserId || isAdmin) : true; 

    return (
        <div className="max-w-5xl mx-auto h-full flex flex-col p-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                <button 
                    onClick={() => navigate(task.workspace_id ? `/workspace?id=${task.workspace_id}` : '/dashboard')} 
                    disabled={deleteLoading || updateLoading} 
                    className="flex items-center text-[#94A3B8] hover:text-[#00C2A8] transition-colors group disabled:opacity-50"
                >
                    <ArrowLeftIcon className="h-5 w-5 mr-2 group-hover:-translate-x-1 transition-transform" /> 
                    {task.workspace_id ? 'Back to Workspace' : 'Back to Dashboard'}
                </button>
                
                {isOwnerOrAdmin && (
                    <button onClick={handleDelete} disabled={deleteLoading || updateLoading} className="flex items-center text-[#F43F5E] hover:text-white bg-[#F43F5E]/10 hover:bg-[#F43F5E] px-4 py-2 rounded-lg transition-all border border-[#F43F5E]/20 hover:border-[#F43F5E] disabled:opacity-50">
                        {deleteLoading ? <ArrowPathIcon className="animate-spin h-5 w-5 mr-2" /> : <TrashIcon className="h-5 w-5 mr-2" />}
                        {deleteLoading ? 'Deleting...' : 'Delete Task'}
                    </button>
                )}
            </div>

            {!task.is_approved && (
                <div className="bg-amber-500/10 border border-amber-500/20 text-amber-500 px-5 py-4 rounded-xl mb-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div className="flex items-center">
                        <ShieldExclamationIcon className="h-6 w-6 mr-3 shrink-0" />
                        <span className="text-sm">
                            <strong className="block sm:inline">Pending Approval:</strong> This task was submitted by a team member and requires Admin verification before it becomes officially active.
                        </span>
                    </div>
                    {isAdmin && (
                        <button onClick={handleApprove} disabled={updateLoading} className="bg-amber-600 hover:bg-amber-500 text-white px-5 py-2 rounded-lg text-sm font-bold transition-colors whitespace-nowrap shadow-lg shadow-amber-900/20 active:scale-95">
                            {updateLoading ? 'Approving...' : 'Approve Task'}
                        </button>
                    )}
                </div>
            )}

            <div className="flex flex-col md:flex-row gap-8">
                <div className="flex-1 bg-[#121A2B] p-6 rounded-2xl border border-[#273449]">
                    <div className="mb-4">
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${statusStyle.bg} ${statusStyle.text}`}>
                            {task.status === 'PENDING' && 'To Do'}
                            {task.status === 'IN_PROGRESS' && 'In Progress'}
                            {task.status === 'COMPLETED' && 'Completed'}
                        </span>
                    </div>

                    <input 
                        type="text" 
                        value={editedTitle} 
                        onChange={(e) => setEditedTitle(e.target.value)} 
                        disabled={updateLoading || !isOwnerOrAdmin} 
                        className={`w-full text-3xl font-extrabold text-[#F8FAFC] border-none outline-none focus:ring-0 mb-4 bg-transparent placeholder-[#94A3B8] ${!isOwnerOrAdmin && 'opacity-70'}`} 
                        placeholder="Task title" 
                    />
                    
                    <textarea 
                        rows="6" 
                        placeholder="Add a more detailed description..." 
                        value={editedDesc} 
                        onChange={(e) => setEditedDesc(e.target.value)} 
                        disabled={updateLoading || !isOwnerOrAdmin} 
                        className={`w-full text-[#94A3B8] bg-[#0F1724] border border-[#273449] rounded-xl p-4 outline-none focus:border-[#00C2A8] focus:ring-2 focus:ring-[#00C2A8]/15 transition-all resize-none placeholder-[#64748B] ${!isOwnerOrAdmin && 'opacity-70'}`}
                    ></textarea>

                    {hasUnsavedChanges && isOwnerOrAdmin && (
                        <div className="flex gap-3 mt-4 animate-in fade-in slide-in-from-top-2 duration-200">
                            <button onClick={handleTextCancel} disabled={updateLoading} className="px-5 py-2.5 bg-[#0F1724] border border-[#273449] text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#1A2436] rounded-lg font-medium transition-all duration-200 disabled:opacity-50">Cancel</button>
                            <button onClick={handleTextSave} disabled={updateLoading} className="px-5 py-2.5 bg-gradient-to-r from-[#00C2A8] to-[#00C2A8] hover:to-[#8B5CF6] text-white font-medium rounded-lg shadow-lg shadow-[#00C2A8]/20 transition-all duration-300 active:scale-[0.98] disabled:opacity-50 flex items-center gap-2">
                                {updateLoading ? <ArrowPathIcon className="animate-spin h-5 w-5" /> : null} Save Changes
                            </button>
                        </div>
                    )}

                    <div className="mt-10 pt-8 border-t border-[#273449]">
                        <h3 className="text-lg font-bold text-[#F8FAFC] mb-6">Discussion</h3>
                        
                        <div className="space-y-5 mb-6">
                            {comments.length === 0 ? (
                                <p className="text-sm text-[#64748B] text-center py-4 italic">No comments yet. Start the conversation!</p>
                            ) : (
                                comments.map(comment => (
                                    <div key={comment.id} className="flex gap-4">
                                        <div className="w-8 h-8 rounded-full bg-[#1A2436] border border-[#273449] flex shrink-0 items-center justify-center text-[#94A3B8] font-bold text-sm uppercase">
                                            {comment.user_name?.[0] || 'U'}
                                        </div>
                                        <div className="flex-1 bg-[#0F1724] p-4 rounded-xl rounded-tl-none border border-[#273449]">
                                            <div className="flex justify-between items-start mb-1">
                                                <span className="font-semibold text-sm text-[#F8FAFC]">{comment.user_name}</span>
                                                <span className="text-xs text-[#64748B]">
                                                    {new Date(comment.created_at).toLocaleDateString()} at {new Date(comment.created_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                                                </span>
                                            </div>
                                            <p className="text-sm text-[#94A3B8] whitespace-pre-wrap leading-relaxed">{comment.content}</p>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>

                        <form onSubmit={handlePostComment} className="flex items-end space-x-3 bg-[#0F1724] p-3 rounded-xl border border-[#273449] focus-within:border-[#00C2A8] focus-within:ring-1 focus-within:ring-[#00C2A8]/30 transition-all">
                            <textarea 
                                rows="1"
                                value={newComment}
                                onChange={(e) => setNewComment(e.target.value)}
                                placeholder="Ask a question or post an update..." 
                                className="bg-transparent border-none outline-none flex-1 text-[#F8FAFC] placeholder-[#64748B] resize-none pt-2 px-2 text-sm max-h-32" 
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handlePostComment(e); }
                                }}
                            />
                            <button 
                                type="submit" 
                                disabled={commentLoading || !newComment.trim()}
                                className="p-2 bg-[#00C2A8] text-white rounded-lg hover:bg-[#00A891] disabled:opacity-50 disabled:bg-[#273449] disabled:text-[#64748B] transition-colors shrink-0"
                            >
                                {commentLoading ? <ArrowPathIcon className="animate-spin h-5 w-5" /> : <PaperAirplaneIcon className="h-5 w-5" />}
                            </button>
                        </form>
                    </div>
                </div>

                <div className="w-full md:w-80 space-y-6">
                    <div className="bg-[#121A2B] p-5 rounded-2xl border border-[#273449] space-y-4">
                        <h3 className="font-bold text-[#F8FAFC] mb-2">Properties</h3>
                        
                        {task.workspace_id && (
                            <div>
                                <label className="text-xs font-semibold text-[#94A3B8] uppercase tracking-wider">Assignment</label>
                                <div className="mt-1 w-full p-2.5 bg-[#0F1724] border border-[#273449] rounded-lg text-[#F8FAFC] font-medium text-sm cursor-not-allowed opacity-70">
                                    {task.assign_all ? (
                                        <span className="text-[#8B5CF6]">All Members</span>
                                    ) : (
                                        <span className="text-[#00C2A8]">Specific Assignment</span>
                                    )}
                                </div>
                            </div>
                        )}

                        <div>
                            <label className="text-xs font-semibold text-[#94A3B8] uppercase tracking-wider">Status</label>
                            <select 
                                value={task.status} 
                                onChange={(e) => handleUpdate('status', e.target.value)} 
                                disabled={updateLoading} 
                                className="mt-1 w-full p-2.5 bg-[#0F1724] border border-[#273449] rounded-lg outline-none font-medium text-[#F8FAFC] focus:border-[#00C2A8] transition-all cursor-pointer"
                            >
                                <option value="PENDING">To Do</option>
                                <option value="IN_PROGRESS">In Progress</option>
                                <option value="COMPLETED">Completed</option>
                            </select>
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-[#94A3B8] uppercase tracking-wider">Priority</label>
                            <select 
                                value={task.priority} 
                                onChange={(e) => handleUpdate('priority', e.target.value)} 
                                disabled={updateLoading || !isOwnerOrAdmin} 
                                className={`mt-1 w-full p-2.5 bg-[#0F1724] border border-[#273449] rounded-lg outline-none font-medium text-[#F8FAFC] transition-all ${!isOwnerOrAdmin ? 'opacity-50 cursor-not-allowed' : 'focus:border-[#00C2A8] cursor-pointer'}`}
                            >
                                <option value="LOW">Low</option>
                                <option value="MEDIUM">Medium</option>
                                <option value="HIGH">High</option>
                            </select>
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-[#94A3B8] uppercase tracking-wider">Due Date</label>
                            <input 
                                type="date" 
                                value={task.due_date ? task.due_date.split('T')[0] : ''} 
                                onChange={(e) => handleUpdate('due_date', e.target.value)} 
                                disabled={updateLoading || !isOwnerOrAdmin} 
                                className={`mt-1 w-full p-2.5 bg-[#0F1724] border border-[#273449] rounded-lg outline-none font-medium text-[#F8FAFC] transition-all [color-scheme:dark] ${!isOwnerOrAdmin ? 'opacity-50 cursor-not-allowed' : 'focus:border-[#00C2A8]'}`} 
                            />
                        </div>
                        <div className="pt-2">
                            <span className={`inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-semibold border ${priorityStyle.bg} ${priorityStyle.text} ${priorityStyle.border}`}>
                                {task.priority} Priority
                            </span>
                        </div>
                    </div>

                    <div className="bg-[#121A2B] p-5 rounded-2xl border border-[#273449]">
                        <h3 className="font-bold text-[#F8FAFC] mb-4">Activity</h3>
                        <div className="relative border-l-2 border-[#273449] ml-3 space-y-6">
                            <div className="relative pl-6">
                                <span className="absolute -left-[9px] top-1 bg-[#121A2B] border-2 border-[#00C2A8] rounded-full w-4 h-4"></span>
                                <p className="text-sm text-[#94A3B8]">Task <span className="font-semibold text-[#F8FAFC]">created</span>.</p>
                                <p className="text-xs text-[#64748B] mt-1 flex items-center"><ClockIcon className="h-3 w-3 mr-1"/> {new Date(task.created_at).toLocaleDateString()}</p>
                            </div>
                            
                            {task.status === 'IN_PROGRESS' && (
                                <div className="relative pl-6">
                                    <span className="absolute -left-[9px] top-1 bg-[#121A2B] border-2 border-[#8B5CF6] rounded-full w-4 h-4"></span>
                                    <p className="text-sm text-[#94A3B8]">Task moved to <span className="font-semibold text-[#8B5CF6]">In Progress</span></p>
                                    <p className="text-xs text-[#64748B] mt-1 flex items-center"><ClockIcon className="h-3 w-3 mr-1"/> {new Date(task.updated_at).toLocaleDateString()}</p>
                                </div>
                            )}
                            
                            {task.status === 'COMPLETED' && (
                                <div className="relative pl-6">
                                    <CheckCircleIcon className="absolute -left-[12px] top-0 h-6 w-6 text-[#22C55E] bg-[#121A2B] rounded-full" />
                                    <p className="text-sm text-[#94A3B8]">Task marked as <span className="font-semibold text-[#22C55E]">Completed</span></p>
                                    <p className="text-xs text-[#64748B] mt-1 flex items-center"><ClockIcon className="h-3 w-3 mr-1"/> {new Date(task.updated_at).toLocaleDateString()}</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default TodoDetail;