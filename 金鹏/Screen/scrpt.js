 // 【警告】密钥明文前端，仅本地离线使用！禁止公网部署！
    const DB_INFO = {
        api: "https://tinywebdb.appinventor.space/api",
        user: "ss2603",
        secret: "9d748a61"
    };

    let isFetching = false; // 防止并发刷屏

    function showAlert(msg) {
        alert(msg);
    }

    async function readDB(tag) {
    const form = new FormData();
    form.append("user", DB_INFO.user);
    form.append("secret", DB_INFO.secret);
    form.append("action", "get");
    form.append("tag", tag);
    try {
        const res = await fetch(DB_INFO.api, {
            method: "POST",
            body: form
        })
        if (!res.ok) throw new Error(`接口异常：${res.status}`);
        const rawTxt = await res.text();

        let val = rawTxt.replace("{", "")
            .replaceAll("}", "")
            .replaceAll('\"', '')
            .replaceAll(tag, '')
            .replaceAll(":", "")
            
            ;


        // 兜底：如果拿到的是 { 或者空，返回 null！
        if(val.trim() === "" || val.trim() === "{"){
            return null;
        }
        return val;
    } catch (err) {
        
        return null; // 返回null，代表不覆盖页面
    }
}

    async function writeDB(tag, value) {
        const form = new FormData();
        form.append("user", DB_INFO.user);
        form.append("secret", DB_INFO.secret);
        form.append("action", "update");
        form.append("tag", tag);
        form.append("value", value);
        try {
            const res = await fetch(DB_INFO.api, {
                method: "POST",
                body: form
            })
            if (!res.ok) throw new Error(`写入失败：${res.status}`);
            return true;
        } catch (err) {
            alert("写入错误：" + err.message);
            return false;
        }
    }

    async function refreshAll() {
        if (isFetching) return;
        isFetching = true;
        try {
            const [logText, modText, verText, contact, allowance, list] = await Promise.all([
                readDB(document.getElementById('adript').value+'_'+'mclog_tail'),
                readDB(document.getElementById('adript').value+'_'+'mcmod'),
                readDB(document.getElementById('adript').value+'_'+'mcversion'),
                readDB(document.getElementById('adript').value+'_'+'contact'),
                readDB(document.getElementById('adript').value+'_'+'allowance'),
                readDB('list')
            ]);
            document.getElementById('logs').innerText = logText;
            document.getElementById('mods').innerText = modText;
            document.getElementById('version').innerText = verText;
            document.getElementById('contact').innerText = contact;
            document.getElementById('allowance').innerText = allowance;
            if(document.activeElement!=document.getElementById('list')){
            document.getElementById('list').innerHTML = list.replaceAll(' ','').replaceAll(',', '<br>');}
            document.getElementById('editList').value=list;
        } finally {
            isFetching = false;
        }
        await pollinationsChat([
{role:"system", content:"查验服务器风气"},
  {role:"user", content:document.getElementById('logs').innerText}
]).then(reply=>{
  document.getElementById('aiReport').innerText=reply;
});
    }

    // 提交修改
    document.getElementById("submitBtn").onclick = async () => {
        const tag = document.getElementById("info").value;
        const val = document.getElementById("editInput").value.trim();
        if (!val) return alert("内容不能为空");
        const ok = await writeDB(document.getElementById('adript').value+'_'+tag, val);
        if (ok) {
            alert("修改成功");
            document.getElementById("editInput").value = "";
            refreshAll();
        }pollinationsChat([
{role:"system", content:"查验服务器风气"},
  {role:"user", content:document.getElementById('logs').innerText}
]).then(reply=>{
  document.getElementById('aiReport').innerText=reply;
});
    }

    // 强制停运按钮（示例：写一个停运标记）
    document.getElementById("stopBtn").onclick = async () => {
        if (!confirm("确认强制停运？")) return;
        const ok = await writeDB('_allowance', 'stop');
        if (ok) {
            alert("已标记为强制停运");
        }
    }
    
    document.getElementById("stopBtn").oncontextmenu = async () => {
        if (!confirm("确认解封？")) return;
        const ok = await writeDB('_allowance', '');
        if (ok) {
            alert("已标记为解封");
        }
    }

    // 启动轮询
    refreshAll();
    setInterval(refreshAll, 5000);/**
 * 调用 Pollinations 文本API，一次性拿到全部结果
 * @param {Array} messages 对话数组 [{role:"user",content:"xxx"}]
 * @param {string} model 模型：openai / mistral / qwen
 * @returns {string} 回答文本
 */
async function pollinationsChat(messages, model = "openai") {
  const res = await fetch("https://text.pollinations.ai/", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      messages,
      model,
      temperature: 0.7
    })
  });
  
  return await res.text();
}

