const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const multer = require("multer");
const path = require("path");

const app = express();

mongoose.connect("mongodb://127.0.0.1:27017/user_management", {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log("✅ MongoDB Connected"))
.catch(err => console.error("❌ DB Connection Failed", err));

const userSchema = new mongoose.Schema({
  name: String,
  email: { type: String, unique: true },
  password: String,
  profilePicture: String,
});
const User = mongoose.model("User", userSchema);

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "public/uploads"),
  filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname)),
});
const upload = multer({ storage });

app.use(express.urlencoded({ extended: true }));
app.use(express.static("public"));
app.set("view engine", "ejs");

app.get("/", (req, res) => res.redirect("/login"));
app.get("/signup", (req, res) => res.render("signup"));

app.post("/signup", upload.single("profilePicture"), async (req, res) => {
  const { name, email, password } = req.body;
  const hashedPassword = await bcrypt.hash(password, 10);
  const newUser = new User({
    name,
    email,
    password: hashedPassword,
    profilePicture: req.file ? req.file.filename : "default.png",
  });
  await newUser.save();
  res.redirect("/login");
});

app.get("/login", (req, res) => res.render("login"));

app.post("/login", async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email });
  if (!user) return res.send("❌ User not found");
  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) return res.send("❌ Invalid credentials");
  res.redirect("/dashboard");
});

app.get("/dashboard", async (req, res) => {
  const users = await User.find();
  res.render("dashboard", { users });
});

app.get("/edit/:id", async (req, res) => {
  const user = await User.findById(req.params.id);
  res.render("edit", { user });
});

app.post("/edit/:id", upload.single("profilePicture"), async (req, res) => {
  const { name, email, password, oldPicture } = req.body;
  let updatedData = { name, email, profilePicture: oldPicture };
  if (req.file) updatedData.profilePicture = req.file.filename;
  if (password) updatedData.password = await bcrypt.hash(password, 10);
  await User.findByIdAndUpdate(req.params.id, updatedData);
  res.redirect("/dashboard");
});

app.get("/delete/:id", async (req, res) => {
  await User.findByIdAndDelete(req.params.id);
  res.redirect("/dashboard");
});

app.listen(3000, () => console.log("Server running on http://localhost:3000"));
