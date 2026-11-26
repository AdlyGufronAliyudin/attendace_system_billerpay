import { PrismaClient } from '../generated/prisma/client.js';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import * as argon2 from 'argon2';
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';

async function main() {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error('DATABASE_URL is not configured');
  }

  const pool = new Pool({ connectionString });
  const prisma = new PrismaClient({
    adapter: new PrismaPg(pool),
  });

  const rl = createInterface({ input: stdin, output: stdout });

  try {
    const employeeCode = (
      await rl.question('ID Pegawai Supervisor (contoh: EMP-0001): ')
    ).trim().toUpperCase();

    const username = (
      await rl.question('Username Supervisor: ')
    ).trim().toLowerCase();

    const nama = (
      await rl.question('Nama Supervisor: ')
    ).trim();

    const password = await rl.question('Password: ');

    if (!/^[A-Z0-9._-]{2,30}$/.test(employeeCode)) {
      throw new Error('ID Pegawai must contain 2-30 characters: letters, numbers, dot, underscore, hyphen');
    }

    if (username.length < 3 || username.length > 50) {
      throw new Error('Username must contain 3-50 characters');
    }

    if (!nama || nama.length > 100) {
      throw new Error('Nama is required and maximum 100 characters');
    }

    if (password.length < 8 || password.length > 128) {
      throw new Error('Password must contain 8-128 characters');
    }

    const existing = await prisma.user.findUnique({
      where: { username },
    });

    if (existing) {
      throw new Error('Username already exists');
    }

    const existingCode = await prisma.user.findUnique({
      where: { employeeCode },
    });

    if (existingCode) {
      throw new Error('ID Pegawai already exists');
    }

    const passwordHash = await argon2.hash(password, {
      type: argon2.argon2id,
    });

    await prisma.user.create({
      data: {
        employeeCode,
        username,
        nama,
        passwordHash,
        role: 'SUPERVISOR',
        isActive: true,
      },
    });

    console.log('Supervisor account created successfully.');
  } finally {
    rl.close();
    await prisma.$disconnect();
    await pool.end();
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
