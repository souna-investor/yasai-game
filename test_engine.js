import Matter from 'matter-js';
const { Engine, World, Bodies, Body } = Matter;

const engine = Engine.create();
const veg = Bodies.circle(200, 50, 15, { isStatic: true, density: 0.225 });
World.add(engine.world, [veg]);

console.log("Before click: mass =", veg.mass, "y =", veg.position.y);
Body.setStatic(veg, false);
console.log("After setStatic: mass =", veg.mass, "y =", veg.position.y);

for (let i = 0; i < 10; i++) {
    Engine.update(engine, 1000 / 60);
    console.log("Frame", i, "y =", veg.position.y, "vy =", veg.velocity.y);
}
