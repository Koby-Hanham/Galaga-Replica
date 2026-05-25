"use strict";

//SCREEN SIZE
let height = 900;
let width = height / 2;

//IMAGES
let playerImage;
let playerProjectileImage;
let enemy1Image;
let enemy2Image;
let enemy3Image;
let enemyProjectileImage;
let tripleShotImage;
let shieldImage;

//PLAYER
let player;
let playerProjectile;
let enemy1;

//PROJECTILES
let bullets;
let enemyBullets;
let enemies;
let enemyData;

//POWERUPS
let powerups;
let tripleShotActive = false;
let tripleShotTimer = 0;
let shieldActive = false;
let shieldHits = 0;

//SOUNDS
let bulletSound;
let deathSound;

//VIDEOS
let loadingVideo;
let scene = "loading";

//LEADERBOARD
let leaderboard = [];
let score = 0;
let scoreSaved = false;

//BACKGROUND
let stars = [];

function preload() {

    //Load Images
    playerImage = loadImage("images/playerShip.png")
    playerProjectileImage = loadImage("images/shipProjectile.png")
    enemy1Image = loadImage("images/enemy1.png")
    enemy2Image = loadImage("images/enemy-2.png")
    enemy3Image = loadImage("images/enemyBig-removebg-preview.png")
    enemyProjectileImage = loadImage("images/missile2.png")
    tripleShotImage = loadImage("images/tripleshot.png")
    shieldImage = loadImage("images/shield.png");

    //Load Sounds
    bulletSound = loadSound("sounds/laser.mp3")
    deathSound = loadSound("sounds/death.mp3")

    //Load Enemy JSON
    enemyData = loadJSON("data/enemies.json",);
}

function setup() {
    createCanvas(width, height);

    //Make 100 Stars for Background
    for (let i = 0; i < 100; i++) {
        stars.push({
            x: random(width),
            y: random(height),
            size: random(1, 3),
            speed: random(1, 4)
        });
    }

    //Create Loading Video
    loadingVideo = createVideo("videos/loading.mp4")
    loadingVideo.hide();
    loadingVideo.volume(0);
    loadingVideo.play()

    //Lower Sound Volume
    bulletSound.setVolume(0.1);
    deathSound.setVolume(0.1);

    //Create Groups
    bullets = new Group();
    enemyBullets = new Group();
    enemies = new Group();
    powerups = new Group();

    //Load Leaderboard
    let saved = localStorage.getItem("spaceShooterLeaderboard");

    if (saved) {
        leaderboard = JSON.parse(saved);
    }
}

