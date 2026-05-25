"use strict";

let height = 900;
let width = height / 2;

let playerImage;
let playerProjectileImage;
let enemy1Image;
let enemy2Image;
let enemyProjectileImage;
let tripleShotImage;
let shieldImage;

let player;
let playerProjectile;
let enemy1;

let bullets;
let enemyBullets;
let enemies;
let enemyData;

let powerups;
let tripleShotActive = false;
let tripleShotTimer = 0;
let shieldActive = false;
let shieldHits = 0;

let bulletSound;
let deathSound;

let loadingVideo;

let scene = "loading";

let score = 0;

function preload() {
    playerImage = loadImage("images/playerShip.png")
    playerProjectileImage = loadImage("images/shipProjectile.png")
    enemy1Image = loadImage("images/enemy1.png")
    enemy2Image = loadImage("images/enemy-2.png")
    enemyProjectileImage = loadImage("images/missile2.png")
    tripleShotImage = loadImage("images/tripleshot.png")
    shieldImage = loadImage("images/shield.png");


    bulletSound = loadSound("sounds/laser.mp3")
    deathSound = loadSound("sounds/death.mp3")

    enemyData = loadJSON("data/enemies.json",);


}

function setup() {
    createCanvas(width, height);

    loadingVideo = createVideo("videos/loading.mp4")
    loadingVideo.hide();
    loadingVideo.volume(0);
    loadingVideo.play()

    bulletSound.setVolume(0.1);

    bullets = new Group();
    enemyBullets = new Group();
    enemies = new Group();
    powerups = new Group();
}

function draw() {
    background(0);

    if (scene === "loading") {
        loadingScene();
    }

    checkLoading();

    if (scene === "menu") {
        menuScene();
    }

    if (scene === "game") {
        gameScene();
    }

    if (scene === "gameover") {
        gameOverScene();
    }

    drawSprites();
}

function menuScene() {
    textSize(40);
    fill(255);
    textAlign(CENTER);
    text("SPACE SHOOTER", width / 2, height / 2);

    textSize(20);
    text("Press ENTER to start", width / 2, height / 2 + 50);
}

function gameScene() {
    playerMovement();
    createEnemy();
    enemyMovement()
    enemyShooting();
    playerCollision();
    bulletCollision();
    powerupsActive();

    showScore();


}

function gameOverScene() {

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
    text("Press M to menu", width / 2, height / 2 + 100)
}

