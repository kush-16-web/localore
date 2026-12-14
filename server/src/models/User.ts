import mongoose, { Schema, type Document } from "mongoose";

export interface IUser extends Document {
  name: string;
  handle: string;
  email: string;
  passwordHash: string;
  bio: string;
  city: string;
  initials: string;
  savedGemIds: string[];
  upvotedGemIds: string[];
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    handle: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: /^[a-z0-9._-]{2,30}$/,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, required: true },
    bio: {
      type: String,
      default: "Exploring hidden spots & local trails.",
      maxlength: 200,
    },
    city: { type: String, default: "Surat", trim: true },
    initials: { type: String, required: true, maxlength: 3 },
    savedGemIds: { type: [String], default: [] },
    upvotedGemIds: { type: [String], default: [] },
  },
  { timestamps: true }
);

export const User = mongoose.model<IUser>("User", UserSchema);
