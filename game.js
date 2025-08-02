class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.socket = null;
        this.playerId = null;
        this.players = {};
        this.bullets = [];
        this.gameState = 'menu'; // menu, playing, gameOver
        
        // Player properties
        this.player = {
            x: 400,
            y: 300,
            width: 60,
            height: 80,
            health: 100,
            maxHealth: 100,
            score: 0,
            kills: 0,
            deaths: 0,
            angle: 0,
            speed: 4,
            color: '#4ecdc4',
            gunLength: 45,
            gunWidth: 4
        };
        
        // Muzzle flash effects
        this.muzzleFlashes = [];
        this.explosions = [];
        
        // Input handling
        this.keys = {};
        this.mouse = { x: 0, y: 0, clicked: false };
        
        // Game settings
        this.bulletSpeed = 8;
        this.bulletDamage = 25;
        this.reloadTime = 1000;
        this.lastShot = 0;
        
        this.initializeEventListeners();
        this.connectToServer();
    }
    
    initializeEventListeners() {
        // Menu events
        document.getElementById('joinGameBtn').addEventListener('click', () => {
            const playerName = document.getElementById('playerName').value.trim();
            if (playerName) {
                this.joinGame(playerName);
            }
        });
        
        document.getElementById('playAgainBtn').addEventListener('click', () => {
            this.resetGame();
        });
        
        // Keyboard events
        document.addEventListener('keydown', (e) => {
            this.keys[e.key.toLowerCase()] = true;
            
            // Reload on R key
            if (e.key.toLowerCase() === 'r') {
                this.reload();
            }
        });
        
        document.addEventListener('keyup', (e) => {
            this.keys[e.key.toLowerCase()] = false;
        });
        
        // Mouse events
        this.canvas.addEventListener('mousemove', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            this.mouse.x = e.clientX - rect.left;
            this.mouse.y = e.clientY - rect.top;
            
            // Calculate angle for aiming
            this.player.angle = Math.atan2(
                this.mouse.y - this.player.y,
                this.mouse.x - this.player.x
            );
        });
        
        this.canvas.addEventListener('click', (e) => {
            if (this.gameState === 'playing') {
                this.shoot();
            }
        });
        
        // Prevent context menu
        this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    }
    
    connectToServer() {
        // For demo purposes, we'll simulate multiplayer without a real server
        // In a real implementation, you'd connect to a Socket.IO server
        document.getElementById('connectionStatus').textContent = 'Connected (Demo Mode)';
        
        // Simulate other players for demo
        this.simulateMultiplayer();
    }
    
    simulateMultiplayer() {
        // Add some AI players for demonstration
        const aiPlayers = [
            { id: 'ai1', name: 'Bot Alpha', x: 100, y: 100, color: '#ff6b6b' },
            { id: 'ai2', name: 'Bot Beta', x: 700, y: 500, color: '#feca57' },
            { id: 'ai3', name: 'Bot Gamma', x: 200, y: 400, color: '#48dbfb' }
        ];
        
        aiPlayers.forEach(ai => {
            this.players[ai.id] = {
                ...ai,
                width: 60,
                height: 80,
                health: 100,
                maxHealth: 100,
                angle: 0,
                lastMove: Date.now(),
                gunLength: 45,
                gunWidth: 4
            };
        });
        
        // Update player count
        document.getElementById('playerCount').textContent = Object.keys(this.players).length + 1;
    }
    
    joinGame(playerName) {
        this.player.name = playerName;
        this.playerId = 'player_' + Date.now();
        
        // Switch to game screen
        this.switchScreen('gameScreen');
        this.gameState = 'playing';
        
        // Update UI
        document.getElementById('playerName-display').textContent = playerName;
        
        // Start game loop
        this.gameLoop();
        
        // Start game timer
        this.startTimer();
    }
    
    switchScreen(screenId) {
        document.querySelectorAll('.screen').forEach(screen => {
            screen.classList.remove('active');
        });
        document.getElementById(screenId).classList.add('active');
    }
    
    gameLoop() {
        if (this.gameState !== 'playing') return;
        
        this.update();
        this.render();
        
        requestAnimationFrame(() => this.gameLoop());
    }
    
    update() {
        this.updatePlayer();
        this.updateAI();
        this.updateBullets();
        this.updateMuzzleFlashes();
        this.updateExplosions();
        this.checkCollisions();
        this.updateUI();
    }
    
    updatePlayer() {
        // Movement
        if (this.keys['w'] || this.keys['arrowup']) {
            this.player.y = Math.max(0, this.player.y - this.player.speed);
        }
        if (this.keys['s'] || this.keys['arrowdown']) {
            this.player.y = Math.min(this.canvas.height - this.player.height, this.player.y + this.player.speed);
        }
        if (this.keys['a'] || this.keys['arrowleft']) {
            this.player.x = Math.max(0, this.player.x - this.player.speed);
        }
        if (this.keys['d'] || this.keys['arrowright']) {
            this.player.x = Math.min(this.canvas.width - this.player.width, this.player.x + this.player.speed);
        }
    }
    
    updateAI() {
        const now = Date.now();
        
        Object.values(this.players).forEach(ai => {
            // Simple AI movement
            if (now - ai.lastMove > 2000) {
                ai.x += (Math.random() - 0.5) * 100;
                ai.y += (Math.random() - 0.5) * 100;
                
                // Keep AI within bounds
                ai.x = Math.max(0, Math.min(this.canvas.width - ai.width, ai.x));
                ai.y = Math.max(0, Math.min(this.canvas.height - ai.height, ai.y));
                
                ai.lastMove = now;
                
                // AI shoots occasionally
                if (Math.random() < 0.3) {
                    this.aiShoot(ai);
                }
            }
        });
    }
    
    aiShoot(ai) {
        // AI aims at player
        const angle = Math.atan2(this.player.y - ai.y, this.player.x - ai.x);
        ai.angle = angle;
        
        // Calculate gun tip position
        const gunTipX = ai.x + ai.width / 2 + Math.cos(angle) * ai.gunLength;
        const gunTipY = ai.y + ai.height / 2 + Math.sin(angle) * ai.gunLength;
        
        this.bullets.push({
            x: gunTipX,
            y: gunTipY,
            vx: Math.cos(angle) * this.bulletSpeed,
            vy: Math.sin(angle) * this.bulletSpeed,
            owner: ai.id,
            color: ai.color
        });
        
        // Add muzzle flash effect for AI
        this.addMuzzleFlash(gunTipX, gunTipY, angle);
    }
    
    updateBullets() {
        this.bullets = this.bullets.filter(bullet => {
            bullet.x += bullet.vx;
            bullet.y += bullet.vy;
            
            // Remove bullets that are off-screen
            return bullet.x >= 0 && bullet.x <= this.canvas.width &&
                   bullet.y >= 0 && bullet.y <= this.canvas.height;
        });
    }
    
    addMuzzleFlash(x, y, angle) {
        this.muzzleFlashes.push({
            x: x,
            y: y,
            angle: angle,
            size: 15,
            life: 100,
            maxLife: 100,
            particles: this.createMuzzleParticles(x, y, angle)
        });
    }
    
    createMuzzleParticles(x, y, angle) {
        const particles = [];
        for (let i = 0; i < 8; i++) {
            particles.push({
                x: x,
                y: y,
                vx: Math.cos(angle + (Math.random() - 0.5) * 0.5) * (Math.random() * 3 + 2),
                vy: Math.sin(angle + (Math.random() - 0.5) * 0.5) * (Math.random() * 3 + 2),
                life: Math.random() * 20 + 10,
                maxLife: Math.random() * 20 + 10,
                size: Math.random() * 3 + 1
            });
        }
        return particles;
    }
    
    updateMuzzleFlashes() {
        this.muzzleFlashes = this.muzzleFlashes.filter(flash => {
            flash.life -= 5;
            flash.size *= 0.95;
            
            // Update particles
            flash.particles = flash.particles.filter(particle => {
                particle.x += particle.vx;
                particle.y += particle.vy;
                particle.life -= 1;
                particle.vx *= 0.98;
                particle.vy *= 0.98;
                return particle.life > 0;
            });
            
            return flash.life > 0;
        });
    }
    
    addExplosion(x, y) {
        this.explosions.push({
            x: x,
            y: y,
            size: 5,
            maxSize: 30,
            life: 20,
            maxLife: 20
        });
    }
    
    updateExplosions() {
        this.explosions = this.explosions.filter(explosion => {
            explosion.life -= 1;
            explosion.size += (explosion.maxSize - explosion.size) * 0.3;
            return explosion.life > 0;
        });
    }
    
    checkCollisions() {
        this.bullets.forEach((bullet, bulletIndex) => {
            // Check collision with player
            if (bullet.owner !== this.playerId &&
                bullet.x >= this.player.x && bullet.x <= this.player.x + this.player.width &&
                bullet.y >= this.player.y && bullet.y <= this.player.y + this.player.height) {
                
                this.player.health -= this.bulletDamage;
                this.bullets.splice(bulletIndex, 1);
                
                // Add hit explosion
                this.addExplosion(bullet.x, bullet.y);
                
                if (this.player.health <= 0) {
                    this.playerDied();
                }
            }
            
            // Check collision with AI players
            Object.entries(this.players).forEach(([playerId, aiPlayer]) => {
                if (bullet.owner !== playerId &&
                    bullet.x >= aiPlayer.x && bullet.x <= aiPlayer.x + aiPlayer.width &&
                    bullet.y >= aiPlayer.y && bullet.y <= aiPlayer.y + aiPlayer.height) {
                    
                    aiPlayer.health -= this.bulletDamage;
                    this.bullets.splice(bulletIndex, 1);
                    
                    // Add hit explosion
                    this.addExplosion(bullet.x, bullet.y);
                    
                    if (aiPlayer.health <= 0) {
                        this.aiDied(playerId);
                    }
                    
                    // Player gets points for hitting AI
                    if (bullet.owner === this.playerId) {
                        this.player.score += 10;
                    }
                }
            });
        });
    }
    
    shoot() {
        const now = Date.now();
        if (now - this.lastShot < this.reloadTime) return;
        
        // Calculate gun tip position
        const gunTipX = this.player.x + this.player.width / 2 + Math.cos(this.player.angle) * this.player.gunLength;
        const gunTipY = this.player.y + this.player.height / 2 + Math.sin(this.player.angle) * this.player.gunLength;
        
        this.bullets.push({
            x: gunTipX,
            y: gunTipY,
            vx: Math.cos(this.player.angle) * this.bulletSpeed,
            vy: Math.sin(this.player.angle) * this.bulletSpeed,
            owner: this.playerId,
            color: this.player.color
        });
        
        // Add muzzle flash effect
        this.addMuzzleFlash(gunTipX, gunTipY, this.player.angle);
        
        this.lastShot = now;
    }
    
    reload() {
        // Visual feedback for reload
        const reloadIndicator = document.createElement('div');
        reloadIndicator.textContent = 'Reloading...';
        reloadIndicator.style.position = 'fixed';
        reloadIndicator.style.top = '50%';
        reloadIndicator.style.left = '50%';
        reloadIndicator.style.transform = 'translate(-50%, -50%)';
        reloadIndicator.style.color = '#ff6b6b';
        reloadIndicator.style.fontSize = '2rem';
        reloadIndicator.style.fontWeight = 'bold';
        reloadIndicator.style.zIndex = '1000';
        document.body.appendChild(reloadIndicator);
        
        setTimeout(() => {
            document.body.removeChild(reloadIndicator);
        }, 500);
    }
    
    playerDied() {
        this.player.deaths++;
        this.player.health = this.player.maxHealth;
        
        // Respawn at random location
        this.player.x = Math.random() * (this.canvas.width - this.player.width);
        this.player.y = Math.random() * (this.canvas.height - this.player.height);
    }
    
    aiDied(aiId) {
        const ai = this.players[aiId];
        ai.health = ai.maxHealth;
        
        // Respawn AI at random location
        ai.x = Math.random() * (this.canvas.width - ai.width);
        ai.y = Math.random() * (this.canvas.height - ai.height);
        
        this.player.kills++;
        this.player.score += 50;
    }
    
    render() {
        // Clear canvas
        this.ctx.fillStyle = '#2a2a2a';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw grid
        this.drawGrid();
        
        // Draw players
        this.drawHuman(this.player, this.player.color);
        
        Object.values(this.players).forEach(player => {
            this.drawHuman(player, player.color);
        });
        
        // Draw bullets
        this.bullets.forEach(bullet => {
            this.drawBullet(bullet);
        });
        
        // Draw muzzle flashes
        this.muzzleFlashes.forEach(flash => {
            this.drawMuzzleFlash(flash);
        });
        
        // Draw explosions
        this.explosions.forEach(explosion => {
            this.drawExplosion(explosion);
        });
        
        // Draw crosshair
        this.drawCrosshair();
    }
    
    drawGrid() {
        this.ctx.strokeStyle = '#333';
        this.ctx.lineWidth = 1;
        
        for (let x = 0; x < this.canvas.width; x += 50) {
            this.ctx.beginPath();
            this.ctx.moveTo(x, 0);
            this.ctx.lineTo(x, this.canvas.height);
            this.ctx.stroke();
        }
        
        for (let y = 0; y < this.canvas.height; y += 50) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y);
            this.ctx.lineTo(this.canvas.width, y);
            this.ctx.stroke();
        }
    }
    
    drawHuman(player, color) {
        const centerX = player.x + player.width / 2;
        const centerY = player.y + player.height / 2;
        const scale = player.width / 60; // Scale factor for larger sprites
        
        // Draw shadow (larger)
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
        this.ctx.beginPath();
        this.ctx.ellipse(centerX, player.y + player.height + 4, player.width / 2.2, 8 * scale, 0, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Draw boots/feet
        this.ctx.fillStyle = '#2c1810'; // Dark brown boots
        this.ctx.fillRect(centerX - 15 * scale, player.y + player.height - 8 * scale, 12 * scale, 8 * scale);
        this.ctx.fillRect(centerX + 3 * scale, player.y + player.height - 8 * scale, 12 * scale, 8 * scale);
        
        // Draw legs (pants)
        this.ctx.fillStyle = '#1a4c96'; // Blue pants
        this.ctx.fillRect(centerX - 12 * scale, player.y + player.height * 0.5, 10 * scale, player.height * 0.5 - 8 * scale);
        this.ctx.fillRect(centerX + 2 * scale, player.y + player.height * 0.5, 10 * scale, player.height * 0.5 - 8 * scale);
        
        // Draw belt
        this.ctx.fillStyle = '#8B4513';
        this.ctx.fillRect(player.x + 8 * scale, player.y + player.height * 0.48, player.width - 16 * scale, 4 * scale);
        
        // Draw torso (shirt/uniform)
        this.ctx.fillStyle = color;
        this.ctx.fillRect(player.x + 8 * scale, player.y + 18 * scale, player.width - 16 * scale, player.height * 0.45);
        
        // Draw vest/armor details
        this.ctx.fillStyle = this.darkenColor(color, 0.3);
        this.ctx.fillRect(player.x + 12 * scale, player.y + 22 * scale, player.width - 24 * scale, player.height * 0.35);
        
        // Draw neck
        this.ctx.fillStyle = '#ffdbac';
        this.ctx.fillRect(centerX - 4 * scale, player.y + 16 * scale, 8 * scale, 6 * scale);
        
        // Draw head (larger and more detailed)
        this.ctx.fillStyle = '#ffdbac';
        this.ctx.beginPath();
        this.ctx.arc(centerX, player.y + 14 * scale, 14 * scale, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Draw hair
        this.ctx.fillStyle = '#8B4513';
        this.ctx.beginPath();
        this.ctx.arc(centerX, player.y + 8 * scale, 16 * scale, Math.PI, Math.PI * 2);
        this.ctx.fill();
        
        // Draw eyes (larger)
        this.ctx.fillStyle = '#fff';
        this.ctx.beginPath();
        this.ctx.arc(centerX - 5 * scale, player.y + 12 * scale, 3 * scale, 0, Math.PI * 2);
        this.ctx.arc(centerX + 5 * scale, player.y + 12 * scale, 3 * scale, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Draw pupils
        this.ctx.fillStyle = '#000';
        this.ctx.beginPath();
        this.ctx.arc(centerX - 5 * scale, player.y + 12 * scale, 2 * scale, 0, Math.PI * 2);
        this.ctx.arc(centerX + 5 * scale, player.y + 12 * scale, 2 * scale, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Draw nose
        this.ctx.strokeStyle = '#d4a574';
        this.ctx.lineWidth = 1;
        this.ctx.beginPath();
        this.ctx.moveTo(centerX, player.y + 14 * scale);
        this.ctx.lineTo(centerX - 1 * scale, player.y + 16 * scale);
        this.ctx.stroke();
        
        // Draw mouth
        this.ctx.strokeStyle = '#8B4513';
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        this.ctx.arc(centerX, player.y + 18 * scale, 3 * scale, 0, Math.PI);
        this.ctx.stroke();
        
        // Draw arms with proper anatomy
        this.ctx.strokeStyle = '#ffdbac';
        this.ctx.lineWidth = 8 * scale;
        this.ctx.lineCap = 'round';
        
        const gunAngle = player.angle || 0;
        const armLength = 25 * scale;
        const shoulderY = player.y + 28 * scale;
        
        // Main arm (holding gun) - upper arm
        const shoulderX1 = centerX - 18 * scale;
        const elbowX1 = shoulderX1 + Math.cos(gunAngle - 0.5) * armLength * 0.6;
        const elbowY1 = shoulderY + Math.sin(gunAngle - 0.5) * armLength * 0.6;
        
        this.ctx.beginPath();
        this.ctx.moveTo(shoulderX1, shoulderY);
        this.ctx.lineTo(elbowX1, elbowY1);
        this.ctx.stroke();
        
        // Main arm - forearm
        const handX1 = elbowX1 + Math.cos(gunAngle) * armLength * 0.7;
        const handY1 = elbowY1 + Math.sin(gunAngle) * armLength * 0.7;
        
        this.ctx.beginPath();
        this.ctx.moveTo(elbowX1, elbowY1);
        this.ctx.lineTo(handX1, handY1);
        this.ctx.stroke();
        
        // Support arm - upper arm
        const shoulderX2 = centerX + 18 * scale;
        const elbowX2 = shoulderX2 + Math.cos(gunAngle + 0.8) * armLength * 0.5;
        const elbowY2 = shoulderY + Math.sin(gunAngle + 0.8) * armLength * 0.5;
        
        this.ctx.beginPath();
        this.ctx.moveTo(shoulderX2, shoulderY);
        this.ctx.lineTo(elbowX2, elbowY2);
        this.ctx.stroke();
        
        // Support arm - forearm
        const handX2 = elbowX2 + Math.cos(gunAngle + 0.3) * armLength * 0.6;
        const handY2 = elbowY2 + Math.sin(gunAngle + 0.3) * armLength * 0.6;
        
        this.ctx.beginPath();
        this.ctx.moveTo(elbowX2, elbowY2);
        this.ctx.lineTo(handX2, handY2);
        this.ctx.stroke();
        
        // Draw hands
        this.ctx.fillStyle = '#ffdbac';
        this.ctx.beginPath();
        this.ctx.arc(handX1, handY1, 4 * scale, 0, Math.PI * 2);
        this.ctx.arc(handX2, handY2, 4 * scale, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Draw gun
        this.drawGun(player, centerX, centerY);
        
        // Draw tactical gear details
        this.ctx.strokeStyle = '#333';
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(player.x + 10 * scale, player.y + 25 * scale, player.width - 20 * scale, 8 * scale);
        
        // Draw health bar (larger)
        const barWidth = 70 * scale;
        const barHeight = 6 * scale;
        const barX = player.x - 5 * scale;
        const barY = player.y - 20 * scale;
        
        this.ctx.fillStyle = '#333';
        this.ctx.fillRect(barX, barY, barWidth, barHeight);
        
        const healthPercent = player.health / player.maxHealth;
        this.ctx.fillStyle = healthPercent > 0.5 ? '#4ecdc4' : '#ff6b6b';
        this.ctx.fillRect(barX, barY, barWidth * healthPercent, barHeight);
        
        // Health bar border
        this.ctx.strokeStyle = '#fff';
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(barX, barY, barWidth, barHeight);
        
        // Draw name (larger font)
        this.ctx.fillStyle = 'white';
        this.ctx.font = `${16 * scale}px Arial`;
        this.ctx.textAlign = 'center';
        this.ctx.strokeStyle = '#000';
        this.ctx.lineWidth = 2;
        this.ctx.strokeText(player.name || 'Player', centerX, player.y - 25 * scale);
        this.ctx.fillText(player.name || 'Player', centerX, player.y - 25 * scale);
    }
    
    darkenColor(color, factor) {
        // Simple color darkening function
        const hex = color.replace('#', '');
        const r = Math.max(0, parseInt(hex.substr(0, 2), 16) * (1 - factor));
        const g = Math.max(0, parseInt(hex.substr(2, 2), 16) * (1 - factor));
        const b = Math.max(0, parseInt(hex.substr(4, 2), 16) * (1 - factor));
        return `rgb(${Math.floor(r)}, ${Math.floor(g)}, ${Math.floor(b)})`;
    }
    
    drawGun(player, centerX, centerY) {
        const gunAngle = player.angle || 0;
        const gunLength = player.gunLength || 45;
        const gunWidth = player.gunWidth || 4;
        const scale = player.width / 60;
        
        // Gun receiver (main body)
        this.ctx.fillStyle = '#2c2c2c';
        const receiverX = centerX + Math.cos(gunAngle) * 15 * scale;
        const receiverY = centerY + Math.sin(gunAngle) * 15 * scale;
        
        this.ctx.save();
        this.ctx.translate(receiverX, receiverY);
        this.ctx.rotate(gunAngle);
        this.ctx.fillRect(-8 * scale, -4 * scale, 20 * scale, 8 * scale);
        this.ctx.restore();
        
        // Gun barrel
        this.ctx.strokeStyle = '#1a1a1a';
        this.ctx.lineWidth = gunWidth * scale;
        this.ctx.lineCap = 'round';
        
        const gunStartX = centerX + Math.cos(gunAngle) * 20 * scale;
        const gunStartY = centerY + Math.sin(gunAngle) * 20 * scale;
        const gunEndX = centerX + Math.cos(gunAngle) * gunLength * scale;
        const gunEndY = centerY + Math.sin(gunAngle) * gunLength * scale;
        
        this.ctx.beginPath();
        this.ctx.moveTo(gunStartX, gunStartY);
        this.ctx.lineTo(gunEndX, gunEndY);
        this.ctx.stroke();
        
        // Muzzle (gun tip)
        this.ctx.fillStyle = '#000';
        this.ctx.beginPath();
        this.ctx.arc(gunEndX, gunEndY, 3 * scale, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Gun stock/handle
        this.ctx.strokeStyle = '#8B4513';
        this.ctx.lineWidth = 6 * scale;
        this.ctx.lineCap = 'round';
        
        const handleX = centerX + Math.cos(gunAngle - Math.PI/2 + 0.3) * 12 * scale;
        const handleY = centerY + Math.sin(gunAngle - Math.PI/2 + 0.3) * 12 * scale;
        
        this.ctx.beginPath();
        this.ctx.moveTo(centerX, centerY);
        this.ctx.lineTo(handleX, handleY);
        this.ctx.stroke();
        
        // Trigger guard
        this.ctx.strokeStyle = '#444';
        this.ctx.lineWidth = 2 * scale;
        
        const triggerX = centerX + Math.cos(gunAngle - 0.3) * 8 * scale;
        const triggerY = centerY + Math.sin(gunAngle - 0.3) * 8 * scale;
        
        this.ctx.beginPath();
        this.ctx.arc(triggerX, triggerY, 4 * scale, gunAngle + Math.PI/4, gunAngle + 3*Math.PI/4);
        this.ctx.stroke();
        
        // Scope/sight
        this.ctx.strokeStyle = '#333';
        this.ctx.lineWidth = 2 * scale;
        
        const sightX1 = centerX + Math.cos(gunAngle) * 25 * scale;
        const sightY1 = centerY + Math.sin(gunAngle) * 25 * scale;
        const sightX2 = sightX1 + Math.cos(gunAngle - Math.PI/2) * 3 * scale;
        const sightY2 = sightY1 + Math.sin(gunAngle - Math.PI/2) * 3 * scale;
        
        this.ctx.beginPath();
        this.ctx.moveTo(sightX1, sightY1);
        this.ctx.lineTo(sightX2, sightY2);
        this.ctx.stroke();
    }
    
    drawMuzzleFlash(flash) {
        const alpha = flash.life / flash.maxLife;
        
        // Draw main flash
        this.ctx.save();
        this.ctx.globalAlpha = alpha;
        
        // Bright center
        const gradient = this.ctx.createRadialGradient(flash.x, flash.y, 0, flash.x, flash.y, flash.size);
        gradient.addColorStop(0, '#ffffff');
        gradient.addColorStop(0.3, '#ffff00');
        gradient.addColorStop(0.6, '#ff6600');
        gradient.addColorStop(1, 'rgba(255, 0, 0, 0)');
        
        this.ctx.fillStyle = gradient;
        this.ctx.beginPath();
        this.ctx.arc(flash.x, flash.y, flash.size, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Draw flash particles
        flash.particles.forEach(particle => {
            const particleAlpha = particle.life / particle.maxLife;
            this.ctx.globalAlpha = particleAlpha * alpha;
            
            this.ctx.fillStyle = '#ffaa00';
            this.ctx.beginPath();
            this.ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
            this.ctx.fill();
        });
        
        this.ctx.restore();
    }
    
    drawExplosion(explosion) {
        const alpha = explosion.life / explosion.maxLife;
        
        this.ctx.save();
        this.ctx.globalAlpha = alpha;
        
        // Explosion effect
        const gradient = this.ctx.createRadialGradient(
            explosion.x, explosion.y, 0,
            explosion.x, explosion.y, explosion.size
        );
        gradient.addColorStop(0, '#ffffff');
        gradient.addColorStop(0.3, '#ff4444');
        gradient.addColorStop(0.7, '#ff8800');
        gradient.addColorStop(1, 'rgba(255, 0, 0, 0)');
        
        this.ctx.fillStyle = gradient;
        this.ctx.beginPath();
        this.ctx.arc(explosion.x, explosion.y, explosion.size, 0, Math.PI * 2);
        this.ctx.fill();
        
        this.ctx.restore();
    }
    
    drawBullet(bullet) {
        this.ctx.fillStyle = bullet.color;
        this.ctx.beginPath();
        this.ctx.arc(bullet.x, bullet.y, 3, 0, Math.PI * 2);
        this.ctx.fill();
    }
    
    drawCrosshair() {
        this.ctx.strokeStyle = '#ff6b6b';
        this.ctx.lineWidth = 2;
        
        // Crosshair lines
        this.ctx.beginPath();
        this.ctx.moveTo(this.mouse.x - 10, this.mouse.y);
        this.ctx.lineTo(this.mouse.x + 10, this.mouse.y);
        this.ctx.moveTo(this.mouse.x, this.mouse.y - 10);
        this.ctx.lineTo(this.mouse.x, this.mouse.y + 10);
        this.ctx.stroke();
        
        // Crosshair circle
        this.ctx.beginPath();
        this.ctx.arc(this.mouse.x, this.mouse.y, 15, 0, Math.PI * 2);
        this.ctx.stroke();
    }
    
    updateUI() {
        document.getElementById('health').textContent = Math.max(0, this.player.health);
        document.getElementById('score').textContent = this.player.score;
        
        // Health warning
        const healthElement = document.getElementById('health');
        if (this.player.health <= 30) {
            healthElement.classList.add('low-health');
        } else {
            healthElement.classList.remove('low-health');
        }
    }
    
    startTimer() {
        let seconds = 0;
        this.gameTimer = setInterval(() => {
            seconds++;
            const minutes = Math.floor(seconds / 60);
            const remainingSeconds = seconds % 60;
            document.getElementById('timer').textContent = 
                `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
        }, 1000);
    }
    
    resetGame() {
        this.player.health = this.player.maxHealth;
        this.player.score = 0;
        this.player.kills = 0;
        this.player.deaths = 0;
        this.player.x = 400;
        this.player.y = 300;
        this.bullets = [];
        
        if (this.gameTimer) {
            clearInterval(this.gameTimer);
        }
        
        this.switchScreen('gameMenu');
        this.gameState = 'menu';
    }
    
    endGame() {
        this.gameState = 'gameOver';
        
        if (this.gameTimer) {
            clearInterval(this.gameTimer);
        }
        
        // Update final stats
        document.getElementById('finalScore').textContent = this.player.score;
        document.getElementById('finalKills').textContent = this.player.kills;
        document.getElementById('finalDeaths').textContent = this.player.deaths;
        
        this.switchScreen('gameOver');
    }
}

// Initialize game when page loads
window.addEventListener('load', () => {
    new Game();
});
