"use strict";

let height = 900;
let width = height / 2;

// Images
let playerImage;
let playerProjectileImage;
let enemy1Image;
let enemy2Image;
let enemy3Image;
let enemyProjectileImage;
let tripleShotImage;
let shieldImage;

// Sprites / groups
let player;
let bullets;
let enemyBullets;
let enemies;
let enemyData;
let powerups;

// Powerups
let tripleShotActive = false;
let tripleShotTimer = 0;
let shieldActive = false;
let shieldHits = 0;

// Sounds
let bulletSound;
let deathSound;

// Videos
let loadingVideo;
let gameVideo;

// Game state
let scene = "loading";

// Data
let leaderboard = [];
let score = 0;
let scoreSaved = false;

function preload() {
    playerImage = loadImage("images/playerShip.png");
    playerProjectileImage = loadImage("images/shipProjectile.png");
    enemy1Image = loadImage("images/enemy1.png");
    enemy2Image = loadImage("images/enemy-2.png");
    enemy3Image = loadImage("images/enemyBig-removebg-preview.png");
    enemyProjectileImage = loadImage("images/missile2.png");
    tripleShotImage = loadImage("images/tripleshot.png");
    shieldImage = loadImage("images/shield.png");

    bulletSound = loadSound("sounds/laser.mp3");
    deathSound = loadSound("sounds/death.mp3");

    enemyData = loadJSON("data/enemies.json");
}

function setup() {
    createCanvas(width, height);

    // Loading video
    loadingVideo = createVideo("videos/loading.mp4");
    loadingVideo.hide();
    loadingVideo.volume(0);
    loadingVideo.loop();

    // GAME BACKGROUND VIDEO
    gameVideo = createVideo("videos/backgroundVid.mp4");
    gameVideo.hide();
    gameVideo.volume(0);
    gameVideo.loop();
    gameVideo.elt.muted = true;
    gameVideo.elt.playsInline = true;

    gameVideo.onloadeddata = () => {
    console.log("Game video loaded");
};

    bulletSound.setVolume(0.1);

    bullets = new Group();
    enemyBullets = new Group();
    enemies = new Group();
    powerups = new Group();

    let saved = localStorage.getItem("spaceShooterLeaderboard");
    if (saved) leaderboard = JSON.parse(saved);
}

function draw() {

    // ✅ GAME BACKGROUND VIDEO FIX
    if (scene === "game") {
        if (gameVideo) {
            gameVideo.play();
            image(gameVideo, 0, 0, width, height);
        }
    } else {
        background(0);
    }

    if (scene === "loading") loadingScene();
    checkLoading();

    if (scene === "menu") menuScene();
    if (scene === "game") gameScene();
    if (scene === "gameover") gameOverScene();
    if (scene === "leaderboard") leaderboardScene();

    drawSprites();

    if (scene === "game") showScore();
}

/* ---------------- SCENES ---------------- */

function loadingScene() {
    image(loadingVideo, 0, 0, width, height);
}

function checkLoading() {
    if (millis() > 5000 && scene === "loading") {
        loadingVideo.stop();
        scene = "menu";
    }
}

function menuScene() {
    textSize(40);
    fill(255);
    textAlign(CENTER);
    text("SPACE SHOOTER", width / 2, height / 2);

    textSize(20);
    text("Press ENTER to start", width / 2, height / 2 + 50);
    text("Press L for leaderboard", width / 2, height / 2 + 100);
}

function gameScene() {
    playerMovement();
    createEnemy();
    enemyMovement();
    enemyShooting();
    playerCollision();
    bulletCollision();
    powerupsActive();
}

function gameOverScene() {

    if (!scoreSaved) {
        saveScore();
        scoreSaved = true;
    }

    bullets.removeSprites();
    enemyBullets.removeSprites();
    enemies.removeSprites();

    textSize(40);
    fill(255, 0, 0);
    textAlign(CENTER);
    text("GAME OVER", width / 2, height / 2);

    textSize(20);
    fill(255);
    text("Press R to restart", width / 2, height / 2 + 50);
    text("Press M to menu", width / 2, height / 2 + 100);
}

function leaderboardScene() {
    background(0);

    fill(255);
    textAlign(CENTER);

    textSize(40);
    text("LEADERBOARD", width / 2, 100);

    textSize(24);

    for (let i = 0; i < leaderboard.length; i++) {
        let entry = leaderboard[i];
        text((i + 1) + ". " + entry.name + " - " + entry.score, width / 2, 180 + i * 40);
    }

    textSize(20);
    text("Press M for Menu", width / 2, height - 80);
}

/* ---------------- GAMEPLAY ---------------- */

function startGame() {
    scene = "game";
    scoreSaved = false;

    gameVideo.loop();
    gameVideo.play();

    shieldActive = false;
    shieldHits = 0;
    tripleShotActive = false;

    bullets = new Group();
    enemyBullets = new Group();
    enemies = new Group();

    player = createSprite(width / 2, height - 100, 50, 50);
    player.addImage(playerImage);
    player.scale = 0.05;

    score = 0;
}

