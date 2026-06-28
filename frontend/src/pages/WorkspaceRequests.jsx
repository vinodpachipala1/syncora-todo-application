import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { 
    ArrowLeftIcon, 
    CheckIcon, 
    XMarkIcon, 
    ArrowPathIcon, 
    CheckCircleIcon 
} from '@heroicons/react/24/outline';

const WorkspaceRequests = () => {
    const [searchParams] = useSearchParams();
    const workspaceId = searchParams.get('id');
    const navigate = useNavigate();
    
    const [requests, setRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [processingIds, setProcessingIds] = useState({}); // Changed to object to track per-request
    const [isAcceptingAll, setIsAcceptingAll] = useState(false);

    const API_URL = import.meta.env.VITE_API_URL;
    const token = localStorage.getItem('token');

    const fetchRequests = useCallback(async () => {
        try {
            const res = await axios.get(`${API_URL}/workspaces/${workspaceId}/requests`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setRequests(res.data);
        } catch (error) {
            toast.error('Failed to load requests');
            navigate(`/workspace?id=${workspaceId}`);
        } finally {
            setLoading(false);
        }
    }, [workspaceId, API_URL, token, navigate]);

    useEffect(() => {
        if (workspaceId) {
            fetchRequests();
        }
    }, [workspaceId, fetchRequests]);

    const handleAction = async (requestId, action) => {
        if (!requestId) {
            toast.error("Invalid Request ID");
            return;
        }

        setProcessingIds(prev => ({ ...prev, [requestId]: action }));
        try {
            await axios.put(`${API_URL}/workspaces/${workspaceId}/requests/${requestId}`, 
                { action },
                { headers: { Authorization: `Bearer ${token}` }}
            );
            
            toast.success(`Request ${action === 'APPROVE' ? 'approved' : 'rejected'}`);
            
            setRequests(prev => prev.filter(req => (req.id || req.request_id) !== requestId));
        } catch (error) {
            toast.error(`Failed to ${action.toLowerCase()} request`);
        } finally {
            setProcessingIds(prev => {
                const newState = { ...prev };
                delete newState[requestId];
                return newState;
            });
        }
    };

    const handleAcceptAll = async () => {
        if (requests.length === 0) return;
        setIsAcceptingAll(true);
        
        try {
            await Promise.all(
                requests.map(req => {
                    const reqId = req.id || req.request_id;
                    return axios.put(`${API_URL}/workspaces/${workspaceId}/requests/${reqId}`, 
                        { action: 'APPROVE' },
                        { headers: { Authorization: `Bearer ${token}` }}
                    );
                })
            );
            toast.success('All requests approved!');
            setRequests([]); 
        } catch (error) {
            toast.error('Some requests failed to approve.');
            fetchRequests(); 
        } finally {
            setIsAcceptingAll(false);
        }
    };

    if (loading) {
        return (
            <div className="h-full flex flex-col items-center justify-center bg-[#0B1120]">
                <ArrowPathIcon className="h-10 w-10 text-[#00C2A8] animate-spin mb-4" />
                <p className="text-[#94A3B8]">Loading queue...</p>
            </div>
        );
    }

    return (
        <div className="h-full flex flex-col bg-[#0B1120] p-6 max-w-5xl mx-auto w-full">
            
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
                <div>
                    <button 
                        onClick={() => navigate(`/workspace?id=${workspaceId}`)}
                        className="flex items-center text-[#94A3B8] hover:text-[#00C2A8] transition-colors text-sm font-medium mb-3"
                    >
                        <ArrowLeftIcon className="h-4 w-4 mr-2" /> Back to Workspace
                    </button>
                    <h1 className="text-3xl font-extrabold text-[#F8FAFC]">Join Requests</h1>
                    <p className="text-[#94A3B8] mt-1">Manage users waiting to join your workspace.</p>
                </div>

                {requests.length > 0 && (
                    <button 
                        onClick={handleAcceptAll}
                        disabled={isAcceptingAll}
                        className="bg-[#00C2A8] hover:bg-[#00A891] text-white px-5 py-2.5 rounded-lg font-medium flex items-center transition-all shadow-lg shadow-[#00C2A8]/20 disabled:opacity-50"
                    >
                        {isAcceptingAll ? (
                            <ArrowPathIcon className="h-5 w-5 mr-2 animate-spin" />
                        ) : (
                            <CheckCircleIcon className="h-5 w-5 mr-2" />
                        )}
                        {isAcceptingAll ? 'Accepting...' : 'Accept All'}
                    </button>
                )}
            </div>

            <div className="bg-[#121A2B] border border-[#273449] rounded-xl overflow-hidden flex-1">
                {requests.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center p-12 text-center">
                        <div className="w-16 h-16 bg-[#0F1724] rounded-full flex items-center justify-center mb-4 border border-[#273449]">
                            <CheckIcon className="h-8 w-8 text-[#00C2A8]" />
                        </div>
                        <h3 className="text-lg font-bold text-[#F8FAFC]">You're all caught up!</h3>
                        <p className="text-[#94A3B8] mt-2">There are no pending requests to join this workspace.</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm text-[#94A3B8]">
                            <thead className="bg-[#0F1724] text-xs uppercase text-[#64748B] border-b border-[#273449]">
                                <tr>
                                    <th className="px-6 py-4 font-semibold">User</th>
                                    <th className="px-6 py-4 font-semibold">Requested On</th>
                                    <th className="px-6 py-4 font-semibold text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {requests.map(req => {
                                    const reqId = req.id || req.request_id;
                                    const isProcessing = !!processingIds[reqId];
                                    const currentAction = processingIds[reqId];
                                    
                                    return (
                                        <tr key={reqId} className="border-b border-[#273449] hover:bg-[#182338]/50 transition-colors">
                                            <td className="px-6 py-4">
                                                <div className="font-medium text-[#F8FAFC]">{req.name}</div>
                                                <div className="text-xs">{req.email}</div>
                                            </td>
                                            <td className="px-6 py-4">
                                                {new Date(req.created_at).toLocaleDateString()}
                                            </td>
                                            <td className="px-6 py-4 text-right flex justify-end gap-2">
                                                <button 
                                                    onClick={() => handleAction(reqId, 'REJECT')}
                                                    disabled={isProcessing || isAcceptingAll}
                                                    className="p-2 text-[#94A3B8] hover:text-[#F43F5E] hover:bg-[#F43F5E]/10 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                                    title="Reject"
                                                >
                                                    {currentAction === 'REJECT' ? (
                                                        <ArrowPathIcon className="h-5 w-5 animate-spin" />
                                                    ) : (
                                                        <XMarkIcon className="h-5 w-5" />
                                                    )}
                                                </button>
                                                <button 
                                                    onClick={() => handleAction(reqId, 'APPROVE')}
                                                    disabled={isProcessing || isAcceptingAll}
                                                    className="p-2 text-[#00C2A8] bg-[#00C2A8]/10 hover:bg-[#00C2A8] hover:text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
                                                >
                                                    {currentAction === 'APPROVE' ? (
                                                        <>
                                                            <ArrowPathIcon className="h-5 w-5 animate-spin" />
                                                            <span className="ml-1 font-medium pr-1">Approving...</span>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <CheckIcon className="h-5 w-5" />
                                                            <span className="ml-1 font-medium pr-1">Approve</span>
                                                        </>
                                                    )}
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
};

export default WorkspaceRequests;