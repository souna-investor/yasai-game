import Matter from 'matter-js';
import { VEGETABLES, getVegetableByLevel } from './vegetables.js';

const { Engine, Render, Runner, World, Bodies, Body, Events, Composite } = Matter;

export class Game {
    constructor() {
        this.engine = Engine.create();
        this.world = this.engine.world;
        this.width = 400;
        this.height = 600;

        this.score = 0;
        this.nextVegetableLevel = this.getRandomInitialLevel();
        this.currentBody = null;
        this.isGameOver = false;
        this.isClear = false;
        this.gameOverLine = 100; // Y coordinate above which game over triggers

        // UI elements
        this.scoreEl = document.getElementById('score');
        this.nextPreviewEl = document.getElementById('next-preview');
        this.gameOverEl = document.getElementById('game-over');
        this.gameClearEl = document.getElementById('game-clear');

        this.preloadImages();
        this.initRender();
        this.initWalls();
        this.initEvents();

        this.updateNextUI();
        this.createNewVegetable(this.width / 2);

        Runner.run(Runner.create(), this.engine);
        Render.run(this.render);

        requestAnimationFrame(this.checkGameState.bind(this));
    }

    preloadImages() {
        this.images = {};
        for (const data of VEGETABLES) {
            if (data.image) {
                const img = new Image();
                img.src = `/${data.image}`;
                this.images[data.level] = img;
            }
        }
    }

    initRender() {
        const container = document.getElementById('canvas-container');
        this.render = Render.create({
            element: container,
            engine: this.engine,
            options: {
                width: this.width,
                height: this.height,
                wireframes: false,
                background: '#ffffff',
            }
        });

        // Custom rendering for emojis and game over line
        Events.on(this.render, 'afterRender', () => {
            const context = this.render.context;

            // Draw Game Over Line
            context.beginPath();
            context.moveTo(0, this.gameOverLine);
            context.lineTo(this.width, this.gameOverLine);
            context.strokeStyle = 'rgba(255, 0, 0, 0.3)';
            context.lineWidth = 2;
            context.setLineDash([10, 10]);
            context.stroke();
            context.setLineDash([]);

            // Draw Images or Emojis
            const bodies = Composite.allBodies(this.world);
            for (const body of bodies) {
                if (body.plugin && body.plugin.level) {
                    const img = this.images[body.plugin.level];
                    if (img && img.complete) {
                        context.save();
                        context.translate(body.position.x, body.position.y);
                        context.rotate(body.angle);
                        context.beginPath();
                        context.arc(0, 0, body.circleRadius, 0, 2 * Math.PI);
                        context.clip();
                        const scaleOff = 1.15; // Image has some white margin padding, scale to fit the circle perfectly
                        context.drawImage(img, -body.circleRadius * scaleOff, -body.circleRadius * scaleOff, body.circleRadius * 2 * scaleOff, body.circleRadius * 2 * scaleOff);
                        context.restore();
                    } else if (body.plugin.label) {
                        context.font = '24px Arial';
                        context.textAlign = 'center';
                        context.textBaseline = 'middle';
                        context.fillText(body.plugin.label, body.position.x, body.position.y);
                    }
                }
            }
        });
    }

    initWalls() {
        const options = { isStatic: true, render: { fillStyle: '#dcdde1' }, restitution: 0.2, friction: 0.05 };
        const ground = Bodies.rectangle(this.width / 2, this.height + 25, this.width, 50, options);
        const leftWall = Bodies.rectangle(-25, this.height / 2, 50, this.height, options);
        const rightWall = Bodies.rectangle(this.width + 25, this.height / 2, 50, this.height, options);

        World.add(this.world, [ground, leftWall, rightWall]);
    }

