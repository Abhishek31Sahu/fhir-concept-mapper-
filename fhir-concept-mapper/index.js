import express from "express";
import mongoose from "mongoose";
import axios from "axios";
const app = express();
import path from "path";
import methodoverride from "method-override";
import ejsMate from "ejs-mate";
import NAMASTE from "./models/namasteCode.js";
import dotenv from dotenv;
dotenv.config();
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

const CLIENT_ID = process.env.CLIENT_ID;
  
const CLIENT_SECRET = process.env.CLIENT_ID;

async function getToken() {
  const params = new URLSearchParams();
  params.append("client_id", CLIENT_ID);
  params.append("client_secret", CLIENT_SECRET);
  params.append("scope", "icdapi_access");
  params.append("grant_type", "client_credentials");

  const res = await axios.post(
    "https://icdaccessmanagement.who.int/connect/token",
    params,
    { headers: { "Content-Type": "application/x-www-form-urlencoded" } }
  );

  return res.data.access_token;
}
app.get("/", (req, res) => {
  res.render("widge.ejs");
});

app.get("/api/search", async (req, res) => {
  try {
    const { term } = req.query;
    console.log(term);
    if (!term || term.trim().length < 2) {
      return res.json([]); // always return array
    }

    const results = await NAMASTE.find(
      { NAMC_term: { $regex: term, $options: "i" } },
      { NAMC_CODE: 1, NAMC_term: 1, longDefinition: 1, _id: 0 }
    ).limit(10);

    res.json(results); // results is always an array
  } catch (err) {
    res.status(500).json([]); // return [] instead of error object
  }
});

app.get("/api/search/icd", async (req, res) => {
  try {
    const { term } = req.query;

    // Find local mapping by NAMC_CODE
    const results = await NAMASTE.findOne({ NAMC_CODE: term });
    if (!results) {
      return res.json([]); // no local mapping
    }

    const id = results.Mapping_ID;
    console.log("Mapping_ID:", id);

    // Call FHIR API
    const fhirRes = await axios.get(
      `https://hapi.fhir.org/baseR4/ConceptMap/${id}`,
      {
        headers: {
          "Content-Type": "application/fhir+json",
          Accept: "application/fhir+json",
        },
      }
    );

    // Extract group element
    const elements = fhirRes.data.group?.[0]?.element || [];
    console.log("FHIR elements:", elements);

    res.json(elements);
  } catch (err) {
    console.error("Error in /api/search/icd:", err.message);
    res.status(500).json([]);
  }
});

async function searchTM2(term, token) {
  try {
    console.log(term);
    const res = await axios.get(
      `https://id.who.int/icd/release/11/2025-01/mms/search?q=${encodeURIComponent(
        term
      )}&subtreeFilterUsesFoundationDescendants=false&includeKeywordResult=true&chapterFilter=26&useFlexisearch=true&flatResults=false&highlightingEnabled=false&medicalCodingMode=true`,
      {
        headers: {
          accept: "application/json",
          "API-Version": "v2",
          "Accept-Language": "en",
          Authorization: `Bearer ${token}`,
        },
      }
    );
    return res.data.destinationEntities?.[0]; // pick top MMS result
  } catch (err) {
    console.log(err.message);
  }
}

// Search MMS (Linearization API)
async function searchMMS(term, token) {
  const res = await axios.get(
    `https://id.who.int/icd/release/11/2025-01/mms/search?q=${encodeURIComponent(
      term
    )}&chapterFilter=12;14&useFlexisearch=true&medicalCodingMode=true`,
    {
      headers: {
        accept: "application/json",
        "API-Version": "v2",
        "Accept-Language": "en",
        Authorization: `Bearer ${token}`,
      },
    }
  );
  return res.data.destinationEntities; // pick top MMS result
}

// ---------- 4. Pipeline ----------
function stripTM2Anywhere(s) {
  return s
    .replace(/\(\s*TM2\s*\)/gi, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}
let conceptMapjson;
async function mapNAMASTEtoICD() {
  const token = await getToken();
  const terms = await NAMASTE.find();

  for (const entry of terms) {
    console.log(`🔍 Processing: ${entry.NAMC_term}`);

    // Step A: Search TM2
    const tm2 = await searchTM2(entry.NAMC_term, token);
    if (!tm2) {
      console.log(`❌ No TM2 match for ${entry.NAMC_term}`);

      continue;
    }
    tm2.title = stripTM2Anywhere(tm2.title);
    // Step B: Search MMS
    const mms = await searchMMS(tm2.title, token);
    let dataMMS = [];
    for (let i = 0; i < mms.length && i < 6; i++) {
      const element = mms[i];
      const m = {
        id: element.id,
        code: element.theCode,
        title: element.title,
      };
      dataMMS.push(m);
    }

    // Save Result
    const store = {
      namaste: { code: entry.NAMC_CODE, term: entry.NAMC_term },
      tm2: { id: tm2.id, code: entry.TM2_CODE, title: tm2.title },
      mms: mms ? dataMMS : null,
    };
    console.log(store);
    // call mapping
    conceptMapjson = buildConceptMap(store);
    FHIRHapir4(conceptMapjson);
  }
}

// Generate a random ConceptMap URL
function generateRandomConceptMapUrl() {
  const randomString = Math.random().toString(36).substring(2, 10); // 8-char random string
  const timestamp = Date.now(); // current timestamp
  return `http://example.org/fhir/ConceptMap/my-conceptmap-${randomString}-${timestamp}`;
}
let mmsMap = [];
function buildConceptMap(mapping) {
  mmsMap = [];
  mapping.mms.forEach((element) => {
    mmsMap.push({
      code: mapping.namaste.code,
      display: mapping.namaste.term,
      target: [
        {
          code: element.code,
          display: element.title,
          equivalence: "narrower",
          comment: element.id,
        },
      ],
    });
  });

  console.log(mmsMap);

  // Example usage
  const conceptMapUrl = generateRandomConceptMapUrl();
  console.log(conceptMapUrl);

  return {
    resourceType: "ConceptMap",
    url: conceptMapUrl,
    status: "active",
    source: "NAMASTE",
    target: "ICD-11",
    group: [
      {
        source: "NAMASTE",
        target: "http://id.who.int/icd",
        element: [
          {
            code: mapping.namaste.code,
            display: mapping.namaste.term,
            target: [
              {
                code: mapping.tm2.code,
                display: mapping.tm2.title,
                equivalence: "equivalent",
                comment: mapping.tm2.id,
              },
            ],
          },
          ...mmsMap,
        ],
      },
    ],
  };
}

async function FHIRHapir4(conceptMapjson) {
  try {
    // console.log(conceptMapjson.group?.[0].element);

    const res = await axios.post(
      "https://hapi.fhir.org/baseR4/ConceptMap",
      conceptMapjson, // <-- send the JSON directly, not wrapped in {conceptMapjson}
      {
        headers: {
          "Content-Type": "application/fhir+json",
          Accept: "application/fhir+json",
        },
      }
    );
    console.log(conceptMapjson.group?.[0].element?.[0].code);
    if (res.data) {
      let data = await NAMASTE.findOne({
        NAMC_CODE: conceptMapjson.group?.[0].element?.[0].code,
      });
      data.Mapping_ID = res.data.id;
      console.log(data);
      await data.save();
      console.log("✅ ConceptMap created with ID:", res.data.id);
      // console.log("Server Response:", res.data);
    }
  } catch (error) {
    console.error(
      "❌ Error posting ConceptMap:",
      error.response?.data || error.message
    );
  }
}

mapNAMASTEtoICD();

app.listen(8080, () => {
  console.log("Server is running on port 8080");
});
