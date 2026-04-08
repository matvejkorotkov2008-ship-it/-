const stage = document.getElementById("stage");
const gravityReadout = document.getElementById("gravityReadout");
const sensorButton = document.getElementById("sensorButton");

const shapes = Array.from(document.querySelectorAll(".shape")).map((element, index) => {
  const size = Number(element.dataset.size) || 110;
  return {
    element,
    shadow: element.querySelector(".shadow"),
    xRatio: Number(element.dataset.x) / 100,
    yRatio: Number(element.dataset.y) / 100,
    size,
    x: 0,
    y: 0,
    vx: Number(element.dataset.vx) || 0,
    vy: Number(element.dataset.vy) || 0,
    rx: Math.random() * 180,
    ry: Math.random() * 180,
    rz: Math.random() * 180,
    vrx: 0.2 + Math.random() * 0.45 + index * 0.02,
    vry: 0.3 + Math.random() * 0.55,
    vrz: 0.15 + Math.random() * 0.42
  };
});

const gravity = { x: 0, y: 0.24 };
const pointerGravity = { x: 0, y: 0.24 };
let sensorActive = false;

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function resizeScene() {
  const bounds = stage.getBoundingClientRect();
  shapes.forEach((shape) => {
    shape.element.style.width = `${shape.size}px`;
    shape.element.style.height = `${shape.size}px`;
    shape.x = shape.xRatio * Math.max(0, bounds.width - shape.size);
    shape.y = shape.yRatio * Math.max(0, bounds.height - shape.size);
  });
}

function updateGravityDisplay() {
  gravityReadout.textContent = `x ${gravity.x.toFixed(2)} / y ${gravity.y.toFixed(2)}`;
}

function usePointerFallback(clientX, clientY) {
  const rect = stage.getBoundingClientRect();
  const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
  const ny = ((clientY - rect.top) / rect.height) * 2 - 1;
  pointerGravity.x = clamp(nx * 0.45, -0.45, 0.45);
  pointerGravity.y = clamp(ny * 0.45, -0.45, 0.45);
  if (!sensorActive) {
    gravity.x = pointerGravity.x;
    gravity.y = pointerGravity.y;
    updateGravityDisplay();
  }
}

function handleOrientation(event) {
  const tiltX = clamp((event.gamma || 0) / 45, -1, 1);
  const tiltY = clamp((event.beta || 0) / 45, -1, 1);
  gravity.x = tiltX * 0.5;
  gravity.y = tiltY * 0.5;
  sensorActive = true;
  sensorButton.textContent = "Управление наклоном активно";
  sensorButton.disabled = true;
  updateGravityDisplay();
}

async function activateSensors() {
  try {
    if (typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission === "function") {
      const permission = await DeviceOrientationEvent.requestPermission();
      if (permission !== "granted") {
        sensorButton.textContent = "Доступ к сенсорам не выдан";
        return;
      }
    }

    window.addEventListener("deviceorientation", handleOrientation, true);
    sensorButton.textContent = "Наклони телефон";
  } catch (error) {
    sensorButton.textContent = "Сенсоры недоступны";
    console.error(error);
  }
}

function animate() {
  const bounds = stage.getBoundingClientRect();

  shapes.forEach((shape) => {
    shape.vx += gravity.x * 0.12;
    shape.vy += gravity.y * 0.12;
    shape.vx *= 0.992;
    shape.vy *= 0.992;

    shape.x += shape.vx;
    shape.y += shape.vy;

    const maxX = bounds.width - shape.size;
    const maxY = bounds.height - shape.size;

    if (shape.x <= 0) {
      shape.x = 0;
      shape.vx *= -0.86;
      shape.vry *= -1;
    }
    if (shape.x >= maxX) {
      shape.x = maxX;
      shape.vx *= -0.86;
      shape.vry *= -1;
    }
    if (shape.y <= 0) {
      shape.y = 0;
      shape.vy *= -0.86;
      shape.vrx *= -1;
    }
    if (shape.y >= maxY) {
      shape.y = maxY;
      shape.vy *= -0.84;
      shape.vrx *= -1;
    }

    shape.rx += shape.vrx + shape.vy * 0.22;
    shape.ry += shape.vry + shape.vx * 0.22;
    shape.rz += shape.vrz + (shape.vx + shape.vy) * 0.08;

    const lift = Math.abs(shape.vx) + Math.abs(shape.vy);
    const z = 20 + lift * 14;

    shape.element.style.transform =
      `translate3d(${shape.x}px, ${shape.y}px, ${z}px) ` +
      `rotateX(${shape.rx}deg) rotateY(${shape.ry}deg) rotateZ(${shape.rz}deg)`;

    if (shape.shadow) {
      const scale = clamp(1.05 - lift * 0.03, 0.72, 1.1);
      const opacity = clamp(0.32 + lift * 0.06, 0.22, 0.5);
      shape.shadow.style.transform = `translateX(-50%) scale(${scale})`;
      shape.shadow.style.opacity = `${opacity}`;
    }
  });

  requestAnimationFrame(animate);
}

window.addEventListener("resize", resizeScene);
window.addEventListener("mousemove", (event) => usePointerFallback(event.clientX, event.clientY));
stage.addEventListener("touchmove", (event) => {
  const touch = event.touches[0];
  if (touch) {
    usePointerFallback(touch.clientX, touch.clientY);
  }
}, { passive: true });
sensorButton.addEventListener("click", activateSensors);

resizeScene();
updateGravityDisplay();
requestAnimationFrame(animate);
