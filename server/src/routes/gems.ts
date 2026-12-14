import { Router } from "express";
import mongoose from "mongoose";
import { Gem } from "../models/Gem";
import { User } from "../models/User";
import { optionalAuth, requireAuth, type AuthRequest } from "../middleware/auth";

const router = Router();

const ASPECT_RATIOS = [
  "aspect-[4/5]",
  "aspect-square",
  "aspect-[4/3]",
  "aspect-[16/9]",
];

function serializeGem(
  gem: InstanceType<typeof Gem>,
  currentUser?: InstanceType<typeof User> | null
) {
  const id = gem._id.toString();
  return {
    id,
    title: gem.title,
    category: gem.category,
    area: gem.area,
    city: gem.city,
    coordinates: gem.coordinates,
    source: gem.source,
    image: gem.image,
    description: gem.description,
    hours: gem.hours,
    address: gem.address,
    website: gem.website,
    reelUrl: gem.reelUrl,
    videoUrl: gem.videoUrl,
    tags: gem.tags,
    aspectRatio: gem.aspectRatio,
    author: gem.author,
    authorHandle: `@${gem.authorHandle}`,
    authorInitials: gem.authorInitials,
    upvotes: gem.upvotes,
    isUpvoted: currentUser ? currentUser.upvotedGemIds.includes(id) : false,
    isBookmarked: currentUser ? currentUser.savedGemIds.includes(id) : false,
  };
}

// List gems (optionally filtered by city, category, or creator handle)
router.get("/", optionalAuth, async (req: AuthRequest, res) => {
  try {
    const { city, category, handle } = req.query;
    const filter: Record<string, unknown> = {};

    if (typeof city === "string" && city.trim()) {
      filter.city = new RegExp(`^${city.trim()}$`, "i");
    }
    if (typeof category === "string" && category.trim() && category !== "All") {
      filter.category = new RegExp(category.trim(), "i");
    }
    if (typeof handle === "string" && handle.trim()) {
      filter.authorHandle = handle.trim().replace(/^@+/, "").toLowerCase();
    }

    const [gems, currentUser] = await Promise.all([
      Gem.find(filter).sort({ createdAt: -1 }).limit(100),
      req.userId ? User.findById(req.userId) : Promise.resolve(null),
    ]);

    res.json({ gems: gems.map((g) => serializeGem(g, currentUser)) });
  } catch (err) {
    console.error("[gems GET]", err);
    res.status(500).json({ error: "Failed to load gems" });
  }
});

// Creator profile lookup (e.g. GET /api/gems/creator/kenji)
router.get("/creator/:handle", optionalAuth, async (req: AuthRequest, res) => {
  try {
    const cleanHandle = String(req.params.handle).replace(/^@+/, "").toLowerCase();
    const creator = await User.findOne({ handle: cleanHandle });
    if (!creator) {
      res.status(404).json({ error: "Creator not found" });
      return;
    }

    const [gems, currentUser] = await Promise.all([
      Gem.find({ authorHandle: cleanHandle }).sort({ createdAt: -1 }),
      req.userId ? User.findById(req.userId) : Promise.resolve(null),
    ]);

    res.json({
      creator: {
        name: creator.name,
        handle: `@${creator.handle}`,
        bio: creator.bio,
        city: creator.city,
        initials: creator.initials,
      },
      gems: gems.map((g) => serializeGem(g, currentUser)),
    });
  } catch (err) {
    console.error("[gems/creator GET]", err);
    res.status(500).json({ error: "Failed to load creator profile" });
  }
});

