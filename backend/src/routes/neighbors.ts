import express from 'express';
import prisma from '../utils/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';
import { sendPasswordCreationEmail } from '../utils/email';

const router = express.Router();

router.use(authenticate);

// Get neighbors (paginated, filtered by neighborhood)
router.get('/', async (req: AuthRequest, res) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const skip = (page - 1) * limit;
    const neighborhoodId = req.query.neighborhoodId as string;

    let where: any = { deletedAt: null };
    
    // Filter by neighborhood based on role
    if (req.user!.role === 'SUPERADMIN') {
      if (neighborhoodId) {
        where.neighborhoodId = neighborhoodId;
      }
    } else if (req.user!.role === 'ADMINISTRATOR') {
      // Get neighborhoods created by this admin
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
      // Get the one neighborhood created by this president
      const neighborhood = await prisma.neighborhood.findFirst({
        where: { createdById: req.user!.userId, deletedAt: null },
      });
      if (neighborhood) {
        where.neighborhoodId = neighborhood.id;
      } else {
        return res.json({ data: [], total: 0, page, limit });
      }
    } else {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const [neighbors, total] = await Promise.all([
      prisma.neighbor.findMany({
        where,
        skip,
        take: limit,
        include: { neighborhood: true },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.neighbor.count({ where }),
    ]);

    res.json({
      data: neighbors,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    console.error('Get neighbors error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create neighbor
router.post('/', async (req: AuthRequest, res) => {
  try {
    const { firstName, lastName, email, phone, address, familySize, numPets, neighborhoodId } = req.body;

    if (!firstName || !lastName || !email || !address || !neighborhoodId) {
      return res.status(400).json({ error: 'Required fields missing' });
    }

    // Check neighborhood permissions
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

    const existing = await prisma.neighbor.findUnique({
      where: { email },
    });

    if (existing) {
      return res.status(400).json({ error: 'Email already exists' });
    }

    const neighbor = await prisma.neighbor.create({
      data: {
        firstName,
        lastName,
        email,
        phone,
        address,
        familySize: familySize || 1,
        numPets: numPets || 0,
        neighborhoodId,
      },
      include: { neighborhood: true },
    });

    // Send password creation email
    try {
      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
      await sendPasswordCreationEmail(email, `${firstName} ${lastName}`, frontendUrl);
    } catch (emailError) {
      console.error('Email error:', emailError);
      // Don't fail the request if email fails
    }

    res.status(201).json(neighbor);
  } catch (error) {
    console.error('Create neighbor error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update neighbor
router.put('/:id', async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const { firstName, lastName, email, phone, address, familySize, numPets, neighborhoodId } = req.body;

    const neighbor = await prisma.neighbor.findUnique({
      where: { id },
      include: { neighborhood: true },
    });

    if (!neighbor || neighbor.deletedAt) {
      return res.status(404).json({ error: 'Neighbor not found' });
    }

    // Check permissions
    if (req.user!.role === 'ADMINISTRATOR' && neighbor.neighborhood.createdById !== req.user!.userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    if (req.user!.role === 'HOA_PRESIDENT' && neighbor.neighborhood.createdById !== req.user!.userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const updateData: any = {};
    if (firstName) updateData.firstName = firstName;
    if (lastName) updateData.lastName = lastName;
    if (email) updateData.email = email;
    if (phone !== undefined) updateData.phone = phone;
    if (address) updateData.address = address;
    if (familySize !== undefined) updateData.familySize = familySize;
    if (numPets !== undefined) updateData.numPets = numPets;
    if (neighborhoodId) updateData.neighborhoodId = neighborhoodId;

    const updated = await prisma.neighbor.update({
      where: { id },
      data: updateData,
      include: { neighborhood: true },
    });

    res.json(updated);
  } catch (error) {
    console.error('Update neighbor error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Soft delete neighbor
router.delete('/:id', async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;

    const neighbor = await prisma.neighbor.findUnique({
      where: { id },
      include: { neighborhood: true },
    });

    if (!neighbor || neighbor.deletedAt) {
      return res.status(404).json({ error: 'Neighbor not found' });
    }

    // Check permissions
    if (req.user!.role === 'ADMINISTRATOR' && neighbor.neighborhood.createdById !== req.user!.userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    if (req.user!.role === 'HOA_PRESIDENT' && neighbor.neighborhood.createdById !== req.user!.userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    await prisma.neighbor.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    res.json({ message: 'Neighbor deleted successfully' });
  } catch (error) {
    console.error('Delete neighbor error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
