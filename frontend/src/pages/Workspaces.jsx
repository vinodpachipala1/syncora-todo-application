import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { 
    ArrowPathIcon, 
    BriefcaseIcon, 
    UserIcon, 
    UsersIcon, 
    ArrowRightIcon,
    PlusIcon,
    XMarkIcon
} from '@heroicons/react/24/outline';

const Workspaces = () => {
    const [workspaces, setWorkspaces] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('ALL'); 
    
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [isCreating, setIsCreating] = useState(false);
    const [newWorkspace, setNewWorkspace] = useState({ name: '', description: '' });
    
    const navigate = useNavigate();
    const API_URL = import.meta.env.VITE_API_URL;
    const token = localStorage.getItem('token');

    const currentUserId = (() => {
        try {
            return token ? JSON.parse(atob(token.split('.')[1])).id : null;
        } catch {
            return null;
        }
    })();

    const fetchWorkspaces = useCallback(async () => {
        setLoading(true);
        try {
            const res = await axios.get(`${API_URL}/workspaces`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setWorkspaces(res.data || []);
        } catch (error) {
            toast.error('Failed to load workspaces');
            setWorkspaces([]);
        } finally {
            setLoading(false);
        }
    }, [API_URL, token]);

    useEffect(() => {
        fetchWorkspaces();
    }, [fetchWorkspaces]);

    const handleCreateWorkspace = async (e) => {
        e.preventDefault();
        if (!newWorkspace.name.trim()) {
            toast.error('Workspace name is required');
            return;
        }

        setIsCreating(true);
        try {
            await axios.post(`${API_URL}/workspaces`, newWorkspace, {
                headers: { Authorization: `Bearer ${token}` }
            });
            toast.success('Workspace created successfully!');
            setIsCreateModalOpen(false);
            setNewWorkspace({ name: '', description: '' });
            fetchWorkspaces();
        } catch (error) {
            toast.error(error.response?.data?.error || 'Failed to create workspace');
        } finally {
            setIsCreating(false);
        }
    };

    const ownedWorkspaces = workspaces.filter(ws => ws.owner_id === currentUserId);
    const joinedWorkspaces = workspaces.filter(ws => ws.owner_id !== currentUserId);

    const getDisplayedWorkspaces = () => {
        switch (activeTab) {
            case 'OWNED': return ownedWorkspaces;
            case 'JOINED': return joinedWorkspaces;
            default: return workspaces;
        }
    };

    const displayedWorkspaces = getDisplayedWorkspaces();

    if (loading) {
        return (
            <div className="h-full flex flex-col items-center justify-center bg-[#0B1120]">
                <ArrowPathIcon className="h-10 w-10 text-[#00C2A8] animate-spin mb-4" />
                <p className="text-[#94A3B8] text-lg">Loading workspaces...</p>
            </div>
        );
    }

    return (
        <div className="h-full flex flex-col bg-[#0B1120] p-4 sm:p-6 max-w-7xl mx-auto w-full overflow-y-auto hide-scrollbar pb-8">
            
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 border-b border-[#273449] pb-6 gap-4">
                <div>
                    <h1 className="text-3xl font-extrabold text-[#F8FAFC]">All Workspaces</h1>
                    <p className="text-[#94A3B8] mt-1">Manage the workspaces you own and the teams you've joined.</p>
                </div>
                <button 
                    onClick={() => setIsCreateModalOpen(true)}
                    className="bg-gradient-to-r from-[#00C2A8] to-[#00C2A8] hover:to-[#8B5CF6] text-white px-5 py-2.5 rounded-lg font-medium flex items-center shadow-lg shadow-[#00C2A8]/20 transition-all duration-300 active:scale-[0.98] hover:scale-[1.02] whitespace-nowrap w-full sm:w-auto justify-center"
                >
                    <PlusIcon className="h-5 w-5 mr-2" /> New Workspace
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                <div className="bg-[#121A2B] border border-[#273449] rounded-xl p-5 flex items-center gap-4 shadow-sm hover:border-[#8B5CF6]/30 transition-all">
                    <div className="w-12 h-12 rounded-lg bg-[#8B5CF6]/15 flex items-center justify-center border border-[#8B5CF6]/30 shrink-0">
                        <BriefcaseIcon className="h-6 w-6 text-[#8B5CF6]" />
                    </div>
                    <div>
                        <p className="text-[#94A3B8] text-xs font-semibold uppercase tracking-wider mb-1">Total</p>
                        <p className="text-2xl font-bold text-[#F8FAFC]">{workspaces.length}</p>
                    </div>
                </div>
                
                <div className="bg-[#121A2B] border border-[#273449] rounded-xl p-5 flex items-center gap-4 shadow-sm hover:border-[#00C2A8]/30 transition-all">
                    <div className="w-12 h-12 rounded-lg bg-[#00C2A8]/15 flex items-center justify-center border border-[#00C2A8]/30 shrink-0">
                        <UserIcon className="h-6 w-6 text-[#00C2A8]" />
                    </div>
                    <div>
                        <p className="text-[#94A3B8] text-xs font-semibold uppercase tracking-wider mb-1">Owned</p>
                        <p className="text-2xl font-bold text-[#F8FAFC]">{ownedWorkspaces.length}</p>
                    </div>
                </div>
                
                <div className="bg-[#121A2B] border border-[#273449] rounded-xl p-5 flex items-center gap-4 shadow-sm hover:border-[#3B82F6]/30 transition-all">
                    <div className="w-12 h-12 rounded-lg bg-[#3B82F6]/15 flex items-center justify-center border border-[#3B82F6]/30 shrink-0">
                        <UsersIcon className="h-6 w-6 text-[#3B82F6]" />
                    </div>
                    <div>
                        <p className="text-[#94A3B8] text-xs font-semibold uppercase tracking-wider mb-1">Joined</p>
                        <p className="text-2xl font-bold text-[#F8FAFC]">{joinedWorkspaces.length}</p>
                    </div>
                </div>
            </div>

            <div className="flex border-b border-[#273449] mb-6 overflow-x-auto hide-scrollbar shrink-0">
                <button 
                    onClick={() => setActiveTab('ALL')} 
                    className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap rounded-t-lg ${
                        activeTab === 'ALL' 
                            ? 'border-[#00C2A8] text-[#00C2A8] bg-[#00C2A8]/5' 
                            : 'border-transparent text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#121A2B]'
                    }`}
                >
                    All Workspaces
                </button>
                <button 
                    onClick={() => setActiveTab('OWNED')} 
                    className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap rounded-t-lg ${
                        activeTab === 'OWNED' 
                            ? 'border-[#8B5CF6] text-[#8B5CF6] bg-[#8B5CF6]/5' 
                            : 'border-transparent text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#121A2B]'
                    }`}
                >
                    Owned by Me
                </button>
                <button 
                    onClick={() => setActiveTab('JOINED')} 
                    className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap rounded-t-lg ${
                        activeTab === 'JOINED' 
                            ? 'border-[#3B82F6] text-[#3B82F6] bg-[#3B82F6]/5' 
                            : 'border-transparent text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#121A2B]'
                    }`}
                >
                    Joined Teams
                </button>
            </div>

            <div className="flex-1 flex flex-col min-h-0">
                {displayedWorkspaces.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center bg-[#0F1724]/50 border-2 border-[#273449] border-dashed rounded-2xl p-8 min-h-[300px] mt-2">
                        <div className="w-16 h-16 bg-[#121A2B] rounded-2xl flex items-center justify-center border border-[#273449] mb-5 shadow-lg shrink-0">
                            <BriefcaseIcon className="h-8 w-8 text-[#64748B]" />
                        </div>
                        <h3 className="text-[#F8FAFC] font-bold text-xl mb-3 text-center leading-tight">
                            No Workspaces Found
                        </h3>
                        <p className="text-[#94A3B8] text-sm max-w-sm text-center leading-relaxed">
                            {activeTab === 'ALL' && "You don't belong to any workspaces yet."}
                            {activeTab === 'OWNED' && "You haven't created any of your own workspaces."}
                            {activeTab === 'JOINED' && "You haven't joined any team workspaces."}
                        </p>
                        {activeTab !== 'JOINED' && (
                            <button 
                                onClick={() => setIsCreateModalOpen(true)}
                                className="mt-6 bg-[#121A2B] hover:bg-[#1E293B] border border-[#273449] text-[#F8FAFC] px-5 py-2.5 rounded-lg font-medium transition-all hover:scale-[1.02] active:scale-[0.98]"
                            >
                                Create Workspace
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 pb-4">
                        {displayedWorkspaces.map(ws => (
                            <WorkspaceCard 
                                key={ws.id} 
                                ws={ws} 
                                navigate={navigate} 
                                currentUserId={currentUserId} 
                            />
                        ))}
                    </div>
                )}
            </div>

            {isCreateModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                    <div className="bg-[#182338] border border-[#273449] rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
                        <div className="flex justify-between items-center p-6 border-b border-[#273449]">
                            <h2 className="text-xl font-bold text-[#F8FAFC]">Create Workspace</h2>
                            <button 
                                onClick={() => setIsCreateModalOpen(false)} 
                                disabled={isCreating}
                                className="text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#121A2B] p-1.5 rounded-lg transition-all disabled:opacity-50"
                            >
                                <XMarkIcon className="h-5 w-5" />
                            </button>
                        </div>
                        <form onSubmit={handleCreateWorkspace} className="p-6 flex flex-col gap-5">
                            <div>
                                <label className="block text-sm font-medium text-[#94A3B8] mb-1.5">Workspace Name *</label>
                                <input 
                                    type="text" 
                                    required 
                                    value={newWorkspace.name} 
                                    onChange={(e) => setNewWorkspace({...newWorkspace, name: e.target.value})} 
                                    disabled={isCreating}
                                    className="w-full bg-[#121A2B] border border-[#273449] rounded-lg px-4 py-2.5 text-[#F8FAFC] focus:outline-none focus:border-[#00C2A8] focus:ring-2 focus:ring-[#00C2A8]/15 transition-all placeholder-[#64748B] disabled:opacity-50" 
                                    placeholder="E.g., Engineering Team"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-[#94A3B8] mb-1.5">Description (Optional)</label>
                                <textarea 
                                    rows="3" 
                                    value={newWorkspace.description} 
                                    onChange={(e) => setNewWorkspace({...newWorkspace, description: e.target.value})} 
                                    disabled={isCreating}
                                    className="w-full bg-[#121A2B] border border-[#273449] rounded-lg px-4 py-2.5 text-[#F8FAFC] focus:outline-none focus:border-[#00C2A8] focus:ring-2 focus:ring-[#00C2A8]/15 transition-all resize-none placeholder-[#64748B] disabled:opacity-50" 
                                    placeholder="What is this workspace for?"
                                />
                            </div>
                            <div className="mt-2 flex justify-end gap-3">
                                <button 
                                    type="button" 
                                    onClick={() => setIsCreateModalOpen(false)} 
                                    disabled={isCreating}
                                    className="px-5 py-2.5 text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#121A2B] rounded-lg font-medium transition-all disabled:opacity-50"
                                >
                                    Cancel
                                </button>
                                <button 
                                    type="submit" 
                                    disabled={isCreating || !newWorkspace.name.trim()} 
                                    className="bg-gradient-to-r from-[#00C2A8] to-[#00C2A8] hover:to-[#8B5CF6] text-white px-5 py-2.5 rounded-lg font-medium shadow-lg shadow-[#00C2A8]/20 transition-all duration-300 active:scale-[0.98] hover:scale-[1.02] disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:scale-100 flex items-center justify-center min-w-[120px]"
                                >
                                    {isCreating ? <ArrowPathIcon className="h-5 w-5 animate-spin" /> : 'Create'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

const WorkspaceCard = ({ ws, navigate, currentUserId }) => {
    const isOwner = ws.owner_id === currentUserId;
    
    return (
        <div 
            onClick={() => navigate(`/workspace?id=${ws.id}`)}
            className="bg-[#121A2B] border border-[#273449] hover:border-[#8B5CF6]/50 rounded-xl p-5 cursor-pointer transition-all hover:-translate-y-1 hover:shadow-lg hover:shadow-[#8B5CF6]/5 group flex flex-col h-44 relative overflow-hidden"
        >
            <div className="flex-1">
                <div className="flex justify-between items-start mb-3 gap-2">
                    <h3 className="font-bold text-[#F8FAFC] truncate text-lg group-hover:text-[#00C2A8] transition-colors">{ws.name}</h3>
                    
                    <span className={`text-[9px] font-bold px-2 py-1 rounded uppercase tracking-wider shrink-0 border ${
                        isOwner 
                            ? 'bg-[#00C2A8]/15 text-[#00C2A8] border-[#00C2A8]/30' 
                            : ws.current_user_role === 'ADMIN'
                                ? 'bg-[#8B5CF6]/15 text-[#8B5CF6] border-[#8B5CF6]/30'
                                : 'bg-[#3B82F6]/15 text-[#3B82F6] border-[#3B82F6]/30'
                    }`}>
                        {isOwner ? 'OWNER' : ws.current_user_role}
                    </span>
                </div>
                <p className="text-sm text-[#94A3B8] line-clamp-3 leading-relaxed">
                    {ws.description || 'No description provided.'}
                </p>
            </div>
            
            <div className="mt-4 pt-4 border-t border-[#273449] flex justify-between items-center">
                <div className="flex items-center text-xs text-[#64748B]">
                    {!isOwner && ws.owner_name && (
                        <span className="truncate max-w-[120px]">By {ws.owner_name}</span>
                    )}
                </div>
                <ArrowRightIcon className="h-4 w-4 text-[#8B5CF6] opacity-0 group-hover:opacity-100 transition-all -translate-x-2 group-hover:translate-x-0" />
            </div>
        </div>
    );
};

export default Workspaces;