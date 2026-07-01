console.log("Bot is starting...");
console.log("Node version:", process.version);

const {
    default: makeWASocket,
    useMultiFileAuthState,
    DisconnectReason,
    fetchLatestBaileysVersion
} = require("@whiskeysockets/baileys");

const pino = require("pino");
const http = require("http");

const PHONE = "2349134680166";

http.createServer((req, res) => {
    res.writeHead(200, { "Content-Type": "text/plain" });
    res.end("OK");
}).listen(process.env.PORT || 3000, () => {
    console.log("Health server started.");
});

async function startSock() {
    try {
        const { state, saveCreds } = await useMultiFileAuthState("./auth");
        const { version } = await fetchLatestBaileysVersion();

        console.log("Using Baileys version:", version);

        const sock = makeWASocket({
            version,
            auth: state,
            logger: pino({ level: "info" }),
            printQRInTerminal: false,
            browser: ["Render", "Chrome", "1.0"]
        });

        sock.ev.on("creds.update", saveCreds);

        // Request pairing immediately
        if (!state.creds.registered) {
            console.log("Requesting pairing code...");
            try {
                const code = await sock.requestPairingCode(PHONE);
                console.log("\n==============================");
                console.log("PAIR CODE:", code);
                console.log("==============================\n");
            } catch (err) {
                console.error("Failed to get pairing code:", err);
            }
        } else {
            console.log("Already paired.");
        }

        sock.ev.on("connection.update", ({ connection, lastDisconnect }) => {
            console.log("Connection:", connection);

            if (connection === "open") {
                console.log("✅ WhatsApp connected!");
            }

            if (connection === "close") {
                const status =
                    lastDisconnect?.error?.output?.statusCode;

                console.log("Connection closed:", status);

                if (status !== DisconnectReason.loggedOut) {
                    console.log("Reconnecting in 5 seconds...");
                    setTimeout(startSock, 5000);
                } else {
                    console.log("Logged out. Delete auth folder and pair again.");
                }
            }
        });

        sock.ev.on("messages.upsert", async ({ messages }) => {
            const m = messages[0];

            if (!m.message || !m.key.remoteJid) return;

            const text =
                m.message.conversation ||
                m.message.extendedTextMessage?.text ||
                "";

            if (text === ".ping") {
                await sock.sendMessage(
                    m.key.remoteJid,
                    { text: "🏓 Pong!" },
                    { quoted: m }
                );
            }
        });

    } catch (err) {
        console.error("Fatal error:", err);
        setTimeout(startSock, 5000);
    }
}

startSock();
