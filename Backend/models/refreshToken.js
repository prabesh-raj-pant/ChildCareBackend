import mongoose from "mongoose";

const refreshTokenSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  tokenHash: { type: String, required: true, unique: true, index: true },
  deviceId: { type: String, required: true, index: true },
  deviceName: { type: String },            // optional friendly name
  userAgent: { type: String },             // store UA for admin view
  ip: { type: String },                    // last seen IP
  createdAt: { type: Date, default: Date.now },
  expiresAt: { type: Date, required: true }
});

refreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.models.RefreshToken || mongoose.model("RefreshToken", refreshTokenSchema);