// Create a new community gem
router.post("/", requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      res.status(401).json({ error: "User not found" });
      return;
    }

    const {
      title,
      category,
      area,
      city,
      coordinates,
      image,
      description,
      hours,
      address,
      website,
      reelUrl,
      videoUrl,
      tags,
    } = req.body ?? {};

    if (!title || !category || !area || !image || !description || !coordinates?.lat || !coordinates?.lng) {
      res.status(400).json({
        error: "title, category, area, image, description, and coordinates are required",
      });
      return;
    }

    const normalizedTags = Array.isArray(tags)
      ? Array.from(
          new Set(
            tags
              .map((t) => String(t).trim().replace(/^#+/, ""))
              .filter(Boolean)
              .map((t) => `#${t}`)
          )
        ).slice(0, 6)
      : [`#CommunityGem`, `#${String(category).replace(/\s+/g, "")}`];

    const gem = await Gem.create({
      title: String(title).trim(),
      category: String(category).trim(),
      area: String(area).trim(),
      city: city ? String(city).trim() : user.city,
      coordinates: {
        lat: Number(coordinates.lat),
        lng: Number(coordinates.lng),
      },
      image: String(image).trim(),
      description: String(description).trim(),
      hours: hours ? String(hours).trim() : "Open 24/7",
      address: address ? String(address).trim() : undefined,
      website: website ? String(website).trim() : undefined,
      reelUrl: reelUrl ? String(reelUrl).trim() : undefined,
      videoUrl: videoUrl ? String(videoUrl).trim() : undefined,
      tags: normalizedTags,
      aspectRatio: ASPECT_RATIOS[Math.floor(Math.random() * ASPECT_RATIOS.length)],
      authorId: user._id,
      author: user.name,
      authorHandle: user.handle,
      authorInitials: user.initials,
      upvotes: 1,
      upvotedBy: [user._id],
    });

    await User.findByIdAndUpdate(user._id, {
      $addToSet: { upvotedGemIds: gem._id.toString() },
    });

    res.status(201).json({ gem: serializeGem(gem, user) });
  } catch (err) {
    console.error("[gems POST]", err);
    res.status(500).json({ error: "Failed to create gem" });
  }
});

// Toggle upvote (supports both MongoDB gems and external OSM place IDs on the user record)
router.post("/:id/upvote", requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = String(req.params.id);
    const user = await User.findById(req.userId);
    if (!user) {
      res.status(401).json({ error: "User not found" });
      return;
    }

    const alreadyUpvoted = user.upvotedGemIds.includes(id);
    const nextUpvoted = !alreadyUpvoted;

    await User.findByIdAndUpdate(
      user._id,
      alreadyUpvoted
        ? { $pull: { upvotedGemIds: id } }
        : { $addToSet: { upvotedGemIds: id } }
    );

    let upvotes: number | undefined;
    if (mongoose.Types.ObjectId.isValid(id)) {
      const gem = await Gem.findByIdAndUpdate(
        id,
        { $inc: { upvotes: alreadyUpvoted ? -1 : 1 } },
        { new: true }
      );
      upvotes = gem?.upvotes;
    }

    res.json({ id, isUpvoted: nextUpvoted, upvotes });
  } catch (err) {
    console.error("[gems/:id/upvote]", err);
    res.status(500).json({ error: "Failed to toggle upvote" });
  }
});

// Toggle bookmark (works for both MongoDB gems and external OSM place IDs)
router.post("/:id/bookmark", requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = String(req.params.id);
    const user = await User.findById(req.userId);
    if (!user) {
      res.status(401).json({ error: "User not found" });
      return;
    }

    const alreadySaved = user.savedGemIds.includes(id);
    await User.findByIdAndUpdate(
      user._id,
      alreadySaved
        ? { $pull: { savedGemIds: id } }
        : { $addToSet: { savedGemIds: id } }
    );

    res.json({ id, isBookmarked: !alreadySaved });
  } catch (err) {
    console.error("[gems/:id/bookmark]", err);
    res.status(500).json({ error: "Failed to toggle bookmark" });
  }
});

// Delete own gem
router.delete("/:id", requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = String(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ error: "Invalid gem id" });
      return;
    }
    const deleted = await Gem.findOneAndDelete({
      _id: id,
      authorId: req.userId,
    });
    if (!deleted) {
      res.status(404).json({ error: "Gem not found or unauthorized" });
      return;
    }
    res.json({ deletedId: id });
  } catch (err) {
    console.error("[gems DELETE]", err);
    res.status(500).json({ error: "Failed to delete gem" });
  }
});

export default router;
