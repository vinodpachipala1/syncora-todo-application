import axios from 'axios';
import dotenv from "dotenv";
dotenv.config();
export const sendEmail = async (to, subject, html) => {
  const API_KEY = process.env.API_KEY;
  const SENDER_EMAIL = process.env.SENDER_EMAIL;
  console.log(SENDER_EMAIL)
  try {
    await axios.post(
      'https://api.brevo.com/v3/smtp/email',
      {
        sender: { name: "Syncora Tasks", email: SENDER_EMAIL},
        to: [{ email: to }],
        subject: subject,
        htmlContent: html,
      },
      {
        headers: {
          'accept': 'application/json',
          'api-key': API_KEY,
          'content-type': 'application/json',
        },
      }
    );
    console.log(`✅ Email sent to ${to}`);
  } catch (error) {
    console.error("❌ Email Failed:", error.response ? error.response.data : error.message);
    throw new Error("Failed to send email");
  }
};