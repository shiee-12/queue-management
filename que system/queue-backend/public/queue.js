/* public/queue.js */
const socket = io();

function onQueueChange(handler) {
  socket.on("queue:update", (state) => {
    handler(state);
  });
}

function next(type) {
  socket.emit("queue:next", { type });
}

function recall(type) {
  socket.emit("queue:recall", { type });
}

function skip(type) {
  socket.emit("queue:next", { type });
}

function resetQueue(type = "both") {
  socket.emit("queue:reset", { type });
}

function announcementText(type, num) {
  const label = type === "regular" ? "Regular" : "Priority";
  return `Now serving ${label} Number ${num}. Please proceed to the counter.`;
}