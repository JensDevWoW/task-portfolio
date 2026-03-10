const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  const adminPassword = await bcrypt.hash('admin123', 12);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@taskflow.io' },
    update: {},
    create: {
      email: 'admin@taskflow.io',
      username: 'admin',
      password: adminPassword,
      role: 'admin',
      avatar: 'https://api.dicebear.com/7.x/initials/svg?seed=AD',
    },
  });

  console.log('Seeded admin user:', admin.email);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
