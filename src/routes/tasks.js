const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { isAuthenticated } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// GET /dashboard
router.get('/', isAuthenticated, async (req, res) => {
  const filter = req.query.filter || 'all';
  const sort = req.query.sort || 'newest';
  const search = req.query.search || '';

  const where = { userId: req.session.userId };
  if (filter === 'pending') where.status = 'pending';
  else if (filter === 'in-progress') where.status = 'in-progress';
  else if (filter === 'completed') where.status = 'completed';

  if (search.trim()) {
    where.OR = [
      { title: { contains: search.trim() } },
      { description: { contains: search.trim() } },
    ];
  }

  const orderBy =
    sort === 'oldest'
      ? { createdAt: 'asc' }
      : sort === 'priority'
        ? { priority: 'asc' }
        : { createdAt: 'desc' };

  const tasks = await prisma.task.findMany({ where, orderBy });

  const stats = {
    total: await prisma.task.count({ where: { userId: req.session.userId } }),
    pending: await prisma.task.count({ where: { userId: req.session.userId, status: 'pending' } }),
    inProgress: await prisma.task.count({
      where: { userId: req.session.userId, status: 'in-progress' },
    }),
    completed: await prisma.task.count({
      where: { userId: req.session.userId, status: 'completed' },
    }),
  };

  res.render('dashboard', { tasks, stats, filter, sort, search });
});

// POST /dashboard/tasks - Create task
router.post('/tasks', isAuthenticated, async (req, res) => {
  const { title, description, priority, color } = req.body;

  await prisma.task.create({
    data: {
      title,
      description: description || '',
      priority: priority || 'medium',
      color: color || '#6366f1',
      userId: req.session.userId,
    },
  });

  req.flash('success', 'Task created!');
  res.redirect('/dashboard');
});

// POST /dashboard/tasks/:id/update - Update task
router.post('/tasks/:id/update', isAuthenticated, async (req, res) => {
  const { id } = req.params;
  const { title, description, priority, status, color } = req.body;

  const task = await prisma.task.findFirst({
    where: { id: parseInt(id), userId: req.session.userId },
  });

  if (!task) {
    req.flash('error', 'Task not found.');
    return res.redirect('/dashboard');
  }

  const data = { title, description, priority, status, color };
  if (status === 'completed' && task.status !== 'completed') {
    data.completedAt = new Date();
  } else if (status !== 'completed') {
    data.completedAt = null;
  }

  await prisma.task.update({ where: { id: parseInt(id) }, data });

  req.flash('success', 'Task updated!');
  res.redirect('/dashboard');
});

// POST /dashboard/tasks/:id/toggle - Quick toggle complete
router.post('/tasks/:id/toggle', isAuthenticated, async (req, res) => {
  const { id } = req.params;

  const task = await prisma.task.findFirst({
    where: { id: parseInt(id), userId: req.session.userId },
  });

  if (!task) {
    req.flash('error', 'Task not found.');
    return res.redirect('/dashboard');
  }

  const newStatus = task.status === 'completed' ? 'pending' : 'completed';
  await prisma.task.update({
    where: { id: parseInt(id) },
    data: {
      status: newStatus,
      completedAt: newStatus === 'completed' ? new Date() : null,
    },
  });

  res.redirect('/dashboard');
});

// POST /dashboard/tasks/:id/delete - Delete task
router.post('/tasks/:id/delete', isAuthenticated, async (req, res) => {
  const { id } = req.params;

  const task = await prisma.task.findFirst({
    where: { id: parseInt(id), userId: req.session.userId },
  });

  if (!task) {
    req.flash('error', 'Task not found.');
    return res.redirect('/dashboard');
  }

  await prisma.task.delete({ where: { id: parseInt(id) } });
  req.flash('success', 'Task deleted.');
  res.redirect('/dashboard');
});

module.exports = router;
