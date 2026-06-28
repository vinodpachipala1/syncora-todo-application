import React, { useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { ArrowPathIcon, CheckCircleIcon, XCircleIcon } from '@heroicons/react/24/outline';

const Join = () => {
    const [searchParams] = useSearchParams();
    const token = searchParams.get('token');
    const navigate = useNavigate();
    const [status, setStatus] = React.useState('loading'); // loading, success, error
    const [errorMsg, setErrorMsg] = React.useState('');

    useEffect(() => {
        const acceptInvite = async () => {
            if (!token) {
                setStatus('error');
                setErrorMsg('No invitation token found in the URL.');
                return;
            }

            const authToken = localStorage.getItem('token');
            
            // Scenario 1: User is NOT logged in.
            if (!authToken) {
                // Save where they were trying to go, then send to login
                localStorage.setItem('redirectAfterLogin', `/join?token=${token}`);
                toast('Please log in to accept your invitation.', { icon: '👋' });
                navigate('/login');
                return;
            }

            // Scenario 2: User IS logged in. Process the token.
            try {
                const API_URL = import.meta.env.VITE_API_URL;
                const res = await axios.post(`${API_URL}/workspaces/join`, 
                    { token }, 
                    { headers: { Authorization: `Bearer ${authToken}` }}
                );
                
                setStatus('success');
                
                // NEW: Handle Universal Link Pending State
                if (res.data.isPending) {
                    toast.success('Request sent successfully!');
                    setTimeout(() => {
                        navigate('/dashboard'); // Go back home!
                    }, 1500);
                    return;
                }

                // Normal direct-invite success
                toast.success(res.data.message || 'Welcome to the team!');
                setTimeout(() => {
                    navigate(`/workspace?id=${res.data.workspaceId}`);
                }, 1500);

            } catch (error) {
                setStatus('error');
                setErrorMsg(error.response?.data?.error || 'Failed to join workspace.');
            }
        };

        acceptInvite();
    }, [token, navigate]);

    return (
        <div className="min-h-screen flex items-center justify-center bg-[#0B1120] px-4">
            <div className="w-full max-w-md bg-[#182338]/75 backdrop-blur-lg p-8 rounded-2xl shadow-2xl border border-white/[0.08] text-center">
                
                {status === 'loading' && (
                    <div className="flex flex-col items-center">
                        <ArrowPathIcon className="h-12 w-12 text-[#8B5CF6] animate-spin mb-4" />
                        <h2 className="text-xl font-bold text-[#F8FAFC]">Joining Workspace...</h2>
                        <p className="text-[#94A3B8] mt-2 text-sm">Verifying your secure invitation.</p>
                    </div>
                )}

                {status === 'success' && (
                    <div className="flex flex-col items-center animate-in zoom-in duration-300">
                        <CheckCircleIcon className="h-16 w-16 text-[#00C2A8] mb-4" />
                        <h2 className="text-xl font-bold text-[#F8FAFC]">Invitation Accepted!</h2>
                        <p className="text-[#94A3B8] mt-2 text-sm">Redirecting you to your new workspace...</p>
                    </div>
                )}

                {status === 'error' && (
                    <div className="flex flex-col items-center">
                        <XCircleIcon className="h-16 w-16 text-[#F43F5E] mb-4" />
                        <h2 className="text-xl font-bold text-[#F8FAFC]">Invitation Failed</h2>
                        <p className="text-[#94A3B8] mt-2 text-sm">{errorMsg}</p>
                        <button 
                            onClick={() => navigate('/dashboard')}
                            className="mt-6 px-6 py-2 bg-[#121A2B] border border-[#273449] text-[#F8FAFC] rounded-lg hover:bg-[#1A2436] transition-colors"
                        >
                            Return to Dashboard
                        </button>
                    </div>
                )}

            </div>
        </div>
    );
};

export default Join;