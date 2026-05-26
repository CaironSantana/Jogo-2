/*
  Confronto dos Guardiões - controles corrigidos

  Jogador 1:
  - Movimento: W A S D
  - Ataque: Espaço
  - Especial: E
  - Defesa: Q

  Jogador 2:
  - Movimento: Setas
  - Ataque: Num Lock 1
  - Especial: Num Lock 2
  - Defesa: Num Lock 3

  Os ataques têm alcance, atravessam a arena e causam impacto quando chegam perto do adversário.
*/

const startScreen = document.getElementById("startScreen");
const gameScreen = document.getElementById("gameScreen");
const startBtn = document.getElementById("startBtn");
const restartBtn = document.getElementById("restartBtn");
const playAgainBtn = document.getElementById("playAgainBtn");

const nameP1 = document.getElementById("nameP1");
const nameP2 = document.getElementById("nameP2");

const p1Element = document.getElementById("p1");
const p2Element = document.getElementById("p2");
const projectilesLayer = document.getElementById("projectilesLayer");
const effectsLayer = document.getElementById("effectsLayer");

const hudP1Name = document.getElementById("hudP1Name");
const hudP2Name = document.getElementById("hudP2Name");
const p1HpBar = document.getElementById("p1HpBar");
const p2HpBar = document.getElementById("p2HpBar");
const p1ManaBar = document.getElementById("p1ManaBar");
const p2ManaBar = document.getElementById("p2ManaBar");
const p1Score = document.getElementById("p1Score");
const p2Score = document.getElementById("p2Score");
const timerElement = document.getElementById("timer");

const messageBox = document.getElementById("messageBox");
const messageTitle = document.getElementById("messageTitle");
const messageText = document.getElementById("messageText");

const keys = {};
let gameRunning = false;
let timeLeft = 90;
let timerId = null;
let animationId = null;
let projectiles = [];

const players = [
  {
    id: 1,
    name: "Guerreiro",
    element: p1Element,
    x: 18,
    y: 68,
    lastX: 18,
    lastY: 68,
    directionX: 1,
    directionY: 0,
    hp: 100,
    mana: 100,
    hits: 0,
    speed: 0.45,
    attackCode: "Space",
    specialCode: "KeyE",
    defendCode: "KeyQ",
    lastAttack: 0,
    lastSpecial: 0,
    defending: false,
    controls: {
      up: "KeyW",
      down: "KeyS",
      left: "KeyA",
      right: "KeyD"
    }
  },
  {
    id: 2,
    name: "Arqueiro",
    element: p2Element,
    x: 82,
    y: 68,
    lastX: 82,
    lastY: 68,
    directionX: -1,
    directionY: 0,
    hp: 100,
    mana: 100,
    hits: 0,
    speed: 0.48,
    attackCode: "Numpad1",
    specialCode: "Numpad2",
    defendCode: "Numpad3",
    lastAttack: 0,
    lastSpecial: 0,
    defending: false,
    controls: {
      up: "ArrowUp",
      down: "ArrowDown",
      left: "ArrowLeft",
      right: "ArrowRight"
    }
  }
];

startBtn.addEventListener("click", () => {
  startScreen.classList.add("hidden");
  gameScreen.classList.remove("hidden");
  startGame();
});

restartBtn.addEventListener("click", startGame);
playAgainBtn.addEventListener("click", startGame);

document.addEventListener("keydown", (event) => {
  keys[event.code] = true;

  if (!gameRunning) return;

  if (event.code === players[0].attackCode) shoot(players[0], "fireball");
  if (event.code === players[0].specialCode) shoot(players[0], "big-fireball");

  if (event.code === players[1].attackCode) shoot(players[1], "arrow");
  if (event.code === players[1].specialCode) arrowRain(players[1]);

  const blockedKeys = [
    "Space",
    "ArrowUp",
    "ArrowDown",
    "ArrowLeft",
    "ArrowRight",
    "Numpad1",
    "Numpad2",
    "Numpad3"
  ];

  if (blockedKeys.includes(event.code)) {
    event.preventDefault();
  }
});

document.addEventListener("keyup", (event) => {
  keys[event.code] = false;
});

