
import { useEffect, useState } from "react";
import { getPolls, createPoll, votePoll } from "./api";
import type { Poll } from "./api";
import "./App.css";

function App() {
  const [polls, setPolls] = useState<Poll[]>([]);
  const [question, setQuestion] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("General");
  const [options, setOptions] = useState(["", ""]);
  const [selected, setSelected] = useState<Record<string, number>>({});
  const [voted, setVoted] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  const voterToken = localStorage.getItem("pollpoint_token") ||
    crypto.randomUUID();

  useEffect(() => {
    localStorage.setItem("pollpoint_token", voterToken);

    const savedVotes = JSON.parse(
      localStorage.getItem("pollpoint_voted") || "[]"
    );

    setVoted(savedVotes);
    loadPolls();
  }, []);

  async function loadPolls() {
    try {
      const data = await getPolls();
      setPolls(data);
    } catch {
      setMessage("Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();

    try {
      await createPoll({
        question,
        description,
        category,
        options: options.map((text) => ({ text }))
      });

      setQuestion("");
      setDescription("");
      setCategory("General");
      setOptions(["", ""]);
      setMessage("Poll created successfully!");

      await loadPolls();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Error creating poll");
    }
  }

  async function handleVote(pollId: string) {
    if (selected[pollId] === undefined) {
      setMessage("Please select an option first.");
      return;
    }

    try {
      await votePoll(pollId, selected[pollId], voterToken);

      const updatedVotes = [...voted, pollId];
      setVoted(updatedVotes);
      localStorage.setItem("pollpoint_voted", JSON.stringify(updatedVotes));

      setMessage("Your vote has been submitted!");
      await loadPolls();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Voting failed");
    }
  }

  return (
    <div className="app">
      <header className="navbar">
        <a className="logo" href="#">
          <span>✦</span> PollPoint
        </a>
        <span className="nav-tag">Your voice matters</span>
      </header>

      <main className="container">
        <section className="hero">
          <p className="eyebrow">WELCOME TO POLLPOINT</p>
          <h1>Your opinion.<br /><span>Your impact.</span></h1>
          <p className="hero-text">
            Create polls, share your thoughts, and see what everyone thinks.
          </p>
          <a href="#create" className="primary-btn">Create a poll ↓</a>
        </section>

        {message && (
          <div className="message">
            {message}
            <button onClick={() => setMessage("")}>×</button>
          </div>
        )}

        <section className="create-section" id="create">
          <div className="section-heading">
            <div>
              <p className="eyebrow">GET STARTED</p>
              <h2>Create a new poll</h2>
            </div>
            <span className="section-icon">✎</span>
          </div>

          <form onSubmit={handleCreate} className="poll-form">
            <label>Poll question</label>
            <input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="What would you like to ask?"
              required
            />

            <label>Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add some context (optional)"
            />

            <label>Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option>General</option>
              <option>Education</option>
              <option>Technology</option>
              <option>Entertainment</option>
              <option>Sports</option>
              <option>Other</option>
            </select>

            <label>Poll options</label>
            {options.map((option, index) => (
              <div className="option-input" key={index}>
                <input
                  value={option}
                  onChange={(e) => {
                    const updated = [...options];
                    updated[index] = e.target.value;
                    setOptions(updated);
                  }}
                  placeholder={`Option ${index + 1}`}
                  required
                />
                {options.length > 2 && (
                  <button
                    type="button"
                    className="remove-btn"
                    onClick={() =>
                      setOptions(options.filter((_, i) => i !== index))
                    }
                  >
                    ×
                  </button>
                )}
              </div>
            ))}

            {options.length < 6 && (
              <button
                type="button"
                className="add-btn"
                onClick={() => setOptions([...options, ""])}
              >
                + Add another option
              </button>
            )}

            <button type="submit" className="submit-btn">
              Publish poll →
            </button>
          </form>
        </section>

        <section className="polls-section">
          <div className="section-heading">
            <div>
              <p className="eyebrow">JOIN THE CONVERSATION</p>
              <h2>Explore active polls</h2>
            </div>
            <span className="poll-count">{polls.length} polls</span>
          </div>

          {loading ? (
            <p>Loading polls...</p>
          ) : polls.length === 0 ? (
            <div className="empty-state">
              <span>✦</span>
              <h3>No polls yet!</h3>
              <p>Be the first to create a poll.</p>
            </div>
          ) : (
            <div className="poll-grid">
              {polls.map((poll) => {
                const totalVotes = poll.options.reduce(
                  (sum, option) => sum + option.votes, 0
                );

                const hasVoted = voted.includes(poll._id);

                return (
                  <article className="poll-card" key={poll._id}>
                    <span className="category">{poll.category}</span>
                    <h3>{poll.question}</h3>
                    <p className="description">{poll.description}</p>

                    <p className="vote-total">
                      {totalVotes} total votes
                    </p>

                    <div className="poll-options">
                      {poll.options.map((option, index) => {
                        const percentage = totalVotes
                          ? Math.round((option.votes / totalVotes) * 100)
                          : 0;

                        return (
                          <label className="vote-option" key={index}>
                            <div className="option-top">
                              <span>
                                <input
                                  type="radio"
                                  name={poll._id}
                                  checked={selected[poll._id] === index}
                                  disabled={hasVoted}
                                  onChange={() =>
                                    setSelected({
                                      ...selected,
                                      [poll._id]: index
                                    })
                                  }
                                />
                                {option.text}
                              </span>
                              {hasVoted && <b>{percentage}%</b>}
                            </div>

                            {hasVoted && (
                              <div className="progress">
                                <div
                                  className="progress-fill"
                                  style={{ width: `${percentage}%` }}
                                />
                              </div>
                            )}
                          </label>
                        );
                      })}
                    </div>

                    {hasVoted ? (
                      <p className="voted-label">✓ You have voted</p>
                    ) : (
                      <button
                        className="vote-btn"
                        onClick={() => handleVote(poll._id)}
                      >
                        Submit vote →
                      </button>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>

      <footer>
        <h3>✦ PollPoint</h3>
        <p>Every voice deserves to be heard.</p>
        <small>© 2026 PollPoint. All rights reserved.</small>
      </footer>
    </div>
  );
}

export default App;
