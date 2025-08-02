const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = socketIo(server);

const PORT = process.env.PORT || 3000;

// Serve static files
app.use(express.static(path.join(__dirname)));

// Game state
const gameState = {
    players: {},
    bullets: [],
    gameStarted: false
};

// Socket.IO connection handling
io.on('connection', (socket) => {
    console.log('Player connected:', socket.id);

    // Player joins game
    socket.on('joinGame', (playerData) => {
        gameState.players[socket.id] = {
            id: socket.id,
            name: playerData.name,
            x: Math.random() * 760 + 20, // Random spawn position
            y: Math.random() * 560 + 20,
            width: 20,
            height: 20,
            health: 100,
            maxHealth: 100,
            score: 0,
            kills: 0,
            deaths: 0,
            angle: 0,
            color: playerData.color || '#4ecdc4'
        };

        // Send current game state to new player
        socket.emit('gameState', gameState);
        
        // Notify all players of new player
        socket.broadcast.emit('playerJoined', gameState.players[socket.id]);
        
        // Send player count update
        io.emit('playerCount', Object.keys(gameState.players).length);
        
        console.log(`Player ${playerData.name} joined the game`);
    });

    // Player movement
    socket.on('playerMove', (moveData) => {
        if (gameState.players[socket.id]) {
            gameState.players[socket.id].x = moveData.x;
            gameState.players[socket.id].y = moveData.y;
            gameState.players[socket.id].angle = moveData.angle;
            
            // Broadcast movement to other players
            socket.broadcast.emit('playerMoved', {
                id: socket.id,
                x: moveData.x,
                y: moveData.y,
                angle: moveData.angle
            });
        }
    });

    // Player shoots
    socket.on('playerShoot', (bulletData) => {
        if (gameState.players[socket.id]) {
            const bullet = {
                id: Date.now() + Math.random(),
                x: bulletData.x,
                y: bulletData.y,
                vx: bulletData.vx,
                vy: bulletData.vy,
                owner: socket.id,
                color: gameState.players[socket.id].color
            };
            
            gameState.bullets.push(bullet);
            
            // Broadcast bullet to all players
            io.emit('bulletFired', bullet);
        }
    });

    // Bullet hit player
    socket.on('bulletHit', (hitData) => {
        const targetPlayer = gameState.players[hitData.targetId];
        const shooterPlayer = gameState.players[hitData.shooterId];
        
        if (targetPlayer && shooterPlayer) {
            targetPlayer.health -= hitData.damage;
            
            if (targetPlayer.health <= 0) {
                // Player died
                targetPlayer.deaths++;
                targetPlayer.health = targetPlayer.maxHealth;
                
                // Respawn at random location
                targetPlayer.x = Math.random() * 760 + 20;
                targetPlayer.y = Math.random() * 560 + 20;
                
                // Shooter gets points
                shooterPlayer.kills++;
                shooterPlayer.score += 50;
                
                // Notify all players
                io.emit('playerDied', {
                    playerId: hitData.targetId,
                    killerId: hitData.shooterId,
                    newPosition: { x: targetPlayer.x, y: targetPlayer.y }
                });
            } else {
                // Player took damage but didn't die
                shooterPlayer.score += 10;
                
                io.emit('playerHit', {
                    playerId: hitData.targetId,
                    health: targetPlayer.health,
                    shooterId: hitData.shooterId
                });
            }
            
            // Update scores
            io.emit('scoreUpdate', {
                playerId: hitData.shooterId,
                score: shooterPlayer.score,
                kills: shooterPlayer.kills
            });
        }
        
        // Remove bullet
        gameState.bullets = gameState.bullets.filter(b => b.id !== hitData.bulletId);
        io.emit('bulletRemoved', hitData.bulletId);
    });

    // Player disconnection
    socket.on('disconnect', () => {
        if (gameState.players[socket.id]) {
            console.log(`Player ${gameState.players[socket.id].name} disconnected`);
            delete gameState.players[socket.id];
            
            // Notify remaining players
            socket.broadcast.emit('playerLeft', socket.id);
            io.emit('playerCount', Object.keys(gameState.players).length);
        }
    });

    // Chat message
    socket.on('chatMessage', (message) => {
        if (gameState.players[socket.id]) {
            io.emit('chatMessage', {
                playerName: gameState.players[socket.id].name,
                message: message,
                timestamp: Date.now()
            });
        }
    });
});

// Game loop for server-side updates
setInterval(() => {
    // Update bullets
    gameState.bullets = gameState.bullets.filter(bullet => {
        bullet.x += bullet.vx;
        bullet.y += bullet.vy;
        
        // Remove bullets that are off-screen
        if (bullet.x < 0 || bullet.x > 800 || bullet.y < 0 || bullet.y > 600) {
            io.emit('bulletRemoved', bullet.id);
            return false;
        }
        
        return true;
    });
}, 16); // ~60 FPS

// Start server
server.listen(PORT, () => {
    console.log(`🎮 Multiplayer Shooting Game Server running on port ${PORT}`);
    console.log(`🌐 Open http://localhost:${PORT} in your browser to play!`);
});