function startGame() {
  players[0].name = nameP1.value.trim() || "Guerreiro";
  players[1].name = nameP2.value.trim() || "Arqueiro";

  resetPlayer(players[0], 18, 68, 1);
  resetPlayer(players[1], 82, 68, -1);

  projectiles = [];
  projectilesLayer.innerHTML = "";
  effectsLayer.innerHTML = "";

  timeLeft = 90;
  gameRunning = true;
  messageBox.classList.add("hidden");

  updateHud();
  startTimer();

  cancelAnimationFrame(animationId);
  gameLoop();
}

function resetPlayer(player, x, y, directionX) {
  player.x = x;
  player.y = y;
  player.lastX = x;
  player.lastY = y;
  player.directionX = directionX;
  player.directionY = 0;
  player.hp = 100;
  player.mana = 100;
  player.hits = 0;
  player.lastAttack = 0;
  player.lastSpecial = 0;
  player.defending = false;
  player.element.classList.remove("defending", "damaged", "attacking", "left");
}

function startTimer() {
  clearInterval(timerId);

  timerId = setInterval(() => {
    timeLeft--;

    players.forEach((player) => {
      player.mana = clamp(player.mana + 2, 0, 100);
    });

    updateHud();

    if (timeLeft <= 0) {
      finishGame("Tempo esgotado!");
    }
  }, 1000);
}

function gameLoop() {
  if (!gameRunning) return;

  movePlayers();
  moveProjectiles();
  checkBodyCollision();
  render();

  animationId = requestAnimationFrame(gameLoop);
}

function movePlayers() {
  players.forEach((player) => {
    player.lastX = player.x;
    player.lastY = player.y;

    let moveX = 0;
    let moveY = 0;

    if (keys[player.controls.up]) moveY -= player.speed;
    if (keys[player.controls.down]) moveY += player.speed;
    if (keys[player.controls.left]) moveX -= player.speed;
    if (keys[player.controls.right]) moveX += player.speed;

    player.defending = keys[player.defendCode] === true;

    if (player.defending) {
      moveX *= 0.45;
      moveY *= 0.45;
      player.mana = clamp(player.mana - 0.15, 0, 100);
    }

    player.x += moveX;
    player.y += moveY;

    if (moveX !== 0 || moveY !== 0) {
      player.directionX = moveX;
      player.directionY = moveY;
    }

    player.x = clamp(player.x, 5, 95);
    player.y = clamp(player.y, 24, 90);
  });
}

function shoot(player, type) {
  const now = Date.now();
  const config = getAttackConfig(type);

  if (type === "big-fireball") {
    if (now - player.lastSpecial < config.cooldown) return;
  } else {
    if (now - player.lastAttack < config.cooldown) return;
  }

  if (player.mana < config.manaCost) {
    showFloatingText(player.x, player.y - 12, "Sem mana");
    return;
  }

  player.mana -= config.manaCost;

  if (type === "big-fireball") {
    player.lastSpecial = now;
  } else {
    player.lastAttack = now;
  }

  player.element.classList.add("attacking");
  setTimeout(() => player.element.classList.remove("attacking"), 220);

  let dx = player.directionX;
  let dy = player.directionY;

  if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) {
    dx = player.id === 1 ? 1 : -1;
    dy = 0;
  }

  const len = Math.sqrt(dx * dx + dy * dy);
  dx = dx / len;
  dy = dy / len;

  createRangeRing(player.x, player.y - 6, config.range, player.id);

  createProjectile({
    ownerId: player.id,
    startX: player.x,
    startY: player.y - 7,
    x: player.x + dx * 5,
    y: player.y - 7 + dy * 5,
    dx,
    dy,
    speed: config.speed,
    damage: config.damage,
    type,
    className: config.className,
    range: config.range,
    hitRadius: config.hitRadius,
    areaRadius: config.areaRadius
  });

  if (type.includes("fireball")) {
    createSlash(player.x + dx * 5, player.y - 8, dx, dy);
  }

  updateHud();
}

