class CyberSnake {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.scoreElement = document.getElementById('score');
        this.highScoreElement = document.getElementById('highScore');
        this.lengthElement = document.getElementById('length');
        this.startBtn = document.getElementById('startBtn');
        this.pauseBtn = document.getElementById('pauseBtn');
        this.restartBtn = document.getElementById('restartBtn');
        this.gameOverModal = document.getElementById('gameOverModal');
        this.finalScoreElement = document.getElementById('finalScore');
        this.modalRestartBtn = document.getElementById('modalRestartBtn');

        this.CANVAS_WIDTH = 500;
        this.CANVAS_HEIGHT = 500;
        this.GRID_SIZE = 25;
        this.GRID_COUNT = 20;

        this.snake = [];
        this.direction = { x: 1, y: 0 };
        this.nextDirection = { x: 1, y: 0 };
        this.food = { x: 0, y: 0 };
        this.score = 0;
        this.highScore = parseInt(localStorage.getItem('cyberSnakeHighScore')) || 0;
        this.gameLoop = null;
        this.isPlaying = false;
        this.isPaused = false;
        this.animationFrame = 0;
        this.particles = [];

        this.colors = {
            snake: {
                head: '#8B5CF6',
                body: '#A855F7',
                tail: '#7C3AED',
                glow: 'rgba(139, 92, 246, 0.6)'
            },
            food: {
                main: '#F59E0B',
                glow: 'rgba(245, 158, 11, 0.6)'
            },
            grid: 'rgba(139, 92, 246, 0.08)'
        };

