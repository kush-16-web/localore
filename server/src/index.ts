import express from "express";
import cors from "cors";
import { ENV } from "./config/env";
import { connectDatabase } from "./config/db";
import authRoutes from "./routes/auth";
import gemRoutes from "./routes/gems";

const app = express();

app.use(
  cors({
    origin: ENV.CLIENT_ORIGIN === "*" ? true : [ENV.CLIENT_ORIGIN, "http://localhost:5173"],
    credentials: true,
  })
);
app.use(express.json({ limit: "2mb" }));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "localore-api" });
});

app.use("/api/auth", authRoutes);
app.use("/api/gems", gemRoutes);

async function start() {
  try {
    await connectDatabase();
  } catch (err) {
    console.warn("[db] MongoDB connection failed — check MONGODB_URI in server/.env:", err);
  }
  app.listen(ENV.PORT, () => {
    console.log(`[server] Localore API listening on http://localhost:${ENV.PORT}`);
  });
}

start();
