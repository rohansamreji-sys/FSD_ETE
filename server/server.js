import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { User, Post, Comment } from "./models.js";

dotenv.config();
const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || "development_secret_change_me";
const topics = ["Technology", "Learning", "Design", "Gaming", "Fitness", "Lifestyle"];

app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));
app.use(express.json({ limit: "1mb" }));

const makeToken = (user) => jwt.sign({ id: user._id }, JWT_SECRET, { expiresIn: "7d" });

async function auth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: "Please log in to continue." });
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = await User.findById(payload.id);
    if (!req.user) return res.status(401).json({ message: "Account not found." });
    next();
  } catch {
    return res.status(401).json({ message: "Your session has expired. Please log in again." });
  }
}

const publicUser = (user) => ({
  id: user._id, name: user.name, email: user.email, interests: user.interests
});

app.get("/api/health", (_req, res) => res.json({ status: "ok", database: mongoose.connection.readyState === 1 ? "connected" : "disconnected" }));

app.post("/api/auth/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name?.trim() || !email?.trim() || !password) return res.status(400).json({ message: "Name, email and password are required." });
    if (password.length < 6) return res.status(400).json({ message: "Password must contain at least 6 characters." });
    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) return res.status(409).json({ message: "An account with this email already exists." });
    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({ name: name.trim(), email: email.toLowerCase().trim(), password: hashed });
    res.status(201).json({ token: makeToken(user), user: publicUser(user) });
  } catch (error) {
    res.status(500).json({ message: "Could not create account.", detail: error.message });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: (email || "").toLowerCase().trim() });
    if (!user || !(await bcrypt.compare(password || "", user.password))) return res.status(401).json({ message: "Incorrect email or password." });
    res.json({ token: makeToken(user), user: publicUser(user) });
  } catch (error) {
    res.status(500).json({ message: "Login failed.", detail: error.message });
  }
});

app.get("/api/auth/me", auth, (req, res) => res.json({ user: publicUser(req.user) }));

app.get("/api/posts", async (req, res) => {
  try {
    const { q = "", topic = "", sort = "latest", interests = "" } = req.query;
    const filter = {};
    if (topic && topic !== "All") filter.topic = topic;
    if (q.trim()) filter.$or = [
      { title: { $regex: q.trim(), $options: "i" } },
      { body: { $regex: q.trim(), $options: "i" } },
      { topic: { $regex: q.trim(), $options: "i" } }
    ];
    let posts = await Post.find(filter).lean();
    const interestList = interests.split(",").filter(Boolean);
    const score = (p) => p.upvotes.length - p.downvotes.length;
    if (sort === "popular") posts.sort((a, b) => score(b) - score(a));
    else if (sort === "for-you" && interestList.length) {
      posts.sort((a, b) => Number(interestList.includes(b.topic)) - Number(interestList.includes(a.topic)) || new Date(b.createdAt) - new Date(a.createdAt));
    } else posts.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.json(posts.map(p => ({ ...p, score: score(p), commentCount: 0 })));
  } catch (error) {
    res.status(500).json({ message: "Could not load posts.", detail: error.message });
  }
});

app.post("/api/posts", auth, async (req, res) => {
  try {
    const { title, body, topic } = req.body;
    if (!title?.trim() || !body?.trim() || !topic) return res.status(400).json({ message: "Title, description and topic are required." });
    const post = await Post.create({ title: title.trim(), body: body.trim(), topic, author: req.user._id, authorName: req.user.name });
    res.status(201).json(post);
  } catch (error) {
    res.status(500).json({ message: "Could not create post.", detail: error.message });
  }
});

app.get("/api/posts/:id", async (req, res) => {
  try {
    const post = await Post.findById(req.params.id).lean();
    if (!post) return res.status(404).json({ message: "Post not found." });
    const comments = await Comment.find({ post: post._id }).sort({ createdAt: 1 }).lean();
    res.json({ ...post, score: post.upvotes.length - post.downvotes.length, comments });
  } catch {
    res.status(400).json({ message: "Invalid post ID." });
  }
});