function arrowRain(player) {
  const now = Date.now();
  const manaCost = 45;
  const cooldown = 2600;

  if (now - player.lastSpecial < cooldown) return;

  if (player.mana < manaCost) {
    showFloatingText(player.x, player.y - 12, "Sem mana");
    return;
  }

  player.mana -= manaCost;
  player.lastSpecial = now;

  player.element.classList.add("attacking");
  setTimeout(() => player.element.classList.remove("attacking"), 260);

  let dx = player.directionX || -1;
  let dy = player.directionY || 0;

  if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) {
    dx = -1;
    dy = 0;
  }

  const len = Math.sqrt(dx * dx + dy * dy);
  dx = dx / len;
  dy = dy / len;

  createRangeRing(player.x, player.y - 8, 60, player.id);

  const offsets = [-7, -3, 1, 5, 9];

  offsets.forEach((offset, index) => {
    setTimeout(() => {
      if (!gameRunning) return;

      createProjectile({
        ownerId: player.id,
        startX: player.x,
        startY: player.y - 8 + offset,
        x: player.x + dx * 6,
        y: player.y - 8 + offset,
        dx,
        dy: dy + offset * 0.01,
        speed: 1.55,
        damage: 10,
        type: "arrow-rain",
        className: "arrow-rain",
        range: 60,
        hitRadius: 6.2,
        areaRadius: 0
      });
    }, index * 80);
  });

  updateHud();
}

function getAttackConfig(type) {
  if (type === "fireball") {
    return {
      className: "fireball",
      damage: 16,
      speed: 1.25,
      manaCost: 14,
      cooldown: 420,
      range: 52,
      hitRadius: 7.5,
      areaRadius: 0
    };
  }

  if (type === "big-fireball") {
    return {
      className: "fireball big-fireball",
      damage: 32,
      speed: 1.0,
      manaCost: 42,
      cooldown: 2300,
      range: 46,
      hitRadius: 10,
      areaRadius: 13
    };
  }

  return {
    className: "arrow",
    damage: 13,
    speed: 1.8,
    manaCost: 9,
    cooldown: 270,
    range: 65,
    hitRadius: 6.5,
    areaRadius: 0
  };
}

function createProjectile(data) {
  const element = document.createElement("div");
  element.className = "projectile " + data.className;

  const angle = Math.atan2(data.dy, data.dx) * 180 / Math.PI;
  element.style.transform = `translate(-50%, -50%) rotate(${angle}deg)`;

  const projectile = {
    ...data,
    element,
    removed: false
  };

  projectiles.push(projectile);
  projectilesLayer.appendChild(element);
}

function moveProjectiles() {
  projectiles.forEach((projectile) => {
    if (projectile.removed) return;

    projectile.x += projectile.dx * projectile.speed;
    projectile.y += projectile.dy * projectile.speed;

    const traveled = getDistance(projectile.startX, projectile.startY, projectile.x, projectile.y);
    const target = players.find((player) => player.id !== projectile.ownerId);
    const targetDistance = getDistance(projectile.x, projectile.y, target.x, target.y - 7);

    if (projectile.areaRadius > 0 && targetDistance < projectile.areaRadius) {
      hitPlayer(target, projectile, true);
      removeProjectile(projectile);
      return;
    }

    if (targetDistance < projectile.hitRadius) {
      hitPlayer(target, projectile, false);
      removeProjectile(projectile);
      return;
    }

    if (traveled >= projectile.range) {
      showFloatingText(projectile.x, projectile.y, "fora do alcance");
      removeProjectile(projectile);
      return;
    }

    if (projectile.x < -8 || projectile.x > 108 || projectile.y < -8 || projectile.y > 108) {
      removeProjectile(projectile);
    }
  });

  projectiles = projectiles.filter((projectile) => !projectile.removed);
}

function hitPlayer(player, projectile, areaHit) {
  let damage = projectile.damage;

  if (player.defending && player.mana > 0) {
    damage = Math.ceil(damage * 0.35);
    showFloatingText(player.x, player.y - 13, "Defendeu!");
  }

  player.hp = clamp(player.hp - damage, 0, 100);

  const attacker = players.find((p) => p.id === projectile.ownerId);
  attacker.hits++;

  player.element.classList.add("damaged");
  setTimeout(() => player.element.classList.remove("damaged"), 220);

  const big = projectile.type === "big-fireball" || areaHit;
  createExplosion(projectile.x, projectile.y, big);
  createImpactWave(player.x, player.y - 8, projectile.ownerId);
  showFloatingText(player.x, player.y - 9, "-" + damage);

  const pushX = projectile.dx * (big ? 5 : 2.8);
  const pushY = projectile.dy * (big ? 4 : 2);
  player.x = clamp(player.x + pushX, 5, 95);
  player.y = clamp(player.y + pushY, 24, 90);

  updateHud();

  if (player.hp <= 0) {
    finishGame(attacker.name + " venceu a batalha!");
  }
}

