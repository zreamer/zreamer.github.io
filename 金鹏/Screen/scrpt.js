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
        alert("数据库读取错误：", err.message);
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
  if (!res.ok) alert("请求失败：" + res.status);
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
