import express from 'express';
import { sendOtp, verifyOtp, registerFinal, login, guestLogin } from '../controllers/authController.js';
import { authenticate } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.post('/send-otp', sendOtp);
router.post('/verify-otp', verifyOtp);
router.post('/register', registerFinal);
router.post('/login', login);
router.get('/guest', guestLogin);

router.get('/verify', authenticate, (req, res) => {
    res.status(200).json({ 
        valid: true, 
        user: { id: req.user.id, email: req.user.email } 
    });
});

export default router;