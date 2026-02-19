import User from "../models/user.model.js";  
import bcrypt from "bcryptjs";
import generateToken from "../utils/generateToken.js";  
export const signup = async(req, res) => {
    try {
        const { username, fullname, email, password } = req.body;
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return  res.status(400).json({error :   "Invalid email format"});
        }
        const existingEmail = await User.findOne({ email });
        const existingUsername = await User.findOne({ username });
        if (existingEmail || existingUsername) {
            return res.status(400).json({ error: "Already existing user or email" });
        }
        if(password.length < 6){
            return res.status(400).json({ error: "Password must be at least 6 characters long" });
        }
        //hashing the password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);
        const newUser = new User({
            username,
            fullname,
            email,
            password: hashedPassword,
        });
        if(newUser){
            const token = generateToken(newUser._id, res);
            console.log('Set-Cookie header (signup):', res.getHeader && res.getHeader('Set-Cookie'));
        await newUser.save();
        const responseData = {
            _id: newUser._id,
            username: newUser.username,
            fullname: newUser.fullname,
            email: newUser.email,   
            profileImg: newUser.profileImg, 
            coverImg: newUser.coverImg, 
            bio: newUser.bio,
            link: newUser.link,
            followers: newUser.followers,
            following: newUser.following,
        };
       
        if (process.env.NODE_ENV !== 'production') {
            responseData.token = token;
        }
        res.status(200).json(responseData);
        }else{ 
           res.status(400).json({ error: "Invalid user data" }); 
        }
        
    } catch (error) {
        console.error("Error in signup controller:", error);
        res.status(500).send("Error registering user");
    }
} 

export const login = async(req, res) => {
   try {
    const { username, password } = req.body;
    const user = await  User.findOne({ username });
    const isPasswordCorrect = user ? await bcrypt.compare(password, user?.password || ""):false
    if (!user || !isPasswordCorrect) {
        return res.status(400).json({ error: "Invalid username or password" });
    }
    const token = generateToken(user._id, res);
    console.log('Set-Cookie header (login):', res.getHeader && res.getHeader('Set-Cookie'));

    const responseData = {
        _id: user._id,
        username: user.username,    
        fullname: user.fullname,
        email: user.email,   
        profileImg: user.profileImg, 
        coverImg: user.coverImg,
        bio: user.bio,
        link: user.link,
        followers: user.followers,
        following: user.following,
    };
    if (process.env.NODE_ENV !== 'production') {
        responseData.token = token;
    }
    res.status(200).json(responseData);
    
   } catch (error) {
     console.error("Error in login controller:", error);
     res.status(500).send("Error logging in user");
   }
} 

export const logout = async (req, res) => {
    try {
        res.cookie("token", "", {
            maxAge: 0
        });
        res.status(200).json({ message: "Logged out successfully" });
    } catch (error) {
        console.log("Error in logout controller:", error);
        res.status(500).send("Error logging out user");
    }
} 

export const getMe = async (req, res) => {
    try {
        const user = await User.findOne ({ _id: req.userId }).select("-password");
        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }
        res.status(200).json(user);
    } catch (error) {
        console.log("Error in getMe controller:", error);
        res.status(500).send("Error getting user data");
    }           
}