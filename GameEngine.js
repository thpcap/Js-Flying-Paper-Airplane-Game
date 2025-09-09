var debug = false;
$("#GameScreen").ready(function() {
    GameEngine.init();
});

var keysDown = {};

$(document).on("keydown", function(e) {
    if (GameEngine.gameRunning) {
        keysDown[e.key] = true;
        if (debug) { console.log("Key down: " + e.key); }
    }
});

$(document).on("keyup", function(e) {
    if (GameEngine.gameRunning) {
        keysDown[e.key] = false;
        if (debug) { console.log("Key up: " + e.key); }
    }
});

var GameEngine = {
    gameRunning: false,
    screen: null,
    lastKey: null,
    player: null,
    pipes: [],
    playerYSpeed: 0.5,
    score: 0,
    updateInterval: null, // Add this line

    init: function(){
        this.screen = $("#GameScreen");
        this.drawMenu();
    },

    drawMenu: function(){
        this.gameRunning = false;
        this.screen.html(`
            <div id="mainMenu">
                <h1>✈️ Flying Paper Airplane</h1>
                <button id='startButton'>Start Game</button>
                <p class="menu-desc">Guide your paper airplane through the pipes!<br>Press <b>Space</b> or <b>Up Arrow</b> to fly.</p>
                <p class="menu-desc">Press <b>Escape</b> to pause the game.</p>
                <dev class="credits">Created by Thpcap, inspired by Flappy Bird</div>
            </div>
        `);
        $("#startButton").on("click", function(){
            GameEngine.startGame();
        });
    },

    startGame: function(){
        // Clear any previous interval
        if (this.updateInterval) {
            clearInterval(this.updateInterval);
            this.updateInterval = null;
        }

        this.screen.html("");
        this.screen.append('<div id="player"><div id="hitbox"></div></div>')
        this.screen.append("<div id='score'>Score: 0</div>");
        this.player = $("#player");
        this.gameRunning = true;
        this.score = 0;
        this.playerYSpeed = 0.5;
        this.pipes = [];

        // Store the interval ID
        this.updateInterval = setInterval(function(){
            GameEngine.update();
        }, 1000 / 144); // 144 FPS
        
    },

    drawPauseMenu: function(){
        this.screen.append("<div id='pauseMenu'><h2>Game Paused</h2><button id='resumeButton'>Resume</button><button id='QuitButton'>QuitGame</button></div>");
        $("#resumeButton").on("click", function(){
            GameEngine.gameRunning = true;
            $("#pauseMenu").remove();
            this.gameRunning = true;
        });
        $("#QuitButton").on("click", function(){

            GameEngine.drawMenu();
        });
    },

    getKey: function() {
        var key = this.lastKey;
        this.lastKey = null; // key reset after reading
        return key;
    },

    summonPipes: function(){
        const minDistance = 200; // Minimum distance in pixels between pipes
        const pipeWidth = 60; // Width of each pipe
        if(this.pipes.length > 5) return; // Limit number of pipes on screen
        if(40-this.score<0){
            var Distance= minDistance + (Math.random()-0,5) * 400*this.score; // Randomize distance a bit
        }else{
            var Distance= minDistance + Math.random() * 400*this.score+(40-this.score); // Randomize distance a bit
        }

        // Check if we need to spawn a new pipe
        if (
            this.pipes.length === 0 ||
            parseInt(this.pipes[this.pipes.length - 1].css("right")) > (pipeWidth + Distance)
        ) {
            // Create a container for the pipe pair
            gapHeight = 200 - this.score*4; // Gap height decreases as score increases
            if(gapHeight<60) gapHeight=60; // Minimum gap height
            const pipeHeight = this.screen.height();
            const pipeTopHeight = Math.floor(Math.random() * (pipeHeight - gapHeight - 100)) + 50; // Random top pipe height
            const pipeBottomHeight = pipeHeight - pipeTopHeight - gapHeight;

            const pipeContainer = $("<div class='pipe-container'></div>").css({
                position: "absolute",
                right: this.pipes.length === 0 ? -200 : 0, // First pipe starts 200px off-screen
                top: 0,
                width: pipeWidth + "px",
                height: pipeHeight + "px"
            });

            // Top pipe
            const pipeTop = $("<div class='pipe pipe-top'></div>").css({
                position: "absolute",
                left: 0,
                top: 0,
                width: pipeWidth + "px",
                height: pipeTopHeight + "px",
                background: "green"
            });

            // Bottom pipe
            const pipeBottom = $("<div class='pipe pipe-bottom'></div>").css({
                position: "absolute",
                left: 0,
                top: (pipeTopHeight + gapHeight) + "px",
                width: pipeWidth + "px",
                height: pipeBottomHeight + "px",
                background: "green"
            });

            pipeContainer.append(pipeTop, pipeBottom);
            this.screen.append(pipeContainer);
            this.pipes.push(pipeContainer);
        }
    },

    drawOver: function(){
        this.gameRunning = false;
        this.screen.append(`
            <div id="gameOverMenu">
                <h2>Game Over</h2>
                <div class="final-score">Your Score: ${this.score}</div>
                <button id="restartButton">Restart</button>
                <button id="menuButton">Main Menu</button>
            </div>
        `);
        $("#restartButton").on("click", () => this.startGame());
        $("#menuButton").on("click", () => this.drawMenu());
    },

    updateScore: function(){
        $("#score").text("Score: " + this.score);
    },

    update: function(){
        if(this.gameRunning){
            // Use keysDown for continuous input
            if(keysDown["ArrowUp"]||keysDown[" "]){ // Up arrow or spacebar
                this.playerYSpeed = -2.5; // Move up
            }
            if(keysDown["Escape"]){
                this.gameRunning = false;
                this.drawPauseMenu();
                keysDown["Escape"] = false; // Prevent repeated pause
            }

            this.updateScore();
            
            // Move player
            if(this.playerYSpeed > 10) {
                this.playerYSpeed = 10; // Terminal velocity
            }
            this.player.css("top", "+=" + this.playerYSpeed + "px");
            //Rotate player based on speed
            var rotation = Math.min(Math.max(this.playerYSpeed * 4, -45), 90);
            this.player.css("transform", "rotate(" + rotation + "deg)");
            $("#hitbox").css("transform", "rotate(" + (-rotation) + "deg)");

            // Apply gravity
            this.playerYSpeed += 0.1;

            this.summonPipes();

            this.pipes.forEach(function(pipe) {
                // Move pipe right
                pipe.css("right", "+=1px");
                // Remove pipe that have moved off screen
                if (parseInt(pipe.css("left")) + pipe.width() < 0) {
                    pipe.remove();
                    GameEngine.pipes.shift();
                }
            });

            // Simple collision detection
            var playerRect = $("#hitbox")[0].getBoundingClientRect();
            for (var i = 0; i < this.pipes.length; i++) {
                var pipe = this.pipes[i];
                var pipeTop = pipe.find(".pipe-top")[0].getBoundingClientRect();
                var pipeBottom = pipe.find(".pipe-bottom")[0].getBoundingClientRect();
                if (
                    playerRect.right > pipeTop.left &&
                    playerRect.left < pipeTop.right &&
                    (playerRect.top < pipeTop.bottom || playerRect.bottom > pipeBottom.top)
                ) {
                    // Collision detected
                    this.gameRunning = false;
                    this.drawOver();
                    break;
                }
            }

            this.pipes.forEach(function(pipe) {
                var pipeRect = pipe[0].getBoundingClientRect();

                // Only score if the player has fully passed the pipe and hasn't scored for this pipe yet
                if (!pipe.data("scored") && playerRect.left > pipeRect.right) {
                    GameEngine.score += 1;
                    GameEngine.updateScore();
                    pipe.data("scored", true); // Mark this pipe as scored
                }
            });

            // Prevent player from going out of bounds
            if (parseInt(this.player.css("top")) < 0) {
                this.player.css("top", "0px");
                this.playerYSpeed = 0;
            }
            if (parseInt(this.player.css("top")) + this.player.height() > this.screen.height()) {
                this.player.css("top", (this.screen.height() - this.player.height()) + "px");
                this.playerYSpeed = 0;
            }
        }
    },
    
    
}