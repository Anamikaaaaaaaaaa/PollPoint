
import express, { Request, Response } from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import Poll from "./Poll";

dotenv.config();

const app = express();

app.use(cors({
  origin: [
    "http://localhost:5173",
    "https://pollpoint-six.vercel.app"
  ]
}));
// Homepage route
app.get("/", (req, res) => {
  res.send("Welcome to PollPoint Backend! API is running successfully.");
});
app.use(express.json());

// Test API
app.get("/api/health", (req: Request, res: Response) => {
  res.json({ message: "PollPoint API is running!" });
});

// Get all polls
app.get("/api/polls", async (req: Request, res: Response) => {
  try {
    const polls = await Poll.find().sort({ createdAt: -1 });
    res.json(polls);
  } catch {
    res.status(500).json({ message: "Unable to fetch polls" });
  }
});

// Get one poll
app.get("/api/polls/:id", async (req: Request, res: Response) => {
  try {
    const poll = await Poll.findById(req.params.id);

    if (!poll) {
      return res.status(404).json({ message: "Poll not found" });
    }

    res.json(poll);
  } catch {
    res.status(400).json({ message: "Invalid poll ID" });
  }
});

// Create a poll
app.post("/api/polls", async (req: Request, res: Response) => {
  try {
    const { question, description, category, options } = req.body;

    if (
      !question?.trim() ||
      !Array.isArray(options) ||
      options.length < 2 ||
      options.length > 6 ||
      options.some((option: any) => !option.text?.trim())
    ) {
      return res.status(400).json({
        message: "Enter a question and 2 to 6 valid options"
      });
    }

    const poll = await Poll.create({
      question: question.trim(),
      description: description || "",
      category: category || "General",
      options: options.map((option: any) => ({
        text: option.text.trim(),
        votes: 0
      }))
    });

    res.status(201).json(poll);
  } catch {
    res.status(500).json({ message: "Unable to create poll" });
  }
});

// Vote in a poll
app.post("/api/polls/:id/vote", async (req: Request, res: Response) => {
  try {
    const { optionIndex, voterToken } = req.body;
    const id = req.params.id;

    if (
      !Number.isInteger(optionIndex) ||
      typeof voterToken !== "string" ||
      !voterToken.trim()
    ) {
      return res.status(400).json({ message: "Invalid vote details" });
    }

    const poll = await Poll.findById(id);

    if (!poll) {
      return res.status(404).json({ message: "Poll not found" });
    }

    if (optionIndex < 0 || optionIndex >= poll.options.length) {
      return res.status(400).json({ message: "Invalid option" });
    }

    const updatedPoll = await Poll.findOneAndUpdate(
      {
        _id: id,
        voters: { $ne: voterToken }
      },
      {
        $inc: { [`options.${optionIndex}.votes`]: 1 },
        $addToSet: { voters: voterToken }
      },
      { new: true }
    );

    if (!updatedPoll) {
      return res.status(409).json({
        message: "You have already voted in this poll"
      });
    }

    res.json({
      message: "Vote submitted successfully",
      poll: updatedPoll
    });
  } catch {
    res.status(400).json({ message: "Unable to submit vote" });
  }
});

// Get poll results
app.get("/api/polls/:id/results", async (req: Request, res: Response) => {
  try {
    const poll = await Poll.findById(req.params.id);

    if (!poll) {
      return res.status(404).json({ message: "Poll not found" });
    }

    const totalVotes = poll.options.reduce(
      (total, option) => total + option.votes,
      0
    );

    res.json({
      question: poll.question,
      options: poll.options,
      totalVotes
    });
  } catch {
    res.status(400).json({ message: "Unable to fetch results" });
  }
});

// Connect to MongoDB Atlas and start server
const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  console.error("MONGODB_URI is missing from .env file");
  process.exit(1);
}

mongoose
  .connect(MONGODB_URI)
  .then(() => {
    console.log("MongoDB Atlas connected successfully!");

    app.listen(PORT, () => {
      console.log(`PollPoint server running on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error("MongoDB connection failed:", error.message);
  });
