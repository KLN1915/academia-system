import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  // Create plans
  const plans = await Promise.all([
    prisma.plan.upsert({
      where: { name: 'demo' },
      update: {},
      create: {
        name: 'demo',
        displayName: 'Plan Demo',
        maxStudents: 10,
        maxExams: 2,
        maxScans: 100,
        durationDays: 30,
        price: 0,
      },
    }),
    prisma.plan.upsert({
      where: { name: 'basic' },
      update: {},
      create: {
        name: 'basic',
        displayName: 'Plan Básico',
        maxStudents: 1000,
        maxExams: 100,
        maxScans: 5000,
        durationDays: null,
        price: 99.90,
      },
    }),
    prisma.plan.upsert({
      where: { name: 'pro' },
      update: {},
      create: {
        name: 'pro',
        displayName: 'Plan Pro',
        maxStudents: 5000,
        maxExams: -1, // unlimited
        maxScans: 20000,
        durationDays: null,
        price: 249.90,
      },
    }),
    prisma.plan.upsert({
      where: { name: 'ultra' },
      update: {},
      create: {
        name: 'ultra',
        displayName: 'Plan Ultra',
        maxStudents: -1,
        maxExams: -1,
        maxScans: -1,
        durationDays: null,
        price: 499.90,
      },
    }),
  ]);

  console.log('✅ Plans created:', plans.map((p) => p.displayName));

  // Create superadmin user (no company)
  const hashedPassword = await bcrypt.hash('admin123', 10);
  const superadmin = await prisma.user.upsert({
    where: { email: 'superadmin@academia.com' },
    update: {},
    create: {
      email: 'superadmin@academia.com',
      password: hashedPassword,
      firstName: 'Super',
      lastName: 'Admin',
      role: 'SUPERADMIN',
    },
  });
  console.log('✅ Superadmin created:', superadmin.email);

  // Create demo company
  const demoCompany = await prisma.company.upsert({
    where: { slug: 'academia-demo' },
    update: {},
    create: {
      name: 'Academia Demo',
      slug: 'academia-demo',
      email: 'demo@academia.com',
    },
  });

  // Assign demo plan
  await prisma.subscription.upsert({
    where: { companyId: demoCompany.id },
    update: {},
    create: {
      companyId: demoCompany.id,
      planId: plans[0].id,
      endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    },
  });

  // Create demo admin user
  const demoAdmin = await prisma.user.upsert({
    where: { email: 'admin@demo.com' },
    update: {},
    create: {
      email: 'admin@demo.com',
      password: hashedPassword,
      firstName: 'Admin',
      lastName: 'Demo',
      role: 'ADMIN',
      companyId: demoCompany.id,
    },
  });
  console.log('✅ Demo company + admin created:', demoAdmin.email);

  console.log('\n📋 Credentials:');
  console.log('  Superadmin: superadmin@academia.com / admin123');
  console.log('  Demo Admin: admin@demo.com / admin123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
