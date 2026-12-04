import Category from "../models/Category.js";

export const getCategories = async (req, res) => {
  try {
    const categories = await Category.find();
    res.json({ message: 'success', data: categories });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};