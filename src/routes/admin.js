const express = require('express');
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');
const { isAuthenticated, isAdmin } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// GET /admin
router.get('/', isAuthenticated, isAdmin, async (req, res) => {
  const users = await prisma.user.findMany({
    include: { _count: { select: { tasks: true } } },
    orderBy: { createdAt: 'desc' },
  });

  const totalTasks = await prisma.task.count();
  const completedTasks = await prisma.task.count({ where: { status: 'completed' } });

  res.render('admin', {
    users,
    stats: { totalUsers: users.length, totalTasks, completedTasks },
  });
});

// POST /admin/users/:id/update
router.post('/users/:id/update', isAuthenticated, isAdmin, async (req, res) => {
  const { id } = req.params;
  const { username, email, role } = req.body;

  try {
    await prisma.user.update({
      where: { id: parseInt(id) },
      data: { username, email, role },
    });
    req.flash('success', 'User updated.');
  } catch (err) {
    req.flash('error', 'Failed to update user.');
  }

  res.redirect('/admin');
});

// POST /admin/users/:id/reset-password
router.post('/users/:id/reset-password', isAuthenticated, isAdmin, async (req, res) => {
  const { id } = req.params;
  const { newPassword } = req.body;

  if (!newPassword || newPassword.length < 6) {
    req.flash('error', 'Password must be at least 6 characters.');
    return res.redirect('/admin');
  }

  const hashed = await bcrypt.hash(newPassword, 12);
  await prisma.user.update({
    where: { id: parseInt(id) },
    data: { password: hashed },
  });

  req.flash('success', 'Password reset successfully.');
  res.redirect('/admin');
});

// POST /admin/users/:id/delete
router.post('/users/:id/delete', isAuthenticated, isAdmin, async (req, res) => {
  const { id } = req.params;

  if (parseInt(id) === req.session.userId) {
    req.flash('error', "You can't delete your own account.");
    return res.redirect('/admin');
  }

  await prisma.user.delete({ where: { id: parseInt(id) } });
  req.flash('success', 'User deleted.');
  res.redirect('/admin');
});

module.exports = router;