function checkBodyCollision() {
  const distance = getDistance(players[0].x, players[0].y, players[1].x, players[1].y);

  if (distance < 8) {
    players[0].x = players[0].lastX - 1.2;
    players[1].x = players[1].lastX + 1.2;

    players[0].x = clamp(players[0].x, 5, 95);
    players[1].x = clamp(players[1].x, 5, 95);
  }
}

function render() {
  players.forEach((player) => {
    player.element.style.left = player.x + "%";
    player.element.style.top = player.y + "%";

    player.element.classList.toggle("defending", player.defending);
    player.element.classList.toggle("left", player.directionX < 0);
  });

  projectiles.forEach((projectile) => {
    if (projectile.removed) return;

    projectile.element.style.left = projectile.x + "%";
    projectile.element.style.top = projectile.y + "%";
  });
}

function updateHud() {
  hudP1Name.textContent = players[0].name;
  hudP2Name.textContent = players[1].name;

  p1HpBar.style.width = players[0].hp + "%";
  p2HpBar.style.width = players[1].hp + "%";

  p1ManaBar.style.width = players[0].mana + "%";
  p2ManaBar.style.width = players[1].mana + "%";

  p1Score.textContent = players[0].hits;
  p2Score.textContent = players[1].hits;

  timerElement.textContent = timeLeft;
}

function finishGame(title) {
  if (!gameRunning) return;

  gameRunning = false;
  clearInterval(timerId);
  cancelAnimationFrame(animationId);

  const p1Power = players[0].hp + players[0].hits * 4;
  const p2Power = players[1].hp + players[1].hits * 4;

  let result = "";

  if (players[0].hp <= 0) {
    result = players[1].name + " venceu porque derrotou o adversário.";
  } else if (players[1].hp <= 0) {
    result = players[0].name + " venceu porque derrotou o adversário.";
  } else if (p1Power > p2Power) {
    result = players[0].name + " venceu por vantagem de vida e acertos.";
  } else if (p2Power > p1Power) {
    result = players[1].name + " venceu por vantagem de vida e acertos.";
  } else {
    result = "Empate! Os dois guardiões terminaram equilibrados.";
  }

  messageTitle.textContent = title;
  messageText.textContent = result;
  messageBox.classList.remove("hidden");
}

function createExplosion(x, y, big = false) {
  const explosion = document.createElement("div");
  explosion.className = big ? "explosion big-explosion" : "explosion";
  explosion.style.left = x + "%";
  explosion.style.top = y + "%";
  effectsLayer.appendChild(explosion);

  setTimeout(() => explosion.remove(), 430);
}

function createSlash(x, y, dx, dy) {
  const slash = document.createElement("div");
  slash.className = "slash";
  slash.style.left = x + "%";
  slash.style.top = y + "%";

  const angle = Math.atan2(dy, dx) * 180 / Math.PI;
  slash.style.rotate = angle + "deg";

  effectsLayer.appendChild(slash);
  setTimeout(() => slash.remove(), 280);
}

function createRangeRing(x, y, range, playerId) {
  const ring = document.createElement("div");
  ring.className = playerId === 2 ? "range-ring blue" : "range-ring";
  ring.style.left = x + "%";
  ring.style.top = y + "%";

  const size = Math.max(90, range * 3.1);
  ring.style.width = size + "px";
  ring.style.height = size + "px";

  effectsLayer.appendChild(ring);
  setTimeout(() => ring.remove(), 470);
}

function createImpactWave(x, y, playerId) {
  const wave = document.createElement("div");
  wave.className = playerId === 2 ? "impact-wave blue" : "impact-wave";
  wave.style.left = x + "%";
  wave.style.top = y + "%";
  effectsLayer.appendChild(wave);

  setTimeout(() => wave.remove(), 390);
}

function showFloatingText(x, y, text) {
  const label = document.createElement("div");
  label.className = "floating-text";
  label.textContent = text;
  label.style.left = x + "%";
  label.style.top = y + "%";
  effectsLayer.appendChild(label);

  setTimeout(() => label.remove(), 820);
}

function removeProjectile(projectile) {
  if (projectile.removed) return;

  projectile.removed = true;

  if (projectile.element.parentElement) {
    projectile.element.classList.add("out-of-range");
    setTimeout(() => {
      if (projectile.element.parentElement) {
        projectile.element.remove();
      }
    }, 60);
  }
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function getDistance(x1, y1, x2, y2) {
  const dx = x1 - x2;
  const dy = y1 - y2;

  return Math.sqrt(dx * dx + dy * dy);
}
