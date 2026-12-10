import * as THREE from 'three';

export function addArena(scene, { color = 0x172b51, size = 36, grid = true } = {}) {
    const group = new THREE.Group();
    scene.add(group);

    const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(size, size),
        new THREE.MeshStandardMaterial({
            color,
            roughness: 0.82
        })
    );

    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    group.add(floor);

    if (grid) {
        const gridHelper = new THREE.GridHelper(
            size,
            size,
            0xF5C842,
            0x659B68
        );

        gridHelper.position.y = 0.015;
        group.add(gridHelper);
    }

    for (let i = 0; i < 24; i++) {
        const angle = i / 24 * Math.PI * 2;
        const height = THREE.MathUtils.randFloat(1.5, 4);

        const pillar = new THREE.Mesh(
            new THREE.CylinderGeometry(0.12, 0.18, height, 8),
            new THREE.MeshStandardMaterial({
                color: 0x8064C8,
                emissive: 0x302044
            })
        );

        pillar.position.set(
            Math.cos(angle) * size * 0.42,
            height / 2,
            Math.sin(angle) * size * 0.42
        );

        pillar.castShadow = true;
        group.add(pillar);
    }

    return group;
}

export function buildHubWorld(scene) {
    const group = addArena(scene, {
        size: 42,
        color: 0x477D55
    });

    return {
        group,
        title: 'NEXUS HUB',
        update() {},
        dispose() {
            scene.remove(group);
        }
    };
}

/*
    MUNDO 02 — CURVE BUILDER

    Construye una montaña rusa 3D.
    La superficie invisible permite detectar
    los clics del mouse sobre el recorrido.
*/


export function buildRollerCoaster(scene) {
    const group = new THREE.Group();
    scene.add(group);

    
    // ==========================================
    // SUELO DEL PARQUE DE DIVERSIONES
    // ==========================================

    // Superficie principal de pasto.
    const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(100, 100),
        new THREE.MeshStandardMaterial({
            color: 0x559B43,
            roughness: 1
        })
    );

    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.2;
    floor.receiveShadow = true;
    group.add(floor);

    // Material de los caminos.
    const pathMaterial = new THREE.MeshStandardMaterial({
        color: 0xD5B987,
        roughness: 1
    });

    // Función para crear caminos planos.
    function addPath(width, length, x, z) {
        const path = new THREE.Mesh(
            new THREE.PlaneGeometry(width, length),
            pathMaterial
        );

        path.rotation.x = -Math.PI / 2;
        path.position.set(x, -0.16, z);
        path.receiveShadow = true;
        group.add(path);
    }

    // Caminos laterales del parque.
    addPath(5, 90, -17, -10);
    addPath(5, 90, 17, -10);

    // Camino de entrada.
    addPath(40, 5, 0, 24);

    // Camino que conecta las zonas del parque.
    addPath(38, 4, 0, -43);

    // ==========================================
    // JARDINES DECORATIVOS
    // ==========================================

    const gardenColors = [
        0x79B94D,
        0x8BC34A,
        0xA2C95B
    ];

    for (let i = 0; i < 18; i++) {
        const garden = new THREE.Mesh(
            new THREE.CircleGeometry(
                1.5 + Math.random() * 1.5,
                16
            ),
            new THREE.MeshStandardMaterial({
                color: gardenColors[i % gardenColors.length],
                roughness: 1
            })
        );

        garden.rotation.x = -Math.PI / 2;
        garden.position.set(
            (Math.random() < 0.5 ? -1 : 1) *
                (21 + Math.random() * 20),
            -0.15,
            -40 + Math.random() * 65
        );

        garden.receiveShadow = true;
        group.add(garden);
    }


    // Recorrido de la montaña rusa.
    const controlPoints = [
        new THREE.Vector3(0, 2, 20),
        new THREE.Vector3(-5, 5, 14),
        new THREE.Vector3(-9, 10, 8),
        new THREE.Vector3(-5, 15, 2),
        new THREE.Vector3(3, 13, -3),
        new THREE.Vector3(9, 7, -8),
        new THREE.Vector3(5, 3, -13),
        new THREE.Vector3(-3, 5, -17),
        new THREE.Vector3(-8, 11, -21),
        new THREE.Vector3(0, 16, -25),
        new THREE.Vector3(9, 12, -29),
        new THREE.Vector3(5, 5, -34),
        new THREE.Vector3(0, 2, -39)
    ];

    const curve = new THREE.CatmullRomCurve3(
        controlPoints,
        false,
        'catmullrom',
        0.5
    );

    
    // Estructura principal de la montaña rusa.
    const track = new THREE.Mesh(
        new THREE.TubeGeometry(
            curve,
            700,
            0.32,
            16,
            false
        ),
        new THREE.MeshStandardMaterial({
            color: 0x777b80,
            metalness: 0.55,
            roughness: 0.38
        })
    );

    track.castShadow = true;
    track.receiveShadow = true;
    group.add(track);


    // Rieles laterales de acero.
    const frames = curve.computeFrenetFrames(500, false);

    for (const side of [-1, 1]) {
        const railPoints = [];

        for (let i = 0; i <= 500; i++) {
            const point = curve.getPointAt(i / 500);

            const offset = frames.binormals[i]
                .clone()
                .multiplyScalar(side * 0.8);

            railPoints.push(point.add(offset));
        }

        const railCurve = new THREE.CatmullRomCurve3(railPoints);

        const rail = new THREE.Mesh(
            new THREE.TubeGeometry(
                railCurve,
                500,
                0.16,
                12,
                false
            ),
            new THREE.MeshStandardMaterial({
                color: 0xc5c3bd,
                metalness: 0.65,
                roughness: 0.3
            })
        );

        rail.castShadow = true;
        group.add(rail);
    }

    // Superficie invisible para detectar los clics.
    const clickSurface = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 500, 1.3, 12, false),
        new THREE.MeshBasicMaterial({
            transparent: true,
            opacity: 0,
            side: THREE.DoubleSide,
            depthWrite: false
        })
    );

    clickSurface.name = 'rollerCoasterClickSurface';
    group.add(clickSurface);

    // Soportes metálicos.
    for (let i = 0; i <= 40; i++) {
        const point = curve.getPointAt(i / 40);

        if (point.y > 0.8) {
            const height = point.y;

            const support = new THREE.Mesh(
                new THREE.CylinderGeometry(
                    0.16,
                    0.23,
                    height,
                    12
                ),
                new THREE.MeshStandardMaterial({
                    color: 0x655f55,
                    metalness: 0.65,
                    roughness: 0.4
                })
            );

            support.position.set(
                point.x,
                height / 2 - 0.1,
                point.z
            );

            support.castShadow = true;
            support.receiveShadow = true;
            group.add(support);
        }
    }

    return {
        group,
        curve,
        clickSurface
    };
}
