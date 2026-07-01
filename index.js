console.log("Bot is starting...");
console.log("Node version:", process.version);
const {default:makeWASocket,useMultiFileAuthState,DisconnectReason,fetchLatestBaileysVersion}=require("@whiskeysockets/baileys");
const pino=require("pino");
const http=require("http");
const PHONE="2349134680166";
http.createServer((q,s)=>{s.end("OK");}).listen(process.env.PORT||3000);
async function start(){
 const {state,saveCreds}=await useMultiFileAuthState("./auth");
 const {version}=await fetchLatestBaileysVersion();
 const sock=makeWASocket({version,auth:state,logger:pino({level:"info"}),printQRInTerminal:false,browser:["Render","Chrome","1.0"]});
 sock.ev.on("creds.update",saveCreds);
 sock.ev.on("connection.update",async({connection,lastDisconnect})=>{
   console.log("Status:",connection);
   if(connection==="open") console.log("Connected!");
   if(connection==="close"){
      console.log("Disconnected",lastDisconnect?.error);
      if((lastDisconnect?.error?.output?.statusCode)!==DisconnectReason.loggedOut) start();
   }
   if(!state.creds.registered){
      try{
        const code=await sock.requestPairingCode(PHONE);
        console.log("PAIR CODE:",code);
      }catch(e){console.error(e);}
   }
 });
}
start().catch(console.error);
