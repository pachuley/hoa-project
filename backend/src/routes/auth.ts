import express from 'express';
import bcrypt from 'bcryptjs';
import prisma from '../utils/prisma';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from '../utils/jwt';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = express.Router();

// Login
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }

    // Try to find user first
    let user = await prisma.user.findUnique({
      where: { username },
    });

    // If not found, try to find neighbor by email
    if (!user) {
      const neighbor = await prisma.neighbor.findUnique({
        where: { email: username },
      });

      if (!neighbor || !neighbor.password) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const isValid = await bcrypt.compare(password, neighbor.password);
      if (!isValid) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const payload = {
        userId: neighbor.id,
        username: neighbor.email,
        role: 'NEIGHBOR',
      };

      const accessToken = generateAccessToken(payload);
      const refreshToken = generateRefreshToken(payload);

      return res.json({
        accessToken,
        refreshToken,
        user: {
          id: neighbor.id,
          username: neighbor.email,
          role: 'NEIGHBOR',
          firstName: neighbor.firstName,
          lastName: neighbor.lastName,
        },
      });
    }

    // Validate user password
    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const payload = {
      userId: user.id,
      username: user.username,
      role: user.role,
    };

    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken(payload);

    res.json({
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Refresh token
router.post('/refresh', async (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({ error: 'Refresh token is required' });
    }

    const decoded = verifyRefreshToken(refreshToken);
    const newAccessToken = generateAccessToken(decoded);

    res.json({ accessToken: newAccessToken });
  } catch (error) {
    res.status(401).json({ error: 'Invalid refresh token' });
  }
});

// Get current user
router.get('/me', authenticate, async (req: AuthRequest, res) => {
  try {
    if (req.user!.role === 'NEIGHBOR') {
      const neighbor = await prisma.neighbor.findUnique({
        where: { id: req.user!.userId },
        include: { neighborhood: true },
      });

      if (!neighbor) {
        return res.status(404).json({ error: 'User not found' });
      }

      return res.json({
        id: neighbor.id,
        username: neighbor.email,
        role: 'NEIGHBOR',
        firstName: neighbor.firstName,
        lastName: neighbor.lastName,
        neighborhood: neighbor.neighborhood,
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      id: user.id,
      username: user.username,
      role: user.role,
    });
  } catch (error) {
    console.error('Get me error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Set password for neighbor
router.post('/set-password', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const neighbor = await prisma.neighbor.findUnique({
      where: { email },
    });

    if (!neighbor) {
      return res.status(404).json({ error: 'Neighbor not found' });
    }

    if (neighbor.password) {
      return res.status(400).json({ error: 'Password already set' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await prisma.neighbor.update({
      where: { id: neighbor.id },
      data: { password: hashedPassword },
    });

    res.json({ message: 'Password set successfully' });
  } catch (error) {
    console.error('Set password error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
