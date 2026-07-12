const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");
const { generateLicenseToken } = require("../src/utils/generateLicenseToken");

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding database...");

  // Clean up existing data
  await prisma.licenseToken.deleteMany();
  await prisma.license.deleteMany();
  await prisma.patient.deleteMany();
  await prisma.user.deleteMany();

  // 1. Create OWNER
  const ownerPassword = await bcrypt.hash("owner123", 10);
  const owner = await prisma.user.create({
    data: {
      name: "Admin Owner",
      email: "owner@klinik.com",
      password: ownerPassword,
      role: "OWNER",
      avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Owner",
      isActive: true,
    },
  });
  console.log("✅ OWNER created:", owner.email);

  // 2. Create ADMIN
  const adminPassword = await bcrypt.hash("admin123", 10);
  const admin = await prisma.user.create({
    data: {
      name: "Admin Staff",
      email: "admin@klinik.com",
      password: adminPassword,
      role: "ADMIN",
      avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Admin",
      isActive: true,
    },
  });
  console.log("✅ ADMIN created:", admin.email);

  // 3. Create PATIENTS
  const patientPassword = await bcrypt.hash("patient123", 10);
  const patients = [];

  for (let i = 1; i <= 3; i++) {
    const patient = await prisma.patient.create({
      data: {
        name: `Patient ${i}`,
        email: `patient${i}@example.com`,
        password: patientPassword,
        phone: `08123456${789 + i}`,
        gender: i % 2 === 0 ? "female" : "male",
        dateOfBirth: new Date("1990-01-15"),
        address: `Jln. Merdeka No. ${i}`,
        city: "Bogor",
        province: "Jawa Barat",
        zipCode: "16123",
        isActive: true,
        emailVerified: true,
      },
    });
    patients.push(patient);
  }
  console.log(`✅ ${patients.length} PATIENTS created`);

  // 4. Create LICENSE
  const license = await prisma.license.create({
    data: {
      licenseKey: "LIC-KLINIK-ABC-001",
      token: "token-secret-123",
      clientName: "Klinik ABC",
      domain: "klinik-abc.com",
      status: "ACTIVE",
      expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 1 year
      createdBy: owner.id,
    },
  });
  console.log("✅ LICENSE created:", license.licenseKey);

  // 5. Generate LICENSE TOKENS
  console.log("\n🔑 Generating license tokens...");

  // Active Token (30 days)
  const { tokenCode: activeTokenCode, token: activeToken } =
    generateLicenseToken({
      licenseId: license.id,
      clientName: license.clientName,
    });

  const activeToken30 = await prisma.licenseToken.create({
    data: {
      licenseId: license.id,
      token: activeToken,
      tokenCode: activeTokenCode,
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
      isActive: true,
      createdBy: owner.id,
      ipAddress: "127.0.0.1",
      userAgent: "Mozilla/5.0 (Seed)",
      activationCount: 5,
      lastUsedAt: new Date(),
    },
  });
  console.log("✅ ACTIVE Token (30 days):", activeTokenCode);

  // Warning Token (7 days)
  const { tokenCode: warningTokenCode, token: warningToken } =
    generateLicenseToken({
      licenseId: license.id,
      clientName: license.clientName,
    });

  const warningToken7 = await prisma.licenseToken.create({
    data: {
      licenseId: license.id,
      token: warningToken,
      tokenCode: warningTokenCode,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
      isActive: true,
      createdBy: owner.id,
      ipAddress: "127.0.0.1",
      userAgent: "Mozilla/5.0 (Seed)",
      activationCount: 12,
      lastUsedAt: new Date(),
    },
  });
  console.log("✅ WARNING Token (7 days):", warningTokenCode);

  // Expired Token
  const { tokenCode: expiredTokenCode, token: expiredToken } =
    generateLicenseToken({
      licenseId: license.id,
      clientName: license.clientName,
    });

  const expiredTokenData = await prisma.licenseToken.create({
    data: {
      licenseId: license.id,
      token: expiredToken,
      tokenCode: expiredTokenCode,
      expiresAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000), // Already expired
      isActive: true,
      createdBy: owner.id,
      ipAddress: "127.0.0.1",
      userAgent: "Mozilla/5.0 (Seed)",
      activationCount: 45,
      lastUsedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
    },
  });
  console.log("✅ EXPIRED Token:", expiredTokenCode);

  // Suspended Token
  const { tokenCode: suspendedTokenCode, token: suspendedToken } =
    generateLicenseToken({
      licenseId: license.id,
      clientName: license.clientName,
    });

  const suspendedTokenData = await prisma.licenseToken.create({
    data: {
      licenseId: license.id,
      token: suspendedToken,
      tokenCode: suspendedTokenCode,
      expiresAt: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
      isActive: false, // Suspended
      createdBy: owner.id,
      ipAddress: "127.0.0.1",
      userAgent: "Mozilla/5.0 (Seed)",
      activationCount: 8,
    },
  });
  console.log("✅ SUSPENDED Token:", suspendedTokenCode);

  console.log("\n📊 Seed Summary:");
  console.log("- 1 OWNER user");
  console.log("- 1 ADMIN user");
  console.log("- 3 PATIENT users");
  console.log("- 1 LICENSE");
  console.log(
    "- 4 LICENSE TOKENS (1 active, 1 warning, 1 expired, 1 suspended)",
  );

  console.log("\n🔐 Login Credentials:");
  console.log("OWNER:");
  console.log("  Email: owner@klinik.com");
  console.log("  Password: owner123");
  console.log("\nADMIN:");
  console.log("  Email: admin@klinik.com");
  console.log("  Password: admin123");
  console.log("\nPATIENT:");
  console.log("  Email: pasien@klinik.com");
  console.log("  Password: pasien123");

  console.log("\n🎫 Test Tokens:");
  console.log(`Active (30 days): ${activeTokenCode}`);
  console.log(`Warning (7 days): ${warningTokenCode}`);
  console.log(`Expired: ${expiredTokenCode}`);
  console.log(`Suspended: ${suspendedTokenCode}`);
}

main()
  .catch((e) => {
    console.error("❌ Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    console.log("\n✨ Seed completed!");
  });
