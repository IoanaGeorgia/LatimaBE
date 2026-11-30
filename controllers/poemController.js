
import jwt from "jsonwebtoken";
const JWT_SECRET = process.env.JWT_SECRET || 'latima_default_fallback_secret_key_123';
import Poem from "../models/Poem.js";
import Category from "../models/Category.js";
import User from "../models/User.js";

export const getAllPoems = async (req, res) => {
  try {
    const poems = await Poem.find();
    res.json({ message: "success", data: poems });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const addPoem = async (req, res) => {
  try {
    const { title, text, categories, main_category, tags, author } = req.body;

    if (!title || !text) {
      return res.status(400).json({
        message: "fail",
        error: "Title and text are required fields."
      });
    }

    const newPoem = new Poem({
      title: title.trim(),
      text,
      categories: categories || [],
      main_category: main_category || '',
      tags: tags || [],
      author: author || 'default'
    });

    const savedPoem = await newPoem.save();
    res.status(201).json({ message: "success", data: savedPoem });
  } catch (err) {
    res.status(400).json({ message: "fail", error: err.message });
  }
};


export const editPoem = async (req, res) => {
  try {
    const { title, text, categories, main_category, tags, _id } = req.body;

    if (!_id) {
      return res.status(400).json({
        message: "fail",
        error: "Id is required"
      });
    }

    if (!title || !text) {
      return res.status(400).json({
        message: "fail",
        error: "Title and text are required fields."
      });
    }


    const poemToEdit = await Poem.findById(_id);

    if (!poemToEdit) {
      return res.status(400).json({ error: "Id doesn't match any poem in the database" });
    }

    poemToEdit.title = title;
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



export const getCategories = async (req, res) => {
  try {
    const categories = await Category.find();
    res.json({ message: 'success', data: categories });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


export const addToFavourites =  async (req, res) => {
  try {
    const token = req.cookies?.token;

    if (!token) {
      return res.status(401).json({ error: "Unauthorized: No token provided" });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const foundUser = await User.findById(decoded.userId);

    if (!foundUser) {
      return res.status(404).json({ error: "User not found!" });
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


export const favouritePoems =  async(req, res)=>{
  try{
     const token = req.cookies?.token;

    if (!token) {
      return res.status(401).json({ error: "Unauthorized: No token provided" });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const foundUser = await User.findById(decoded.userId).populate('isFavourite');

    if (!foundUser) {
      return res.status(404).json({ error: "User not found!" });
    }

    res.status(200).json({
      success: true,
      poems: foundUser.isFavourite || []
    });

  }catch (err){
    res.status(500).json({error:"Server failure"})
  }
}
