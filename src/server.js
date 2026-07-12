require("dotenv").config();
const app = require("./app");
const prisma = require("./config/db");

const PORT = process.env.PORT || 5000;

async function start() {
  try {
    await prisma.$connect();
    console.log("Database connected successfully");
    // https://klinik-sehat.vercel.app
    // http://localhost
    app.listen(PORT, () =>
      console.log(
        `Server running on https://klinik-sehat-puce.vercel.app:${PORT}`,
      ),
    );
  } catch (err) {
    console.error("Failed to start server:", err);
    process.exit(1);
  }
}

process.on("SIGINT", async () => {
  await prisma.$disconnect();
  process.exit(0);
});
process.on("SIGTERM", async () => {
  await prisma.$disconnect();
  process.exit(0);
});

start();
