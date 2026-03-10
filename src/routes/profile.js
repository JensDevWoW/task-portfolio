const express = require('express');
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');
const { isAuthenticated } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// GET /profile
router.get('/', isAuthenticated, async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.session.userId },
    include: { _count: { select: { tasks: true } } },
  });

  const taskStats = {
    total: await prisma.task.count({ where: { userId: user.id } }),
    completed: await prisma.task.count({ where: { userId: user.id, status: 'completed' } }),
  };

  res.render('profile', { user, taskStats });
});

// POST /profile/update
router.post('/update', isAuthenticated, async (req, res) => {
  const { username, email } = req.body;

  try {
    const existing = await prisma.user.findFirst({
      where: {
        OR: [{ email }, { username }],
        NOT: { id: req.session.userId },
      },
    });

    if (existing) {
      req.flash('error', 'Username or email already taken.');
      return res.redirect('/profile');
    }

    await prisma.user.update({
      where: { id: req.session.userId },
      data: {
        username,
        email,
        avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(username)}`,
      },
    });

    req.flash('success', 'Profile updated!');
  } catch (err) {
    req.flash('error', 'Failed to update profile.');
  }

  res.redirect('/profile');
});

// POST /profile/change-password
router.post('/change-password', isAuthenticated, async (req, res) => {
  const { currentPassword, newPassword, confirmNewPassword } = req.body;

  const user = await prisma.user.findUnique({ where: { id: req.session.userId } });

  if (!(await bcrypt.compare(currentPassword, user.password))) {
    req.flash('error', 'Current password is incorrect.');
    return res.redirect('/profile');
  }

  if (newPassword !== confirmNewPassword) {
    req.flash('error', 'New passwords do not match.');
    return res.redirect('/profile');
  }

  if (newPassword.length < 6) {
    req.flash('error', 'Password must be at least 6 characters.');
    return res.redirect('/profile');
  }

  const hashed = await bcrypt.hash(newPassword, 12);
  await prisma.user.update({
    where: { id: req.session.userId },
    data: { password: hashed },
  });

  req.flash('success', 'Password changed successfully!');
  res.redirect('/profile');
});

// POST /profile/delete-account
router.post('/delete-account', isAuthenticated, async (req, res) => {
  const { confirmDelete } = req.body;

  if (confirmDelete !== 'DELETE') {
    req.flash('error', 'Type DELETE to confirm account deletion.');
    return res.redirect('/profile');
  }

  await prisma.user.delete({ where: { id: req.session.userId } });

  req.session.destroy(() => {
    res.redirect('/');
  });
});

module.exports = router;
