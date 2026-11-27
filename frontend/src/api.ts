
const API_URL = "https://pollpoint-backend.onrender.com/api";

export interface PollOption {
  text: string;
  votes: number;
}

export interface Poll {
  _id: string;
  question: string;
  description: string;
  category: string;
  options: PollOption[];
  voters: string[];
  createdAt: string;
}

export async function getPolls(): Promise<Poll[]> {
  const response = await fetch(`${API_URL}/polls`);

  if (!response.ok) {
    throw new Error("Unable to load polls");
  }

  return response.json();
}

export async function createPoll(data: {
  question: string;
  description: string;
  category: string;
  options: { text: string }[];
}): Promise<Poll> {
  const response = await fetch(`${API_URL}/polls`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data)
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Unable to create poll");
  }

  return result;
}

export async function votePoll(
  pollId: string,
  optionIndex: number,
  voterToken: string
) {
  const response = await fetch(`${API_URL}/polls/${pollId}/vote`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ optionIndex, voterToken })
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Unable to submit vote");
  }

  return result;
}
