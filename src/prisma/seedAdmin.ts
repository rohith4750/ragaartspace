import { prisma } from '@/lib/prisma';
import bcrypt from 'bcrypt';

const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.SEED_ADMIN_PASSWORD;
const name = process.env.SEED_ADMIN_NAME?.trim() || 'Admin';
const role = 'ADMIN';

if (!email || !password) {
  console.error('Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD before running seedAdmin.');
  process.exit(1);
}
if (password.length < 8) {
  console.error('SEED_ADMIN_PASSWORD must be at least 8 characters long.');
  process.exit(1);
}

async function main() {
  const hashed = await bcrypt.hash(password!, 10);
  await prisma.user.upsert({
    where: { email: email! },
    update: { name, password: hashed, role },
    create: { email: email!, name, password: hashed, role },
  });
  console.log('✅ Admin user created/updated');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
