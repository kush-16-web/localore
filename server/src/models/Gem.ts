import mongoose, { Schema, type Document, type Types } from "mongoose";

export interface IGem extends Document {
  title: string;
  category: string;
  area: string;
  city: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  source: "community";
  image: string;
  description: string;
  hours: string;
  address?: string;
  website?: string;
  reelUrl?: string;
  videoUrl?: string;
  tags: string[];
  aspectRatio: string;
  authorId: Types.ObjectId;
  author: string;
  authorHandle: string;
  authorInitials: string;
  upvotes: number;
  upvotedBy: Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const GemSchema = new Schema<IGem>(
  {
    title: { type: String, required: true, trim: true, maxlength: 80 },
    category: { type: String, required: true, trim: true },
    area: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true, index: true },
    coordinates: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },
    source: { type: String, enum: ["community"], default: "community" },
    image: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true, maxlength: 400 },
    hours: { type: String, default: "Open 24/7", trim: true },
    address: { type: String, trim: true },
    website: { type: String, trim: true },
    reelUrl: { type: String, trim: true },
    videoUrl: { type: String, trim: true },
    tags: { type: [String], default: [] },
    aspectRatio: { type: String, default: "aspect-[4/5]" },
    authorId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    author: { type: String, required: true },
    authorHandle: { type: String, required: true, lowercase: true, index: true },
    authorInitials: { type: String, required: true },
    upvotes: { type: Number, default: 1, min: 0 },
    upvotedBy: { type: [Schema.Types.ObjectId], default: [] },
  },
  { timestamps: true }
);

export const Gem = mongoose.model<IGem>("Gem", GemSchema);