function playerMovement() {
    let speed = 4;

    player.setVelocity(0, 0);

    if (keyDown('w')) player.velocity.y = -speed;
    if (keyDown('s')) player.velocity.y = speed;
    if (keyDown('a')) player.velocity.x = -speed;
    if (keyDown('d')) player.velocity.x = speed;

    player.position.x = constrain(player.position.x, 0, width);
    player.position.y = constrain(player.position.y, 0, height);
}

function playerShooting() {

    if (!tripleShotActive) {
        let bullet = createSprite(player.position.x, player.position.y - 15);
        bullet.addImage(playerProjectileImage);
        bullet.scale = 0.05;
        bullet.setVelocity(0, -10);
        bullets.add(bullet);
    } else {
        let angles = [-0.2, 0, 0.2];

        for (let a of angles) {
            let bullet = createSprite(player.position.x, player.position.y - 15);
            bullet.addImage(playerProjectileImage);
            bullet.scale = 0.05;
            bullet.setVelocity(Math.sin(a) * 10, -10);
            bullets.add(bullet);
        }
    }

    bulletSound.play();
}

function enemyMovement() {
    for (let enemy of enemies) {
        enemy.position.y += enemy.speed;
    }
}

function enemyShooting() {
    for (let enemy of enemies) {

        if (enemy.type !== "shooter") continue;

        if (frameCount % 90 === 0) {

            let bullet = createSprite(enemy.position.x, enemy.position.y);
            bullet.addImage(enemyProjectileImage);
            bullet.scale = 1;

            let angle = atan2(
                player.position.y - enemy.position.y,
                player.position.x - enemy.position.x
            );

            let speed = 5 + getDifficulty() * 1.5;

            bullet.velocity.x = cos(angle) * speed;
            bullet.velocity.y = sin(angle) * speed;

            enemyBullets.add(bullet);
        }
    }
}

function createEnemy() {
    let difficulty = getDifficulty();
    let spawnRate = Math.floor(120 / difficulty);

    if (frameCount % spawnRate !== 0) return;

    let data = random(Object.values(enemyData));

    let enemy = createSprite(random(50, width - 50), 0);
    enemy.type = data.type;
    enemy.speed = data.speed + difficulty * 0.5;
    enemy.health = data.health + difficulty - 1;

    if (data.image === "enemy1") enemy.addImage(enemy1Image);
    if (data.image === "enemy2") enemy.addImage(enemy2Image);
    if (data.image === "enemy3") enemy.addImage(enemy3Image);

    enemy.scale = data.scale;

    enemies.add(enemy);
}

function bulletCollision() {
    for (let bullet of bullets) {
        for (let enemy of enemies) {

            if (bullet.collide(enemy)) {

                bullet.remove();
                enemy.health--;

                if (enemy.health <= 0) {
                    enemy.remove();
                    score++;

                    if (random() < 0.05) {
                        let powerup = createSprite(enemy.position.x, enemy.position.y);
                        powerup.setVelocity(0, 2);
                        powerup.life = 300;

                        if (random() < 0.5) {
                            powerup.type = "shield";
                            powerup.addImage(shieldImage);
                        } else {
                            powerup.type = "tripleShot";
                            powerup.addImage(tripleShotImage);
                        }

                        powerups.add(powerup);
                    }
                }

                break;
            }
        }
    }
}

function playerCollision() {
    for (let enemy of enemies) {

        if (enemy.collide(player)) {
            scene = "gameover";
            player.remove();
            deathSound.play();
        }
    }

    for (let bullet of enemyBullets) {

        if (bullet.collide(player)) {
            scene = "gameover";
            player.remove();
            bullet.remove();
            deathSound.play();
        }
    }

    for (let powerup of powerups) {

        if (powerup.collide(player)) {

            if (powerup.type === "tripleShot") {
                tripleShotActive = true;
                tripleShotTimer = 600;
            }

            if (powerup.type === "shield") {
                shieldActive = true;
                shieldHits = 1;
            }

            powerup.remove();
        }
    }
}

function powerupsActive() {

    if (tripleShotActive) {
        tripleShotTimer--;
        if (tripleShotTimer <= 0) tripleShotActive = false;
    }

    if (shieldActive) {
        noFill();
        stroke(0, 150, 255);
        circle(player.position.x, player.position.y, 60);
    }
}

function showScore() {
    fill(255);
    textSize(20);
    text("Score: " + score, 20, 30);
}

function getDifficulty() {
    if (score < 10) return 1;
    if (score < 25) return 2;
    if (score < 50) return 3;
    return 4;
}

function saveScore() {

    let name = prompt("Enter your name:");
    if (!name) name = "Player";

    leaderboard.push({ name, score });
    leaderboard.sort((a, b) => b.score - a.score);
    leaderboard = leaderboard.slice(0, 10);

    localStorage.setItem("spaceShooterLeaderboard", JSON.stringify(leaderboard));
}

/* ---------------- INPUT ---------------- */

function keyPressed() {

    if (scene === "menu" && keyCode === ENTER) startGame();

    if (scene === "game" && key === ' ') playerShooting();

    if (scene === "gameover" && key === 'r') startGame();

    if (scene === "gameover" && key === 'm') scene = "menu";

    if (scene === "menu" && key === 'l') scene = "leaderboard";

    if (scene === "leaderboard" && key === 'm') scene = "menu";
}