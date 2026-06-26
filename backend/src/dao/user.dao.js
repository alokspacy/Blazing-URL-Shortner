import User from "../models/user.model.js";
import { getDBStatus } from "../config/db.config.js";

// In-Memory fallback store
const memoryUsers = [];
let nextUserId = 1;

export const userDAO = {
  async findByEmail(email) {
    const useMongo = getDBStatus();
    if (useMongo) {
      return await User.findOne({ email: email.toLowerCase() });
    } else {
      const normalizedEmail = email.toLowerCase();
      const user = memoryUsers.find(u => u.email === normalizedEmail);
      if (!user) return null;
      // Replicate mongoose object structure
      return {
        _id: user._id,
        email: user.email,
        password: user.password,
        createdAt: user.createdAt
      };
    }
  },

  async findById(id) {
    const useMongo = getDBStatus();
    if (useMongo) {
      return await User.findById(id);
    } else {
      const user = memoryUsers.find(u => u._id === id || u._id.toString() === id.toString());
      if (!user) return null;
      return {
        _id: user._id,
        email: user.email,
        createdAt: user.createdAt
      };
    }
  },

  async create({ email, password }) {
    const useMongo = getDBStatus();
    const normalizedEmail = email.toLowerCase();
    if (useMongo) {
      const newUser = new User({ email: normalizedEmail, password });
      return await newUser.save();
    } else {
      const newUser = {
        _id: `mem_usr_${nextUserId++}`,
        email: normalizedEmail,
        password,
        createdAt: new Date()
      };
      memoryUsers.push(newUser);
      return {
        _id: newUser._id,
        email: newUser.email,
        createdAt: newUser.createdAt
      };
    }
  },

  async updatePassword(email, newHashedPassword) {
    const useMongo = getDBStatus();
    const normalizedEmail = email.toLowerCase();
    if (useMongo) {
      return await User.findOneAndUpdate(
        { email: normalizedEmail },
        { password: newHashedPassword },
        { new: true }
      );
    } else {
      const user = memoryUsers.find(u => u.email === normalizedEmail);
      if (!user) return null;
      user.password = newHashedPassword;
      return {
        _id: user._id,
        email: user.email,
        createdAt: user.createdAt
      };
    }
  }
};
