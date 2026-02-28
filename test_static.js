const Matter = require('matter-js');
const body = Matter.Bodies.circle(100, 100, 15, { isStatic: true, density: 10 });
console.log("Initial isStatic:", body.isStatic, "density:", body.density, "mass:", body.mass);
Matter.Body.setStatic(body, false);
console.log("After setStatic(false): isStatic:", body.isStatic, "density:", body.density, "mass:", body.mass);
