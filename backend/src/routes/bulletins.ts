import express from 'express';
import prisma from '../utils/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';
import { upload } from '../middleware/upload';

const router = express.Router();

router.use(authenticate);

// Get bulletins (filtered by neighborhood)
router.get('/', async (req: AuthRequest, res) => {
  try {
    const neighborhoodId = req.query.neighborhoodId as string;
    const status = req.query.status as string;

    let where: any = { deletedAt: null };
    
    if (status) {
      where.status = status;
    }
    
    // Filter by neighborhood based on role
    if (req.user!.role === 'SUPERADMIN') {
      if (neighborhoodId) {
        where.neighborhoodId = neighborhoodId;
      }
    } else if (req.user!.role === 'ADMINISTRATOR') {
      const neighborhoods = await prisma.neighborhood.findMany({
        where: { createdById: req.user!.userId, deletedAt: null },
        select: { id: true },
      });
      const neighborhoodIds = neighborhoods.map(n => n.id);
      
      if (neighborhoodId && neighborhoodIds.includes(neighborhoodId)) {
        where.neighborhoodId = neighborhoodId;
      } else {
        where.neighborhoodId = { in: neighborhoodIds };
      }
    } else if (req.user!.role === 'HOA_PRESIDENT') {
      const neighborhood = await prisma.neighborhood.findFirst({
        where: { createdById: req.user!.userId, deletedAt: null },
      });
      if (neighborhood) {
        where.neighborhoodId = neighborhood.id;
      } else {
        return res.json([]);
      }
    } else if (req.user!.role === 'NEIGHBOR') {
      // Neighbors can only see bulletins from their neighborhood
      const neighbor = await prisma.neighbor.findUnique({
        where: { id: req.user!.userId },
      });
      if (neighbor) {
        where.neighborhoodId = neighbor.neighborhoodId;
        where.status = 'ACTIVE'; // Neighbors only see active bulletins
      } else {
        return res.json([]);
      }
    } else {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const bulletins = await prisma.bulletin.findMany({
      where,
      include: { neighborhood: true },
      orderBy: [
        { date: 'desc' },
        { createdAt: 'desc' },
      ],
    });

    res.json(bulletins);
  } catch (error) {
    console.error('Get bulletins error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create bulletin
router.post('/', upload.array('images', 10), async (req: AuthRequest, res) => {
  try {
    const { title, description, phoneNumber, date, time, status, neighborhoodId } = req.body;

    if (!title || !neighborhoodId) {
      return res.status(400).json({ error: 'Title and neighborhood are required' });
    }

    const neighborhood = await prisma.neighborhood.findUnique({
      where: { id: neighborhoodId },
    });

    if (!neighborhood || neighborhood.deletedAt) {
      return res.status(404).json({ error: 'Neighborhood not found' });
    }

    if (req.user!.role === 'ADMINISTRATOR' && neighborhood.createdById !== req.user!.userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    if (req.user!.role === 'HOA_PRESIDENT' && neighborhood.createdById !== req.user!.userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const images = (req.files as Express.Multer.File[])?.map(file => `/uploads/${file.filename}`) || [];

    const bulletin = await prisma.bulletin.create({
      data: {
        title,
        description,
        images,
        phoneNumber,
        date: date ? new Date(date) : null,
        time,
        status: status || 'ACTIVE',
        neighborhoodId,
      },
      include: { neighborhood: true },
    });

    res.status(201).json(bulletin);
  } catch (error) {
    console.error('Create bulletin error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update bulletin
router.put('/:id', upload.array('images', 10), async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const { title, description, phoneNumber, date, time, status } = req.body;

    const bulletin = await prisma.bulletin.findUnique({
      where: { id },
      include: { neighborhood: true },
    });

    if (!bulletin || bulletin.deletedAt) {
      return res.status(404).json({ error: 'Bulletin not found' });
    }

    if (req.user!.role === 'ADMINISTRATOR' && bulletin.neighborhood.createdById !== req.user!.userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    if (req.user!.role === 'HOA_PRESIDENT' && bulletin.neighborhood.createdById !== req.user!.userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const updateData: any = {};
    if (title) updateData.title = title;
    if (description !== undefined) updateData.description = description;
    if (phoneNumber !== undefined) updateData.phoneNumber = phoneNumber;
    if (date) updateData.date = new Date(date);
    if (time !== undefined) updateData.time = time;
    if (status) updateData.status = status;

    if (req.files && (req.files as Express.Multer.File[]).length > 0) {
      updateData.images = (req.files as Express.Multer.File[]).map(file => `/uploads/${file.filename}`);
    }

    const updated = await prisma.bulletin.update({
      where: { id },
      data: updateData,
      include: { neighborhood: true },
    });

    res.json(updated);
  } catch (error) {
    console.error('Update bulletin error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete bulletin
router.delete('/:id', async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;

    const bulletin = await prisma.bulletin.findUnique({
      where: { id },
      include: { neighborhood: true },
    });

    if (!bulletin || bulletin.deletedAt) {
      return res.status(404).json({ error: 'Bulletin not found' });
    }

    if (req.user!.role === 'ADMINISTRATOR' && bulletin.neighborhood.createdById !== req.user!.userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    if (req.user!.role === 'HOA_PRESIDENT' && bulletin.neighborhood.createdById !== req.user!.userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    await prisma.bulletin.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    res.json({ message: 'Bulletin deleted successfully' });
  } catch (error) {
    console.error('Delete bulletin error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