function startGame() {
    scene = "game";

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

function loadingScene() {
    image(loadingVideo, 0, 0, width, height);
}

function checkLoading() {
    if (millis() > 5000 && scene === "loading") {
        loadingVideo.stop();
        scene = "menu";
    }
}

function keyPressed() {
    if (scene === "menu" && keyCode === ENTER) {
        startGame();
    }

    if (scene === "game") {
        if (key === ' ') {
            playerShooting()
        }
    }

    if (scene === "gameover" && key === 'r') {
        startGame();
    }

    if (scene === "gameover" && key === 'm') {
        scene = "menu";
    }
}

function playerMovement() {
    let speed = 4;

    // reset movement each frame
    player.setVelocity(0, 0);

    // vertical movement
    if (keyDown('w')) {
        player.velocity.y = -speed;
    }

    if (keyDown('s')) {
        player.velocity.y = speed;
    }

    // horizontal movement
    if (keyDown('a')) {
        player.velocity.x = -speed;
    }

    if (keyDown('d')) {
        player.velocity.x = speed;
    }

    if (player.position.x < 0) player.position.x = 0;
    if (player.position.x > width) player.position.x = width;

    if (player.position.y < 0) player.position.y = 0;
    if (player.position.y > height) player.position.y = height;
}

function playerShooting() {

    if (!tripleShotActive) {
        let bullet = createSprite(player.position.x, player.position.y - 15, 5, 5);
        bullet.addImage(playerProjectileImage);
        bullet.scale = 0.05;
        bullet.setVelocity(0, -10);

        bullets.add(bullet);
    }
    else {
        let angles = [-0.2, 0, 0.2];

        for (let a of angles) {
            let bullet = createSprite(player.position.x, player.position.y - 15, 5, 5);
            bullet.addImage(playerProjectileImage);
            bullet.scale = 0.05;

            bullet.setVelocity(Math.sin(a) * 10, -10);

            bullets.add(bullet);
        }
    }

    bulletSound.play();
}

function playerCollision() {
    for (let i = 0; i < enemies.length; i++) {
        let enemy = enemies[i];

        if (enemy.collide(player)) {

            if (shieldActive) {
                shieldHits--;

                if (shieldHits <= 0) {
                    shieldActive = false;
                }

                enemy.remove();
                break;
            }

            scene = "gameover";
            player.remove();
            deathSound.play();
        }
    }

    for (let i = 0; i < enemyBullets.length; i++) {

        let bullet = enemyBullets[i];

        if (bullet.collide(player)) {

            if (shieldActive) {
                shieldHits--;

                if (shieldHits <= 0) {
                    shieldActive = false;
                }

                bullet.remove();
                break;
            }

            scene = "gameover";
            player.remove();
            bullet.remove();
            deathSound.play();
        }
    }

    for (let i = 0; i < powerups.length; i++) {

        let powerup = powerups[i];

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

function bulletCollision() {
    for (let i = 0; i < bullets.length; i++) {

        let bullet = bullets[i];

        for (let j = 0; j < enemies.length; j++) {

            let enemy = enemies[j];

            if (bullet.collide(enemy)) {
                bullet.remove();
                enemy.remove();

                score += 1;

                if (random() < 0.05) {
                    let powerup = createSprite(enemy.position.x, enemy.position.y);

                    powerup.setVelocity(0, 2);
                    powerup.life = 300;

                    // 50/50 shield or triple shot (or you can adjust later)
                    if (random() < 0.5) {
                        powerup.type = "shield";
                        powerup.addImage(shieldImage);
                        powerup.scale = 0.1;
                    } else {
                        powerup.type = "tripleShot";
                        powerup.addImage(tripleShotImage);
                        powerup.scale = 0.1;
                    }

                    powerups.add(powerup);
                }

                break;
            }
        }
    }
}

function createEnemy() {

    if (frameCount % 60 !== 0) return;

    let data = random(Object.values(enemyData));

    let enemy = createSprite(random(50, width - 50), 0, 50, 50);

    enemy.type = data.type;
    enemy.speed = data.speed;

    if (data.image === "enemy1") {
        enemy.addImage(enemy1Image);
    }

    if (data.image === "enemy2") {
        enemy.addImage(enemy2Image);
    }

    enemy.scale = data.scale;

    enemies.add(enemy);
}

function enemyMovement() {

    for (let i = 0; i < enemies.length; i++) {

        let enemy = enemies[i];

        enemy.position.y += enemy.speed;
    }
}

function enemyShooting() {
    for (let i = 0; i < enemies.length; i++) {

        let enemy = enemies[i];

        if (enemy.type !== "shooter") continue;

        // shoot every ~1.5 seconds per enemy
        if (frameCount % 90 === 0) {

            let bullet = createSprite(enemy.position.x, enemy.position.y, 5, 5);
            bullet.addImage(enemyProjectileImage);
            bullet.scale = 1;

            // aim toward player
            let angle = atan2(player.position.y - enemy.position.y, player.position.x - enemy.position.x);

            let speed = 5;

            bullet.velocity.x = cos(angle) * speed;
            bullet.velocity.y = sin(angle) * speed;

            enemyBullets.add(bullet);
        }
    }
}

function showScore() {
    fill(255);
    textSize(20);
    textAlign(LEFT);
    text("Score: " + score, 20, 30);
}

function powerupsActive() {
    if (tripleShotActive) {
        tripleShotTimer--;

        if (tripleShotTimer <= 0) {
            tripleShotActive = false;
        }
    }

    if (shieldActive) {
        noFill();
        stroke(0, 150, 255);
        strokeWeight(3);
        circle(player.position.x, player.position.y, 60);
    }
}