import express from 'express';
import prisma from '../utils/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';
import { upload } from '../middleware/upload';

const router = express.Router();

router.use(authenticate);

// Get requests (filtered by role)
router.get('/', async (req: AuthRequest, res) => {
  try {
    const neighborhoodId = req.query.neighborhoodId as string;
    const status = req.query.status as string;

    let where: any = {};
    
    if (status) {
      where.status = status;
    }
    
    if (req.user!.role === 'NEIGHBOR') {
      // Neighbors can only see their own requests
      where.neighborId = req.user!.userId;
    } else {
      // Admin users see requests from their neighborhoods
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
    }

    const requests = await prisma.request.findMany({
      where,
      include: {
        neighborhood: true,
        neighbor: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json(requests);
  } catch (error) {
    console.error('Get requests error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create request (neighbors only)
router.post('/', upload.array('images', 10), async (req: AuthRequest, res) => {
  try {
    if (req.user!.role !== 'NEIGHBOR') {
      return res.status(403).json({ error: 'Only neighbors can create requests' });
    }

    const { title, description, phoneNumber, date, time, address } = req.body;

    if (!title || !description) {
      return res.status(400).json({ error: 'Title and description are required' });
    }

    const neighbor = await prisma.neighbor.findUnique({
      where: { id: req.user!.userId },
    });

    if (!neighbor) {
      return res.status(404).json({ error: 'Neighbor not found' });
    }

    const images = (req.files as Express.Multer.File[])?.map(file => `/uploads/${file.filename}`) || [];

    const request = await prisma.request.create({
      data: {
        title,
        description,
        images,
        phoneNumber,
        date: date ? new Date(date) : null,
        time,
        address,
        neighborhoodId: neighbor.neighborhoodId,
        neighborId: neighbor.id,
      },
      include: {
        neighborhood: true,
        neighbor: true,
      },
    });

    res.status(201).json(request);
  } catch (error) {
    console.error('Create request error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update request (only pending requests by neighbors)
router.put('/:id', upload.array('images', 10), async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const { title, description, phoneNumber, date, time, address } = req.body;

    const request = await prisma.request.findUnique({
      where: { id },
    });

    if (!request) {
      return res.status(404).json({ error: 'Request not found' });
    }

    if (req.user!.role === 'NEIGHBOR') {
      if (request.neighborId !== req.user!.userId) {
        return res.status(403).json({ error: 'Forbidden' });
      }
      if (request.status !== 'PENDING') {
        return res.status(400).json({ error: 'Only pending requests can be edited' });
      }
    } else {
      return res.status(403).json({ error: 'Only neighbors can edit requests' });
    }

    const updateData: any = {};
    if (title) updateData.title = title;
    if (description) updateData.description = description;
    if (phoneNumber !== undefined) updateData.phoneNumber = phoneNumber;
    if (date) updateData.date = new Date(date);
    if (time !== undefined) updateData.time = time;
    if (address !== undefined) updateData.address = address;

    if (req.files && (req.files as Express.Multer.File[]).length > 0) {
      updateData.images = (req.files as Express.Multer.File[]).map(file => `/uploads/${file.filename}`);
    }

    const updated = await prisma.request.update({
      where: { id },
      data: updateData,
      include: {
        neighborhood: true,
        neighbor: true,
      },
    });

    res.json(updated);
  } catch (error) {
    console.error('Update request error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete request (only pending requests by neighbors)
router.delete('/:id', async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;

    const request = await prisma.request.findUnique({
      where: { id },
    });

    if (!request) {
      return res.status(404).json({ error: 'Request not found' });
    }

    if (req.user!.role === 'NEIGHBOR') {
      if (request.neighborId !== req.user!.userId) {
        return res.status(403).json({ error: 'Forbidden' });
      }
      if (request.status !== 'PENDING') {
        return res.status(400).json({ error: 'Only pending requests can be deleted' });
      }
    } else {
      return res.status(403).json({ error: 'Only neighbors can delete requests' });
    }

    await prisma.request.delete({
      where: { id },
    });

    res.json({ message: 'Request deleted successfully' });
  } catch (error) {
    console.error('Delete request error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Respond to request (admin only) and optionally create bulletin
router.post('/:id/respond', async (req: AuthRequest, res) => {
  try {
    if (req.user!.role === 'NEIGHBOR') {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const { id } = req.params;
    const { response, status, createBulletin } = req.body;

    if (!response || !status) {
      return res.status(400).json({ error: 'Response and status are required' });
    }

    if (!['ACCEPTED', 'DENIED'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const request = await prisma.request.findUnique({
      where: { id },
      include: { neighborhood: true },
    });

    if (!request) {
      return res.status(404).json({ error: 'Request not found' });
    }

    // Check permissions
    if (req.user!.role === 'ADMINISTRATOR' && request.neighborhood.createdById !== req.user!.userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    if (req.user!.role === 'HOA_PRESIDENT' && request.neighborhood.createdById !== req.user!.userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const updated = await prisma.request.update({
      where: { id },
      data: {
        response,
        status,
      },
      include: {
        neighborhood: true,
        neighbor: true,
      },
    });

    // Create bulletin if requested
    if (createBulletin && status === 'ACCEPTED') {
      await prisma.bulletin.create({
        data: {
          title: request.title,
          description: request.description,
          images: request.images,
          phoneNumber: request.phoneNumber,
          date: request.date,
          time: request.time,
          status: 'ACTIVE',
          neighborhoodId: request.neighborhoodId,
        },
      });
    }

    res.json(updated);
  } catch (error) {
    console.error('Respond to request error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
