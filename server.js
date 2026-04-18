const express = require("express");
const fetch = require("node-fetch");

const app = express();
app.use(express.json());

// ENV VARIABLES (set these in Render dashboard)
const COOKIE = process.env.COOKIE;
const API_KEY = process.env.API_KEY;

// --- SECURITY MIDDLEWARE ---
app.use((req, res, next) => {
    const key = req.headers["x-api-key"];
    if (key !== API_KEY) {
        return res.status(403).json({ error: "Unauthorized" });
    }
    next();
});

// --- GET CSRF TOKEN ---
async function getCSRF() {
    const res = await fetch("https://auth.roblox.com/v2/logout", {
        method: "POST",
        headers: {
            "Cookie": `.ROBLOSECURITY=${COOKIE}`
        }
    });

    return res.headers.get("x-csrf-token");
}

// --- RANK ENDPOINT ---
app.post("/rank", async (req, res) => {
    try {
        const { userId, roleId, groupId } = req.body;

        if (!userId || !roleId || !groupId) {
            return res.status(400).json({ error: "Missing parameters" });
        }

        const csrf = await getCSRF();

        const response = await fetch(
            `https://groups.roblox.com/v1/groups/${groupId}/users/${userId}`,
            {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    "X-CSRF-TOKEN": csrf,
                    "Cookie": `.ROBLOSECURITY=${COOKIE}`
                },
                body: JSON.stringify({ roleId })
            }
        );

        const text = await response.text();

        if (!response.ok) {
            return res.status(response.status).json({
                error: "Roblox API error",
                details: text
            });
        }

        res.json({ success: true, response: text });

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Server error" });
    }
});

// --- TEST ROUTE ---
app.get("/", (req, res) => {
    res.send("Ranking API is live");
});

app.listen(3000, () => console.log("Server running"));
