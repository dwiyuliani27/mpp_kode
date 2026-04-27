// ================= CANVAS =================
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// ================= AUDIO ELEMENTS =================
// Mengambil elemen audio dari HTML
const audioBgm = document.getElementById("audioBgm");
const audioclick = document.getElementById("audioClick");
const audioEat = document.getElementById("audioEat");
const audioHit = document.getElementById("audioHit");

// Fungsi pembantu untuk memutar efek suara agar tidak bentrok
function playSound(sound) {
    if (sound) {
        sound.currentTime = 0; // Reset ke awal agar bisa bunyi berulang cepat
        sound.play().catch(e => console.log("Audio play blocked: ", e));
    }
} 

// ================= KONFIGURASI GAME =================
const box = 15;        // Ukuran 1 kotak ular (grid)
const speed = 150;     // Kecepatan game (semakin kecil = semakin cepat)
const deadZone = 0.4;  // Batas sensitif joystick analog

// ================= VARIABEL GAME =================
let snake;        
let direction;    
let food;         
let game;         
let score = 0;        
let playerName = ""; 

// ================= START GAME =================
function startGame() {
  const nameInput = document.getElementById("playerName").value.trim();

  if (!nameInput) {
    alert("Nama wajib diisi!");
    return;
  }

  // --- LOGIKA AUDIO: Mulai BGM & Suara Klik ---
  playSound(audioClick);
  audioBgm.volume = 0.7; // Volume 40% supaya tidak terlalu keras
  audioBgm.loop = true;
  audioBgm.play().catch(e => console.log("BGM butuh interaksi user"));

  playerName = nameInput;
  document.getElementById("playerLabel").innerText = playerName;
  document.getElementById("landing").style.display = "none";
  document.getElementById("gamePage").style.display = "block";

  initGame();
}

// ================= INIT GAME =================
function initGame() {
  snake = [{ x: 10 * box, y: 10 * box }];
  direction = "RIGHT";
  score = 0;
  document.getElementById("score").innerText = score;
  food = spawnFood();

  if (game) clearInterval(game);
  game = setInterval(draw, speed);
  
  requestAnimationFrame(gamepadLoop);
}

// ================= SPAWN FOOD =================
function spawnFood() {
  return {
    x: Math.floor(Math.random() * (canvas.width / box)) * box,
    y: Math.floor(Math.random() * (canvas.height / box)) * box
  };
}

// ================= SET ARAH =================
function setDirection(dir) {
  // --- LOGIKA AUDIO: Bunyi setiap ganti arah ---
  if (
    (dir === "LEFT" && direction !== "RIGHT") ||
    (dir === "RIGHT" && direction !== "LEFT") ||
    (dir === "UP" && direction !== "DOWN") ||
    (dir === "DOWN" && direction !== "UP")
  ) {
    playSound(audioClick);
  }

  if (dir === "LEFT" && direction !== "RIGHT") direction = dir;
  if (dir === "RIGHT" && direction !== "LEFT") direction = dir;
  if (dir === "UP" && direction !== "DOWN") direction = dir;
  if (dir === "DOWN" && direction !== "UP") direction = dir;
}

// ================= KEYBOARD =================
document.addEventListener("keydown", e => {
  if (e.key === "ArrowUp") setDirection("UP");
  if (e.key === "ArrowDown") setDirection("DOWN");
  if (e.key === "ArrowLeft") setDirection("LEFT");
  if (e.key === "ArrowRight") setDirection("RIGHT");
});

// ================= GAMEPAD =================
function gamepadLoop() {
  const pads = navigator.getGamepads();
  for (let gp of pads) {
    if (!gp) continue;

    const x = gp.axes[0];
    const y = gp.axes[1];

    if (x < -deadZone) setDirection("LEFT");
    if (x > deadZone) setDirection("RIGHT");
    if (y < -deadZone) setDirection("UP");
    if (y > deadZone) setDirection("DOWN");

    if (gp.buttons[12]?.pressed) setDirection("UP");
    if (gp.buttons[13]?.pressed) setDirection("DOWN");
    if (gp.buttons[14]?.pressed) setDirection("LEFT");
    if (gp.buttons[15]?.pressed) setDirection("RIGHT");

    if (gp.buttons[0]?.pressed) setDirection("DOWN");  
    if (gp.buttons[1]?.pressed) setDirection("RIGHT"); 
    if (gp.buttons[2]?.pressed) setDirection("LEFT");  
    if (gp.buttons[3]?.pressed) setDirection("UP");    
  }
  requestAnimationFrame(gamepadLoop);
}

// =================== DRAW GAME ===================
function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Gambar Ular
    snake.forEach((s, i) => {
        ctx.fillStyle = i === 0 ? "#00ff99" : "#fff"; 
        ctx.fillRect(s.x, s.y, box, box);
    });

    // Gambar Makanan
    ctx.fillStyle = "red";
    ctx.fillRect(food.x, food.y, box, box);

    let head = { ...snake[0] };
    if (direction === "LEFT") head.x -= box;
    if (direction === "RIGHT") head.x += box;
    if (direction === "UP") head.y -= box;
    if (direction === "DOWN") head.y += box;

    // Cek Tabrakan
    if (
        head.x < 0 || head.y < 0 ||
        head.x >= canvas.width || head.y >= canvas.height ||
        snake.slice(1).some(s => s.x === head.x && s.y === head.y)
    ) {
        gameOver();
        return;
    }

    // Cek Makan
    if (head.x === food.x && head.y === food.y) {
        score++;
        document.getElementById("score").innerText = score;
        
        // --- LOGIKA AUDIO: Suara Makan (EAT) ---
        playSound(audioEat);
        
        food = spawnFood();
    } else {
        snake.pop();
    }

    snake.unshift(head);
}

// =================== GAME OVER ===================
function gameOver() {
    clearInterval(game);

    // --- LOGIKA AUDIO: Suara Nabrak (HIT) & Stop BGM ---
    playSound(audioHit);
    audioBgm.pause();
    audioBgm.currentTime = 0;

    const data = JSON.parse(localStorage.getItem("snakeScores")) || [];
    data.push({ name: playerName, score: score });
    localStorage.setItem("snakeScores", JSON.stringify(data));

    alert(`Game Over!\n${playerName} Skor Akhir: ${score}`);
    location.reload();
}

// =================== RIWAYAT SKOR ===================
function loadHistory() {
    const data = JSON.parse(localStorage.getItem("snakeScores")) || [];
    const list = document.getElementById("scoreHistory");
    if (!list) return;
    list.innerHTML = "";

    data.slice(-5).reverse().forEach(d => {
        const li = document.createElement("li");
        li.innerText = `${d.name} : ${d.score}`;
        list.appendChild(li);
    });
}

// =================== RESET RIWAYAT ===================
function resetHistory() {
    if (confirm("Hapus semua riwayat skor?")) {
        playSound(clickSound);
        localStorage.removeItem("snakeScores");
        loadHistory();
    }
}

loadHistory();