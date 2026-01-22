import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import authRoutes from './routes/auth';
import userRoutes from './routes/users';
import neighborhoodRoutes from './routes/neighborhoods';
import neighborRoutes from './routes/neighbors';
import ruleRoutes from './routes/rules';
import bulletinRoutes from './routes/bulletins';
import requestRoutes from './routes/requests';
import billRoutes from './routes/bills';
import contractorRoutes from './routes/contractors';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3005;

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/neighborhoods', neighborhoodRoutes);
app.use('/api/neighbors', neighborRoutes);
app.use('/api/rules', ruleRoutes);
app.use('/api/bulletins', bulletinRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/bills', billRoutes);
app.use('/api/contractors', contractorRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
