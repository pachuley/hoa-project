import express from 'express';
import prisma from '../utils/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';
import { upload } from '../middleware/upload';

const router = express.Router();

router.use(authenticate);

// Get contractors (filtered by neighborhood)
router.get('/', async (req: AuthRequest, res) => {
  try {
    const neighborhoodId = req.query.neighborhoodId as string;

    let neighborhoodIds: string[] = [];

    if (req.user!.role === 'SUPERADMIN') {
      if (neighborhoodId) {
        neighborhoodIds = [neighborhoodId];
      } else {
        const neighborhoods = await prisma.neighborhood.findMany({
          where: { deletedAt: null },
          select: { id: true },
        });
        neighborhoodIds = neighborhoods.map(n => n.id);
      }
    } else if (req.user!.role === 'ADMINISTRATOR') {
      const neighborhoods = await prisma.neighborhood.findMany({
        where: { createdById: req.user!.userId, deletedAt: null },
        select: { id: true },
      });
      neighborhoodIds = neighborhoods.map(n => n.id);
      
      if (neighborhoodId && neighborhoodIds.includes(neighborhoodId)) {
        neighborhoodIds = [neighborhoodId];
      }
    } else if (req.user!.role === 'HOA_PRESIDENT') {
      const neighborhood = await prisma.neighborhood.findFirst({
        where: { createdById: req.user!.userId, deletedAt: null },
      });
      if (neighborhood) {
        neighborhoodIds = [neighborhood.id];
      } else {
        return res.json([]);
      }
    } else if (req.user!.role === 'NEIGHBOR') {
      const neighbor = await prisma.neighbor.findUnique({
        where: { id: req.user!.userId },
      });
      if (neighbor) {
        neighborhoodIds = [neighbor.neighborhoodId];
      } else {
        return res.json([]);
      }
    } else {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const contractors = await prisma.contractor.findMany({
      where: {
        neighborhoods: {
          some: {
            neighborhoodId: { in: neighborhoodIds },
          },
        },
      },
      include: {
        neighborhoods: {
          include: { neighborhood: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json(contractors);
  } catch (error) {
    console.error('Get contractors error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create contractor
router.post('/', upload.single('image'), async (req: AuthRequest, res) => {
  try {
    if (req.user!.role === 'NEIGHBOR') {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const { name, certifications, phone, email, description, neighborhoodIds } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Name is required' });
    }

    const neighborhoodIdsArray = JSON.parse(neighborhoodIds || '[]');
    if (!Array.isArray(neighborhoodIdsArray) || neighborhoodIdsArray.length === 0) {
      return res.status(400).json({ error: 'At least one neighborhood is required' });
    }

    // Verify neighborhood permissions
    for (const nId of neighborhoodIdsArray) {
      const neighborhood = await prisma.neighborhood.findUnique({
        where: { id: nId },
      });

      if (!neighborhood || neighborhood.deletedAt) {
        return res.status(404).json({ error: `Neighborhood ${nId} not found` });
      }

      if (req.user!.role === 'ADMINISTRATOR' && neighborhood.createdById !== req.user!.userId) {
        return res.status(403).json({ error: 'Forbidden' });
      }
      if (req.user!.role === 'HOA_PRESIDENT' && neighborhood.createdById !== req.user!.userId) {
        return res.status(403).json({ error: 'Forbidden' });
      }
    }

    const certificationsArray = certifications ? (Array.isArray(certifications) ? certifications : JSON.parse(certifications)) : [];
    const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;

    const contractor = await prisma.contractor.create({
      data: {
        name,
        imageUrl,
        certifications: certificationsArray,
        phone,
        email,
        description,
        neighborhoods: {
          create: neighborhoodIdsArray.map((nId: string) => ({
            neighborhoodId: nId,
          })),
        },
      },
      include: {
        neighborhoods: {
          include: { neighborhood: true },
        },
      },
    });

    res.status(201).json(contractor);
  } catch (error) {
    console.error('Create contractor error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update contractor
router.put('/:id', upload.single('image'), async (req: AuthRequest, res) => {
  try {
    if (req.user!.role === 'NEIGHBOR') {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const { id } = req.params;
    const { name, certifications, phone, email, description } = req.body;

    const contractor = await prisma.contractor.findUnique({
      where: { id },
      include: {
        neighborhoods: {
          include: { neighborhood: true },
        },
      },
    });

    if (!contractor) {
      return res.status(404).json({ error: 'Contractor not found' });
    }

    // Check permissions
    const hasPermission = contractor.neighborhoods.some(cn => {
      if (req.user!.role === 'SUPERADMIN') return true;
      if (req.user!.role === 'ADMINISTRATOR' && cn.neighborhood.createdById === req.user!.userId) return true;
      if (req.user!.role === 'HOA_PRESIDENT' && cn.neighborhood.createdById === req.user!.userId) return true;
      return false;
    });

    if (!hasPermission) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const updateData: any = {};
    if (name) updateData.name = name;
    if (certifications !== undefined) {
      updateData.certifications = Array.isArray(certifications) ? certifications : JSON.parse(certifications || '[]');
    }
    if (phone !== undefined) updateData.phone = phone;
    if (email !== undefined) updateData.email = email;
    if (description !== undefined) updateData.description = description;
    if (req.file) updateData.imageUrl = `/uploads/${req.file.filename}`;

    const updated = await prisma.contractor.update({
      where: { id },
      data: updateData,
      include: {
        neighborhoods: {
          include: { neighborhood: true },
        },
      },
    });

    res.json(updated);
  } catch (error) {
    console.error('Update contractor error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete contractor
router.delete('/:id', async (req: AuthRequest, res) => {
  try {
    if (req.user!.role === 'NEIGHBOR') {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const { id } = req.params;

    const contractor = await prisma.contractor.findUnique({
      where: { id },
      include: {
        neighborhoods: {
          include: { neighborhood: true },
        },
      },
    });

    if (!contractor) {
      return res.status(404).json({ error: 'Contractor not found' });
    }

    // Check permissions
    const hasPermission = contractor.neighborhoods.some(cn => {
      if (req.user!.role === 'SUPERADMIN') return true;
      if (req.user!.role === 'ADMINISTRATOR' && cn.neighborhood.createdById === req.user!.userId) return true;
      if (req.user!.role === 'HOA_PRESIDENT' && cn.neighborhood.createdById === req.user!.userId) return true;
      return false;
    });

    if (!hasPermission) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    await prisma.contractor.delete({
      where: { id },
    });

    res.json({ message: 'Contractor deleted successfully' });
  } catch (error) {
    console.error('Delete contractor error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
