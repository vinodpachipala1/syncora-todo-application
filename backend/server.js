import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import todoRoutes from './routes/todos.js';
import db from './config/db.js';
import createTables from './config/initDb.js';
import authRoutes from './routes/auth.js';
import commentRoutes from './routes/comments.js';
import workspaceRoutes from './routes/workspaces.js';

dotenv.config();

const app = express();

// Middleware
app.use(cors({
    origin: process.env.FRONTEND_URL,
    credentials: true
}));

app.use(express.json());

createTables();

// Health Check Route
app.get('/api/health', (req, res) => {
    res.status(200).json({status: 'OK', message: 'Server and Database are live.'});
});


// Mount Routes
app.use('/api/auth', authRoutes);
app.use('/api/todos', todoRoutes);
app.use('/api/comments', commentRoutes);
app.use('/api/workspaces', workspaceRoutes);
// app.use('/api/todos', todoRoutes);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server running on ${PORT}`);
});