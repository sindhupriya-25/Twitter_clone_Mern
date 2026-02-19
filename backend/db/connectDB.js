import mongoose from "mongoose";

const connectDb = async (mongoUrl) => {
    try {
        await mongoose.connect(process.env.MONGO_URL);
        console.log("Connected to MongoDB");
        console.log("Mongo Host:", mongoose.connection.host);
        console.log("Mongo DB:", mongoose.connection.name);
    } catch (error) {
        console.error("Error connecting to MongoDB:", error);
        process.exit(1); // stops the excution
    }
}

export default connectDb;

