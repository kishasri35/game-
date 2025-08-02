# Multiplayer Gun Shooting Game

A real-time multiplayer shooting game built with JavaScript, HTML5 Canvas, CSS, and Socket.IO.

## Features

- **Real-time Multiplayer**: Play with multiple players in real-time
- **Smooth Controls**: WASD movement, mouse aiming and shooting
- **Health System**: Players have health bars and can be eliminated
- **Scoring System**: Earn points for hits and kills
- **Respawn System**: Players respawn after being eliminated
- **Modern UI**: Beautiful gradient design with responsive layout
- **AI Bots**: Demo mode includes AI opponents for testing

## Controls

- **WASD** or **Arrow Keys**: Move your player
- **Mouse**: Aim your weapon
- **Left Click**: Shoot
- **R Key**: Reload (visual feedback)

## Installation

1. Make sure you have Node.js installed (version 14 or higher)
2. Navigate to the project directory
3. Install dependencies:
   ```bash
   npm install
   ```

## Running the Game

1. Start the server:
   ```bash
   npm start
   ```
   Or for development with auto-restart:
   ```bash
   npm run dev
   ```

2. Open your browser and go to: `http://localhost:3000`

3. Enter your player name and click "Join Game"

4. Share the URL with friends to play together!

## Game Mechanics

- **Health**: Each player starts with 100 health
- **Damage**: Each bullet deals 25 damage
- **Reload Time**: 1 second between shots
- **Respawn**: Players respawn at random locations when eliminated
- **Scoring**: 
  - 10 points for hitting an opponent
  - 50 points for eliminating an opponent

## Technical Details

### Frontend
- HTML5 Canvas for game rendering
- CSS3 with modern gradients and animations
- Vanilla JavaScript for game logic
- Socket.IO client for real-time communication

### Backend
- Node.js with Express server
- Socket.IO for WebSocket connections
- Real-time game state synchronization
- Collision detection and game physics

## Project Structure

```
multiplayer-shooting-game/
├── index.html          # Main game HTML
├── styles.css          # Game styling
├── game.js            # Client-side game logic
├── server.js          # Server-side multiplayer logic
├── package.json       # Dependencies and scripts
└── README.md          # This file
```

## Customization

You can easily customize the game by modifying:

- **Colors**: Change player and UI colors in `styles.css` and `game.js`
- **Game Settings**: Modify damage, speed, and other values in `game.js`
- **Map Size**: Adjust canvas dimensions in `index.html`
- **UI Elements**: Update the interface in `index.html` and `styles.css`

## Future Enhancements

- Power-ups and special weapons
- Different game modes (Team Deathmatch, Capture the Flag)
- Player customization and skins
- Sound effects and background music
- Leaderboards and statistics
- Mobile touch controls
- Spectator mode

## Browser Compatibility

- Chrome (recommended)
- Firefox
- Safari
- Edge

## License

MIT License - feel free to use and modify as needed!

## Contributing

Feel free to submit issues and enhancement requests!