function draw() {
    background(0);
    updateStars();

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

    if (scene === "leaderboard") {
        leaderboardScene();
    }

    drawSprites();

    if (scene === "game") {
        showScore();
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

    //Call All Game Functions
    playerMovement();
    createEnemy();
    enemyMovement()
    enemyShooting();
    playerCollision();
    bulletCollision();
    powerupsActive();
    getDifficulty()
}

function gameOverScene() {

    //Save Score Once
    if (!scoreSaved) {
    saveScore();
    scoreSaved = true;
}

    //Clear Screen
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
    scoreSaved = false;

    //Declare Powerup Effects
    shieldActive = false;
    shieldHits = 0;
    tripleShotActive = false;

    bullets = new Group();
    enemyBullets = new Group();
    enemies = new Group();

    //Spawn Player
    player = createSprite(width / 2, height - 100, 50, 50);
    player.addImage(playerImage);
    player.scale = 0.05;

    score = 0;
}

function loadingScene() {
    image(loadingVideo, 0, 0, width, height);
}

function checkLoading() {

    //Play Video for 5 seconds
    if (millis() > 5000 && scene === "loading") {
        loadingVideo.stop();
        scene = "menu";
    }
}

function keyPressed() {
    if (scene === "menu" && keyCode === ENTER) {
        startGame();
    }

    //Player Shoot Command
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

    if (scene === "menu" && key === 'l') {
        scene = "leaderboard";
    }

    if (scene === "leaderboard" && key === 'm') {
        scene = "menu";
    }
}

function playerMovement() {
    let speed = 4;

    player.setVelocity(0, 0);

    // Player Movement
    if (keyDown('w')) {
        player.velocity.y = -speed;
    }

    if (keyDown('s')) {
        player.velocity.y = speed;
    }

    if (keyDown('a')) {
        player.velocity.x = -speed;
    }

    if (keyDown('d')) {
        player.velocity.x = speed;
    }

    //Keep Player on Screen
    if (player.position.x < 0) player.position.x = 0;
    if (player.position.x > width) player.position.x = width;

    if (player.position.y < 0) player.position.y = 0;
    if (player.position.y > height) player.position.y = height;
}

function playerShooting() {

    //Normal Bullet
    if (!tripleShotActive) {
        let bullet = createSprite(player.position.x, player.position.y - 15, 5, 5);
        bullet.addImage(playerProjectileImage);
        bullet.scale = 0.05;
        bullet.setVelocity(0, -10);

        bullets.add(bullet);
    }

    //If TripleShot
    else {
        let angles = [-0.2, 0, 0.2];

        //Shoot 3 Bullets
        for (let a of angles) {
            let bullet = createSprite(player.position.x, player.position.y - 15, 5, 5);
            bullet.addImage(playerProjectileImage);
            bullet.scale = 0.05;

            //Shoot at Angle
            bullet.setVelocity(Math.sin(a) * 10, -10);

            bullets.add(bullet);
        }
    }

    bulletSound.play();
}

function playerCollision() {

    //Check if Enemy touches Player
    for (let i = 0; i < enemies.length; i++) {
        let enemy = enemies[i];

        if (enemy.collide(player)) {

            //Check for Shield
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

    //Check if Enemy Bullet touches Player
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

    //Check if Powerup touches Player
    for (let i = 0; i < powerups.length; i++) {

        let powerup = powerups[i];

        if (powerup.collide(player)) {

            //Activate Powerup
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

    //Check if Plyer Bullet touches Enemy
    for (let i = 0; i < bullets.length; i++) {

        let bullet = bullets[i];

        for (let j = 0; j < enemies.length; j++) {

            let enemy = enemies[j];

            if (bullet.collide(enemy)) {

                //Lower Enemy Health
                bullet.remove();
                enemy.health -= 1;

                if (enemy.health <= 0) {

                    enemy.remove();
                    score += 1;

                    //Powerup Spawn Chance When Enemy Dies
                    if (random() < 0.05) {
                        let powerup = createSprite(enemy.position.x, enemy.position.y);

                        powerup.setVelocity(0, 2);
                        powerup.life = 300;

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
                }

                break;
            }
        }
    }
}

function createEnemy() {

    //Adjust Spawnrate Based On Difficulty
    let difficulty = getDifficulty();
    let spawnRate = Math.floor(120 / difficulty);

    if (frameCount % spawnRate !== 0) return;

    //Get Enemy Data
    let data = random(Object.values(enemyData));
    let enemy = createSprite(random(50, width - 50), 0, 50, 50);

    //Enemy Stats
    enemy.type = data.type;
    enemy.speed = data.speed + (difficulty * 0.5);
    enemy.health = data.health + (difficulty - 1);

    //Draw Enemy
    if (data.image === "enemy1") {
        enemy.addImage(enemy1Image);
    }

    if (data.image === "enemy2") {
        enemy.addImage(enemy2Image);
    }

    if (data.image === "enemy3") {
        enemy.addImage(enemy3Image);
    }

    enemy.scale = data.scale;

    enemies.add(enemy);
}

function enemyMovement() {

    //Enemy Moves Down Screen Based On Speed
    for (let i = 0; i < enemies.length; i++) {

        let enemy = enemies[i];

        enemy.position.y += enemy.speed;
    }
}

function enemyShooting() {

    for (let i = 0; i < enemies.length; i++) {

        let enemy = enemies[i];

        //If Shooting Enemy
        if (enemy.type !== "shooter") continue;

        //Shoot Every 1.5 Seconds
        if (frameCount % 90 === 0) {

            let bullet = createSprite(enemy.position.x, enemy.position.y, 5, 5);
            bullet.addImage(enemyProjectileImage);
            bullet.scale = 1;

            //Aim Directly At Player
            let angle = atan2(player.position.y - enemy.position.y, player.position.x - enemy.position.x);

            let difficulty = getDifficulty();
            let speed = 5 + (difficulty * 1.5);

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

    //TripleShot Length
    if (tripleShotActive) {
        tripleShotTimer--;

        if (tripleShotTimer <= 0) {
            tripleShotActive = false;
        }
    }

    //Display Shield
    if (shieldActive) {
        noFill();
        stroke(0, 150, 255);
        strokeWeight(3);
        circle(player.position.x, player.position.y, 60);
    }
}

function getDifficulty() {

    //Change Difficulty Based on Score
    if (score < 10) return 1;
    if (score < 25) return 2;
    if (score < 50) return 3;
    return 4;
}

function saveScore() {

    //Get Player Name
    let playerName = prompt("Enter your name:");
    if (!playerName || playerName.trim() === "") {
        playerName = "Player";
    }

    //Add to Leaderboard
    leaderboard.push({
        name: playerName,
        score: score
    });

    leaderboard.sort((a, b) => b.score - a.score);
    leaderboard = leaderboard.slice(0, 10);

    //Store in LocalStorage
    localStorage.setItem(
        "spaceShooterLeaderboard",
        JSON.stringify(leaderboard)
    );
}

function leaderboardScene() {

    background(0);

    fill(255);
    textAlign(CENTER);

    textSize(40);
    text("LEADERBOARD", width / 2, 100);

    textSize(24);

    //Show Leaderboard Entries
    for (let i = 0; i < leaderboard.length; i++) {
        let entry = leaderboard[i];

        text((i + 1) + ". " + entry.name + " - " + entry.score, width / 2, 180 + i * 40);
    }

    textSize(20);
    text("Press M for Menu", width / 2, height - 80);
}

function updateStars() {
    fill(191, 64, 191);
    noStroke();

    //Draw Each Star
    for (let star of stars) {
        circle(star.x, star.y, star.size);

        star.y += star.speed;

        //If Off Screen, Place Back At Top
        if (star.y > height) {
            star.y = 0;
            star.x = random(width);
        }
    }
}