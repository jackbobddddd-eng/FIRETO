/******************************************************************
     SETUP CANVAS
******************************************************************/
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

function resize() {
  canvas.width = innerWidth;
  canvas.height = innerHeight;
}
resize();
addEventListener("resize", resize);

/******************************************************************
     GLOBAL GAME DATA
******************************************************************/
let score = 0;
let level = 0;
let fireRate = 300;
let shipSpeed = 8;
let laserPower = 1;
let lastShot = 0;
let asteroidSpeed = 2;

let fruitLevels = ["🍎","🍌","🍉","🍑","🥝","🍒","🍍","🥭","🍈"];

document.getElementById("score").textContent = "Score: 0";
document.getElementById("level").textContent = "Level: 🍎";

let lasers = [];
let asteroids = [];
let particles = [];
let powerUp = null;
let powerUpTimer = 0;

/******************************************************************
     STARFIELD BACKGROUND
******************************************************************/
const stars = Array.from({length: 150}, () => ({
  x: Math.random()*canvas.width,
  y: Math.random()*canvas.height,
  size: Math.random()*2+1
}));

function drawStars() {
  ctx.fillStyle = "white";
  for (let s of stars) {
    ctx.fillRect(s.x, s.y, s.size, s.size);
    s.y += s.size*0.5;
    if (s.y > canvas.height) s.y = 0;
  }
}

/******************************************************************
     PLAYER SHIP — now REAL ROCKET with wings & flame
******************************************************************/
const ship = {
  x: canvas.width/2,
  y: canvas.height-120,
  w: 40,
  h: 60
};

function drawShip() {
  ctx.save();
  ctx.translate(ship.x, ship.y);

  // Body
  ctx.fillStyle = "white";
  ctx.beginPath();
  ctx.moveTo(0, -ship.h/2);
  ctx.lineTo(-ship.w/2, ship.h/2);
  ctx.lineTo(ship.w/2, ship.h/2);
  ctx.closePath();
  ctx.fill();

  // Window
  ctx.fillStyle = "cyan";
  ctx.beginPath();
  ctx.arc(0, -10, 8, 0, Math.PI*2);
  ctx.fill();

  // Flame
  ctx.fillStyle = "orange";
  ctx.beginPath();
  ctx.moveTo(-10, ship.h/2);
  ctx.lineTo(0, ship.h/2 + Math.random()*25);
  ctx.lineTo(10, ship.h/2);
  ctx.fill();

  ctx.restore();
}

/******************************************************************
     ASTEROIDS — randomized shapes
******************************************************************/
function spawnAsteroid() {
  asteroids.push({
    x: Math.random()*canvas.width,
    y: -50,
    r: 30 + Math.random()*20,
    rot: Math.random()*Math.PI*2,
    speed: asteroidSpeed + Math.random()*1,
    hp: 2 + level
  });
}

