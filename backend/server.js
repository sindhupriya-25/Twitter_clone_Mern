//const express = require('express');
import express from 'express';
import dotenv from 'dotenv';  
import cookieParser from "cookie-parser";
import cors from 'cors';
import cloudinary from 'cloudinary';

import authRoute from './routes/auth.route.js';
import userRoute from './routes/user.route.js';
import postRoute from './routes/post.route.js';
import connectDB from "./db/connectDB.js";
import User from './models/user.model.js';

dotenv.config();
cloudinary.config({
    cloud_name: process.env.CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_KEY_SECRET,
});
const app = express();
const PORT = process.env.PORT || 5000;

app.use(express.json());
app.use(cookieParser());

// Enable CORS for frontend with credentials so cookies can be sent from the browser
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true,
}));

app.get("/debug-cookies", (req, res) => {
  console.log("Debug cookies endpoint - cookies:", req.cookies, "cookie header:", req.headers && req.headers.cookie);
  res.json({ cookies: req.cookies, cookieHeader: req.headers && req.headers.cookie });
});

// Test route: set a non-httpOnly cookie so you can verify if the browser accepts Set-Cookie
app.get("/set-test-cookie", (req, res) => {
  res.cookie("testCookie", "ok", { maxAge: 60 * 1000, httpOnly: false, sameSite: 'lax', secure: false });
  console.log("Set-Cookie header (test):", res.getHeader && res.getHeader('Set-Cookie'));
  res.json({ message: "Test cookie set", cookies: req.cookies, setCookie: res.getHeader && res.getHeader('Set-Cookie') });
});

app.use("/api/auth" , authRoute);
app.use("/api/users", userRoute);
app.use("/api/posts", postRoute); // Placeholder for posts route
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
    console.log("MONGO_URL from env:", process.env.MONGO_URL);

    connectDB();
});



export default app;
