const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*" }
});

const MAX_NUMBER = 20;

// Centralized queue state stored in server memory
let queueState = {
  regular_current: null,
  priority_current: null,
  last_called_type: null,
  last_called_number: null,
  call_seq: 0,
};

// Serve static frontend files from the "public" directory
app.use(express.static(path.join(__dirname, "public")));

// Handle socket connections from controllers and displays
io.on("connection", (socket) => {
  // Send current state to newly connected client immediately
  socket.emit("queue:update", queueState);

  // Call specific ticket number
  socket.on("queue:call", ({ type, num }) => {
    if (!num || num < 1 || num > MAX_NUMBER) return;
    queueState[type + "_current"] = num;
    queueState.last_called_type = type;
    queueState.last_called_number = num;
    queueState.call_seq++;
    io.emit("queue:update", queueState);
  });

  // Next or Skip
  socket.on("queue:next", ({ type }) => {
    const cur = queueState[type + "_current"] || 0;
    const nextNum = cur >= MAX_NUMBER ? 1 : cur + 1;
    queueState[type + "_current"] = nextNum;
    queueState.last_called_type = type;
    queueState.last_called_number = nextNum;
    queueState.call_seq++;
    io.emit("queue:update", queueState);
  });

  // Recall current number
  socket.on("queue:recall", ({ type }) => {
    if (!queueState[type + "_current"]) return;
    queueState.last_called_type = type;
    queueState.last_called_number = queueState[type + "_current"];
    queueState.call_seq++;
    io.emit("queue:update", queueState);
  });

  // Reset queue (regular, priority, or both)
  socket.on("queue:reset", ({ type }) => {
    if (type === "regular") {
      queueState.regular_current = null;
    } else if (type === "priority") {
      queueState.priority_current = null;
    } else {
      queueState = {
        regular_current: null,
        priority_current: null,
        last_called_type: null,
        last_called_number: null,
        call_seq: 0,
      };
    }
    io.emit("queue:update", queueState);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`Open Controller at: http://localhost:${PORT}/controller.html`);
  console.log(`Open Display at:    http://localhost:${PORT}/display.html`);
});