function drawAsteroid(a) {
  ctx.save();
  ctx.translate(a.x, a.y);
  ctx.rotate(a.rot);

  ctx.fillStyle = "#A05F2C";
  ctx.beginPath();
  for (let i=0;i<7;i++){
    let angle = (i/7)*Math.PI*2;
    let dist = a.r + Math.random()*6 - 3;
    ctx.lineTo(Math.cos(angle)*dist, Math.sin(angle)*dist);
  }
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

/******************************************************************
     PARTICLE EXPLOSION
******************************************************************/
function explode(x,y) {
  for (let i=0;i<20;i++){
    particles.push({
      x,y,
      vx: (Math.random()-0.5)*6,
      vy: (Math.random()-0.5)*6,
      life: 30
    });
  }
}

function drawParticles() {
  particles.forEach((p,i)=>{
    ctx.fillStyle = `rgba(255,150,0,${p.life/30})`;
    ctx.fillRect(p.x,p.y,4,4);
    p.x += p.vx;
    p.y += p.vy;
    p.life--;
    if (p.life <= 0) particles.splice(i,1);
  });
}

/******************************************************************
     LASERS
******************************************************************/
function shoot() {
  let now = performance.now();
  if (now - lastShot < fireRate) return;
  lastShot = now;

  lasers.push({x: ship.x, y: ship.y - 40});
}

function drawLasers() {
  ctx.fillStyle = "red";
  lasers.forEach((l,i)=>{
    ctx.fillRect(l.x-2, l.y, 4, 20);
    l.y -= 12;

    if (l.y < 0) lasers.splice(i,1);
  });
}

/******************************************************************
     POWER-UPS
******************************************************************/
function maybeSpawnPowerUp(x,y) {
  if (Math.random() < 0.1){
    powerUp = {x,y, kind: ["rapid","shield","double"][Math.floor(Math.random()*3)]};
    powerUpTimer = 600;
  }
}

function drawPowerUp() {
  if (!powerUp) return;

  ctx.fillStyle = "yellow";
  ctx.beginPath();
  ctx.arc(powerUp.x, powerUp.y, 20, 0, Math.PI*2);
  ctx.fill();

  ctx.fillStyle = "black";
  ctx.font = "20px Arial";
  ctx.textAlign = "center";
  ctx.fillText("⚡", powerUp.x, powerUp.y+6);

  powerUp.y += 2;
  if (powerUp.y > canvas.height) powerUp = null;

  // Collision with player
  if (Math.abs(powerUp.x - ship.x) < 30 &&
      Math.abs(powerUp.y - ship.y) < 30){
    activatePowerUp(powerUp.kind);
    powerUp = null;
  }
}

function activatePowerUp(type) {
  if (type === "rapid"){
    fireRate = 100;
    document.getElementById("powerup").textContent = "Power-Up: Rapid Fire";
  }
  if (type === "shield"){
    ship.shield = 1;
    document.getElementById("powerup").textContent = "Power-Up: Shield";
  }
  if (type === "double"){
    laserPower = 2;
    document.getElementById("powerup").textContent = "Power-Up: Double Laser";
  }
  powerUpTimer = 600;
}

/******************************************************************
     SHOP
******************************************************************/
function openShop(){ document.getElementById("shop").style.display="block";}
function closeShop(){ document.getElementById("shop").style.display="none";}

function upgradeFireRate(){
  if (score>=20){ score-=20; fireRate=Math.max(80, fireRate-40);}
}
function upgradeSpeed(){
  if (score>=20){ score-=20; shipSpeed+=1;}
}
function upgradeLaser(){
  if (score>=30){ score-=30; laserPower++;}
}

/******************************************************************
     GYRO TILT (iPhone motion)
******************************************************************/
window.addEventListener("deviceorientation", e=>{
  if (e.gamma !== null){
    ship.x += e.gamma*0.8;
  }
});

/******************************************************************
     TOUCH / DRAG CONTROL
******************************************************************/
canvas.addEventListener("touchstart", e=>{
  shoot();
});
canvas.addEventListener("touchmove", e=>{
  ship.x = e.touches[0].clientX;
});

/******************************************************************
     GAME LOOP
******************************************************************/
let spawnTimer = 0;

function loop(){
  ctx.clearRect(0,0,canvas.width,canvas.height);

  drawStars();
  drawShip();
  drawParticles();
  drawLasers();
  drawPowerUp();

  // Spawn asteroids
  spawnTimer++;
  if (spawnTimer > 40 - level*2){
    spawnAsteroid();
    spawnTimer = 0;
  }

  // Asteroids logic
  asteroids.forEach((a,i)=>{
    a.y += a.speed;
    a.rot += 0.02;

    drawAsteroid(a);

    // Collision with ship
    if (Math.hypot(a.x - ship.x, a.y - ship.y) < a.r + 30){
      if (ship.shield){
        ship.shield = 0;
      } else {
        alert("💥 GAME OVER! Score: "+score);
        location.reload();
      }
      asteroids.splice(i,1);
    }

    // Hit by lasers
    lasers.forEach((l,li)=>{
      if (Math.hypot(a.x - l.x, a.y - l.y) < a.r){
        a.hp -= laserPower;
        lasers.splice(li,1);

        if (a.hp <= 0){
          explode(a.x, a.y);
          score++;
          document.getElementById("score").textContent = "Score: "+score;
          maybeSpawnPowerUp(a.x,a.y);
          asteroids.splice(i,1);
        }
      }
    });

    if (a.y > canvas.height) asteroids.splice(i,1);
  });

  // Level up
  level = Math.min(fruitLevels.length-1, Math.floor(score/20));
  document.getElementById("level").textContent = "Level: "+fruitLevels[level];

  // Power-up timer
  if (powerUpTimer > 0){
    powerUpTimer--;
    if (powerUpTimer <= 0){
      fireRate = 300;
      laserPower = 1;
      document.getElementById("powerup").textContent = "Power-Up: None";
    }
  }

  requestAnimationFrame(loop);
}

loop();