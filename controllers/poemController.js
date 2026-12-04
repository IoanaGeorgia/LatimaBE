import mongoose from "mongoose";
import Poem from "../models/Poem.js";
import User from "../models/User.js";

function escapeRegex(str = "") {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export const getAllPoems = async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 12, 1), 50);
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.authorId) {
      filter.authorId = req.query.authorId;
    }

    const [poems, total] = await Promise.all([
      Poem.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Poem.countDocuments(filter)
    ]);

    return res.json({
      message: "success",
      data: poems,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasMore: skip + poems.length < total
      }
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

export const addPoem = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        message: "fail",
        error: "Unauthorized"
      });
    }

    const { title, text, categories, main_category, tags } = req.body;

    if (!title || !text) {
      return res.status(400).json({
        message: "fail",
        error: "Title and text are required fields."
      });
    }

    const newPoem = new Poem({
      title: String(title).trim(),
      text,
      categories: Array.isArray(categories) ? categories : [],
      main_category: main_category || '',
      tags: Array.isArray(tags) ? tags : [],
      authorId: req.user._id,
      author: req.user.username || 'Anonymous'
    });

    const savedPoem = await newPoem.save();
    return res.status(201).json({ message: "success", data: savedPoem });
  } catch (err) {
    return res.status(400).json({ message: "fail", error: err.message });
  }
};

export const editPoem = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        message: "fail",
        error: "Unauthorized"
      });
    }

    const poemId = req.params.id || req.body._id;
    const { title, text, categories, main_category, tags } = req.body;

    if (!poemId) {
      return res.status(400).json({
        message: "fail",
        error: "Id is required"
      });
    }

    if (!mongoose.Types.ObjectId.isValid(poemId)) {
      return res.status(400).json({
        message: "fail",
        error: "Invalid poem id"
      });
    }

    if (!title || !text) {
      return res.status(400).json({
        message: "fail",
        error: "Title and text are required fields."
      });
    }

    const poemToEdit = await Poem.findById(poemId);

    if (!poemToEdit) {
      return res.status(404).json({ error: "Id doesn't match any poem in the database" });
    }

    const isOwner = poemToEdit.authorId
      ? String(poemToEdit.authorId) === String(req.user._id)
      : poemToEdit.author === req.user.username;

    if (!isOwner && req.user.is_admin !== 1) {
      return res.status(403).json({
        message: "fail",
        error: "Forbidden: you can only edit your own poems."
      });
    }

    poemToEdit.title = String(title).trim();
    poemToEdit.text = text;
    if (categories !== undefined) poemToEdit.categories = categories;
    if (main_category !== undefined) poemToEdit.main_category = main_category;
    if (tags !== undefined) poemToEdit.tags = tags;

    const updatedPoem = await poemToEdit.save();
    return res.status(200).json({
      message: "success",
      data: updatedPoem
    });
  } catch (err) {
    return res.status(500).json({ message: "fail", error: err.message });
  }
};

export const deletePoem = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { id } = req.params;

    const poemToDelete = await Poem.findById(id);

    if (!poemToDelete) {
      return res.status(404).json({ error: "Poem not found!" });
    }

    const isOwner = poemToDelete.authorId
      ? String(poemToDelete.authorId) === String(req.user._id)
      : poemToDelete.author === req.user.username;

    if (!isOwner && req.user.is_admin !== 1) {
      return res.status(403).json({
        message: "fail",
        error: "Forbidden: you can only delete your own poems."
      });
    }

    await poemToDelete.deleteOne();
    return res.status(200).json({ message: "success", data: poemToDelete });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

export const addToFavourites = async (req, res) => {
  try {
    const foundUser = req.user;

    if (!foundUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { id } = req.body;

    if (!id) {
      return res.status(400).json({ error: "Id is required" });
    }

    if (!Array.isArray(foundUser.isFavourite)) {
      foundUser.isFavourite = [];
    }

    const isAlreadyFavorite = foundUser.isFavourite.some(
      (favId) => favId.toString() === id.toString()
    );

    if (isAlreadyFavorite) {
      foundUser.isFavourite.pull(id);
    } else {
      foundUser.isFavourite.push(id);
    }

    await foundUser.save();

    res.status(200).json({
      success: true,
      isFavourite: !isAlreadyFavorite,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const favouritePoems = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id || req.userId;
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const user = await User.findById(userId).lean();
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const rawIds = Array.isArray(user.isFavourite)
      ? user.isFavourite
      : Array.isArray(user.favourites)
        ? user.favourites
        : [];

    const validObjectIds = rawIds
      .map((id) => String(id))
      .filter((id) => mongoose.Types.ObjectId.isValid(id))
      .map((id) => new mongoose.Types.ObjectId(id));

    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 9, 1), 50);
    const skip = (page - 1) * limit;

    const filter = { _id: { $in: validObjectIds } };

    const [poems, total] = await Promise.all([
      Poem.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Poem.countDocuments(filter)
    ]);

    return res.status(200).json({
      message: "success",
      data: poems,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasMore: skip + poems.length < total
      }
    });
  } catch (err) {
    return res.status(500).json({ message: "fail", error: err.message });
  }
};

export const searchPoems = async (req, res) => {
  try {
    const rawQuery = typeof req.query.q === "string" ? req.query.q.trim() : "";
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 9, 1), 50);
    const skip = (page - 1) * limit;

    if (!rawQuery) {
      return res.status(200).json({
        message: "success",
        data: [],
        pagination: {
          page: 1,
          limit,
          total: 0,
          totalPages: 0,
          hasMore: false
        }
      });
    }

    const safeRegex = new RegExp(escapeRegex(rawQuery), "i");
    const filter = {
      $or: [
        { title: safeRegex },
        { author: safeRegex },
        { main_category: safeRegex },
        { categories: safeRegex },
        { tags: safeRegex }
      ]
    };

    const [poems, total] = await Promise.all([
      Poem.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Poem.countDocuments(filter)
    ]);

    return res.status(200).json({
      message: "success",
      data: poems,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasMore: skip + poems.length < total
      }
    });
  } catch (err) {
    return res.status(500).json({
      message: "fail",
      error: err.message
    });
  }
};


export const getPoemById = async (req, res) => {
  try {
    const rawId = String(req.params.id || "").trim();

    if (!mongoose.Types.ObjectId.isValid(rawId)) {
      return res.status(400).json({
        message: "fail",
        error: "Invalid poem ID"
      });
    }

    const poem = await Poem.findById(rawId);

    if (!poem) {
      return res.status(404).json({
        message: "fail",
        error: "Poem not found"
      });
    }

    return res.status(200).json({
      message: "success",
      data: poem
    });
  } catch (err) {
    return res.status(500).json({
      message: "fail",
      error: err.message
    });
  }
};