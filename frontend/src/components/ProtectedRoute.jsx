import React, { useState, useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import axios from 'axios';
import { ArrowPathIcon } from '@heroicons/react/24/outline';


// Protect Private Routes
const ProtectedRoute = () => {
    const [isAuthorized, setIsAuthorized] = useState(null);
    const location = useLocation();

    useEffect(() => {
        const verifyToken = async () => {
            const token = localStorage.getItem('token');

            if (!token) {
                setIsAuthorized(false);
                return;
            }

            try {
                const API_URL = import.meta.env.VITE_API_URL;

                await axios.get(`${API_URL}/auth/verify`, {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                });

                setIsAuthorized(true);
            } catch (error) {
                console.error('Token verification failed:', error);
                localStorage.removeItem('token');
                setIsAuthorized(false);
            }
        };

        verifyToken();
    }, [location.pathname]);

    if (isAuthorized === null) {
        return (
            <div className="h-screen w-full flex flex-col items-center justify-center bg-[#0B1120]">
                <ArrowPathIcon className="h-10 w-10 text-[#00C2A8] animate-spin mb-4" />
                <p className="text-[#94A3B8] font-medium tracking-wide animate-pulse">
                    Verifying secure session...
                </p>
            </div>
        );
    }

    if (isAuthorized === false) {
        return <Navigate to="/login" replace />;
    }

    return <Outlet />;
};

export default ProtectedRoute;