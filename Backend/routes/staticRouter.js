import express from "express";
import { restrictToLoggedinUserOnly } from "../middlewares/auth.js";

const router = express.Router();

router.get("/", restrictToLoggedinUserOnly, (req, res) => {
  return res.json({ message: "Hello World", user: req.user });
});

export default router;