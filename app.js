const diagnosisForm = document.querySelector("#diagnosisForm");
const diagnosisResult = document.querySelector("#diagnosisResult");
const dailyForm = document.querySelector("#dailyForm");
const dailyOutput = document.querySelector("#dailyOutput");
const copyDaily = document.querySelector("#copyDaily");

function getCheckedValues(form, name) {
  return Array.from(form.querySelectorAll(`input[name="${name}"]:checked`)).map((input) => input.value);
}

function money(value) {
  return Number(value || 0).toLocaleString("zh-CN", { maximumFractionDigits: 0 });
}

function buildDiagnosis(form) {
  const data = new FormData(form);
  const pains = getCheckedValues(form, "pain");
  const shopName = data.get("shopName") || "未填写门店";
  const storeCount = Number(data.get("storeCount") || 1);
  const device = data.get("device");
  const partner = data.get("partner");
  const takeout = data.get("takeout");

  let score = 0;
  score += storeCount >= 1 ? 2 : 0;
  score += pains.length >= 2 ? 3 : pains.length;
  score += device === "电脑 + 手机" ? 3 : device === "只有手机" ? 1 : 0;
  score += partner === "愿意，方便落地" ? 2 : 1;
  score += takeout !== "暂时不做" ? 1 : 0;

  const fit = score >= 9 ? "高度适合首期" : score >= 6 ? "适合参加，但需课前准备" : "建议先做体验沟通";
  const ticket = partner === "愿意，方便落地" ? "老板 + 店长双人票 1999 元" : "创始席 999 元";
  const preparation =
    device === "电脑 + 手机"
      ? "课前确认常用邮箱、支付方式、浏览器可用，带一份真实菜单或外卖后台截图。"
      : "建议补带电脑，否则第 3 小时的小工具搭建只能完成手机版模板。";

  const pitch = `【${shopName} 报名诊断】\n品类：${data.get("category")}\n门店数：${storeCount}\n外卖状态：${takeout}\n主要问题：${pains.join("、") || "待沟通"}\n设备：${device}\n建议票种：${ticket}\n课前准备：${preparation}`;

  return { fit, ticket, preparation, pitch, pains };
}

if (diagnosisForm) {
  diagnosisForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const result = buildDiagnosis(diagnosisForm);
    diagnosisResult.innerHTML = `
      <div class="result-card">
        <span class="fit-badge">${result.fit}</span>
        <h3>建议票种：${result.ticket}</h3>
        <p>${result.preparation}</p>
        <p>现场优先做：${result.pains.slice(0, 2).join("、") || "店长日报和差评回复"}</p>
        <div class="copy-box">${result.pitch}</div>
      </div>
    `;
    localStorage.setItem("aiCafeDiagnosis", result.pitch);
  });
}

function buildDailyReport(form) {
  const data = new FormData(form);
  const revenue = Number(data.get("revenue") || 0);
  const orders = Number(data.get("orders") || 0);
  const takeoutOrders = Number(data.get("takeoutOrders") || 0);
  const complaints = Number(data.get("complaints") || 0);
  const staff = Number(data.get("staff") || 0);
  const waste = Number(data.get("waste") || 0);
  const note = String(data.get("note") || "无特殊备注").trim();
  const avg = orders > 0 ? revenue / orders : 0;
  const takeoutRatio = orders > 0 ? Math.round((takeoutOrders / orders) * 100) : 0;
  const revenuePerStaff = staff > 0 ? revenue / staff : 0;
  const wasteRatio = revenue > 0 ? (waste / revenue) * 100 : 0;

  const riskLines = [];
  if (complaints >= 2) riskLines.push("投诉偏高，今天必须复盘出品、打包、配送或服务节点。");
  if (wasteRatio >= 4) riskLines.push("食材损耗超过 4%，建议明天检查备货量和报损原因。");
  if (takeoutRatio >= 45) riskLines.push("外卖占比较高，明天重点看套餐转化、出餐速度和差评风险。");
  if (avg < 45 && revenue > 0) riskLines.push("客单价偏低，建议测试加购、套餐命名和第二份半价话术。");
  if (!riskLines.length) riskLines.push("整体数据平稳，明天重点保持出品稳定，并挑一个环节做小幅优化。");

  return `店长日报草稿

一、今日关键数据
- 营业额：${money(revenue)} 元
- 订单数：${money(orders)} 单
- 估算客单价：${money(avg)} 元
- 外卖订单：${money(takeoutOrders)} 单，占比 ${takeoutRatio}%
- 差评/投诉：${money(complaints)} 条
- 到岗人数：${money(staff)} 人，人均产出约 ${money(revenuePerStaff)} 元
- 食材损耗：${money(waste)} 元，约占营业额 ${wasteRatio.toFixed(1)}%

二、今日观察
${note}

三、AI 初步判断
${riskLines.map((line) => `- ${line}`).join("\n")}

四、明日 3 个动作
1. 店长开班前用 5 分钟确认今日主推套餐、缺货品和差评风险。
2. 服务员/收银员统一一句加购话术，晚间复盘是否提升客单。
3. 明天收集 3 条顾客反馈，输入 AI 生成菜单、服务或外卖包装优化建议。

五、可复制给 AI 的追问
请你扮演餐饮运营顾问。根据以上日报，帮我找出今天最值得优化的一个经营动作，并给出明天可执行的 15 分钟培训话术。`;
}

if (dailyForm) {
  dailyForm.addEventListener("submit", (event) => {
    event.preventDefault();
    dailyOutput.textContent = buildDailyReport(dailyForm);
  });
}

if (copyDaily) {
  copyDaily.addEventListener("click", async () => {
    const text = dailyOutput.textContent;
    try {
      await navigator.clipboard.writeText(text);
      copyDaily.textContent = "已复制";
      setTimeout(() => {
        copyDaily.textContent = "复制";
      }, 1400);
    } catch {
      copyDaily.textContent = "请手动复制";
    }
  });
}
