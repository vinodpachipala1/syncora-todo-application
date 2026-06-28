import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import * as authRepository from '../repositories/authRepository.js';
import * as userRepository from '../repositories/userRepository.js';
import { sendEmail } from '../utils/mailer.js';


// Generate OTP
const generateOTP = () => Math.floor(100000 + Math.random() * 900000).toString();


// Send OTP for User Registration
export const sendOtp = async (req, res) => {
    try {
        let { email, fname } = req.body;
        email = email.toLowerCase().trim();

        const existingUser = await userRepository.findUserByEmail(email);
        if (existingUser) return res.status(400).json({ error: 'Email already registered' });

        const otp = generateOTP();
        const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

        await authRepository.upsertOtp(email, otp, expiresAt);

        const emailHtml = `<h2>Welcome to Syncora!</h2><p>Hi ${fname}, your verification code is: <strong>${otp}</strong></p>`;
        await sendEmail(email, 'Your Syncora OTP', emailHtml);

        res.status(200).json({ msg: 'OTP sent successfully' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to send OTP' });
    }
};


// Verify User OTP
export const verifyOtp = async (req, res) => {
    try {
        let { email, otp } = req.body;
        email = email.toLowerCase().trim();

        const record = await authRepository.findOtpByEmail(email);

        if (!record) return res.status(400).json({ error: 'OTP expired or not found' });
        if (record.otp !== otp) return res.status(400).json({ error: 'Invalid OTP' });
        if (new Date() > new Date(record.expires_at)) return res.status(400).json({ error: 'OTP expired' });

        res.status(200).json({ msg: 'OTP verified successfully' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to verify OTP' });
    }
};


// Register New User
export const registerFinal = async (req, res) => {
    try {
        let { fname, lname, email, password } = req.body;
        email = email.toLowerCase().trim();

        const fullName = `${fname} ${lname}`.trim();

        const salt = await bcrypt.genSalt(10);
        const password_hash = await bcrypt.hash(password, salt);

        const newUser = await userRepository.createUser(fullName, email, password_hash);
        await authRepository.deleteOtp(email);

        const token = jwt.sign({ id: newUser.id }, process.env.JWT_SECRET, { expiresIn: '7d' });
        res.status(201).json({ msg: 'Registration successful', token });
    } catch (error) {
        res.status(500).json({ error: 'Registration failed' });
    }
};


// Authenticate User Login
export const login = async (req, res) => {
    try {
        let { email, password } = req.body;
        email = email.toLowerCase().trim();

        const user = await userRepository.findUserByEmail(email);

        if (!user) return res.status(400).json({ error: 'Invalid credentials' });

        const isMatch = await bcrypt.compare(password, user.password_hash);
        if (!isMatch) return res.status(400).json({ error: 'Invalid credentials' });

        const token = jwt.sign({ id: user.id, name: user.name }, process.env.JWT_SECRET, { expiresIn: '7d' });
        res.status(200).json({ token });
    } catch (error) {
        res.status(500).json({ error: 'Server error during login' });
    }
};


// Login as Guest User
export const guestLogin = async (req, res) => {
    try {
        const guestEmail = 'guest@syncora.app';

        let user = await userRepository.findUserByEmail(guestEmail);

        if (!user) {
            const salt = await bcrypt.genSalt(10);
            const dummyHash = await bcrypt.hash('guest_password_123!', salt);

            user = await userRepository.createUser('Guest Reviewer', guestEmail, dummyHash);
        }

        const token = jwt.sign({ id: user.id, name: user.name }, process.env.JWT_SECRET, { expiresIn: '1d' });
        res.status(200).json({ token, message: 'Logged in as Guest' });

    } catch (error) {
        console.error('Guest Login Error:', error);
        res.status(500).json({ error: 'Server error during guest login' });
    }
};