app.post("/api/posts/:id/comments", auth, async (req, res) => {
  try {
    const text = req.body.text?.trim();
    if (!text) return res.status(400).json({ message: "Comment cannot be empty." });
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: "Post not found." });
    const comment = await Comment.create({ post: post._id, author: req.user._id, authorName: req.user.name, text });
    res.status(201).json(comment);
  } catch {
    res.status(400).json({ message: "Could not add comment." });
  }
});

app.post("/api/posts/:id/vote", auth, async (req, res) => {
  try {
    const { value } = req.body;
    if (![1, -1, 0].includes(value)) return res.status(400).json({ message: "Vote must be 1, -1 or 0." });
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: "Post not found." });
    post.upvotes = post.upvotes.filter(id => id.toString() !== req.user._id.toString());
    post.downvotes = post.downvotes.filter(id => id.toString() !== req.user._id.toString());
    if (value === 1) post.upvotes.push(req.user._id);
    if (value === -1) post.downvotes.push(req.user._id);
    await post.save();
    res.json({ score: post.upvotes.length - post.downvotes.length });
  } catch {
    res.status(400).json({ message: "Could not save vote." });
  }
});

app.post("/api/posts/:id/save", auth, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: "Post not found." });
    const exists = req.user.savedPosts.some(id => id.toString() === post._id.toString());
    if (exists) req.user.savedPosts = req.user.savedPosts.filter(id => id.toString() !== post._id.toString());
    else req.user.savedPosts.push(post._id);
    await req.user.save();
    res.json({ saved: !exists });
  } catch {
    res.status(400).json({ message: "Could not update saved posts." });
  }
});

app.get("/api/users/me/activity", auth, async (req, res) => {
  const [posts, saved] = await Promise.all([
    Post.find({ author: req.user._id }).sort({ createdAt: -1 }).lean(),
    Post.find({ _id: { $in: req.user.savedPosts } }).sort({ createdAt: -1 }).lean()
  ]);
  res.json({ posts, saved });
});

app.put("/api/users/me/interests", auth, async (req, res) => {
  const interests = Array.isArray(req.body.interests) ? req.body.interests.filter(t => topics.includes(t)) : [];
  req.user.interests = interests;
  await req.user.save();
  res.json({ interests });
});

async function seedPosts() {
  if (await Post.countDocuments()) return;
  const demo = await User.findOne({ email: "hello@circle.demo" });
  let author = demo;
  if (!author) {
    author = await User.create({ name: "Circle Team", email: "hello@circle.demo", password: await bcrypt.hash("circle123", 10), interests: topics });
  }
  const samples = [
    ["What small habit made the biggest difference to your learning?", "I started writing a three-line summary after every study session. It helps me remember what I learned and makes revision less stressful. What works for you?", "Learning"],
    ["Show us a project you are proud of", "It does not have to be perfect or finished. Share what you built, what you learned, and one thing you would improve next time.", "Technology"],
    ["How do you keep a design simple without making it boring?", "I have been trying to use fewer colours and stronger spacing. Curious to hear how other designers approach visual hierarchy.", "Design"],
    ["What game do you keep coming back to?", "Looking for games that are fun in short sessions and still have something interesting to discover.", "Gaming"],
    ["What is your favourite way to stay consistent with fitness?", "I am experimenting with realistic weekly goals instead of ambitious daily targets. What has helped you stay consistent?", "Fitness"]
  ];
  await Post.insertMany(samples.map(([title, body, topic]) => ({ title, body, topic, author: author._id, authorName: author.name, upvotes: [], downvotes: [] })));
}

mongoose.connect(process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/circle_community")
  .then(async () => {
    console.log("MongoDB connected");
    await seedPosts();
    app.listen(PORT, () => console.log(`Circle API running at http://localhost:${PORT}`));
  })
  .catch(error => {
    console.error("MongoDB connection failed:", error.message);
    process.exit(1);
  });