    initEvents() {
        const container = document.getElementById('canvas-container');

        container.addEventListener('mousemove', (e) => {
            if (this.isGameOver || this.isClear || !this.currentBody) return;
            const rect = container.getBoundingClientRect();
            let x = e.clientX - rect.left;

            // Keep within bounds considering radius
            const r = this.currentBody.circleRadius;
            x = Math.max(r, Math.min(this.width - r, x));

            Body.setPosition(this.currentBody, { x, y: this.currentBody.position.y });
        });

        container.addEventListener('click', (e) => {
            if (this.isGameOver || this.isClear || !this.currentBody) return;

            // Drop the vegetable: remove static preview body and add dynamic one
            const droppedLevel = this.currentBody.plugin.level;
            const dropX = this.currentBody.position.x;
            World.remove(this.world, this.currentBody);

            const newBody = this.createVegetableBody(dropX, 50, droppedLevel, false);
            newBody.plugin.droppedAt = Date.now();
            World.add(this.world, newBody);

            this.addScore(getVegetableByLevel(droppedLevel).score);
            this.currentBody = null;

            // Spawn next vegetable after a short delay
            setTimeout(() => {
                if (!this.isGameOver && !this.isClear) {
                    this.nextVegetableLevel = this.getRandomInitialLevel();
                    this.updateNextUI();

                    // Get current mouse position if possible, otherwise center
                    const rect = container.getBoundingClientRect();
                    let x = e.clientX - rect.left;
                    const rootData = getVegetableByLevel(this.nextVegetableLevel);
                    x = Math.max(rootData.radius, Math.min(this.width - rootData.radius, x));
                    this.createNewVegetable(x);
                }
            }, 1000);
        });

        // Collision logic
        Events.on(this.engine, 'collisionStart', (e) => {
            e.pairs.forEach((pair) => {
                const bodyA = pair.bodyA;
                const bodyB = pair.bodyB;

                if (bodyA.plugin && bodyB.plugin && bodyA.plugin.level === bodyB.plugin.level) {
                    const level = bodyA.plugin.level;
                    // Level 4 (Tomato) cannot evolve further
                    if (level < 4) {
                        // Prevent double triggers by checking if already removed
                        if (this.world.bodies.includes(bodyA) && this.world.bodies.includes(bodyB)) {
                            World.remove(this.world, bodyA);
                            World.remove(this.world, bodyB);

                            const nextLevel = level + 1;
                            const nextData = getVegetableByLevel(nextLevel);

                            // New position is midpoint
                            const newX = (bodyA.position.x + bodyB.position.x) / 2;
                            const newY = (bodyA.position.y + bodyB.position.y) / 2;

                            const newBody = this.createVegetableBody(newX, newY, nextLevel, false);
                            World.add(this.world, newBody);

                            // Add score for evolution
                            this.addScore(nextData.score);
                        }
                    }
                }
            });
        });

        // Button logic
        document.getElementById('restart-btn').addEventListener('click', () => this.restart());
        document.getElementById('clear-restart-btn').addEventListener('click', () => this.restart());
    }

    getRandomInitialLevel() {
        // 1 or 2 mainly for dropping
        return Math.random() < 0.7 ? 1 : 2;
    }

    updateNextUI() {
        const data = getVegetableByLevel(this.nextVegetableLevel);
        this.nextPreviewEl.style.backgroundColor = data.color;
        this.nextPreviewEl.style.width = `${Math.min(data.radius * 2, 50)}px`;
        this.nextPreviewEl.style.height = `${Math.min(data.radius * 2, 50)}px`;
        if (data.image) {
            this.nextPreviewEl.textContent = '';
            this.nextPreviewEl.style.backgroundImage = `url(/${data.image})`;
            this.nextPreviewEl.style.backgroundSize = 'cover';
        } else {
            this.nextPreviewEl.textContent = data.label;
            this.nextPreviewEl.style.backgroundImage = '';
        }
    }

    addScore(points) {
        this.score += points;
        this.scoreEl.textContent = this.score;
    }

    createVegetableBody(x, y, level, isStatic) {
        const data = getVegetableByLevel(level);
        const body = Bodies.circle(x, y, data.radius, {
            isStatic,
            restitution: 0.2,
            friction: 0.005, // Lower friction so they fall down smoothly
            density: 0.001 * data.radius * data.radius, // Larger is noticeably heavier
            render: {
                fillStyle: data.color
            }
        });
        body.plugin = {
            level: data.level,
            label: data.label,
            droppedAt: Date.now()
        };
        return body;
    }

    createNewVegetable(x) {
        this.currentBody = this.createVegetableBody(x, 50, this.nextVegetableLevel, true);
        World.add(this.world, this.currentBody);
    }

    checkGameState() {
        if (this.isGameOver || this.isClear) return;

        let tomatoCount = 0;
        const bodies = Composite.allBodies(this.world);

        let overLine = false;

        for (const body of bodies) {
            if (body.plugin && !body.isStatic) {
                if (body.plugin.level === 4) {
                    tomatoCount++;
                }

                // If a body is above the line and reasonably slow (after 2s grace period)
                if (body.position.y - body.circleRadius < this.gameOverLine && body.speed < 1) {
                    if (Date.now() - body.plugin.droppedAt > 2000) {
                        overLine = true;
                    }
                }
            }
        }

        if (tomatoCount >= 2) {
            this.triggerClear();
            return;
        }

        if (overLine) {
            this.triggerGameOver();
            return;
        }

        requestAnimationFrame(this.checkGameState.bind(this));
    }

    triggerGameOver() {
        this.isGameOver = true;
        document.getElementById('final-score').textContent = this.score;
        this.gameOverEl.classList.remove('hidden');
    }

    triggerClear() {
        this.isClear = true;
        document.getElementById('clear-score').textContent = this.score;
        this.gameClearEl.classList.remove('hidden');
    }

    restart() {
        this.isGameOver = false;
        this.isClear = false;
        this.score = 0;
        this.scoreEl.textContent = this.score;
        this.gameOverEl.classList.add('hidden');
        this.gameClearEl.classList.add('hidden');

        Matter.World.clear(this.world);
        Matter.Engine.clear(this.engine);

        this.initWalls();
        this.nextVegetableLevel = this.getRandomInitialLevel();
        this.updateNextUI();
        this.createNewVegetable(this.width / 2);

        requestAnimationFrame(this.checkGameState.bind(this));
    }
}
