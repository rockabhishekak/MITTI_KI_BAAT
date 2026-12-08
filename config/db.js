import mongoose from "mongoose";

let pendingConnection;

export async function requireDatabase(req, res, next) {
    const uri = process.env.MONGODB_URI || (process.env.VERCEL ? null : "mongodb://127.0.0.1:27017/mitti_ki_baat");
    try {
        if (!uri) throw new Error("Missing MongoDB configuration");
        if (mongoose.connection.readyState !== 1) {
            pendingConnection ??= mongoose.connect(uri, { serverSelectionTimeoutMS: 5000, maxPoolSize: 5 })
                .finally(() => { pendingConnection = undefined; });
            await pendingConnection;
        }
    } catch {
        return res.status(503).json({ message: "Database unavailable. Please try again shortly." });
    }
    next();
}
