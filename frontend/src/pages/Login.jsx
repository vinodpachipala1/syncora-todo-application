import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isGuestLoading, setIsGuestLoading] = useState(false);
  const navigate = useNavigate();
  const API_URL = import.meta.env.VITE_API_URL;

  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const response = await axios.post(`${API_URL}/auth/login`, { email, password });
      localStorage.setItem('token', response.data.token);
      toast.success('Welcome back!');
      
      // --- NEW: REDIRECT LOGIC ---
      const redirectUrl = localStorage.getItem('redirectAfterLogin');
      if (redirectUrl) {
          localStorage.removeItem('redirectAfterLogin');
          navigate(redirectUrl);
      } else {
          navigate('/dashboard'); 
      }
      
    } catch (error) {
      toast.error(error.response?.data?.message || 'Login failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGuestLogin = async () => {
    setIsGuestLoading(true);
    try {
      const response = await axios.get(`${API_URL}/auth/guest`);
      localStorage.setItem('token', response.data.token);
      toast.success('Logged in as Guest');
      
      // --- NEW: REDIRECT LOGIC ---
      const redirectUrl = localStorage.getItem('redirectAfterLogin');
      if (redirectUrl) {
          localStorage.removeItem('redirectAfterLogin');
          navigate(redirectUrl);
      } else {
          navigate('/dashboard');
      }

    } catch (error) {
      toast.error('Guest login failed');
    } finally {
      setIsGuestLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0B1120] px-4 py-6 sm:px-6 lg:px-8">
      <div className="w-full max-w-md bg-[#182338]/75 backdrop-blur-lg p-6 sm:p-8 rounded-2xl shadow-2xl border border-white/[0.08]">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-gradient-to-br from-[#00C2A8] to-[#8B5CF6] rounded-xl mb-4 shadow-lg shadow-[#00C2A8]/20">
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-[#F8FAFC]">Syncora</h2>
          <p className="mt-2 text-sm text-[#94A3B8]">Organize Your Work. Together or Solo.</p>
        </div>
        
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#94A3B8] mb-1.5">Email</label>
            <input 
              type="email" 
              placeholder="name@company.com" 
              value={email} 
              onChange={(e) => setEmail(e.target.value)} 
              required 
              disabled={isLoading}
              className="w-full px-3 sm:px-4 py-2.5 rounded-lg bg-[#121A2B] border border-[#273449] focus:border-[#00C2A8] focus:ring-2 focus:ring-[#00C2A8]/15 outline-none transition-all text-[#F8FAFC] placeholder-[#94A3B8] text-sm disabled:opacity-50 disabled:cursor-not-allowed"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#94A3B8] mb-1.5">Password</label>
            <input 
              type="password" 
              placeholder="Enter your password" 
              value={password} 
              onChange={(e) => setPassword(e.target.value)} 
              required 
              disabled={isLoading}
              className="w-full px-3 sm:px-4 py-2.5 rounded-lg bg-[#121A2B] border border-[#273449] focus:border-[#00C2A8] focus:ring-2 focus:ring-[#00C2A8]/15 outline-none transition-all text-[#F8FAFC] placeholder-[#94A3B8] text-sm disabled:opacity-50 disabled:cursor-not-allowed"
            />
          </div>
          <button 
            type="submit" 
            disabled={isLoading}
            className="w-full py-2.5 px-4 bg-gradient-to-r from-[#00C2A8] to-[#00C2A8] hover:to-[#8B5CF6] text-white font-medium rounded-lg shadow-lg shadow-[#00C2A8]/20 transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-[#00C2A8] focus:ring-offset-2 focus:ring-offset-[#182338] active:scale-[0.98] hover:scale-[1.02] disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:scale-100 disabled:hover:to-[#00C2A8] flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <>
                <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Signing in...
              </>
            ) : (
              'Sign in'
            )}
          </button>
        </form>

        <div className="mt-6 flex items-center justify-center">
          <div className="border-t border-[#273449] w-full"></div>
          <span className="bg-[#182338]/75 backdrop-blur-lg px-4 text-sm text-[#94A3B8]">or</span>
          <div className="border-t border-[#273449] w-full"></div>
        </div>

        <button 
          onClick={handleGuestLogin} 
          disabled={isGuestLoading || isLoading}
          className="mt-6 w-full py-2.5 px-4 bg-[#121A2B] hover:bg-[#1A2436] border border-[#273449] text-[#94A3B8] hover:text-[#F8FAFC] font-medium rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[#00C2A8] focus:ring-offset-2 focus:ring-offset-[#182338] active:scale-[0.98] hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 disabled:hover:bg-[#121A2B] disabled:hover:text-[#94A3B8] flex items-center justify-center gap-2"
        >
          {isGuestLoading ? (
            <>
              <svg className="animate-spin h-5 w-5 text-[#94A3B8]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Loading demo...
            </>
          ) : (
            'Continue as Guest'
          )}
        </button>

        <p className="mt-8 text-center text-sm text-[#94A3B8]">
          Don't have an account? <Link to="/register" className="font-medium text-[#00C2A8] hover:text-[#38BDF8] transition-colors">Create one</Link>
        </p>
      </div>
    </div>
  );
};

export default Login;