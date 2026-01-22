import express from 'express';
import prisma from '../utils/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';
import { upload } from '../middleware/upload';
import { sendBillNotificationEmail } from '../utils/email';

const router = express.Router();

router.use(authenticate);

// Get bills (filtered by role and neighborhood)
router.get('/', async (req: AuthRequest, res) => {
  try {
    const neighborhoodId = req.query.neighborhoodId as string;
    const month = req.query.month as string;
    const year = req.query.year as string;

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

    const where: any = {
      neighborhoods: {
        some: {
          neighborhoodId: { in: neighborhoodIds },
        },
      },
    };

    // Filter by month/year if provided
    if (month && year) {
      const startDate = new Date(parseInt(year), parseInt(month) - 1, 1);
      const endDate = new Date(parseInt(year), parseInt(month), 0, 23, 59, 59);
      where.dueDate = {
        gte: startDate,
        lte: endDate,
      };
    }

    const bills = await prisma.bill.findMany({
      where,
      include: {
        neighborhoods: {
          include: { neighborhood: true },
        },
        payments: req.user!.role === 'NEIGHBOR' ? {
          where: { neighborId: req.user!.userId },
        } : true,
      },
      orderBy: { dueDate: 'desc' },
    });

    res.json(bills);
  } catch (error) {
    console.error('Get bills error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create bill
router.post('/', upload.single('invoice'), async (req: AuthRequest, res) => {
  try {
    if (req.user!.role === 'NEIGHBOR') {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const { title, description, amount, dueDate, neighborhoodIds } = req.body;

    if (!title || !amount || !dueDate) {
      return res.status(400).json({ error: 'Title, amount, and due date are required' });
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

    const invoiceUrl = req.file ? `/uploads/${req.file.filename}` : null;

    const bill = await prisma.bill.create({
      data: {
        title,
        description,
        amount: parseFloat(amount),
        dueDate: new Date(dueDate),
        invoiceUrl,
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

    // Create payment records for all neighbors in these neighborhoods
    for (const nId of neighborhoodIdsArray) {
      const neighbors = await prisma.neighbor.findMany({
        where: {
          neighborhoodId: nId,
          deletedAt: null,
        },
      });

      await Promise.all(
        neighbors.map(neighbor =>
          prisma.billPayment.create({
            data: {
              billId: bill.id,
              neighborId: neighbor.id,
            },
          })
        )
      );

      // Send email notifications
      for (const neighbor of neighbors) {
        try {
          await sendBillNotificationEmail(
            neighbor.email,
            `${neighbor.firstName} ${neighbor.lastName}`,
            bill.title,
            bill.amount,
            bill.dueDate
          );
        } catch (emailError) {
          console.error('Email error:', emailError);
        }
      }
    }

    res.status(201).json(bill);
  } catch (error) {
    console.error('Create bill error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update bill
router.put('/:id', upload.single('invoice'), async (req: AuthRequest, res) => {
  try {
    if (req.user!.role === 'NEIGHBOR') {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const { id } = req.params;
    const { title, description, amount, dueDate } = req.body;

    const bill = await prisma.bill.findUnique({
      where: { id },
      include: {
        neighborhoods: {
          include: { neighborhood: true },
        },
      },
    });

    if (!bill) {
      return res.status(404).json({ error: 'Bill not found' });
    }

    // Check permissions
    const hasPermission = bill.neighborhoods.some(bn => {
      if (req.user!.role === 'SUPERADMIN') return true;
      if (req.user!.role === 'ADMINISTRATOR' && bn.neighborhood.createdById === req.user!.userId) return true;
      if (req.user!.role === 'HOA_PRESIDENT' && bn.neighborhood.createdById === req.user!.userId) return true;
      return false;
    });

    if (!hasPermission) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const updateData: any = {};
    if (title) updateData.title = title;
    if (description !== undefined) updateData.description = description;
    if (amount) updateData.amount = parseFloat(amount);
    if (dueDate) updateData.dueDate = new Date(dueDate);
    if (req.file) updateData.invoiceUrl = `/uploads/${req.file.filename}`;

    const updated = await prisma.bill.update({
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
    console.error('Update bill error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete bill
router.delete('/:id', async (req: AuthRequest, res) => {
  try {
    if (req.user!.role === 'NEIGHBOR') {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const { id } = req.params;

    const bill = await prisma.bill.findUnique({
      where: { id },
      include: {
        neighborhoods: {
          include: { neighborhood: true },
        },
      },
    });

    if (!bill) {
      return res.status(404).json({ error: 'Bill not found' });
    }

    // Check permissions
    const hasPermission = bill.neighborhoods.some(bn => {
      if (req.user!.role === 'SUPERADMIN') return true;
      if (req.user!.role === 'ADMINISTRATOR' && bn.neighborhood.createdById === req.user!.userId) return true;
      if (req.user!.role === 'HOA_PRESIDENT' && bn.neighborhood.createdById === req.user!.userId) return true;
      return false;
    });

    if (!hasPermission) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    await prisma.bill.delete({
      where: { id },
    });

    res.json({ message: 'Bill deleted successfully' });
  } catch (error) {
    console.error('Delete bill error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get bill payments
router.get('/:id/payments', async (req: AuthRequest, res) => {
  try {
    if (req.user!.role === 'NEIGHBOR') {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const { id } = req.params;

    const bill = await prisma.bill.findUnique({
      where: { id },
      include: {
        neighborhoods: {
          include: { neighborhood: true },
        },
      },
    });

    if (!bill) {
      return res.status(404).json({ error: 'Bill not found' });
    }

    // Check permissions
    const hasPermission = bill.neighborhoods.some(bn => {
      if (req.user!.role === 'SUPERADMIN') return true;
      if (req.user!.role === 'ADMINISTRATOR' && bn.neighborhood.createdById === req.user!.userId) return true;
      if (req.user!.role === 'HOA_PRESIDENT' && bn.neighborhood.createdById === req.user!.userId) return true;
      return false;
    });

    if (!hasPermission) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const payments = await prisma.billPayment.findMany({
      where: { billId: id },
      include: {
        neighbor: {
          include: { neighborhood: true },
        },
      },
    });

    res.json(payments);
  } catch (error) {
    console.error('Get bill payments error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update payment status
router.put('/:id/payments/:paymentId', async (req: AuthRequest, res) => {
  try {
    if (req.user!.role === 'NEIGHBOR') {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const { id, paymentId } = req.params;
    const { isPaid } = req.body;

    const payment = await prisma.billPayment.findUnique({
      where: { id: paymentId },
      include: {
        bill: {
          include: {
            neighborhoods: {
              include: { neighborhood: true },
            },
          },
        },
      },
    });

    if (!payment || payment.billId !== id) {
      return res.status(404).json({ error: 'Payment not found' });
    }

    // Check permissions
    const hasPermission = payment.bill.neighborhoods.some(bn => {
      if (req.user!.role === 'SUPERADMIN') return true;
      if (req.user!.role === 'ADMINISTRATOR' && bn.neighborhood.createdById === req.user!.userId) return true;
      if (req.user!.role === 'HOA_PRESIDENT' && bn.neighborhood.createdById === req.user!.userId) return true;
      return false;
    });

    if (!hasPermission) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const updated = await prisma.billPayment.update({
      where: { id: paymentId },
      data: {
        isPaid: isPaid === true || isPaid === 'true',
        paidAt: isPaid === true || isPaid === 'true' ? new Date() : null,
      },
      include: {
        neighbor: true,
      },
    });

    res.json(updated);
  } catch (error) {
    console.error('Update payment status error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Upload payment evidence (neighbors only)
router.post('/:id/payments/:paymentId/evidence', upload.single('evidence'), async (req: AuthRequest, res) => {
  try {
    if (req.user!.role !== 'NEIGHBOR') {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const { id, paymentId } = req.params;

    if (!req.file) {
      return res.status(400).json({ error: 'Evidence file is required' });
    }

    const payment = await prisma.billPayment.findUnique({
      where: { id: paymentId },
    });

    if (!payment || payment.billId !== id || payment.neighborId !== req.user!.userId) {
      return res.status(404).json({ error: 'Payment not found' });
    }

    const updated = await prisma.billPayment.update({
      where: { id: paymentId },
      data: {
        evidenceUrl: `/uploads/${req.file.filename}`,
      },
      include: {
        neighbor: true,
      },
    });

    res.json(updated);
  } catch (error) {
    console.error('Upload payment evidence error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
