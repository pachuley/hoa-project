import express from 'express';
import prisma from '../utils/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = express.Router();

router.use(authenticate);

// Get rules (filtered by neighborhood)
router.get('/', async (req: AuthRequest, res) => {
  try {
    const neighborhoodId = req.query.neighborhoodId as string;

    let where: any = { deletedAt: null };
    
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
    } else {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const rules = await prisma.rule.findMany({
      where,
      include: { neighborhood: true },
      orderBy: { createdAt: 'desc' },
    });

    res.json(rules);
  } catch (error) {
    console.error('Get rules error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create rule
router.post('/', async (req: AuthRequest, res) => {
  try {
    const { name, description, hasFine, fineAmount, neighborhoodId } = req.body;

    if (!name || !description || !neighborhoodId) {
      return res.status(400).json({ error: 'Required fields missing' });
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

    const rule = await prisma.rule.create({
      data: {
        name,
        description,
        hasFine: hasFine || false,
        fineAmount: hasFine && fineAmount ? parseFloat(fineAmount) : null,
        neighborhoodId,
      },
      include: { neighborhood: true },
    });

    res.status(201).json(rule);
  } catch (error) {
    console.error('Create rule error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update rule
router.put('/:id', async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const { name, description, hasFine, fineAmount } = req.body;

    const rule = await prisma.rule.findUnique({
      where: { id },
      include: { neighborhood: true },
    });

    if (!rule || rule.deletedAt) {
      return res.status(404).json({ error: 'Rule not found' });
    }

    if (req.user!.role === 'ADMINISTRATOR' && rule.neighborhood.createdById !== req.user!.userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    if (req.user!.role === 'HOA_PRESIDENT' && rule.neighborhood.createdById !== req.user!.userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const updated = await prisma.rule.update({
      where: { id },
      data: {
        name,
        description,
        hasFine: hasFine !== undefined ? hasFine : rule.hasFine,
        fineAmount: hasFine && fineAmount ? parseFloat(fineAmount) : null,
      },
      include: { neighborhood: true },
    });

    res.json(updated);
  } catch (error) {
    console.error('Update rule error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete rule
router.delete('/:id', async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;

    const rule = await prisma.rule.findUnique({
      where: { id },
      include: { neighborhood: true },
    });

    if (!rule || rule.deletedAt) {
      return res.status(404).json({ error: 'Rule not found' });
    }

    if (req.user!.role === 'ADMINISTRATOR' && rule.neighborhood.createdById !== req.user!.userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    if (req.user!.role === 'HOA_PRESIDENT' && rule.neighborhood.createdById !== req.user!.userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    await prisma.rule.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    res.json({ message: 'Rule deleted successfully' });
  } catch (error) {
    console.error('Delete rule error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
