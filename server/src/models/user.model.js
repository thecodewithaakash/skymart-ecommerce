import mongoose from "mongoose";

function normalizeEmail(val) {
  return val ? val.trim().toLowerCase() : val;
}

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minLength: [3, "Name must be atleast 3 characters."],
      maxlength: [100, "Name cannot exceed 100 characters"],
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      trim: true,
      unique: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, "Please enter a valid email address"],
      set: normalizeEmail
    },
    passwordHash: {
      type: String,
      required: true
    },
    role: {
      type: String,
      enum: ["user", "seller"],
      default: "user",
    },
    refreshToken: String,
  },
  { timestamps: true },
);

const userModel = mongoose.model("User", userSchema);
export default userModel;