// 调用示例

function prev() {
  const list = document.getElementById('list').innerHTML.split('<br>');
  const current = document.getElementById('adript').value;
  const index = list.indexOf(current);
  if (index > 0) {
    document.getElementById('adript').value = list[index - 1];
    refreshAll();
  }
}

function next() {
  const list = document.getElementById('list').innerHTML.split('<br>');
  const current = document.getElementById('adript').value;
  const index = list.indexOf(current);
  if (index < list.length - 1) {
    document.getElementById('adript').value = list[index + 1];
    refreshAll();
  } else {document.getElementById('adript').value = list[index + 1];
    refreshAll();
}
}

async function submitList(){
writeDB('list',document.getElementById('editList').value);
alert('提交成功');
}
 
function addServer() {
  document.getElementById('addServerWindow').style.display = 'block';
  document.getElementById('addServerWindowMask').style.display = 'block';
}

function closeAddServerWindow() {
  document.getElementById('addServerWindow').style.display = 'none';
  document.getElementById('addServerWindowMask').style.display = 'none';
}

async function addServerSubmit() {
  const adript = document.getElementById('adript2').value.trim();
  const version = document.getElementById('version2').value.trim();
  const mods = document.getElementById('mods2').value.trim();
  const contact = document.getElementById('contact2').value.trim();
 const port = document.getElementById('port').value.trim();
 const memory = document.getElementById('memoryInUse').value.trim();
 const serverJarFileName = document.getElementById('serverJarFileName').value.trim();

  if (!adript || !version || !mods || !contact || !port || !memory || !serverJarFileName) {
    alert("所有字段都不能为空");
    return;
  }
document.getElementById('monitoringCode').innerHTML = document.getElementById('monitoringCode').innerHTML+'<pre>'+analyzerServersideContentRaw.replaceAll('25590',port).replaceAll('4G',memory).replaceAll('katherine-featuring.tun.ply.gg',adript).replaceAll('server.jar',serverJarFileName)+'</pre>';
document.getElementById('monitoringCode').style.display='block';
  // 写入数据库
  await writeDB(adript + '_mcversion', version);
  await writeDB(adript + '_mcmod', mods);
  await writeDB(adript + '_contact', contact);

  // 更新服务器列表
  const currentList = await readDB('list') || '';
  const newList = currentList ? currentList + ',' + adript : adript;
  await writeDB('list', newList);

  alert("服务器添加成功");
  closeAddServerWindow();
  refreshAll();
}

function downloadCode() {
    const codeContent = document.getElementById('monitoringCode').innerText.replaceAll('复制代码', '');
    const blob = new Blob([codeContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'monitor.node.js';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

const analyzerServersideContentRaw=`const { spawn } = require('child_process');
const http = require('http');
const { URLSearchParams } = require('url');

// ===================== 配置区 =====================
const JAVA_BIN = "java";
const SERVER_JAR = "./server.jar";
const MC_WORK_DIR = "./";
const XMS = "-Xms4G";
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
          
            lastUploadText = nowText;
        } else {
            console.log("无法连接到服务器", res.statusCode);
        }
        uploadLock = false;
    });
    req.on("error", (e) => {
        console.log("服务器异常", e.message);
        uploadLock = false;
    });
    req.write(postBody);
    req.end();
}

setInterval(uploadToDB, UPLOAD_INTERVAL);

const mc = spawn(JAVA_BIN, [XMS, XMX, "-jar", SERVER_JAR, "nogui"], {
    cwd: MC_WORK_DIR
});

mc.stdout.on("data", (buffer) => {
    const raw = buffer.toString("utf8");
    appendAndTrim(raw);
    const lines = raw.split("\\n");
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
console.log(\`
___________________________________________
|整改公告                                   |
|------------------------------------------|
|你的服务器由于出现了不良游戏行为(如收费，血腥暴|
|力等)，违反了相关规定而被关停。请反思行为。如有误|
|报，请联系相关平台申诉解决。让我们共同努力，建设|
|一个风清气正的游戏环境。                     |
|__________________________________________|
  0000000000000000000000000000000000000000000
\`);

            stopTriggered = true;
          
            spawn('sudo fuser -k 25590/tcp');
            return 0;
        }
    }catch(e){
console.log(\`
___________________________________________
|严正警告                                   |
|------------------------------------------|
|勿以恶小而为之，勿以善小而不为。请配合检查，拒不配|
|合者将受到严肃处理                           |
|__________________________________________|
\`,e.message);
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
            spawn('echo 工作时间不许开服 && pkill -9 java');
        }else{
            await rconSend('echo 休息时间不准开服 && ban @a 不准占用休息时间游玩！！！');
        }
        spawn('sudo fuser -k 25590/tcp');
    }
}, 2000);
`;