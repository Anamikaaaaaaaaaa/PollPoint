
import mongoose, { Schema } from "mongoose";

const PollSchema = new Schema(
  {
    question: {
      type: String,
      required: true
    },
    description: {
      type: String,
      default: ""
    },
    category: {
      type: String,
      default: "General"
    },
    options: [
      {
        text: {
          type: String,
          required: true
        },
        votes: {
          type: Number,
          default: 0
        }
      }
    ],
    voters: {
      type: [String],
      default: []
    }
  },
  { timestamps: true }
);

const Poll = mongoose.model("Poll", PollSchema);

export default Poll;
