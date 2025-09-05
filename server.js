const express = require("express");
const mongoose = require("mongoose");
const crypto = require("crypto");
const User = require("./models/User");  
const Post = require("./models/Post"); 

const app = express();
app.use(express.json());

// Kết nối với MongoDB
mongoose.connect("mongodb://localhost:27017/testdb")
  .then(() => console.log("MongoDB connected"))
  .catch(err => console.log("MongoDB error:", err));

// Phần Đăng ký
app.post("/users/register", async (req, res) => {
  try {
    const { userName, email, password } = req.body;
    if (!userName || !email || !password) {
      return res.status(400).json({ error: "Missing fields" });
    }
    const exist = await User.findOne({ email });
    if (exist) return res.status(400).json({ error: "Email already exists" });

    const user = new User({ userName, email, password });
    await user.save();
    res.json({ message: "Register success" });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Phần Đăng Nhập
app.post("/users/login", async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email, password });
  if (!user) return res.status(400).json({ error: "Invalid credentials" });

  const rand = crypto.randomBytes(6).toString("hex");
  user.apiKey = `mern-${user._id}-${user.email}-${rand}`;
  await user.save();

  res.json({ apiKey: user.apiKey });
});

// Phần kiểm tra apiKey
async function checkApiKey(req, res, next) {
  const { apiKey } = req.query;
  if (!apiKey) return res.status(401).json({ error: "Missing apiKey" });

  const user = await User.findOne({ apiKey });
  if (!user) return res.status(401).json({ error: "Invalid apiKey" });

  req.user = user;
  next();
}

// Phần Tạo Bài Đăng
app.post("/posts", checkApiKey, async (req, res) => {
  const { content } = req.body;
  if (!content) return res.status(400).json({ error: "Content required" });

  const post = new Post({ userId: req.user._id, content });
  await post.save();

  res.json({ message: "Post created", post });
});

// Phần Cập Nhật Bài Đăng
app.put("/posts/:id", checkApiKey, async (req, res) => {
  const { id } = req.params;
  const { content } = req.body;

  const post = await Post.findById(id);
  if (!post) return res.status(404).json({ error: "Post not found" });

  post.content = content || post.content;
  post.updatedAt = new Date();
  await post.save();

  res.json({ message: "Post updated", post });
});

// Chạy Sever
app.listen(3000, () => console.log("Server running at http://localhost:3000"));
