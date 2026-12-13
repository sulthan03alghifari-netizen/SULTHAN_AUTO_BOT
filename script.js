
const startBtn = document.getElementById("start");
const stopBtn = document.getElementById("stop");
const pairSelect = document.getElementById("pair");

const statusText = document.getElementById("status");
const signalText = document.getElementById("signal");
const selectedText = document.getElementById("selected");
const logs = document.getElementById("logs");

let running = false;
let timer = null;

const symbols = {
  BTCUSD: "BTCUSDT",
  ETHUSD: "ETHUSDT"
};

function addLog(message) {
  const time = new Date().toLocaleTimeString("id-ID");

  if (logs.textContent === "Belum ada aktivitas.") {
    logs.textContent = "";
  }

  const item = document.createElement("p");
  item.textContent = `[${time}] ${message}`;
  logs.prepend(item);
}

function calculateEMA(data, period) {
  const multiplier = 2 / (period + 1);
  let ema = data[0];

  for (let i = 1; i < data.length; i++) {
    ema = (data[i] - ema) * multiplier + ema;
  }

  return ema;
}

function calculateRSI(data, period = 14) {
  let gains = 0;
  let losses = 0;

  for (let i = data.length - period; i < data.length; i++) {
    const change = data[i] - data[i - 1];

    if (change > 0) gains += change;
    else losses -= change;
  }

  if (losses === 0) return 100;

  const rs = gains / losses;
  return 100 - (100 / (1 + rs));
}

async function analyzeMarket() {
  const selected = pairSelect.value;
  const symbol = symbols[selected];

  if (!symbol) {
    signalText.textContent = "DATA BELUM TERSEDIA";
    selectedText.textContent =
      selected + ": sumber data belum tersambung";
    return;
  }

  try {
    signalText.textContent = "MENGAMBIL DATA...";

    const url =
      `https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=5m&limit=60`;

    const response = await fetch(url);
    
    console.log("STATUS:", response.status);

    if (!response.ok) {
      throw new Error("Data pasar gagal dimuat");
    }

    const candles = await response.json();
    const closes = candles.map(c => Number(c[4]));

    const ema20 = calculateEMA(closes.slice(-20), 20);
    const ema50 = calculateEMA(closes.slice(-50), 50);
    const rsi = calculateRSI(closes);

    const price = closes[closes.length - 1];

    let signal = "WAIT";

    if (ema20 > ema50 && rsi > 50 && rsi < 70) {
      signal = "BUY";
    } else if (ema20 < ema50 && rsi < 50 && rsi > 30) {
      signal = "SELL";
    }

    signalText.textContent = signal;
    selectedText.textContent =
      `${selected} | Harga: ${price} | RSI: ${rsi.toFixed(2)}`;

    addLog(`${selected}: ${signal} | Harga ${price}`);

  } catch (error) {
    signalText.textContent = "DATA ERROR";
    selectedText.textContent = error.message;
  }
}

startBtn.addEventListener("click", () => {
  if (running) return;

  running = true;
  statusText.textContent = "● RUNNING";
  addLog("Pemantauan dimulai");

  analyzeMarket();
  timer = setInterval(analyzeMarket, 30000);
});

stopBtn.addEventListener("click", () => {
  running = false;
  clearInterval(timer);

  statusText.textContent = "● STOPPED";
  signalText.textContent = "PEMANTAUAN DIHENTIKAN";

  addLog("Pemantauan dihentikan");
});

pairSelect.addEventListener("change", () => {
  selectedText.textContent = "Aset: " + pairSelect.value;

  if (running) analyzeMarket();
});
