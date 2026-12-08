import mongoose from "mongoose";

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/mitti_ki_baat";

export async function connectDatabase() {
    try {
        await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
        console.log("MongoDB connected");
    } catch {
        console.error("MongoDB unavailable. Retrying in 10 seconds.");
        setTimeout(connectDatabase, 10000);
    }
}

export function requireDatabase(req, res, next) {
    if (mongoose.connection.readyState !== 1) {
        return res.status(503).json({ message: "Database unavailable. Please try again shortly." });
    }
    next();
}
