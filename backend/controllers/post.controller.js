import User from "../models/user.model.js";
import Notification from "../models/notification.model.js";
import cloudinary from "cloudinary";
import Post from "../models/post.model.js";

export const createPost = async (req, res) => {
    try {
        const { text, img } = req.body;
        const userId = req.userId.toString(); // Ensure userId is a string 

        const user = await User.findOne({ _id: userId });
        if (!user) {
            return res.status(404).send("User not found");
        }
        if(!text && !img){
            return res.status(400).send("Post must have text or image");
        }
        if(img){
            const uploadedImg = await cloudinary.uploader.upload(img);
            img = uploadedImg.secure_url;
        }
        const newPost = new Post({
            user: userId,
            text,
            img,
        });
        await newPost.save();
        res.status(201).json(newPost);
    } catch (error) {
       console.error("Error in createPost controller:", error);
        res.status(500).json({ error: "Internal server error" });
    }
}

export const deletePost = async (req, res) => {
    try {
        const { id } = req.params;
        const post = await Post.findOne({ _id: id }); // check user is the owner of the post
        if (!post) {
            return res.status(404).json({ error: "Post not found" });
        }
        if (post.user.toString() !== req.userId.toString()) {
            return res.status(401).json({ error: "You are not authorized to delete this post" });
        }
        if(post.img){
            const publicId = post.img.split('/').pop().split('.')[0];
            await cloudinary.uploader.destroy(publicId);
        }
        await Post.findByIdAndDelete({ _id: id });
        res.status(200).json({ message: "Post deleted successfully" });
    } catch (error) {
        console.error("Error in deletePost controller:", error);
        res.status(500).json({ error: "Internal server error" });
    }
}

export const createComment = async (req, res) => {
    try {
        const { text } = req.body;
        const postId = req.params.id;
        const userId = req.userId;

        if(!text){
            return res.status(400).json({ error: "Comment text is required" });
        }
        const post = await Post.findById(postId);
        if (!post) {
            return res.status(404).json({ error: "Post not found" });
        }

        const newComment = {
            user: userId,
            text: text,
        };

        post.comments.push(newComment); // comments is an array
        await post.save();
        console.log('Post comments after save:', post.comments);

        // notification
        const newNotification = new Notification({
            from: userId,
            to: post.user,
            type: "comment",
        });
        await newNotification.save();

        // return populated post so client gets populated comment.user
        const populatedPost = await Post.findById(post._id)
            .populate({ path: 'user', select: '-password' })
            .populate({ path: 'comments.user', select: '-password -email -following -followers -bio -link' });

        res.status(201).json(populatedPost);
    } catch (error) {
        console.error("Error in createComment controller:", error);
        res.status(500).json({
            message: "Error creating comment",
            error: error.message
        });
    }
} 

export const likeUnlikePost = async (req, res) => {
    try {
        const userId = req.userId;
        const postId = req.params.id;

        const post = await Post.findOne({ _id: postId });
        if (!post) {
            return res.status(404).json({ error: "Post not found" });
        }
        const userLikedPost  = post.likes.includes(userId);
        if (userLikedPost) {
           await Post.updateOne(postId, { $pull: { likes: userId } });
           await Post.updateOne(userId, { $pull: { likedPosts:postId } })
           res.status(200).json({ message: "Post unliked successfully" });
           return;
        } else {
           post.likes.push(userId);
           await post.save();
            // notification
            const postOwnerId = post.user;
            const newNotification = new Notification({
                from: req.userId,
                to: postOwnerId,
                type: "like",     
            });
            await newNotification.save();
            res.status(200).json({ message: "Post liked successfully" });
        }
    } catch (error) {
        console.error("Error in likeUnlikePost controller:", error);
        res.status(500).json({ error: "Internal server error" });
    }
}

export const getAllPosts = async (req, res) => {
    try {
        const posts = await Post.find()
            .sort({ createdAt: -1 })
            .populate({ path: "user", select: "-password" })
            .populate({ path: "comments.user", select: "-password -email -following -followers -bio -link" }); // populate nested comment user

        console.log('Fetched posts count:', posts.length);
        console.log('Fetched posts comments counts:', posts.map(p => p.comments.length));

        if(posts.length === 0){
            return res.status(404).json([]);
        }
        res.status(200).json(posts);
    } catch (error) {
        console.error("Error in Getall post controller:", error);
        res.status(500).json({ error: "Internal server error" });
    }
}