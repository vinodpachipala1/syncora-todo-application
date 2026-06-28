import pool from '../config/db.js';


// Save or Update OTP
export const upsertOtp = async (email, otp, expiresAt) => {
    const normalizedEmail = email.toLowerCase().trim();

    await pool.query(
        `INSERT INTO otp_codes (email, otp, expires_at) VALUES ($1, $2, $3)
         ON CONFLICT (email) DO UPDATE
         SET otp = EXCLUDED.otp,
             expires_at = EXCLUDED.expires_at`,
        [normalizedEmail, otp, expiresAt]
    );
};


// Get OTP by Email
export const findOtpByEmail = async (email) => {
    const normalizedEmail = email.toLowerCase().trim();

    const result = await pool.query(
        'SELECT otp, expires_at FROM otp_codes WHERE email = $1',
        [normalizedEmail]
    );

    return result.rows[0];
};


// Delete OTP
export const deleteOtp = async (email) => {
    const normalizedEmail = email.toLowerCase().trim();

    await pool.query(
        'DELETE FROM otp_codes WHERE email = $1',
        [normalizedEmail]
    );
};