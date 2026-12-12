import * as THREE from 'three';

// =====================================================
// CINEMATIC CAMERA DIRECTOR
// Named shots (dolly, track, orbit, close-up, pull-back)
// are laid out on the master timeline. A per-frame hook
// keeps the camera aimed at an animated target so shots
// stay smooth while scrubbing or exporting.
// =====================================================

export function createCameraDirector(camera, timeline, onFrame) {

    const target = new THREE.Vector3(0, 1, 0);

    camera.lookAt(target);

    const applyShot = (at, duration, shot) => {

        const {
            to,
            targetTo,
            ease = 'sine.inOut'
        } = shot;

        if (to) {
            timeline.to(camera.position, {
                x: to[0],
                y: to[1],
                z: to[2],
                duration,
                ease
            }, at);
        }

        if (targetTo) {
            timeline.to(target, {
                x: targetTo[0],
                y: targetTo[1],
                z: targetTo[2],
                duration,
                ease
            }, at);
        }
    };

    onFrame(() => {
        camera.lookAt(target);
    });

    return { target, shot: applyShot };
}
