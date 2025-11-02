import mongoose from "mongoose";

const detail = new mongoose.Schema({
  NAMC_ID: { type: Number, required: true },
  NAMC_CODE: { type: String, required: true },
  TM2_CODE: { type: String },
  NAMC_term: { type: String, required: true },
  longDefinition: { type: String },
  Mapping_ID: { type: Number },
});

const NAMASTE = mongoose.model("NAMASTE", detail);
export default NAMASTE;
