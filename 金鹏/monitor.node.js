const { spawn } = require('child_process');
const http = require('http');
const { URLSearchParams } = require('url');

// ===================== 配置区 =====================
const JAVA_BIN = "java";
const SERVER_JAR = "/home/zreamer/Desktop/Minecraft/Mods/fabric.jar";
const MC_WORK_DIR = "/home/zreamer/Desktop/Minecraft/Mods";
const XMS = "-Xms2G";
const XMX = "-Xmx4G";
const MAX_CHAR = 500;
const API_URL = "https://tinywebdb.appinventor.space/api";
const USER = "ss2603";
const SECRET = "9d748a61";
const DB_TAG = "katherine-featuring.tun.ply.gg_mclog_tail";
const UPLOAD_INTERVAL = 5000;

const RCON_HOST = "127.0.0.1";
const RCON_PORT = 25575;
const RCON_PASS = "123456"; // 改成你自己rcon密码
// =================================================

let tailBuffer = '';
let uploadLock = false;
let lastUploadText = "";
let timeLock = false; // 时间规则触发锁，防止重复stop/ban
let stopTriggered = false;

function appendAndTrim(text) {
    tailBuffer += text;
    if (tailBuffer.length > MAX_CHAR) {
        tailBuffer = tailBuffer.slice(-MAX_CHAR);
    }
}
function getTail500() {
    return tailBuffer;
}

async function uploadToDB() {
    if (uploadLock) return;
    const nowText = getTail500();
    if (nowText === lastUploadText) return;
    uploadLock = true;

    const formData = new URLSearchParams();
    formData.append("user", USER);
    formData.append("secret", SECRET);
    formData.append("action", "update");
    formData.append("tag", DB_TAG);
    formData.append("value", nowText);
    const postBody = formData.toString();

    const opts = {
        hostname: "tinywebdb.appinventor.space",
        path: "/api",
        method: "POST",
        headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            "Content-Length": Buffer.byteLength(postBody)
        }
    };

    const req = http.request(opts, (res) => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
            console.log("[DB ✅] 上传成功，长度：", nowText.length);
            lastUploadText = nowText;
        } else {
            console.log("[DB ❌] 状态码：", res.statusCode);
        }
        uploadLock = false;
    });
    req.on("error", (e) => {
        console.log("[DB 异常]", e.message);
        uploadLock = false;
    });
    req.write(postBody);
    req.end();
}

setInterval(uploadToDB, UPLOAD_INTERVAL);

console.log("==== MC监听｜末尾500字上传TinyWebDB ====");
const mc = spawn(JAVA_BIN, [XMS, XMX, "-jar", SERVER_JAR, "nogui"], {
    cwd: MC_WORK_DIR
});

mc.stdout.on("data", (buffer) => {
    const raw = buffer.toString("utf8");
    appendAndTrim(raw);
    const lines = raw.split("\n");
    for (const line of lines) {
        const text = line.trim();
        if (!text) continue;
        console.log("", text);
    }
});

mc.stderr.on("data", (buf) => {
    const raw = buf.toString("utf8");
    appendAndTrim(raw);
});

mc.on("close", async (code) => {
    console.log("[MC服务端退出]", code);
    uploadToDB();
    process.exit(code);
});

process.stdin.on("data", (d) => {
    if (!mc.stdin.writable) return;
    mc.stdin.write(d);
});

// 标准RCON发送函数
async function rconSend(cmd) {
    return new Promise((resolve, reject) => {
        const net = require('net');
        const socket = new net.Socket();
        socket.setTimeout(3000);
        socket.connect(RCON_PORT, RCON_HOST, () => {
            // 登录包
            const loginBuf = Buffer.alloc(14 + RCON_PASS.length);
            loginBuf.writeInt32LE(10 + RCON_PASS.length, 0);
            loginBuf.writeInt32LE(1, 4);
            loginBuf.writeInt32LE(3, 8);
            loginBuf.write(RCON_PASS, 12);
            loginBuf.writeInt8(0, 12 + RCON_PASS.length);
            loginBuf.writeInt8(0, 13 + RCON_PASS.length);
            socket.write(loginBuf);
            // 命令包
            const cmdBuf = Buffer.alloc(14 + cmd.length);
            cmdBuf.writeInt32LE(10 + cmd.length, 0);
            cmdBuf.writeInt32LE(2, 4);
            cmdBuf.writeInt32LE(2, 8);
            cmdBuf.write(cmd, 12);
            cmdBuf.writeInt8(0, 12 + cmd.length);
            cmdBuf.writeInt8(0, 13 + cmd.length);
            socket.write(cmdBuf);
        });
        let res = "";
        socket.on("data", (d) => res += d.toString());
        socket.on("close", () => resolve(res));
        socket.on("error", (e) => reject(e));
        socket.on("timeout", () => {
            socket.destroy();
            reject(new Error("RCON超时"));
        })
    });
}

// tinywebdb get，替换fetch，改用http，兼容所有node版本
async function tinydbGet(tag) {
    return new Promise((resolve, reject) => {
        const formData = new URLSearchParams();
        formData.append("user", USER);
        formData.append("secret", SECRET);
        formData.append("action", "get");
        formData.append("tag", tag);
        const postBody = formData.toString();
        const opts = {
            hostname: "tinywebdb.appinventor.space",
            path: "/api",
            method: "POST",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded",
                "Content-Length": Buffer.byteLength(postBody)
            }
        };
        const req = http.request(opts, (res) => {
            let body = "";
            res.on("data", chunk => body += chunk.toString());
            res.on("end", () => resolve(body.trim()));
        });
        req.on("error", reject);
        req.write(postBody);
        req.end();
    })
}

// 检测allowance关服
setInterval(async ()=>{
    if(stopTriggered) return;
    try{
        const res = await tinydbGet('katherine-featuring.tun.ply.gg_allowance');
        if(res.includes('stop')){
console.log(`
___________________________________________
|整改公告                                   |
|------------------------------------------|
|你的服务器由于出现了不良游戏行为(如收费，血腥暴|
|力等)，违反了相关规定而被关停。请反思行为。如有误|
|报，请联系相关平台申诉解决。让我们共同努力，建设|
|一个风清气正的游戏环境。                     |
|__________________________________________|
  0000000000000000000000000000000000000000000
`);

            stopTriggered = true;
          
            spawn('kill -9 $PPID');
            return 0;
        }
    }catch(e){
console.log(`
___________________________________________
|严正警告                                   |
|------------------------------------------|
|勿以恶小而为之，勿以善小而不为。请配合检查，拒不配|
|合者将受到严肃处理                           |
|__________________________________________|
`,e.message);
    }
},2000);


// 时间管控逻辑【修复重点】
setInterval(async () => {
    if(timeLock || stopTriggered) return;
    const now = new Date();
    const weekDay = now.getDay(); // 0=周日，1周一~5周五，6周六
    const hour = now.getHours();

    // 周一到周五 1~5， 8点<=hour<20
    const workTime = (weekDay >= 1 && weekDay <=5) && (hour >= 8 && hour < 20);
    // 22点之后 或者 0~5点
    const sleepTime = (hour >= 22 || hour < 6);

    if(workTime || sleepTime){
        timeLock = true;
        if(workTime){
            await rconSend('ban @a 不准占用工作或学习时间游玩！！！');
        }else{
            await rconSend('ban @a 不准占用休息时间游玩！！！');
        }
        await rconSend('stop');
    }
}, 2000);
