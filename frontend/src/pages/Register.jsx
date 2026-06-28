import React, { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate, Link } from "react-router-dom";
import toast from 'react-hot-toast';
import { UserIcon, EnvelopeIcon, LockClosedIcon, EyeIcon, EyeSlashIcon, ArrowPathIcon, CheckCircleIcon } from '@heroicons/react/24/solid';

const Register = () => {
    const navigate = useNavigate();
    const API_URL = import.meta.env.VITE_API_URL;

    const [regData, SetRegData] = useState({ fname: "", lname: "", email: "", password: "", confirmPassword: "" });
    const [errors, SetErrors] = useState({});
    
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [RegbtnLoading, SetButtonLoad] = useState(false);
    const [err, setErr] = useState("");
    
    // OTP States
    const [otp, setOtp] = useState("");
    const [showOtpModal, setShowOtpModal] = useState(false);
    const [otpLoading, setOtpLoading] = useState(false);
    const [tempUserData, setTempUserData] = useState(null);
    const [resendLoading, setResendLoading] = useState(false);
    const [resendCooldown, setResendCooldown] = useState(0);

    const handleOnChange = (e) => {
        const { name, value } = e.target;
        SetRegData(prev => ({ ...prev, [name]: value }));
        SetErrors(prev => ({ ...prev, [name]: "" }));
        setErr("");
    };

    const handleOtpChange = (e) => {
        const value = e.target.value;
        if (/^\d*$/.test(value) && value.length <= 6) setOtp(value);
    };

    const verifyInputs = () => {
        let isValid = true;
        let newErrors = {};

        if (!/^[A-Za-z]{2,}$/.test(regData.fname)) { newErrors.fname = "Min 2 letters required"; isValid = false; }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regData.email)) { newErrors.email = "Invalid email"; isValid = false; }
        if (regData.password.length < 6) { newErrors.password = "Min 6 characters required"; isValid = false; }
        if (regData.password !== regData.confirmPassword) { newErrors.confirmPassword = "Passwords do not match"; isValid = false; }

        SetErrors(newErrors);
        return isValid;
    };

    const handleRegisterSubmit = async (e) => {
        e.preventDefault();
        if (!verifyInputs()) return;
        
        SetButtonLoad(true);
        try {
            await axios.post(`${API_URL}/auth/send-otp`, {
                email: regData.email,
                fname: regData.fname
            });
            
            setTempUserData({ ...regData });
            setShowOtpModal(true);
            toast.success("OTP sent successfully!");
            setResendCooldown(30);
        } catch (error) {
            setErr(error.response?.data?.error || "Failed to send OTP");
        } finally {
            SetButtonLoad(false);
        }
    };

    const verifyOtp = async () => {
        if (otp.length !== 6) { setErr("Enter 6-digit OTP"); return; }

        setOtpLoading(true);
        setErr("");
        try {
            await axios.post(`${API_URL}/auth/verify-otp`, { email: tempUserData.email, otp });
            const registerRes = await axios.post(`${API_URL}/auth/register`, tempUserData);
            localStorage.setItem('token', registerRes.data.token);
            toast.success("Welcome to Syncora!");
            setShowOtpModal(false);
            navigate("/dashboard");
        } catch (error) {
            setErr(error.response?.data?.error || "Invalid OTP");
        } finally {
            setOtpLoading(false);
        }
    };

    const resendOtp = async () => {
        if (resendCooldown > 0) return;
        setResendLoading(true);
        setErr("");
        try {
            await axios.post(`${API_URL}/auth/send-otp`, { email: tempUserData.email, fname: tempUserData.fname });
            toast.success("New OTP sent!");
            setOtp("");
            setResendCooldown(30);
        } catch (error) {
            setErr("Failed to resend OTP");
        } finally {
            setResendLoading(false);
        }
    };

    useEffect(() => {
        let timer;
        if (resendCooldown > 0) { timer = setTimeout(() => setResendCooldown(resendCooldown - 1), 1000); }
        return () => clearTimeout(timer);
    }, [resendCooldown]);

    return (
        <div className="min-h-screen bg-[#0B1120] flex items-center justify-center p-4">
            
            {/* Main Form */}
            <div className="bg-[#182338]/75 backdrop-blur-lg w-full max-w-md p-6 sm:p-8 rounded-2xl shadow-2xl border border-white/[0.08]">
                <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center w-12 h-12 bg-gradient-to-br from-[#00C2A8] to-[#8B5CF6] rounded-xl mb-4 shadow-lg shadow-[#00C2A8]/20">
                        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                        </svg>
                    </div>
                    <h2 className="text-2xl font-bold text-[#F8FAFC]">Join Syncora</h2>
                    <p className="mt-2 text-sm text-[#94A3B8]">Organize Your Work. Together or Solo.</p>
                </div>

                <form className="space-y-4">
                    <div className="flex space-x-4">
                        <div className="w-1/2 relative">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <UserIcon className="h-5 w-5 text-[#94A3B8]" />
                            </div>
                            <input 
                                type="text" 
                                name="fname" 
                                placeholder="First Name" 
                                value={regData.fname} 
                                onChange={handleOnChange}
                                disabled={RegbtnLoading}
                                className="w-full pl-10 pr-3 py-2.5 rounded-lg bg-[#121A2B] border border-[#273449] focus:border-[#00C2A8] focus:ring-2 focus:ring-[#00C2A8]/15 outline-none transition-all text-[#F8FAFC] placeholder-[#94A3B8] text-sm disabled:opacity-50 disabled:cursor-not-allowed" 
                            />
                            {errors.fname && <p className="text-[#F43F5E] text-xs mt-1">{errors.fname}</p>}
                        </div>
                        <div className="w-1/2 relative">
                            <input 
                                type="text" 
                                name="lname" 
                                placeholder="Last Name" 
                                value={regData.lname} 
                                onChange={handleOnChange}
                                disabled={RegbtnLoading}
                                className="w-full px-3 py-2.5 rounded-lg bg-[#121A2B] border border-[#273449] focus:border-[#00C2A8] focus:ring-2 focus:ring-[#00C2A8]/15 outline-none transition-all text-[#F8FAFC] placeholder-[#94A3B8] text-sm disabled:opacity-50 disabled:cursor-not-allowed" 
                            />
                        </div>
                    </div>

                    <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <EnvelopeIcon className="h-5 w-5 text-[#94A3B8]" />
                        </div>
                        <input 
                            type="email" 
                            name="email" 
                            placeholder="Email Address" 
                            value={regData.email} 
                            onChange={handleOnChange}
                            disabled={RegbtnLoading}
                            className="w-full pl-10 pr-3 py-2.5 rounded-lg bg-[#121A2B] border border-[#273449] focus:border-[#00C2A8] focus:ring-2 focus:ring-[#00C2A8]/15 outline-none transition-all text-[#F8FAFC] placeholder-[#94A3B8] text-sm disabled:opacity-50 disabled:cursor-not-allowed" 
                        />
                        {errors.email && <p className="text-[#F43F5E] text-xs mt-1">{errors.email}</p>}
                    </div>

                    <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <LockClosedIcon className="h-5 w-5 text-[#94A3B8]" />
                        </div>
                        <input 
                            type={showPassword ? "text" : "password"} 
                            name="password" 
                            placeholder="Password" 
                            value={regData.password} 
                            onChange={handleOnChange}
                            disabled={RegbtnLoading}
                            className="w-full pl-10 pr-10 py-2.5 rounded-lg bg-[#121A2B] border border-[#273449] focus:border-[#00C2A8] focus:ring-2 focus:ring-[#00C2A8]/15 outline-none transition-all text-[#F8FAFC] placeholder-[#94A3B8] text-sm disabled:opacity-50 disabled:cursor-not-allowed" 
                        />
                        <button 
                            type="button" 
                            className="absolute inset-y-0 right-0 pr-3 flex items-center" 
                            onClick={() => setShowPassword(!showPassword)}
                        >
                            {showPassword ? 
                                <EyeSlashIcon className="h-5 w-5 text-[#94A3B8] hover:text-[#F8FAFC] transition-colors" /> : 
                                <EyeIcon className="h-5 w-5 text-[#94A3B8] hover:text-[#F8FAFC] transition-colors" />
                            }
                        </button>
                        {errors.password && <p className="text-[#F43F5E] text-xs mt-1">{errors.password}</p>}
                    </div>

                    <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <LockClosedIcon className="h-5 w-5 text-[#94A3B8]" />
                        </div>
                        <input 
                            type={showConfirmPassword ? "text" : "password"} 
                            name="confirmPassword" 
                            placeholder="Confirm Password" 
                            value={regData.confirmPassword} 
                            onChange={handleOnChange}
                            disabled={RegbtnLoading}
                            className="w-full pl-10 pr-10 py-2.5 rounded-lg bg-[#121A2B] border border-[#273449] focus:border-[#00C2A8] focus:ring-2 focus:ring-[#00C2A8]/15 outline-none transition-all text-[#F8FAFC] placeholder-[#94A3B8] text-sm disabled:opacity-50 disabled:cursor-not-allowed" 
                        />
                        <button 
                            type="button" 
                            className="absolute inset-y-0 right-0 pr-3 flex items-center" 
                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        >
                            {showConfirmPassword ? 
                                <EyeSlashIcon className="h-5 w-5 text-[#94A3B8] hover:text-[#F8FAFC] transition-colors" /> : 
                                <EyeIcon className="h-5 w-5 text-[#94A3B8] hover:text-[#F8FAFC] transition-colors" />
                            }
                        </button>
                        {errors.confirmPassword && <p className="text-[#F43F5E] text-xs mt-1">{errors.confirmPassword}</p>}
                    </div>

                    {err && <div className="text-center text-[#F43F5E] text-sm bg-[#F43F5E]/10 rounded-lg py-2">{err}</div>}

                    <button 
                        type="submit" 
                        disabled={RegbtnLoading} 
                        onClick={handleRegisterSubmit}
                        className="w-full py-2.5 px-4 bg-gradient-to-r from-[#00C2A8] to-[#00C2A8] hover:to-[#8B5CF6] text-white font-medium rounded-lg shadow-lg shadow-[#00C2A8]/20 transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-[#00C2A8] focus:ring-offset-2 focus:ring-offset-[#182338] active:scale-[0.98] hover:scale-[1.02] disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:scale-100 disabled:hover:to-[#00C2A8] flex items-center justify-center gap-2"
                    >
                        {RegbtnLoading ? (
                            <>
                                <ArrowPathIcon className="animate-spin h-5 w-5" />
                                Creating Account...
                            </>
                        ) : (
                            'Create Account'
                        )}
                    </button>
                </form>

                <p className="text-sm text-[#94A3B8] text-center mt-6">
                    Already have an account? <Link to="/login" className="font-medium text-[#00C2A8] hover:text-[#38BDF8] transition-colors">Sign in</Link>
                </p>
            </div>

            {/* OTP Modal */}
            {showOtpModal && (
                <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
                    <div className="bg-[#182338] w-full max-w-sm p-6 sm:p-8 rounded-2xl shadow-2xl border border-white/[0.08] text-center">
                        <CheckCircleIcon className="h-14 w-14 text-[#22C55E] mx-auto mb-4" />
                        <h2 className="text-2xl font-bold text-[#F8FAFC]">Verify Email</h2>
                        <p className="text-[#94A3B8] mt-2 mb-6 text-sm">
                            We sent a 6-digit code to <br/>
                            <span className="font-semibold text-[#F8FAFC]">{tempUserData?.email}</span>
                        </p>

                        <input 
                            type="text" 
                            value={otp} 
                            onChange={handleOtpChange} 
                            placeholder="000000" 
                            maxLength={6}
                            className="w-full text-center text-3xl tracking-widest font-mono py-3 rounded-lg bg-[#121A2B] border-2 border-[#273449] focus:border-[#00C2A8] text-[#F8FAFC] outline-none mb-4 transition-all" 
                        />

                        {err && <p className="text-[#F43F5E] text-sm mb-4 bg-[#F43F5E]/10 rounded-lg py-2">{err}</p>}

                        <button 
                            onClick={verifyOtp} 
                            disabled={otpLoading}
                            className="w-full py-2.5 px-4 bg-gradient-to-r from-[#22C55E] to-[#22C55E] hover:to-[#16A34A] text-white font-medium rounded-lg shadow-lg shadow-[#22C55E]/20 transition-all duration-300 flex justify-center items-center mb-4 active:scale-[0.98] hover:scale-[1.02] disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:scale-100 disabled:hover:to-[#22C55E] gap-2"
                        >
                            {otpLoading ? (
                                <>
                                    <ArrowPathIcon className="animate-spin h-5 w-5" />
                                    Verifying...
                                </>
                            ) : (
                                'Verify & Login'
                            )}
                        </button>

                        <button 
                            onClick={resendOtp} 
                            disabled={resendLoading || resendCooldown > 0}
                            className="text-sm text-[#94A3B8] hover:text-[#00C2A8] font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {resendCooldown > 0 ? `Resend OTP in ${resendCooldown}s` : "Resend OTP"}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Register;