        this.init();
    }

    init() {
        this.canvas.width = this.CANVAS_WIDTH;
        this.canvas.height = this.CANVAS_HEIGHT;
        this.updateHighScore();
        this.setupEventListeners();
        this.setupKeyVisuals();
        this.drawInitialScreen();
    }

    setupEventListeners() {
        this.startBtn.addEventListener('click', () => this.startGame());
        this.pauseBtn.addEventListener('click', () => this.togglePause());
        this.restartBtn.addEventListener('click', () => this.restartGame());
        this.modalRestartBtn.addEventListener('click', () => this.restartGame());

        document.addEventListener('keydown', (e) => this.handleKeyPress(e));
    }

    setupKeyVisuals() {
        const keyMap = {
            'w': 'w', 's': 's', 'a': 'a', 'd': 'd',
            'arrowup': 'up', 'arrowdown': 'down', 'arrowleft': 'left', 'arrowright': 'right'
        };

        document.addEventListener('keydown', (e) => {
            const key = e.key.toLowerCase();
            const dataKey = keyMap[key];
            if (dataKey) {
                const btn = document.querySelector(`.key-btn[data-key="${dataKey}"]`);
                if (btn) btn.classList.add('pressed');
            }
        });

        document.addEventListener('keyup', (e) => {
            const key = e.key.toLowerCase();
            const dataKey = keyMap[key];
            if (dataKey) {
                const btn = document.querySelector(`.key-btn[data-key="${dataKey}"]`);
                if (btn) btn.classList.remove('pressed');
            }
        });
    }

    handleKeyPress(e) {
        if (!this.isPlaying || this.isPaused) return;

        const key = e.key.toLowerCase();
        const opposites = {
            ArrowUp: 'ArrowDown',
            ArrowDown: 'ArrowUp',
            ArrowLeft: 'ArrowRight',
            ArrowRight: 'ArrowLeft',
            w: 's',
            s: 'w',
            a: 'd',
            d: 'a'
        };

        if (opposites[key] === this.lastKey) return;

        switch (key) {
            case 'arrowup':
            case 'w':
                if (this.direction.y !== 1) {
                    this.nextDirection = { x: 0, y: -1 };
                    this.lastKey = key;
                }
                break;
            case 'arrowdown':
            case 's':
                if (this.direction.y !== -1) {
                    this.nextDirection = { x: 0, y: 1 };
                    this.lastKey = key;
                }
                break;
            case 'arrowleft':
            case 'a':
                if (this.direction.x !== 1) {
                    this.nextDirection = { x: -1, y: 0 };
                    this.lastKey = key;
                }
                break;
            case 'arrowright':
            case 'd':
                if (this.direction.x !== -1) {
                    this.nextDirection = { x: 1, y: 0 };
                    this.lastKey = key;
                }
                break;
            case ' ':
                this.togglePause();
                break;
        }
    }

    startGame() {
        this.snake = [
            { x: 10, y: 10 },
            { x: 9, y: 10 },
            { x: 8, y: 10 }
        ];
        this.direction = { x: 1, y: 0 };
        this.nextDirection = { x: 1, y: 0 };
        this.lastKey = '';
        this.score = 0;
        this.isPlaying = true;
        this.isPaused = false;
        this.animationFrame = 0;
        this.particles = [];

        this.generateFood();
        this.updateScore();
        this.updateLength();

        if (this.gameLoop) clearInterval(this.gameLoop);
        this.gameLoop = setInterval(() => this.update(), 200);
    }

    togglePause() {
        if (!this.isPlaying) return;

        this.isPaused = !this.isPaused;
        if (this.isPaused) {
            clearInterval(this.gameLoop);
            this.gameLoop = null;
        } else {
            this.gameLoop = setInterval(() => this.update(), 200);
        }
    }

    restartGame() {
        this.gameOverModal.classList.add('hidden');
        this.startGame();
    }

    update() {
        this.animationFrame++;
        this.direction = { ...this.nextDirection };

        let head = { x: this.snake[0].x + this.direction.x, y: this.snake[0].y + this.direction.y };

        head = this.wrapAround(head);

        if (this.checkCollision(head)) {
            this.gameOver();
            return;
        }

        this.snake.unshift(head);

        if (head.x === this.food.x && head.y === this.food.y) {
            this.score += 10;
            this.createEatingParticles(head);
            this.updateScore();
            this.updateLength();
            this.generateFood();
        } else {
            this.snake.pop();
        }

        this.updateParticles();
        this.draw();
    }

    wrapAround(head) {
        if (head.x < 0) {
            head.x = this.GRID_COUNT - 1;
        } else if (head.x >= this.GRID_COUNT) {
            head.x = 0;
        }

        if (head.y < 0) {
            head.y = this.GRID_COUNT - 1;
        } else if (head.y >= this.GRID_COUNT) {
            head.y = 0;
        }

        return head;
    }

    checkCollision(head) {
        for (let i = 1; i < this.snake.length; i++) {
            if (head.x === this.snake[i].x && head.y === this.snake[i].y) {
                return true;
            }
        }

        return false;
    }

    generateFood() {
        let newFood;
        do {
            newFood = {
                x: Math.floor(Math.random() * this.GRID_COUNT),
                y: Math.floor(Math.random() * this.GRID_COUNT)
            };
        } while (this.snake.some(segment => segment.x === newFood.x && segment.y === newFood.y));

        this.food = newFood;
    }

    createEatingParticles(head) {
        const x = head.x * this.GRID_SIZE + this.GRID_SIZE / 2;
        const y = head.y * this.GRID_SIZE + this.GRID_SIZE / 2;
        
        for (let i = 0; i < 8; i++) {
            this.particles.push({
                x: x,
                y: y,
                vx: (Math.random() - 0.5) * 8,
                vy: (Math.random() - 0.5) * 8,
                life: 1,
                color: Math.random() > 0.5 ? '#F59E0B' : '#FFD700',
                size: Math.random() * 4 + 2
            });
        }
    }

    updateParticles() {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.life -= 0.03;
            p.size *= 0.95;
            
            if (p.life <= 0) {
                this.particles.splice(i, 1);
            }
        }
    }

    draw() {
        this.ctx.clearRect(0, 0, this.CANVAS_WIDTH, this.CANVAS_HEIGHT);

        this.drawGrid();
        this.drawParticles();
        this.drawFood();
        this.drawSnake();
    }

    drawGrid() {
        // 绘制带有深度感的网格
        this.ctx.strokeStyle = this.colors.grid;
        this.ctx.lineWidth = 1;

        for (let i = 0; i <= this.GRID_COUNT; i++) {
            // 垂直线
            this.ctx.beginPath();
            this.ctx.moveTo(i * this.GRID_SIZE, 0);
            this.ctx.lineTo(i * this.GRID_SIZE, this.CANVAS_HEIGHT);
            this.ctx.stroke();

            // 水平线
            this.ctx.beginPath();
            this.ctx.moveTo(0, i * this.GRID_SIZE);
            this.ctx.lineTo(this.CANVAS_WIDTH, i * this.GRID_SIZE);
            this.ctx.stroke();
        }
    }

    drawSnake() {
        // 逆序绘制蛇，先画尾巴再画头，让头部在前面
        for (let i = this.snake.length - 1; i >= 0; i--) {
            const segment = this.snake[i];
            const x = segment.x * this.GRID_SIZE;
            const y = segment.y * this.GRID_SIZE;
            const isHead = i === 0;
            const pulse = Math.sin(this.animationFrame * 0.15 + i * 0.3) * 2;

            this.ctx.save();

            if (isHead) {
                this.drawSnakeHead(x, y, pulse);
            } else {
                this.drawSnakeBody(x, y, i, pulse);
            }

            this.ctx.restore();
        }
    }

    drawSnakeHead(x, y, pulse) {
        const padding = 2;
        const size = this.GRID_SIZE - padding * 2;
        const centerX = x + padding + size / 2;
        const centerY = y + padding + size / 2;

        // 发光效果
        this.ctx.shadowColor = this.colors.snake.glow;
        this.ctx.shadowBlur = 25 + pulse;

        // 绘制底部阴影（3D效果）
        this.ctx.fillStyle = 'rgba(45, 21, 95, 0.5)';
        this.ctx.beginPath();
        this.ctx.roundRect(x + padding + 3, y + padding + 6, size, size, 8);
        this.ctx.fill();

        // 渐变主体
        const gradient = this.ctx.createLinearGradient(x + padding, y + padding, x + padding + size, y + padding + size);
        gradient.addColorStop(0, '#F3E8FF');
        gradient.addColorStop(0.3, this.colors.snake.head);
        gradient.addColorStop(0.7, '#7C3AED');
        gradient.addColorStop(1, '#4C1D95');
        this.ctx.fillStyle = gradient;

        this.ctx.beginPath();
        this.ctx.roundRect(x + padding, y + padding, size, size, 8);
        this.ctx.fill();

        // 顶部高光
        const highlightGradient = this.ctx.createLinearGradient(x + padding, y + padding, x + padding, y + padding + size / 2);
        highlightGradient.addColorStop(0, 'rgba(255, 255, 255, 0.4)');
        highlightGradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
        this.ctx.fillStyle = highlightGradient;
        this.ctx.beginPath();
        this.ctx.roundRect(x + padding, y + padding, size, size / 2, [8, 8, 0, 0]);
        this.ctx.fill();

        // 轮廓
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        this.ctx.roundRect(x + padding, y + padding, size, size, 8);
        this.ctx.stroke();

        // 绘制猫耳朵
        this.drawCatEars(centerX, y + padding);

        // 绘制眼睛
        this.drawCatEyes(centerX, centerY - 3);

        // 绘制鼻子
        this.drawCatNose(centerX, centerY + 4);
    }

    drawCatEars(centerX, topY) {
        const earOffset = 7;
        const earSize = 10;

        // 左耳朵
        this.ctx.fillStyle = '#7C3AED';
        this.ctx.beginPath();
        this.ctx.moveTo(centerX - earOffset, topY + 3);
        this.ctx.lineTo(centerX - earOffset - earSize, topY - 3);
        this.ctx.lineTo(centerX - earOffset + 3, topY + 10);
        this.ctx.closePath();
        this.ctx.fill();

        // 左耳朵内部
        this.ctx.fillStyle = '#A855F7';
        this.ctx.beginPath();
        this.ctx.moveTo(centerX - earOffset, topY + 5);
        this.ctx.lineTo(centerX - earOffset - earSize + 4, topY);
        this.ctx.lineTo(centerX - earOffset + 1, topY + 8);
        this.ctx.closePath();
        this.ctx.fill();

        // 右耳朵
        this.ctx.fillStyle = '#7C3AED';
        this.ctx.beginPath();
        this.ctx.moveTo(centerX + earOffset, topY + 3);
        this.ctx.lineTo(centerX + earOffset + earSize, topY - 3);
        this.ctx.lineTo(centerX + earOffset - 3, topY + 10);
        this.ctx.closePath();
        this.ctx.fill();

        // 右耳朵内部
        this.ctx.fillStyle = '#A855F7';
        this.ctx.beginPath();
        this.ctx.moveTo(centerX + earOffset, topY + 5);
        this.ctx.lineTo(centerX + earOffset + earSize - 4, topY);
        this.ctx.lineTo(centerX + earOffset - 1, topY + 8);
        this.ctx.closePath();
        this.ctx.fill();
    }

    drawCatEyes(centerX, eyeY) {
        const eyeSpacing = 9;
        const eyeSize = 3.5;

        // 左眼
        this.ctx.fillStyle = '#0F172A';
        this.ctx.beginPath();
        this.ctx.ellipse(centerX - eyeSpacing, eyeY, eyeSize, eyeSize * 1.3, 0, 0, Math.PI * 2);
        this.ctx.fill();

        // 左眼高光
        this.ctx.fillStyle = '#FFFFFF';
        this.ctx.beginPath();
        this.ctx.arc(centerX - eyeSpacing - 1, eyeY - 1.5, 1.2, 0, Math.PI * 2);
        this.ctx.arc(centerX - eyeSpacing + 1, eyeY + 0.5, 0.6, 0, Math.PI * 2);
        this.ctx.fill();

        // 右眼
        this.ctx.fillStyle = '#0F172A';
        this.ctx.beginPath();
        this.ctx.ellipse(centerX + eyeSpacing, eyeY, eyeSize, eyeSize * 1.3, 0, 0, Math.PI * 2);
        this.ctx.fill();

        // 右眼高光
        this.ctx.fillStyle = '#FFFFFF';
        this.ctx.beginPath();
        this.ctx.arc(centerX + eyeSpacing - 1, eyeY - 1.5, 1.2, 0, Math.PI * 2);
        this.ctx.arc(centerX + eyeSpacing + 1, eyeY + 0.5, 0.6, 0, Math.PI * 2);
        this.ctx.fill();
    }

    drawCatNose(centerX, noseY) {
        this.ctx.fillStyle = '#EC4899';
        this.ctx.beginPath();
        this.ctx.moveTo(centerX, noseY - 1.5);
        this.ctx.lineTo(centerX - 2.5, noseY + 1.5);
        this.ctx.lineTo(centerX + 2.5, noseY + 1.5);
        this.ctx.closePath();
        this.ctx.fill();

        // 鼻子高光
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        this.ctx.beginPath();
        this.ctx.arc(centerX - 0.5, noseY - 0.5, 1, 0, Math.PI * 2);
        this.ctx.fill();
    }

    drawSnakeBody(x, y, index, pulse) {
        const alpha = 1 - (index / this.snake.length) * 0.35;
        const padding = 3;
        const size = this.GRID_SIZE - padding * 2;

        // 发光效果
        this.ctx.shadowColor = this.colors.snake.glow;
        this.ctx.shadowBlur = Math.max(12 - index * 0.25, 4);
        this.ctx.globalAlpha = alpha;

        // 颜色渐变
        const hue = 270 + (index * 1.5);
        const lightness = 70 - (index * 0.8);

        // 底部阴影（3D效果）
        this.ctx.fillStyle = 'rgba(45, 21, 95, 0.4)';
        this.ctx.beginPath();
        this.ctx.roundRect(x + padding + 2, y + padding + 4, size, size, 6);
        this.ctx.fill();

        // 渐变主体
        const gradient = this.ctx.createLinearGradient(x + padding, y + padding, x + padding + size, y + padding + size);
        gradient.addColorStop(0, `hsl(${hue}, 80%, ${lightness}%)`);
        gradient.addColorStop(0.4, `hsl(${hue + 5}, 75%, ${lightness - 5}%)`);
        gradient.addColorStop(1, `hsl(${hue + 10}, 70%, ${lightness - 15}%)`);
        this.ctx.fillStyle = gradient;

        this.ctx.beginPath();
        this.ctx.roundRect(x + padding, y + padding, size, size, 6);
        this.ctx.fill();

        // 顶部高光
        const highlightGradient = this.ctx.createLinearGradient(x + padding, y + padding, x + padding, y + padding + size / 2);
        highlightGradient.addColorStop(0, 'rgba(255, 255, 255, 0.25)');
        highlightGradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
        this.ctx.fillStyle = highlightGradient;
        this.ctx.beginPath();
        this.ctx.roundRect(x + padding, y + padding, size, size / 2, [6, 6, 0, 0]);
        this.ctx.fill();

        // 轮廓
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        this.ctx.lineWidth = 1.5;
        this.ctx.beginPath();
        this.ctx.roundRect(x + padding, y + padding, size, size, 6);
        this.ctx.stroke();

        this.ctx.globalAlpha = 1;
    }

    drawFood() {
        const x = this.food.x * this.GRID_SIZE;
        const y = this.food.y * this.GRID_SIZE;
        const centerX = x + this.GRID_SIZE / 2;
        const centerY = y + this.GRID_SIZE / 2;
        const pulse = Math.sin(this.animationFrame * 0.08) * 2.5;
        const size = this.GRID_SIZE / 2 - 1 + pulse;

        this.ctx.save();

        // 发光效果
        this.ctx.shadowColor = this.colors.food.glow;
        this.ctx.shadowBlur = 30 + pulse * 3;

        // 绘制苹果底部阴影（3D效果）
        this.ctx.fillStyle = 'rgba(120, 53, 15, 0.4)';
        this.ctx.beginPath();
        this.ctx.ellipse(centerX + 2, centerY + 5, size * 0.8, size * 0.4, 0, 0, Math.PI * 2);
        this.ctx.fill();

        // 苹果主体渐变
        const gradient = this.ctx.createRadialGradient(
            centerX - size * 0.3, centerY - size * 0.3, 0,
            centerX, centerY, size + 3
        );
        gradient.addColorStop(0, '#FFFBEB');
        gradient.addColorStop(0.15, '#FFD700');
        gradient.addColorStop(0.4, '#F59E0B');
        gradient.addColorStop(0.75, '#B45309');
        gradient.addColorStop(1, '#78350F');

        this.ctx.fillStyle = gradient;
        this.ctx.beginPath();
        this.ctx.arc(centerX, centerY, size, 0, Math.PI * 2);
        this.ctx.fill();

        // 顶部高光
        const highlightGradient = this.ctx.createRadialGradient(
            centerX - size * 0.3, centerY - size * 0.4, 0,
            centerX - size * 0.3, centerY - size * 0.4, size * 0.5
        );
        highlightGradient.addColorStop(0, 'rgba(255, 255, 255, 0.6)');
        highlightGradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
        this.ctx.fillStyle = highlightGradient;
        this.ctx.beginPath();
        this.ctx.arc(centerX - size * 0.25, centerY - size * 0.3, size * 0.4, 0, Math.PI * 2);
        this.ctx.fill();

        // 苹果柄
        this.drawAppleStem(centerX, centerY, size);

        // 叶子
        this.drawAppleLeaf(centerX, centerY, size);

        // 闪烁星星
        this.drawSparkles(centerX, centerY, size);

        this.ctx.restore();
    }

    drawAppleStem(centerX, centerY, size) {
        this.ctx.save();
        this.ctx.strokeStyle = '#78350F';
        this.ctx.lineWidth = 4;
        this.ctx.lineCap = 'round';
        this.ctx.lineJoin = 'round';

        this.ctx.beginPath();
        this.ctx.moveTo(centerX, centerY - size + 2);
        this.ctx.quadraticCurveTo(centerX + 5, centerY - size - 8, centerX + 2, centerY - size - 12);
        this.ctx.stroke();

        // 柄的高光
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        this.ctx.lineWidth = 1.5;
        this.ctx.beginPath();
        this.ctx.moveTo(centerX - 0.5, centerY - size + 3);
        this.ctx.quadraticCurveTo(centerX + 4, centerY - size - 7, centerX + 1.5, centerY - size - 11);
        this.ctx.stroke();

        this.ctx.restore();
    }

    drawAppleLeaf(centerX, centerY, size) {
        this.ctx.save();
        this.ctx.translate(centerX + 7, centerY - size - 4);
        this.ctx.rotate(Math.PI / 5);

        // 叶子渐变
        const leafGradient = this.ctx.createRadialGradient(0, 0, 0, 0, 0, 8);
        leafGradient.addColorStop(0, '#22C55E');
        leafGradient.addColorStop(1, '#166534');

        this.ctx.fillStyle = leafGradient;
        this.ctx.beginPath();
        this.ctx.ellipse(0, 0, 8, 4, 0, 0, Math.PI * 2);
        this.ctx.fill();

        // 叶脉
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        this.ctx.lineWidth = 1;
        this.ctx.beginPath();
        this.ctx.moveTo(-6, 0);
        this.ctx.lineTo(6, 0);
        this.ctx.moveTo(-3, -1);
        this.ctx.lineTo(-1, -2);
        this.ctx.moveTo(-3, 1);
        this.ctx.lineTo(-1, 2);
        this.ctx.moveTo(3, -1);
        this.ctx.lineTo(1, -2);
        this.ctx.moveTo(3, 1);
        this.ctx.lineTo(1, 2);
        this.ctx.stroke();

        this.ctx.restore();
    }

    drawSparkles(centerX, centerY, size) {
        for (let i = 0; i < 6; i++) {
            const angle = (i / 6) * Math.PI * 2 + this.animationFrame * 0.05;
            const dist = size + 10 + Math.sin(this.animationFrame * 0.1 + i) * 5;
            const sx = centerX + Math.cos(angle) * dist;
            const sy = centerY + Math.sin(angle) * dist;
            const sparkleAlpha = 0.6 + Math.sin(this.animationFrame * 0.15 + i) * 0.35;

            this.ctx.save();
            this.ctx.globalAlpha = sparkleAlpha;
            this.ctx.fillStyle = '#FFD700';
            this.ctx.shadowColor = '#FFD700';
            this.ctx.shadowBlur = 8;
            this.drawStar(sx, sy, 4, 3, 1.2);
            this.ctx.restore();
        }
    }

    drawStar(cx, cy, spikes, outerRadius, innerRadius) {
        let rot = Math.PI / 2 * 3;
        let x = cx;
        let y = cy;
        const step = Math.PI / spikes;

        this.ctx.beginPath();
        this.ctx.moveTo(cx, cy - outerRadius);

        for (let i = 0; i < spikes; i++) {
            x = cx + Math.cos(rot) * outerRadius;
            y = cy + Math.sin(rot) * outerRadius;
            this.ctx.lineTo(x, y);
            rot += step;

            x = cx + Math.cos(rot) * innerRadius;
            y = cy + Math.sin(rot) * innerRadius;
            this.ctx.lineTo(x, y);
            rot += step;
        }

        this.ctx.lineTo(cx, cy - outerRadius);
        this.ctx.closePath();
        this.ctx.fill();
    }

    drawParticles() {
        this.particles.forEach(p => {
            this.ctx.save();
            this.ctx.globalAlpha = p.life;
            this.ctx.fillStyle = p.color;
            this.ctx.shadowColor = p.color;
            this.ctx.shadowBlur = 12;
            this.ctx.beginPath();
            this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            this.ctx.fill();
            this.ctx.restore();
        });
    }

    drawInitialScreen() {
        this.ctx.clearRect(0, 0, this.CANVAS_WIDTH, this.CANVAS_HEIGHT);
        this.drawGrid();

        // 标题文字
        this.ctx.save();
        this.ctx.fillStyle = '#8B5CF6';
        this.ctx.font = 'bold 30px "Segoe UI", sans-serif';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.shadowColor = '#8B5CF6';
        this.ctx.shadowBlur = 30;
        
        // 添加3D效果的文字阴影
        this.ctx.fillStyle = 'rgba(76, 29, 149, 0.5)';
        this.ctx.fillText('CYBER SNAKE', this.CANVAS_WIDTH / 2, this.CANVAS_HEIGHT / 2 - 37);
        
        this.ctx.fillStyle = '#8B5CF6';
        this.ctx.fillText('CYBER SNAKE', this.CANVAS_WIDTH / 2, this.CANVAS_HEIGHT / 2 - 40);

        this.ctx.font = '16px "Segoe UI", sans-serif';
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        this.ctx.shadowBlur = 20;
        this.ctx.shadowColor = '#06B6D4';
        this.ctx.fillText('点击开始游戏', this.CANVAS_WIDTH / 2, this.CANVAS_HEIGHT / 2 + 10);

        this.ctx.restore();
    }

    gameOver() {
        this.isPlaying = false;
        clearInterval(this.gameLoop);
        this.gameLoop = null;

        if (this.score > this.highScore) {
            this.highScore = this.score;
            localStorage.setItem('cyberSnakeHighScore', this.highScore.toString());
            this.updateHighScore();
        }

        this.finalScoreElement.textContent = this.score;
        this.gameOverModal.classList.remove('hidden');
    }

    updateScore() {
        this.scoreElement.textContent = this.score;
    }

    updateHighScore() {
        this.highScoreElement.textContent = this.highScore;
    }

    updateLength() {
        this.lengthElement.textContent = this.snake.length;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new CyberSnake();
});
