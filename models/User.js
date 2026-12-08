import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true },
        email: { type: String, required: true, unique: true, lowercase: true, trim: true },
        passwordHash: String,
        password: String // Existing accounts migrate on their next successful login.
    },
    { timestamps: true }
);

const User = mongoose.model("User", userSchema);

export default User;
