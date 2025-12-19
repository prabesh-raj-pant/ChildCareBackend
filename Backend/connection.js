import mongoose from "mongoose";
mongoose.set("strictQuery", true);

export async function connectMongoDb(url) {
  return mongoose.connect(url);
}