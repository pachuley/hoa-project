import express from 'express';
import prisma from '../utils/prisma';
import { authenticate, requireRole, AuthRequest } from '../middleware/auth';

const router = express.Router();

router.use(authenticate);

// Get neighborhoods (filtered by role)
router.get('/', async (req: AuthRequest, res) => {
  try {
    let neighborhoods;

    if (req.user!.role === 'SUPERADMIN') {
      // SuperAdmin can see all neighborhoods
      const { neighborhoodId } = req.query;
      if (neighborhoodId) {
        neighborhoods = await prisma.neighborhood.findMany({
          where: { id: neighborhoodId as string, deletedAt: null },
        });
      } else {
        neighborhoods = await prisma.neighborhood.findMany({
          where: { deletedAt: null },
          orderBy: { createdAt: 'desc' },
        });
      }
    } else if (req.user!.role === 'ADMINISTRATOR') {
      // Administrator can only see neighborhoods they created
      const { neighborhoodId } = req.query;
      if (neighborhoodId) {
        neighborhoods = await prisma.neighborhood.findMany({
          where: {
            id: neighborhoodId as string,
            createdById: req.user!.userId,
            deletedAt: null,
          },
        });
      } else {
        neighborhoods = await prisma.neighborhood.findMany({
          where: {
            createdById: req.user!.userId,
            deletedAt: null,
          },
          orderBy: { createdAt: 'desc' },
        });
      }
    } else if (req.user!.role === 'HOA_PRESIDENT') {
      // HOA President can only see their one neighborhood
      neighborhoods = await prisma.neighborhood.findMany({
        where: {
          createdById: req.user!.userId,
          deletedAt: null,
        },
        orderBy: { createdAt: 'desc' },
      });
    } else {
      return res.status(403).json({ error: 'Forbidden' });
    }

    res.json(neighborhoods);
  } catch (error) {
    console.error('Get neighborhoods error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create neighborhood (Administrator and HOA President)
router.post('/', requireRole('ADMINISTRATOR', 'HOA_PRESIDENT'), async (req: AuthRequest, res) => {
  try {
    const { name, address, latitude, longitude, adminName, adminEmail, adminPhone } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Name is required' });
    }

    // HOA President can only create one neighborhood
    if (req.user!.role === 'HOA_PRESIDENT') {
      const existing = await prisma.neighborhood.findFirst({
        where: {
          createdById: req.user!.userId,
          deletedAt: null,
        },
      });

      if (existing) {
        return res.status(400).json({ error: 'HOA President can only create one neighborhood' });
      }
    }

    const neighborhood = await prisma.neighborhood.create({
      data: {
        name,
        address,
        latitude: latitude ? parseFloat(latitude) : null,
        longitude: longitude ? parseFloat(longitude) : null,
        adminName,
        adminEmail,
        adminPhone,
        createdById: req.user!.userId,
      },
    });

    res.status(201).json(neighborhood);
  } catch (error) {
    console.error('Create neighborhood error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update neighborhood
router.put('/:id', requireRole('ADMINISTRATOR', 'HOA_PRESIDENT'), async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const { name, address, latitude, longitude, adminName, adminEmail, adminPhone } = req.body;

    const neighborhood = await prisma.neighborhood.findUnique({
      where: { id },
    });

    if (!neighborhood || neighborhood.deletedAt) {
      return res.status(404).json({ error: 'Neighborhood not found' });
    }

    // Check permissions
    if (req.user!.role === 'ADMINISTRATOR' && neighborhood.createdById !== req.user!.userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    if (req.user!.role === 'HOA_PRESIDENT' && neighborhood.createdById !== req.user!.userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const updated = await prisma.neighborhood.update({
      where: { id },
      data: {
        name,
        address,
        latitude: latitude ? parseFloat(latitude) : null,
        longitude: longitude ? parseFloat(longitude) : null,
        adminName,
        adminEmail,
        adminPhone,
      },
    });

    res.json(updated);
  } catch (error) {
    console.error('Update neighborhood error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Soft delete neighborhood
router.delete('/:id', requireRole('ADMINISTRATOR', 'HOA_PRESIDENT'), async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;

    const neighborhood = await prisma.neighborhood.findUnique({
      where: { id },
    });

    if (!neighborhood || neighborhood.deletedAt) {
      return res.status(404).json({ error: 'Neighborhood not found' });
    }

    // Check permissions
    if (req.user!.role === 'ADMINISTRATOR' && neighborhood.createdById !== req.user!.userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    if (req.user!.role === 'HOA_PRESIDENT' && neighborhood.createdById !== req.user!.userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    await prisma.neighborhood.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    res.json({ message: 'Neighborhood deleted successfully' });
  } catch (error) {
    console.error('Delete neighborhood error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
