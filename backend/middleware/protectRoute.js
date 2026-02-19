import jwt from "jsonwebtoken";
import User from "../models/user.model.js";

const protectRoute = async (req, res, next) => {
  try {
    const token = req.cookies.token;
    // console.log("Token from cookies:", token);
    // console.log("Request cookies object:", req.cookies);
    // console.log("Cookie header:", req.headers && req.headers.cookie);
    if (!token) {
      return res.status(401).json({ error: "Not authorized, no token" });
    }
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (!decoded) {
      return res.status(401).json({ error: "Not authorized, invalid token" });
    }
    const user = await User.findOne({ _id: decoded.id }).select("-password");

    if (!user) {
      return res.status(401).json({ error: "Not authorized, user not found" });
    }
    req.userId = decoded.id;
    next();
  } catch (error) {
    console.log("Error in protectRoute middleware:", error);
    res.status(500).send("Error protecting route");
  }
}

export default protectRoute;