import mongoose from "mongoose";
import { ENV } from "./env";

export async function connectDatabase(): Promise<void> {
  mongoose.set("strictQuery", true);
  await mongoose.connect(ENV.MONGODB_URI);
  console.log(`[db] Connected to MongoDB`);
}
