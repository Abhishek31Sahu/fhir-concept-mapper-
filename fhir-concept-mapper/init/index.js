import { initData } from "./data.js";
import mongoose from "mongoose";
import NAMASTE from "../models/namasteCode.js";

mongoose
  .connect("mongodb://127.0.0.1:27017/NAMASTE-DUAL-Coding", {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })
  .then(() => {
    console.log("✅ Connected to MongoDB");
  })
  .catch((err) => {
    console.error("❌ MongoDB connection error:", err);
  });

const initDB = async () => {
  await NAMASTE.deleteMany({});

  const NAMASTEInfo = initData.map((obj) => ({
    ...obj,
  }));
  await NAMASTE.insertMany(NAMASTEInfo);
  console.log("data was initialized");
};

initDB();
