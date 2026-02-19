import User from "../models/user.model.js";
import Notification from "../models/notification.model.js";
import bcrypt from "bcryptjs";
import cloudinary from "cloudinary";

export const getProfile = async (req, res) => {
    try {
        const { username } = req.params;
        const user = await User.findOne({ username });
        ;
        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }
        res.status(200).json({user});

    } catch (error) {
        console.error("Error in getProfile controller:", error);
        res.status(500).send("Error fetching user profile");
    }
}

export const followUnFollowUser = async (req, res) => {
    try {
        const { id } = req.params;
        const userToModify = await User.findById(id);
        // Fetch the current user from the db using the id set by protectRoute
        const currentUser = await User.findById(req.userId);
        if (id === req.userId) {
            return res.status(400).json({ error: "You cannot follow/unfollow yourself" });
        }

        if(!userToModify|| !currentUser){
            return res.status(404).json({ error: "User not found" });
        }

        const isFollowing = currentUser.following?.includes(id);

        if(isFollowing){
            await User.findByIdAndUpdate(id, { $pull: { followers: req.userId } });
            await User.findByIdAndUpdate(req.userId, { $pull: { following: id } });
            res.status(200).json({ message: "Unfollowed successfully" });
        } else {
            //follow
            await User.findByIdAndUpdate(id, { $push: { followers: req.userId } });
            await User.findByIdAndUpdate(req.userId, { $push: { following: id } });
            // notification
            const newNotification = new Notification({
                from: req.userId,
                to: userToModify._id,
                type: "follow",     
            });
            await newNotification.save();
            res.status(200).json({ message: "Followed successfully" });
        }
    } catch (error) {
        console.error("Error in followUnFollowUser controller:", error);
        res.status(500).send("Error following/unfollowing user");
    }
}

export const getsuggestedUsers = async (req, res) => {
    try {
        const userId = req.userId;
        const currentUser = await User.findById(userId);
        const userFollowedByMe = await User.findById(userId).select("-password"); // to get following array
        const users = await User.aggregate([
            { $match: { _id: { $ne: userId,  } } },
            { $sample: { size: 10 } } // Adjust the size as needed
        ]);
        const filteredUsers = users.filter(user => !userFollowedByMe.following.includes(user._id)); // check followed users not in an array
        const suggestedUsers = filteredUsers.slice(0, 4); // Limit to 5 users
        suggestedUsers.forEach(user => {
            user.password = null; // Exclude password field
        });
        res.status(200).json({ suggestedUsers });
    } catch (error) {
        console.error("Error in getsuggestedUsers controller:", error);
        res.status(500).send("Error fetching suggested users");
    }
}

export const updateUser = async (req, res) => {
    try {
        const userId = req.userId;
        const { username, email, fullname, bio, link, currentPassword, newPassword } = req.body || {};
        let { profileImg, coverImg} = req.body || {};
        let user = await User.findById(userId);
        if(!user){
            return res.status(404).json({ error: "User not found" });
        }
        if((currentPassword && !newPassword)||(!currentPassword && newPassword)){
            return res.status(400).json({ error: "Please provide both the current and new passwords" });
        }
        if(currentPassword && newPassword){
            const isMatch = await bcrypt.compare(currentPassword, user.password);
            if(!isMatch){
                return res.status(400).json({ error: "Current password is incorrect" });
            }
            if(newPassword.length < 6){
                return res.status(400).json({ error: "New password must be at least 6 characters long" });
            }
            const salt = await bcrypt.genSalt(10);
            const hashedNewPassword = await bcrypt.hash(newPassword, salt);
            user.password = hashedNewPassword;
        }  
        if(profileImg){
            if(user.profileImg){
                const publicId = user.profileImg.split('/').pop().split('.')[0];
                await cloudinary.uploader.destroy(publicId);
            }
            const uploadedProfileImg = await cloudinary.uploader.upload(profileImg);
            user.profileImg = uploadedProfileImg.secure_url;
        }
        if(coverImg){
             if(user.coverImg){
                const publicId = user.coverImg.split('/').pop().split('.')[0];
                await cloudinary.uploader.destroy(publicId);
            }
            const uploadedCoverImg = await cloudinary.uploader.upload(coverImg);
            user.coverImg = uploadedCoverImg.secure_url;
        }
        user.username = username || user.username;
        user.email = email || user.email;
        user.fullname = fullname || user.fullname;  
        user.bio = bio || user.bio;
        user.link = link || user.link;
        await user.save();
        user.password = null;
        res.status(200).json(user);
    } catch (error) {
        console.error("Error in updateUser controller:", error);
        res.status(500).json({ error: "Internal server error" });
    }
}