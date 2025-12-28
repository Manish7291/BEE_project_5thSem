// Simple in-memory registry of online support agents
// NOT for production (no clustering persistence)

const onlineSupportAgents = new Map(); // key: userId, value: { id, name, email, socketId }

function addSupportAgent(agent) {
  onlineSupportAgents.set(String(agent.id), agent);
}

function removeSupportAgent(userId) {
  onlineSupportAgents.delete(String(userId));
}

function listSupportAgents() {
  return Array.from(onlineSupportAgents.values());
}

function pickSupportAgent() {
  const agents = listSupportAgents();
  if (!agents.length) return null;
  // naive round-robin using shift/push could be added; for now random
  return agents[Math.floor(Math.random() * agents.length)];
}

module.exports = { addSupportAgent, removeSupportAgent, listSupportAgents, pickSupportAgent };
