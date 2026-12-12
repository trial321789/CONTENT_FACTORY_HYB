import * as THREE from 'three';

// =====================================================
// FOX CHARACTER RIG
// A reusable stylized fox with a procedural animation
// controller: walk, idle, sit, look, blink, ears, tail,
// happy and surprised reactions.
// The controller is driven by timeline time, so it is
// fully deterministic and works while scrubbing.
// =====================================================

const material = (color, options = {}) =>
    new THREE.MeshStandardMaterial({
        color,
        roughness: 0.78,
        metalness: 0,
        ...options
    });

const outline = (mesh, scale = 1.06, color = 0x1f130d) => {

    const shell = new THREE.Mesh(
        mesh.geometry,
        new THREE.MeshBasicMaterial({ color, side: THREE.BackSide })
    );

    shell.scale.setScalar(scale);

    mesh.add(shell);

    return mesh;
};

const ball = (parent, material, position, scale, segments = 18) => {

    const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(1, segments, Math.max(8, segments - 4)),
        material
    );

    mesh.position.set(...position);
    mesh.scale.set(...scale);

    parent.add(mesh);

    return mesh;
};

export function createFox() {

    const group = new THREE.Group();
    group.name = 'Little Fox';

    const state = {
        travel: 0,
        walk: 0,
        sit: 0,
        lookYaw: 0,
        lookPitch: 0,
        happy: 0,
        surprised: 0,
        wag: 0
    };

    const orange = material(0xe07f38);
    const orangeLight = material(0xef934d);
    const cream = material(0xffe3c0);
    const dark = material(0x2a1a14);
    const eyeMaterial = new THREE.MeshStandardMaterial({
        color: 0x120d10,
        roughness: 0.25
    });
    const white = new THREE.MeshBasicMaterial({ color: 0xffffff });

    // ---------- body ----------

    const body = new THREE.Group();
    body.position.y = 0.62;
    group.add(body);

    const torso = ball(body, orange, [0, 0, 0], [0.52, 0.44, 0.38], 22);
    outline(torso);

    const chest = ball(body, cream, [0.1, -0.08, 0.24], [0.27, 0.3, 0.14]);
    outline(chest, 1.02, 0x3a281c);

    // ---------- head ----------

    const headPivot = new THREE.Group();
    headPivot.position.set(0.34, 0.42, 0.02);
    body.add(headPivot);

    const head = ball(headPivot, orange, [0.06, 0.14, 0], [0.36, 0.33, 0.31], 22);
    outline(head);

    const forehead = ball(headPivot, orangeLight, [0.08, 0.3, 0.04], [0.26, 0.16, 0.22]);
    forehead.rotation.z = -0.25;

    const muzzle = ball(headPivot, cream, [0.3, 0.02, 0.16], [0.19, 0.13, 0.14]);
    outline(muzzle, 1.03, 0x3a281c);

    const nose = ball(headPivot, dark, [0.46, 0.04, 0.25], [0.06, 0.05, 0.05], 10);

    // ---------- eyes ----------

    const eyes = [-1, 1].map(side => {

        const eye = ball(
            headPivot,
            eyeMaterial,
            [0.26 + side * 0.12, 0.18, 0.24],
            [0.05, 0.062, 0.035],
            12
        );

        const sparkle = new THREE.Mesh(
            new THREE.SphereGeometry(0.014, 8, 6),
            white
        );
        sparkle.position.set(0.265 + side * 0.12, 0.195, 0.275);
        headPivot.add(sparkle);

        eye.userData.sparkle = sparkle;

        return eye;
    });

    // ---------- ears ----------

    const ears = [-1, 1].map(side => {

        const earPivot = new THREE.Group();
        earPivot.position.set(0.1 + side * 0.2, 0.4, -0.02);
        headPivot.add(earPivot);

        const ear = new THREE.Mesh(
            new THREE.ConeGeometry(0.115, 0.34, 5),
            orange
        );
        ear.position.y = 0.15;
        ear.rotation.z = side * -0.2;
        earPivot.add(ear);

        const inner = new THREE.Mesh(
            new THREE.ConeGeometry(0.06, 0.2, 5),
            material(0x5b2930)
        );
        inner.position.set(0, 0.13, 0.05);
        inner.rotation.z = side * -0.2;
        earPivot.add(inner);

        earPivot.userData.side = side;

        return earPivot;
    });

    // ---------- tail ----------

    const tailPivot = new THREE.Group();
    tailPivot.position.set(-0.46, 0.12, -0.08);
    body.add(tailPivot);

    const tail = ball(tailPivot, orange, [-0.32, 0.16, 0], [0.4, 0.2, 0.22]);
    tail.rotation.z = -0.5;
    outline(tail);

    const tailTip = ball(tailPivot, cream, [-0.6, 0.3, 0.02], [0.16, 0.11, 0.12]);

    // ---------- legs ----------

    const legMaterial = orange;
    const pawMaterial = cream;

    const legs = [
        { x: 0.3, z: 0.18, front: true, side: 1 },
        { x: 0.3, z: -0.18, front: true, side: -1 },
        { x: -0.3, z: 0.18, front: false, side: 1 },
        { x: -0.3, z: -0.18, front: false, side: -1 }
    ].map(def => {

        const pivot = new THREE.Group();
        pivot.position.set(def.x, -0.28, def.z);
        body.add(pivot);

        const upper = new THREE.Mesh(
            new THREE.CapsuleGeometry(0.075, 0.22, 4, 8),
            legMaterial
        );
        upper.position.y = -0.16;
        pivot.add(upper);

        const paw = ball(pivot, pawMaterial, [0.04, -0.36, 0.02], [0.11, 0.08, 0.12], 12);

        pivot.userData = def;

        return pivot;
    });

    group.scale.setScalar(0.92);

    // ---------- procedural animation ----------

    const clamp01 = value => Math.min(1, Math.max(0, value));

    const update = time => {

        const walkAmount = clamp01(state.walk);
        const phase = state.travel * 9.5;

        const bob = Math.abs(Math.sin(phase)) * 0.05 * walkAmount;
        const breath = Math.sin(time * 1.7) * 0.012;

        body.position.y = 0.62 + bob - state.sit * 0.12 + state.happy * Math.abs(Math.sin(time * 5)) * 0.03;
        body.rotation.x = state.sit * -0.32 + state.surprised * 0.12;
        body.rotation.z = Math.sin(time * 2.1) * 0.015 + state.happy * Math.sin(time * 5) * 0.03;

        body.scale.setScalar(1 + breath + state.surprised * 0.03);

        headPivot.rotation.y = state.lookYaw;
        headPivot.rotation.x = -state.lookPitch + Math.sin(phase * 2) * 0.02 * walkAmount;
        headPivot.rotation.z = state.happy * Math.sin(time * 5) * 0.08;

        legs.forEach(leg => {

            const { front, side } = leg.userData;

            const swing =
                Math.sin(phase + (front ? 0 : Math.PI) + (side > 0 ? 0 : Math.PI)) *
                0.55 * walkAmount;

            const idle = Math.sin(time * 1.6 + leg.position.z * 4) * 0.02;

            leg.rotation.x = swing + idle;

            if (!front) {
                leg.scale.y = 1 - state.sit * 0.35;
                leg.rotation.x += state.sit * 0.5;
            } else {
                leg.rotation.x -= state.sit * 0.35;
            }
        });

        const wagSpeed = 3 + state.happy * 6 + state.wag * 4;

        tailPivot.rotation.y =
            Math.sin(time * wagSpeed) * (0.14 + state.happy * 0.3);
        tailPivot.rotation.z =
            -0.1 + Math.sin(time * wagSpeed * 0.5) * 0.05 + state.surprised * 0.25;

        ears.forEach(ear => {

            const side = ear.userData.side;

            ear.rotation.z =
                side * -0.08 +
                Math.sin(time * 2.4 + side) * 0.05 +
                state.surprised * side * -0.25 +
                state.happy * side * 0.06;

            ear.rotation.x = -state.surprised * 0.2;
        });

        // Blink: a short lid squeeze every few seconds.
        const blinkCycle = time % 3.6;
        const blink = blinkCycle < 0.16
            ? Math.sin(Math.PI * blinkCycle / 0.16)
            : 0;

        const eyeScale =
            (1 - blink * 0.9) * (1 + state.surprised * 0.35);

        eyes.forEach(eye => {

            eye.scale.y = 0.062 * eyeScale;
            eye.userData.sparkle.visible = blink < 0.4;
        });
    };

    return { group, state, update };
}
