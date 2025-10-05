class TrafficSimulator {
  constructor() {
    this.canvas = document.getElementById("gameCanvas");
    if (!this.canvas) {
      console.error("Canvas element not found!");
      return;
    }

    // Ensure canvas has proper dimensions
    this.canvas.width = 800;
    this.canvas.height = 600;

    this.ctx = this.canvas.getContext("2d");
    if (!this.ctx) {
      console.error("Canvas context not available!");
      return;
    }

    console.log(
      "Canvas initialized:",
      this.canvas.width,
      "x",
      this.canvas.height
    );

    this.isRunning = false;
    this.cars = [];
    this.pedestrians = [];
    this.trafficLights = {};
    this.weather = "clear";
    this.crashes = 0;

    this.initializeTrafficLights();
    this.setupEventListeners();
    this.setupNavigationListeners();
    this.gameLoop();
  }

  initializeTrafficLights() {
    // Traffic light states: 'red', 'yellow', 'green'
    this.trafficLights = {
      northSouth: { state: "green", timer: 0, duration: 180 },
      eastWest: { state: "red", timer: 0, duration: 180 },
    };
  }

  setupEventListeners() {
    document
      .getElementById("startBtn")
      .addEventListener("click", () => this.start());
    document
      .getElementById("pauseBtn")
      .addEventListener("click", () => this.pause());
    document
      .getElementById("resetBtn")
      .addEventListener("click", () => this.reset());
    document.getElementById("weather").addEventListener("change", (e) => {
      this.weather = e.target.value;
    });
  }

  setupNavigationListeners() {
    // Simulate button - go to simulation page
    document.getElementById("simulateBtn").addEventListener("click", () => {
      console.log("Simulate button clicked");
      const landingPage = document.getElementById("landingPage");
      const simulationPage = document.getElementById("simulationPage");

      if (landingPage && simulationPage) {
        landingPage.classList.add("hidden");
        simulationPage.classList.remove("hidden");
        console.log("Switched to simulation page");
        this.start(); // Auto-start the simulation
      } else {
        console.error("Landing page or simulation page not found");
      }
    });

    // Back button - return to landing page
    document.getElementById("backBtn").addEventListener("click", () => {
      console.log("Back button clicked");
      const landingPage = document.getElementById("landingPage");
      const simulationPage = document.getElementById("simulationPage");

      if (landingPage && simulationPage) {
        simulationPage.classList.add("hidden");
        landingPage.classList.remove("hidden");
        this.pause(); // Pause the simulation
        this.reset(); // Reset the simulation
      }
    });
  }

  start() {
    this.isRunning = true;
  }

  pause() {
    this.isRunning = false;
  }

  reset() {
    this.isRunning = false;
    this.cars = [];
    this.pedestrians = [];
    this.crashes = 0;
    this.initializeTrafficLights();
    this.updateStats();
  }

  updateStats() {
    document.getElementById("carCount").textContent = this.cars.length;
    document.getElementById("crashCount").textContent = this.crashes;
    document.getElementById("pedCount").textContent = this.pedestrians.length;
  }

  drawRoad() {
    const ctx = this.ctx;

    // Clear canvas with grass color
    ctx.fillStyle = "#2d5a27";
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    // Debug: Draw a test rectangle to ensure canvas is working
    ctx.fillStyle = "#ff0000";
    ctx.fillRect(10, 10, 50, 30);
    ctx.fillStyle = "#ffffff";
    ctx.font = "16px Arial";
    ctx.fillText("TEST", 15, 30);

    // Draw main roads
    ctx.fillStyle = "#333";

    // Horizontal road
    ctx.fillRect(0, 250, this.canvas.width, 100);

    // Vertical road
    ctx.fillRect(350, 0, 100, this.canvas.height);

    // Road markings
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 10]);

    // Horizontal center line
    ctx.beginPath();
    ctx.moveTo(0, 300);
    ctx.lineTo(this.canvas.width, 300);
    ctx.stroke();

    // Vertical center line
    ctx.beginPath();
    ctx.moveTo(400, 0);
    ctx.lineTo(400, this.canvas.height);
    ctx.stroke();

    ctx.setLineDash([]);

    // Draw stop lines
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 4;

    // Stop lines for east-west traffic
    ctx.beginPath();
    ctx.moveTo(320, 260); // West approach stop line
    ctx.lineTo(320, 290);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(480, 310); // East approach stop line
    ctx.lineTo(480, 340);
    ctx.stroke();

    // Stop lines for north-south traffic
    ctx.beginPath();
    ctx.moveTo(360, 220); // North approach stop line
    ctx.lineTo(390, 220);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(410, 380); // South approach stop line
    ctx.lineTo(440, 380);
    ctx.stroke();
  }

  drawTrafficLights() {
    const ctx = this.ctx;
    const lightSize = 12;

    // Traffic light positions - one at each corner controlling specific direction
    const lights = [
      { x: 400, y: 180, direction: "northSouth", for: "north" }, // Top center - for cars coming from north
      { x: 320, y: 300, direction: "eastWest", for: "west" }, // Left center - for cars coming from west
      { x: 480, y: 300, direction: "eastWest", for: "east" }, // Right center - for cars coming from east
      { x: 400, y: 420, direction: "northSouth", for: "south" }, // Bottom center - for cars coming from south
    ];

    lights.forEach((light) => {
      const state = this.trafficLights[light.direction].state;

      // Light pole
      ctx.fillStyle = "#444";
      ctx.fillRect(light.x - 5, light.y - 45, 10, 90);

      // Light box (taller for 3 lights)
      ctx.fillStyle = "#222";
      ctx.fillRect(light.x - 18, light.y - 35, 36, 70);

      // Draw all three lights
      const lightPositions = [
        { y: light.y - 20, color: "red" }, // Top light
        { y: light.y, color: "yellow" }, // Middle light
        { y: light.y + 20, color: "green" }, // Bottom light
      ];

      lightPositions.forEach((lightPos) => {
        // Light is bright if it matches current state, dim otherwise
        if (lightPos.color === state) {
          ctx.fillStyle =
            lightPos.color === "red"
              ? "#ff0000"
              : lightPos.color === "yellow"
              ? "#ffff00"
              : "#00ff00";
        } else {
          ctx.fillStyle =
            lightPos.color === "red"
              ? "#440000"
              : lightPos.color === "yellow"
              ? "#444400"
              : "#004400";
        }

        ctx.beginPath();
        ctx.arc(light.x, lightPos.y, lightSize, 0, Math.PI * 2);
        ctx.fill();

        // Light border
        ctx.strokeStyle = "#000";
        ctx.lineWidth = 1;
        ctx.stroke();
      });
    });
  }

  updateTrafficLights() {
    Object.keys(this.trafficLights).forEach((direction) => {
      const light = this.trafficLights[direction];
      light.timer++;

      if (light.timer >= light.duration) {
        light.timer = 0;

        if (light.state === "green") {
          light.state = "yellow";
          light.duration = 60; // Yellow duration
        } else if (light.state === "yellow") {
          light.state = "red";
          light.duration = 180; // Red duration
        } else {
          light.state = "green";
          light.duration = 180; // Green duration
          // Cars don't honk when light turns green - they wait patiently
        }
      }
    });
  }

  isCarWaitingAtLight(car, direction) {
    // Check if car is waiting at the light that just turned green
    const tolerance = 50;

    if (direction === "northSouth") {
      return (
        (car.y > 200 && car.y < 250 && Math.abs(car.x - 400) < tolerance) ||
        (car.y > 350 && car.y < 400 && Math.abs(car.x - 400) < tolerance)
      );
    } else {
      return (
        (car.x > 300 && car.x < 350 && Math.abs(car.y - 300) < tolerance) ||
        (car.x > 450 && car.x < 500 && Math.abs(car.y - 300) < tolerance)
      );
    }
  }

  spawnCar() {
    if (Math.random() < 0.008) {
      // 0.8% chance per frame - reduced to prevent traffic jams
      const spawnPoints = [
        { x: 0, y: 275, direction: "east" },
        { x: 800, y: 325, direction: "west" },
        { x: 375, y: 0, direction: "south" },
        { x: 425, y: 600, direction: "north" },
      ];

      const spawn = spawnPoints[Math.floor(Math.random() * spawnPoints.length)];
      this.cars.push(new Car(spawn.x, spawn.y, spawn.direction, this.weather));
    }
  }

  spawnPedestrian() {
    if (Math.random() < 0.005) {
      // 0.5% chance per frame
      const crossings = [
        { x: 320, y: 250, direction: "south" },
        { x: 480, y: 250, direction: "south" },
        { x: 350, y: 220, direction: "east" },
        { x: 350, y: 380, direction: "east" },
      ];

      const crossing = crossings[Math.floor(Math.random() * crossings.length)];
      this.pedestrians.push(
        new Pedestrian(crossing.x, crossing.y, crossing.direction)
      );
    }
  }

  updateCars() {
    for (let i = this.cars.length - 1; i >= 0; i--) {
      const car = this.cars[i];
      car.update(this.trafficLights, this.cars, this.pedestrians);

      // Remove cars that are off-screen
      if (car.x < -50 || car.x > 850 || car.y < -50 || car.y > 650) {
        this.cars.splice(i, 1);
      }
    }
  }

  updatePedestrians() {
    for (let i = this.pedestrians.length - 1; i >= 0; i--) {
      const ped = this.pedestrians[i];
      ped.update();

      // Remove pedestrians that finished crossing
      if (ped.isOffScreen()) {
        this.pedestrians.splice(i, 1);
      }
    }
  }

  checkCollisions() {
    for (let i = 0; i < this.cars.length; i++) {
      for (let j = i + 1; j < this.cars.length; j++) {
        if (this.cars[i].collidesWith(this.cars[j])) {
          this.cars[i].crash();
          this.cars[j].crash();
          this.crashes++;
        }
      }

      // Check car-pedestrian collisions
      for (let ped of this.pedestrians) {
        if (this.cars[i].collidesWithPedestrian(ped)) {
          this.cars[i].crashIntoPedestrian();
          ped.scared = true;
        }
      }
    }
  }

  drawWeatherEffects() {
    const ctx = this.ctx;

    if (this.weather === "rain") {
      ctx.strokeStyle = "rgba(173, 216, 230, 0.6)";
      ctx.lineWidth = 1;

      for (let i = 0; i < 100; i++) {
        const x = Math.random() * this.canvas.width;
        const y =
          (Date.now() * 0.01 + Math.random() * 1000) % this.canvas.height;

        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - 5, y + 10);
        ctx.stroke();
      }
    } else if (this.weather === "fog") {
      ctx.fillStyle = "rgba(200, 200, 200, 0.3)";
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    } else if (this.weather === "snow") {
      ctx.fillStyle = "rgba(255, 255, 255, 0.8)";

      for (let i = 0; i < 50; i++) {
        const x = Math.random() * this.canvas.width;
        const y =
          (Date.now() * 0.005 + Math.random() * 1000) % this.canvas.height;

        ctx.beginPath();
        ctx.arc(x, y, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  gameLoop() {
    if (!this.canvas || !this.ctx) {
      console.error("Canvas or context not available in game loop");
      return;
    }

    // Clear and draw background
    this.drawRoad();

    if (this.isRunning) {
      // Update game state
      this.updateTrafficLights();
      this.spawnCar();
      this.spawnPedestrian();
      this.updateCars();
      this.updatePedestrians();
      this.checkCollisions();
    }

    // Draw everything
    this.drawTrafficLights();

    // Draw cars
    this.cars.forEach((car) => car.draw(this.ctx));

    // Draw pedestrians
    this.pedestrians.forEach((ped) => ped.draw(this.ctx));

    // Draw weather effects
    this.drawWeatherEffects();

    // Update UI
    this.updateStats();

    requestAnimationFrame(() => this.gameLoop());
  }
}
class Car {
  constructor(x, y, direction, weather) {
    this.x = x;
    this.y = y;
    this.direction = direction;
    this.speed = this.getSpeedForWeather(weather);
    this.baseSpeed = this.speed;
    this.width = 30;
    this.height = 15;
    this.color = this.getRandomColor();
    this.crashed = false;
    this.hitPedestrian = false;
    this.crashTimer = 0;
    this.honking = false;
    this.honkTimer = 0;
    this.driftAmount = 0; // No drift - stay in lane
    // Remove personality - all cars behave the same
  }

  getSpeedForWeather(weather) {
    const baseSpeed = 2; // Same speed for all cars
    switch (weather) {
      case "rain":
        return baseSpeed * 0.7;
      case "fog":
        return baseSpeed * 0.5;
      case "snow":
        return baseSpeed * 0.4;
      default:
        return baseSpeed;
    }
  }

  getRandomColor() {
    const colors = [
      "#ff4444",
      "#4444ff",
      "#44ff44",
      "#ffff44",
      "#ff44ff",
      "#44ffff",
      "#ffffff",
      "#000000",
    ];
    return colors[Math.floor(Math.random() * colors.length)];
  }

  update(trafficLights, allCars, pedestrians) {
    // Handle different types of crashes
    if (this.crashed && !this.hitPedestrian) {
      this.speed *= 0.95; // Gradually slow down after car crash
      return;
    }

    if (this.hitPedestrian) {
      this.crashTimer++;
      if (this.crashTimer < 180) {
        // 3 seconds at 60fps = 180 frames
        return; // Stop for 3 seconds
      } else {
        // Resume normal driving after 3 seconds
        this.hitPedestrian = false;
        this.crashed = false;
        this.crashTimer = 0;
        this.color = this.getRandomColor(); // Reset color
      }
    }

    // Update honking
    if (this.honking) {
      this.honkTimer--;
      if (this.honkTimer <= 0) {
        this.honking = false;
      }
    }

    // Check for obstacles
    const canMove = this.canMoveForward(trafficLights, allCars, pedestrians);

    if (canMove) {
      this.moveForward();
    } else {
      // Only honk if stuck due to other cars, NOT due to red lights
      if (!this.isStoppedByRedLight(trafficLights) && Math.random() < 0.05) {
        this.honk();
      }
    }
  }

  canMoveForward(trafficLights, allCars, pedestrians) {
    // First check for cars ahead - this handles queuing behind other cars
    if (this.isCarAhead(allCars)) {
      return false;
    }

    // Check for pedestrians
    if (this.isPedestrianAhead(pedestrians)) {
      return false;
    }

    // Finally check traffic lights - this allows cars to approach stop line
    if (!this.canPassTrafficLight(trafficLights)) {
      return false;
    }

    return true;
  }

  isStoppedByRedLight(trafficLights) {
    // Stop line positions (where the white lines are drawn)
    const stopLines = {
      east: 320, // West approach stop line x-coordinate
      west: 480, // East approach stop line x-coordinate
      south: 220, // North approach stop line y-coordinate
      north: 380, // South approach stop line y-coordinate
    };

    // Check if car is approaching a red light and should stop at the stop line
    if (this.direction === "east" && this.x < stopLines.east - 15) {
      return trafficLights.eastWest.state === "red";
    }

    if (this.direction === "west" && this.x > stopLines.west + 15) {
      return trafficLights.eastWest.state === "red";
    }

    if (this.direction === "south" && this.y < stopLines.south - 15) {
      return trafficLights.northSouth.state === "red";
    }

    if (this.direction === "north" && this.y > stopLines.north + 15) {
      return trafficLights.northSouth.state === "red";
    }

    return false;
  }

  canPassTrafficLight(trafficLights) {
    // Stop line positions (where the white lines are drawn)
    const stopLines = {
      east: 320, // West approach stop line x-coordinate
      west: 480, // East approach stop line x-coordinate
      south: 220, // North approach stop line y-coordinate
      north: 380, // South approach stop line y-coordinate
    };

    // Cars approaching from the east (moving right) - stop at west approach line
    if (this.direction === "east" && this.x < stopLines.east - 15) {
      return trafficLights.eastWest.state === "green";
    }

    // Cars approaching from the west (moving left) - stop at east approach line
    if (this.direction === "west" && this.x > stopLines.west + 15) {
      return trafficLights.eastWest.state === "green";
    }

    // Cars approaching from the north (moving down) - stop at north approach line
    if (this.direction === "south" && this.y < stopLines.south - 15) {
      return trafficLights.northSouth.state === "green";
    }

    // Cars approaching from the south (moving up) - stop at south approach line
    if (this.direction === "north" && this.y > stopLines.north + 15) {
      return trafficLights.northSouth.state === "green";
    }

    // If car is at or past the stop line, let it pass through intersection
    return true;
  }

  isCarAhead(allCars) {
    const safeDistance = 60; // Increased safe distance to prevent traffic jams

    for (let car of allCars) {
      if (car === this) continue;

      const distance = this.getDistanceToOtherCar(car);
      if (
        distance < safeDistance &&
        this.isInSameLane(car) &&
        this.isCarInFront(car)
      ) {
        return true;
      }
    }
    return false;
  }

  isCarInFront(otherCar) {
    switch (this.direction) {
      case "east":
        return otherCar.x > this.x; // Other car is to the right (ahead)
      case "west":
        return otherCar.x < this.x; // Other car is to the left (ahead)
      case "south":
        return otherCar.y > this.y; // Other car is below (ahead)
      case "north":
        return otherCar.y < this.y; // Other car is above (ahead)
      default:
        return false;
    }
  }

  isPedestrianAhead(pedestrians) {
    for (let ped of pedestrians) {
      const distance = Math.sqrt((this.x - ped.x) ** 2 + (this.y - ped.y) ** 2);
      if (distance < 40) {
        return true;
      }
    }
    return false;
  }

  getDistanceToOtherCar(otherCar) {
    return Math.sqrt((this.x - otherCar.x) ** 2 + (this.y - otherCar.y) ** 2);
  }

  isInSameLane(otherCar) {
    const tolerance = 30;

    if (this.direction === "east" || this.direction === "west") {
      return Math.abs(this.y - otherCar.y) < tolerance;
    } else {
      return Math.abs(this.x - otherCar.x) < tolerance;
    }
  }

  moveForward() {
    // Cars stay perfectly in their lanes
    switch (this.direction) {
      case "east":
        this.x += this.speed;
        this.y = 275; // East lane center
        break;
      case "west":
        this.x -= this.speed;
        this.y = 325; // West lane center
        break;
      case "south":
        this.y += this.speed;
        this.x = 375; // South lane center
        break;
      case "north":
        this.y -= this.speed;
        this.x = 425; // North lane center
        break;
    }
  }

  keepInLane(currentPos, laneCenter) {
    const maxDrift = 15; // Maximum distance from lane center
    const minPos = laneCenter - maxDrift;
    const maxPos = laneCenter + maxDrift;

    return Math.max(minPos, Math.min(maxPos, currentPos));
  }

  honk() {
    this.honking = true;
    this.honkTimer = 30; // Honk for 30 frames
  }

  crash() {
    this.crashed = true;
    this.color = "#ff0000"; // Turn red when crashed
  }

  crashIntoPedestrian() {
    this.hitPedestrian = true;
    this.crashed = true;
    this.crashTimer = 0;
    this.color = "#ff0000"; // Turn red when hit pedestrian
  }

  collidesWith(otherCar) {
    const distance = this.getDistanceToOtherCar(otherCar);
    return distance < 25 && !this.crashed && !otherCar.crashed;
  }

  collidesWithPedestrian(pedestrian) {
    const distance = Math.sqrt(
      (this.x - pedestrian.x) ** 2 + (this.y - pedestrian.y) ** 2
    );
    return distance < 20 && !this.crashed;
  }

  draw(ctx) {
    ctx.save();

    // Move to car position
    ctx.translate(this.x, this.y);

    // Rotate based on direction
    switch (this.direction) {
      case "east":
        ctx.rotate(0);
        break;
      case "west":
        ctx.rotate(Math.PI);
        break;
      case "south":
        ctx.rotate(Math.PI / 2);
        break;
      case "north":
        ctx.rotate(-Math.PI / 2);
        break;
    }

    // Draw car body
    ctx.fillStyle = this.crashed ? "#ff0000" : this.color;
    ctx.fillRect(-this.width / 2, -this.height / 2, this.width, this.height);

    // Draw car outline
    ctx.strokeStyle = "#000";
    ctx.lineWidth = 2;
    ctx.strokeRect(-this.width / 2, -this.height / 2, this.width, this.height);

    // Draw windows
    ctx.fillStyle = "#87CEEB";
    ctx.fillRect(
      -this.width / 2 + 3,
      -this.height / 2 + 2,
      this.width - 6,
      this.height - 4
    );

    // Draw honking effect
    if (this.honking) {
      ctx.strokeStyle = "#ffff00";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(this.width / 2 + 10, 0, 15, 0, Math.PI * 2);
      ctx.stroke();

      // Draw "HONK!" text
      ctx.fillStyle = "#ffff00";
      ctx.font = "12px Arial";
      ctx.fillText("HONK!", this.width / 2 + 20, -5);
    }

    ctx.restore();
  }
}

class Pedestrian {
  constructor(x, y, direction) {
    this.x = x;
    this.y = y;
    this.direction = direction;
    this.speed = 1 + Math.random() * 0.5;
    this.scared = false;
    this.color = this.getRandomColor();
  }

  getRandomColor() {
    const colors = [
      "#ff6b6b",
      "#4ecdc4",
      "#45b7d1",
      "#96ceb4",
      "#ffeaa7",
      "#dda0dd",
    ];
    return colors[Math.floor(Math.random() * colors.length)];
  }

  update() {
    if (this.scared) {
      this.speed *= 1.5; // Run when scared
    }

    switch (this.direction) {
      case "east":
        this.x += this.speed;
        break;
      case "west":
        this.x -= this.speed;
        break;
      case "south":
        this.y += this.speed;
        break;
      case "north":
        this.y -= this.speed;
        break;
    }
  }

  isOffScreen() {
    return this.x < -20 || this.x > 820 || this.y < -20 || this.y > 620;
  }

  draw(ctx) {
    // Draw pedestrian as a circle
    ctx.fillStyle = this.scared ? "#ff0000" : this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, 8, 0, Math.PI * 2);
    ctx.fill();

    // Draw outline
    ctx.strokeStyle = "#000";
    ctx.lineWidth = 1;
    ctx.stroke();

    // Draw scared effect
    if (this.scared) {
      ctx.strokeStyle = "#ff0000";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.x, this.y, 15, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

// Cursor Splash Effect
class CursorSplash {
  constructor() {
    this.splashContainer = document.getElementById("cursor-splash");
    this.customCursor = null;
    this.init();
  }

  init() {
    // Create custom cursor
    this.createCustomCursor();

    // Add event listeners
    document.addEventListener("mousemove", (e) => this.updateCursor(e));
    document.addEventListener("click", (e) => this.createSplash(e));
    document.addEventListener("mousedown", () => this.cursorClick(true));
    document.addEventListener("mouseup", () => this.cursorClick(false));

    // Hide cursor on landing page
    const landingPage = document.getElementById("landingPage");
    if (landingPage) {
      landingPage.style.cursor = "none";
    }
  }

  createCustomCursor() {
    this.customCursor = document.createElement("div");
    this.customCursor.className = "custom-cursor";
    document.body.appendChild(this.customCursor);
  }

  updateCursor(e) {
    if (this.customCursor) {
      this.customCursor.style.left = e.clientX + "px";
      this.customCursor.style.top = e.clientY + "px";
    }
  }

  cursorClick(isClicking) {
    if (this.customCursor) {
      if (isClicking) {
        this.customCursor.classList.add("clicking");
      } else {
        this.customCursor.classList.remove("clicking");
      }
    }
  }

  createSplash(e) {
    // Create ripple effect
    const ripple = document.createElement("div");
    ripple.className = "splash-ripple";
    ripple.style.left = e.clientX + "px";
    ripple.style.top = e.clientY + "px";

    this.splashContainer.appendChild(ripple);

    // Create particles
    this.createParticles(e.clientX, e.clientY);

    // Remove ripple after animation
    setTimeout(() => {
      if (ripple.parentNode) {
        ripple.parentNode.removeChild(ripple);
      }
    }, 800);
  }

  createParticles(x, y) {
    const particleContainer = document.createElement("div");
    particleContainer.className = "splash-particles";
    particleContainer.style.left = x + "px";
    particleContainer.style.top = y + "px";

    // Create 8 particles in different directions
    for (let i = 0; i < 8; i++) {
      const particle = document.createElement("div");
      particle.className = "splash-particle";

      // Calculate random direction and distance
      const angle = i * 45 + Math.random() * 30 - 15; // Spread particles
      const distance = 50 + Math.random() * 50; // Random distance
      const dx = Math.cos((angle * Math.PI) / 180) * distance;
      const dy = Math.sin((angle * Math.PI) / 180) * distance;

      particle.style.setProperty("--dx", dx + "px");
      particle.style.setProperty("--dy", dy + "px");

      // Random delay for more organic feel
      particle.style.animationDelay = Math.random() * 0.1 + "s";

      particleContainer.appendChild(particle);
    }

    this.splashContainer.appendChild(particleContainer);

    // Remove particles after animation
    setTimeout(() => {
      if (particleContainer.parentNode) {
        particleContainer.parentNode.removeChild(particleContainer);
      }
    }, 1000);
  }
}

// Initialize the simulation when the page loads
document.addEventListener("DOMContentLoaded", () => {
  new TrafficSimulator();

  // Initialize prism background
  const landingPage = document.getElementById("landingPage");
  if (landingPage) {
    new PrismBackground(landingPage, {
      height: 3.5,
      baseWidth: 5.5,
      animationType: "3drotate",
      glow: 1.2,
      noise: 0.3,
      scale: 2.8,
      hueShift: 0.5,
      colorFrequency: 1.2,
      timeScale: 0.3,
    });
  }

  // new CursorSplash(); // Disabled temporarily
});
