import mongoose from "mongoose";

const accurate = new mongoose.Schema({
  NAMC_CODE: { type: String, required: true },
  searchName: { type: String, required: true },
});

const Efficient = mongoose.model("Efficient", accurate);
export default Efficient;
