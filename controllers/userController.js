import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Poem from "../models/User.js";

const JWT_SECRET = process.env.JWT_SECRET || 'latima_default_fallback_secret_key_123';

export const createUser = async (req, res) => {
  try {
    const { username, mail, password } = req.body;

    if (!username || !mail || !password) {
      return res.status(400).json({ error: "Username, mail and password are required fields" });
    }

    const normalizedMail = mail.toLowerCase().trim();
    const foundUser = await User.findOne({ mail: normalizedMail });

    if (foundUser) {
      return res.status(400).json({ error: "Mail already part of an account" });
    }

    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    const newUser = new User({
      username: username,
      mail: normalizedMail,
      password: hashedPassword
    });

    const savedUser = await newUser.save();

    const token = jwt.sign({ userId: savedUser._id }, JWT_SECRET, { expiresIn: '7d' });

    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60 * 1000
    });

    const userResponse = savedUser.toObject();
    delete userResponse.password;

    res.status(201).json({ message: "success", data: userResponse });

  } catch (err) {
    res.status(400).json({
      error: err.message,
      message: "Couldn't create user"
    });
  }
};

export const loginUser = async (req, res) => {
  try {
    const { mail, password } = req.body;

    if (!mail || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const normalizedMail = mail.toLowerCase().trim();
    const foundUserByMail = await User.findOne({ mail: normalizedMail });

    if (!foundUserByMail) {
      return res.status(400).json({ error: "Mail not found", message: "E-mail address not found in database" });
    }

    const isPasswordCorrect = await bcrypt.compare(password, foundUserByMail.password);

    if (!isPasswordCorrect) {
      return res.status(400).json({ message: "Invalid email or password" });
    }

    const token = jwt.sign(
      { userId: foundUserByMail._id },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60 * 1000
    });

    const userResponse = foundUserByMail.toObject();
    delete userResponse.password;

    return res.status(200).json({ message: "User authenticated successfully", data: userResponse });

  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ message: "Error logging user in", error: err.message });
  }
};

export const getUser = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    return res.status(200).json({ message: "success", data: req.user });
  } catch (err) {
    return res.status(500).json({
      error: "Failed to fetch user",
      message: err.message
    });
  }
};

export const logoutUser = async (req, res) => {
  res.clearCookie('token', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/'
  });

  return res.status(200).json({ message: "Logged out successfully" });
};

export const deleteUser = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const userToDelete = await User.findById(req.user._id);
    if (!userToDelete) {
      return res.status(404).json({ error: "User not found!" });
    }

    await Poem.deleteMany({ author: userToDelete.username });
    await User.deleteOne({ _id: userToDelete._id });

    res.clearCookie("token", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/"
    });

    return res.status(200).json({ message: "User and their poems deleted successfully" });
  } catch (err) {
    return res.status(500).json({
      error: "Failed to delete user",
      message: err.message
    });
  }
};

export const editUser = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { username, mail, currentPassword, newPassword } = req.body;

    if (!username || !mail) {
      return res.status(400).json({ error: "Username and mail are required fields" });
    }

    const trimmedUsername = String(username).trim();
    const normalizedMail = String(mail).toLowerCase().trim();

    if (!trimmedUsername || !normalizedMail) {
      return res.status(400).json({ error: "Username and mail cannot be empty" });
    }

    const foundUser = await User.findById(req.user._id);
    if (!foundUser) {
      return res.status(404).json({ error: "User not found!" });
    }

    const existingMailUser = await User.findOne({
      mail: normalizedMail,
      _id: { $ne: foundUser._id }
    });

    if (existingMailUser) {
      return res.status(400).json({ error: "Mail already part of an account" });
    }

    if (newPassword) {
      if (!currentPassword) {
        return res.status(400).json({ error: "Current password is required to set a new password" });
      }

      if (String(newPassword).length < 6) {
        return res.status(400).json({ error: "New password must be at least 6 characters" });
      }

      const isPasswordCorrect = await bcrypt.compare(currentPassword, foundUser.password);
      if (!isPasswordCorrect) {
        return res.status(400).json({ error: "Current password is incorrect" });
      }

      const saltRounds = 10;
      foundUser.password = await bcrypt.hash(newPassword, saltRounds);
    }

    foundUser.username = trimmedUsername;
    foundUser.mail = normalizedMail;

    const updatedUser = await foundUser.save();

    const userResponse = updatedUser.toObject();
    delete userResponse.password;

    return res.status(200).json({
      message: "User updated successfully",
      data: userResponse
    });
  } catch (err) {
    console.error("Edit user error:", err);
    return res.status(500).json({
      error: "Error updating user",
      message: err.message
    });
  }
};
