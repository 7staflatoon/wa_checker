import makeWASocket, { useMultiFileAuthState, DisconnectReason } from "@whiskeysockets/baileys";
import express from "express";
import cors from "cors";
import pino from "pino";

const app = express();
app.use(cors());
app.use(express.json());

let sock = null;
let isConnected = false;

async function connectToWhatsApp() {
  const { state, saveCreds } = await useMultiFileAuthState('auth_info_baileys');
  sock = makeWASocket({
    auth: state,
    logger: pino({ level: "silent" })
  });

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect } = update;
    if (connection === 'open') {
      isConnected = true;
      console.log('✅ Connected to WhatsApp!');
    }
    if (connection === 'close') {
      isConnected = false;
      if (lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut) {
        connectToWhatsApp();
      }
    }
  });

  if (!sock.authState.creds.registered) {
    setTimeout(async () => {
      const phoneNumber = "93790111005"; // شماره تو
      const code = await sock.requestPairingCode(phoneNumber);
      console.log(`\n\n📱 کد جفت‌سازی شما: ${code}\n\n`);
    }, 3000);
  }
}

connectToWhatsApp();

app.post('/check', async (req, res) => {
  const { phone } = req.body;
  if (!phone) return res.json({ valid: false, msg: "شماره وارد نشده" });
  if (!isConnected) return res.json({ valid: false, msg: "سرور به واتساپ متصل نیست" });

  try {
    const jid = `${phone.replace(/\D/g, '')}@s.whatsapp.net`;
    const [result] = await sock.onWhatsApp(jid);
    if (result && result.exists) {
      res.json({ valid: true, msg: "شماره در واتساپ وجود دارد (سالم)" });
    } else {
      res.json({ valid: false, msg: "شماره وجود ندارد یا توسط واتساپ مسدود (Banned) شده است" });
    }
  } catch (error) {
    res.json({ valid: false, msg: "خطا در بررسی" });
  }
});

app.listen(3000, () => console.log('🚀 Server running on port 3000'));
