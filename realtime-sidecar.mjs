import http from "node:http";
import fs from "node:fs";
import pg from "pg";
import { createRealtime, rawSql } from "@neon/realtime/server";

function loadEnvFile(path) {
  if (!fs.existsSync(path)) return;
  for (const line of fs.readFileSync(path, "utf8").split(/\r?\n/)) {
    const match = line.match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
    if (match && process.env[match[1]] === undefined) {
      process.env[match[1]] = match[2].replace(/^"(.*)"$/, "$1");
    }
  }
}

loadEnvFile(new URL("./.env.local", import.meta.url).pathname.slice(1));

const port = Number(process.env.REALTIME_SIDECAR_PORT || 3001);
const realtimeSecret = process.env.NEON_REALTIME_SECRET;
const realtimeUrl = process.env.NEON_REALTIME_URL;
const databaseUrl = process.env.DATABASE_URL;

if (!realtimeSecret || !realtimeUrl || !databaseUrl) {
  throw new Error("Missing Neon Realtime or database environment variables");
}

const realtime = createRealtime({
  secret: realtimeSecret,
  url: realtimeUrl,
  db: "neondb",
  debugMode: true,
});

const pool = new pg.Pool({ connectionString: databaseUrl });
const eventsQuery = rawSql(
  "SELECT id, name, created_at FROM realtime_demo_events ORDER BY created_at DESC LIMIT 50",
);

function send(res, status, value) {
  res.writeHead(status, {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "http://localhost:4200",
    "Access-Control-Allow-Headers": "Content-Type",
  });
  res.end(JSON.stringify(value));
}

const server = http.createServer(async (req, res) => {
  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "http://localhost:4200",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Allow-Methods": "GET,POST",
    });
    return res.end();
  }

  if (req.method === "GET" && req.url === "/api/realtime/events/live") {
    try {
      return send(res, 200, await realtime.seal({ query: eventsQuery }));
    } catch (error) {
      return send(res, 500, { message: error instanceof Error ? error.message : "Could not seal query" });
    }
  }

  if (req.method === "POST" && req.url === "/api/realtime/events") {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
    });
    req.on("end", async () => {
      try {
        const parsed = body ? JSON.parse(body) : {};
        const name = typeof parsed.name === "string" ? parsed.name.trim().slice(0, 160) : "";
        if (!name) return send(res, 400, { message: "Name is required" });
        const result = await pool.query(
          "INSERT INTO realtime_demo_events (name) VALUES ($1) RETURNING id, name, created_at",
          [name],
        );
        return send(res, 201, result.rows[0]);
      } catch (error) {
        return send(res, 500, { message: error instanceof Error ? error.message : "Could not insert event" });
      }
    });
    return;
  }

  send(res, 404, { message: "Not found" });
});

server.listen(port, "127.0.0.1", () => {
  console.log(`Realtime sidecar listening on http://127.0.0.1:${port}`);
});
