import * as THREE from 'three';
import { buildRollerCoaster } from '../worlds/WorldGeometry.js';

export class Game {
    constructor() {
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x9be7ff);
        this.scene.fog = new THREE.Fog(0x9be7ff, 35, 100);

        this.camera = new THREE.PerspectiveCamera(
            60,
            window.innerWidth / window.innerHeight,
            0.1,
            500
        );

        this.camera.position.set(0, 9, 17);
        this.camera.lookAt(0, 1, 0);

        this.renderer = new THREE.WebGLRenderer({
            antialias: true
        });

        this.renderer.setSize(
            window.innerWidth,
            window.innerHeight
        );

        this.renderer.setPixelRatio(
            Math.min(window.devicePixelRatio, 2)
        );

        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.renderer.outputColorSpace = THREE.SRGBColorSpace;
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;

        document.getElementById('app').prepend(this.renderer.domElement);

        this.clock = new THREE.Clock();
        this.paused = false;
        this.elapsed = 0;
        this.distance = 0;
        this.world = 'menu';
        this.decorations = [];
        this.trees = [];
        // Mundo 01: control de carrera
        this.chronoRunning = false;
        this.chronoMarkers = new THREE.Group();
        this.scene.add(this.chronoMarkers);

        // Mundo 02: montaña rusa
        this.coaster = null;
        this.coasterMode = 'inactive';
        this.coasterPoints = [];
        this.coasterMarkers = null;
        this.coasterPath = null;
        this.coasterProgress = 0;
        this.coasterSpeed = 0.12;

        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();

        this.renderer.domElement.addEventListener(
            'pointerdown',
            event => {
                console.log('EVENTO DEL CANVAS FUNCIONANDO');

                console.log('MUNDO ACTUAL:', this.world);

                if (this.world === 'survival') {
                    this.onSurvivalBoardClick(event);
                } else {
                    this.onCoasterClick(event);
                }
            }
        );

        window.addEventListener('keydown', event => {
            if (
                event.code === 'Enter' &&
                this.world === 'curve' &&
                this.coasterMode === 'placing'
            ) {
                event.preventDefault();
                this.startCoasterRide();
            }
        });

        this.createLights();
        this.environment = new THREE.Group();
        this.environment.name = 'MainEnvironment';
        this.scene.add(this.environment);
        this.createEnvironment();
        this.createLaboratory();
        this.createPlayer();

        window.addEventListener('resize', () => this.onResize());
    }

    createLights() {
        const hemisphere = new THREE.HemisphereLight(
            0xffffff,
            0x77a86b,
            2.2
        );

        this.scene.add(hemisphere);

        const sun = new THREE.DirectionalLight(0xffffff, 3);

        sun.position.set(-10, 20, 12);
        sun.castShadow = true;
        sun.shadow.mapSize.set(2048, 2048);

        this.scene.add(sun);
    }

    createEnvironment() {
        // Suelo verde
        const ground = new THREE.Mesh(
            new THREE.PlaneGeometry(200, 200),
            new THREE.MeshStandardMaterial({
                color: 0x70cf82,
                roughness: 1
            })
        );

        ground.rotation.x = -Math.PI / 2;
        ground.position.y = -0.15;
        ground.receiveShadow = true;

        this.environment.add(ground);

        // Camino central
        const road = new THREE.Mesh(
            new THREE.PlaneGeometry(8, 200),
            new THREE.MeshStandardMaterial({
                color: 0x8c83a8,
                roughness: 0.9
            })
        );

        road.rotation.x = -Math.PI / 2;
        road.position.set(0, -0.1, 0);

        this.environment.add(road);

        // Líneas del camino
        for (let z = -90; z < 100; z += 8) {
            const line = new THREE.Mesh(
                new THREE.BoxGeometry(0.18, 0.04, 3),
                new THREE.MeshStandardMaterial({
                    color: 0xffffff
                })
            );

            line.position.set(0, -0.04, z);
            this.environment.add(line);
        }

        
        // Montañas decorativas
        const hillColors = [
            0xC5AE87, // Beige arena
            0x91A86B, // Verde oliva claro
            0xA98C69, // Café arena
            0x718C52, // Verde oliva oscuro
            0xD4C09A, // Beige claro
            0xB1BD78  // Verde suave
        ];

        // Distribución mezclada de colores
        const hillOrder = [
            0, 3, 1, 4, 2, 5,
            3, 0, 4, 1, 5, 2,
            1, 4, 0, 3
        ];

        // Colores de los árboles
        const treeColors = [
            0x39A96B, // Verde intenso
            0x75C94A  // Verde alegre
        ];

        for (let i = 0; i < 16; i++) {
            const hill = new THREE.Mesh(
                new THREE.SphereGeometry(1, 24, 16),
                new THREE.MeshStandardMaterial({
                    color: hillColors[hillOrder[i]],
                    roughness: 0.95
                })
            );

            const width = 4 + Math.random() * 2.5;
            const height = 2.5 + Math.random() * 2;
            const depth = 3.5 + Math.random() * 1.5;

            hill.scale.set(width, height, depth);

            // Separar las montañas de los árboles
            const side = i % 2 === 0 ? -1 : 1;

            hill.position.set(
                side * (17 + Math.random() * 5),
                height * 0.45,
                -35 + i * 5
            );

            this.environment.add(hill);
        }


        // Árboles de colores
        for (let i = 0; i < 24; i++) {
            const tree = new THREE.Group();

            const trunk = new THREE.Mesh(
                new THREE.CylinderGeometry(0.18, 0.25, 1.5, 8),
                new THREE.MeshStandardMaterial({ color: 0x8B5A35 })
            );

            trunk.position.y = 0.75;
            tree.add(trunk);

            const leaves = new THREE.Mesh(
                new THREE.SphereGeometry(1, 16, 12),
                new THREE.MeshStandardMaterial({
                    color: treeColors[Math.floor(i / 2) % treeColors.length]
                })
            );

            leaves.scale.set(1.1, 1.2, 1.1);
            leaves.position.y = 2;
            tree.add(leaves);

            tree.position.set(
                i % 2 === 0 ? -7 - Math.random() * 5 : 7 + Math.random() * 5,
                0,
                -45 + i * 4
            );

            tree.traverse(object => {
                if (object.isMesh) object.castShadow = true;
            });

            this.scene.add(tree);
            this.trees.push(tree);
        }

        // Nubes
        for (let i = 0; i < 12; i++) {
            const cloud = new THREE.Group();

            for (let j = 0; j < 4; j++) {
                const puff = new THREE.Mesh(
                    new THREE.SphereGeometry(1, 16, 12),
                    new THREE.MeshStandardMaterial({
                        color: 0xffffff,
                        roughness: 1
                    })
                );

                puff.position.set(j * 0.9, Math.random() * 0.4, 0);
                puff.scale.set(1.2, 0.7, 0.8);
                cloud.add(puff);
            }

            cloud.position.set(
                (Math.random() - 0.5) * 65,
                13 + Math.random() * 9,
                -45 + Math.random() * 80
            );

            this.scene.add(cloud);
            this.decorations.push(cloud);
        }
    }

        createLaboratory() {
            this.laboratory = new THREE.Group();
            this.laboratory.name = 'NexusLaboratory';

            const materials = {
                floor: new THREE.MeshStandardMaterial({
                    color: 0x77736b,
                    roughness: 0.85
                }),
                wall: new THREE.MeshStandardMaterial({
                    color: 0xc5bda9,
                    roughness: 0.95
                }),
                dark: new THREE.MeshStandardMaterial({
                    color: 0x493c32
                }),
                wood: new THREE.MeshStandardMaterial({
                    color: 0x79563d,
                    roughness: 0.8
                }),
                metal: new THREE.MeshStandardMaterial({
                    color: 0x777b78,
                    metalness: 0.55,
                    roughness: 0.4
                }),
                glass: new THREE.MeshStandardMaterial({
                    color: 0x9bc8c2,
                    transparent: true,
                    opacity: 0.65
                }),
                green: new THREE.MeshStandardMaterial({
                    color: 0x526c4b
                })
            };

            const addBox = (w, h, d, material, x, y, z) => {
                const mesh = new THREE.Mesh(
                    new THREE.BoxGeometry(w, h, d),
                    material
                );

                mesh.position.set(x, y, z);
                mesh.castShadow = true;
                mesh.receiveShadow = true;

                this.laboratory.add(mesh);
                return mesh;
            };

            // PAREDES
            addBox(30, 10, 0.5, materials.wall, 0, 5, -14);
            addBox(0.5, 10, 28, materials.wall, -15, 5, 0);
            addBox(0.5, 10, 28, materials.wall, 15, 5, 0);

            // ZÓCALOS
            addBox(29, 0.35, 0.15, materials.dark, 0, 0.2, -13.7);
            addBox(0.15, 0.35, 27, materials.dark, -14.7, 0.2, 0);
            addBox(0.15, 0.35, 27, materials.dark, 14.7, 0.2, 0);

            // VIGAS DEL TECHO
            for (let x = -12; x <= 12; x += 6) {
                addBox(0.35, 0.4, 27, materials.wood, x, 9.7, 0);
            }

            // ==========================================
            // PIZARRÓN PRINCIPAL AMPLIADO
            // ==========================================

            addBox(11.8, 5.6, 0.25, materials.dark, 0, 5.3, -13.65);

            addBox(
                11.2, 5.0, 0.12,
                new THREE.MeshStandardMaterial({
                    color: 0x34443b,
                    roughness: 1
                }),
                0, 5.3, -13.48
            );


            // CUADROS DE RESULTADOS
            for (const x of [-8.3, 8.3]) {
                addBox(
                    3.5, 3, 0.15,
                    materials.metal,
                    x, 5.5, -13.55
                );
            }

            // ILUMINACIÓN GENERAL
            const ambient = new THREE.AmbientLight(0xffe5c4, 0.8);
            this.laboratory.add(ambient);

            const mainLight = new THREE.DirectionalLight(0xffedcf, 1.5);
            mainLight.position.set(-5, 12, 8);
            mainLight.castShadow = true;
            this.laboratory.add(mainLight);

            
        // ==========================================
        // NEXUS SURVIVAL: PIZARRÓN CON PREGUNTAS
        // ==========================================
        this.survivalBoardCanvas = document.createElement('canvas');
        this.survivalBoardCanvas.width = 1024;
        this.survivalBoardCanvas.height = 512;
        this.survivalBoardContext = this.survivalBoardCanvas.getContext('2d');

        this.survivalBoardTexture = new THREE.CanvasTexture(
            this.survivalBoardCanvas
        );
        this.survivalBoardTexture.colorSpace = THREE.SRGBColorSpace;

        this.survivalBoardMesh = new THREE.Mesh(
            new THREE.PlaneGeometry(11, 5),
            new THREE.MeshBasicMaterial({
                map: this.survivalBoardTexture,
                side: THREE.DoubleSide
            })
        );

        this.survivalBoardMesh.position.set(0, 5.3, -13.38);
        this.laboratory.add(this.survivalBoardMesh);

        this.updateSurvivalBoard('¡PREPÁRATE PARA EL DESAFÍO!', 0);

        // ==========================================
        // RELOJ 3D SOBRE LA MESA CENTRAL
        // ==========================================
        this.survivalClockCanvas = document.createElement('canvas');
        this.survivalClockCanvas.width = 512;
        this.survivalClockCanvas.height = 256;
        this.survivalClockContext = this.survivalClockCanvas.getContext('2d');

        this.survivalClockTexture = new THREE.CanvasTexture(
            this.survivalClockCanvas
        );
        this.survivalClockTexture.colorSpace = THREE.SRGBColorSpace;

        const clockGroup = new THREE.Group();
        clockGroup.position.set(0, 8.9, -13.25);

        const clockFrame = new THREE.Mesh(
            new THREE.CircleGeometry(0.65, 48),
            new THREE.MeshStandardMaterial({ color: 0x252525 })
        );
        clockGroup.add(clockFrame);

        const clockFace = new THREE.Mesh(
            new THREE.CircleGeometry(0.58, 48),
            new THREE.MeshBasicMaterial({
                map: this.survivalClockTexture
            })
        );
        clockFace.position.z = 0.015;
        clockGroup.add(clockFace);

        this.laboratory.add(clockGroup);
        this.updateSurvivalDisplays(180, 0, 0);

        // ==========================================
        // CONTADORES EN LOS CUADROS LATERALES
        // ==========================================

        // CANVAS DE ACIERTOS
        this.survivalHitsCanvas = document.createElement('canvas');
        this.survivalHitsCanvas.width = 512;
        this.survivalHitsCanvas.height = 256;

        this.survivalHitsContext =
            this.survivalHitsCanvas.getContext('2d');

        this.survivalHitsTexture = new THREE.CanvasTexture(
            this.survivalHitsCanvas
        );

        this.survivalHitsTexture.colorSpace = THREE.SRGBColorSpace;

        // CANVAS DE ERRORES
        this.survivalMissesCanvas = document.createElement('canvas');
        this.survivalMissesCanvas.width = 512;
        this.survivalMissesCanvas.height = 256;

        this.survivalMissesContext =
            this.survivalMissesCanvas.getContext('2d');

        this.survivalMissesTexture = new THREE.CanvasTexture(
            this.survivalMissesCanvas
        );

        this.survivalMissesTexture.colorSpace = THREE.SRGBColorSpace;

        // CUADRO IZQUIERDO: ACIERTOS
        const hitsPanel = new THREE.Mesh(
            new THREE.PlaneGeometry(3.2, 2.2),
            new THREE.MeshBasicMaterial({
                map: this.survivalHitsTexture
            })
        );

        hitsPanel.position.set(-8.2, 5.3, -13.35);
        this.laboratory.add(hitsPanel);

        // CUADRO DERECHO: ERRORES
        const missesPanel = new THREE.Mesh(
            new THREE.PlaneGeometry(3.2, 2.2),
            new THREE.MeshBasicMaterial({
                map: this.survivalMissesTexture
            })
        );

        missesPanel.position.set(8.2, 5.3, -13.35);
        this.laboratory.add(missesPanel);

        this.updateSurvivalDisplays(180, 0, 0);


            this.laboratory.visible = false;
            this.scene.add(this.laboratory);
        }


    updateSurvivalBoard(question, number = 0, options = []) {
        if (!this.survivalBoardContext) return;

        const ctx = this.survivalBoardContext;
        const canvas = this.survivalBoardCanvas;

        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#34443b';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // NÚMERO DE PREGUNTA EN LA PARTE SUPERIOR
        ctx.textAlign = 'center';
        ctx.fillStyle = '#f2f0df';
        ctx.font = 'bold 43px Georgia';

        ctx.fillText(
            number > 0
                ? `PREGUNTA ${String(number).padStart(2, '0')}`
                : 'PREGUNTA',
            512,
            75
        );

        ctx.strokeStyle = '#d9d8c7';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(100, 105);
        ctx.lineTo(924, 105);
        ctx.stroke();

        
        // ==========================================
        // PREGUNTA CON AJUSTE AUTOMÁTICO DE TEXTO
        // ==========================================
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#f2f0df';

        let fontSize = 39;
        let lines = [];

        const maxWidth = 920;
        const maxLines = 5;

        function wrapText(text, font) {
            ctx.font = `bold ${font}px Georgia`;

            const words = String(text).split(/\s+/);
            const result = [];
            let line = '';

            for (const word of words) {
                const test = line ? `${line} ${word}` : word;

                if (ctx.measureText(test).width > maxWidth && line) {
                    result.push(line);
                    line = word;
                } else {
                    line = test;
                }
            }

            if (line) result.push(line);

            return result;
        }

        // Reducir la letra si la pregunta es muy larga.
        do {
            lines = wrapText(question, fontSize);

            if (lines.length > maxLines) {
                fontSize--;
            }
        } while (lines.length > maxLines && fontSize > 20);

        ctx.font = `bold ${fontSize}px Georgia`;

        const lineHeight = Math.min(38, 170 / lines.length);
        const startY = 130 + (170 - lines.length * lineHeight) / 2
            + lineHeight / 2;

        lines.forEach((text, index) => {
            ctx.fillText(text, 512, startY + index * lineHeight);
        });

        
        // RESULTADOS FINALES SIN INCISOS
        this.survivalOptionHitAreas = [];

        if (number === 0 && options.length > 0) {
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = '#e6e3d3';
            ctx.font = 'bold 27px Georgia';

            const resultPositions = [350, 405, 460];

            options.forEach((option, index) => {
                ctx.fillText(
                    String(option),
                    512,
                    resultPositions[index] ?? (350 + index * 40),
                    850
                );
            });

        } else {

            // RESPUESTAS NORMALES CON INCISOS
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.font = 'bold 22px Georgia';
            ctx.fillStyle = '#e6e3d3';

            options.forEach((option, index) => {
                const x = index % 2 === 0 ? 95 : 565;
                const y = 365 + Math.floor(index / 2) * 80;
                const letter = ['A', 'B', 'C', 'D'][index];
                const prefix = `${letter}) `;
                const maxWidth = 425;
                const lineHeight = 24;
                const words = String(option).split(/\s+/);
                const lines = [];
                let line = prefix;

                words.forEach(word => {
                    const test = line + (line === prefix ? '' : ' ') + word;

                    if (ctx.measureText(test).width > maxWidth && line !== prefix) {
                        lines.push(line);
                        line = '    ' + word;
                    } else {
                        line = test;
                    }
                });

                if (line.trim()) lines.push(line);

                const startY = y - ((lines.length - 1) * lineHeight) / 2;

                lines.forEach((text, lineIndex) => {
                    ctx.fillText(text, x, startY + lineIndex * lineHeight);
                });

                this.survivalOptionHitAreas.push({
                    index,
                    x: index % 2 === 0 ? 30 : 510,
                    y: y - 38,
                    width: 480,
                    height: 76
                });
            });
        }


        this.survivalBoardTexture.needsUpdate = true;
    }

    updateSurvivalDisplays(time, hits, misses) {
        if (this.survivalClockContext) {
            const ctx = this.survivalClockContext;
            const minutes = Math.floor(time / 60);
            const seconds = time % 60;

            ctx.clearRect(0, 0, 512, 256);
            ctx.fillStyle = '#15191b';
            ctx.fillRect(0, 0, 512, 256);

            ctx.fillStyle = '#f5f1d8';
            ctx.font = 'bold 105px monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(
                `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`,
                256,
                128
            );

            this.survivalClockTexture.needsUpdate = true;
        }

        // ==========================================
        // ACTUALIZAR CUADRO DE ACIERTOS
        // ==========================================

        if (this.survivalHitsContext) {
            const ctx = this.survivalHitsContext;

            ctx.clearRect(0, 0, 512, 256);

            ctx.fillStyle = '#343b38';
            ctx.fillRect(0, 0, 512, 256);

            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';

            ctx.fillStyle = '#f5f1d8';
            ctx.font = 'bold 42px Georgia';
            ctx.fillText('ACIERTOS', 256, 65);

            ctx.fillStyle = '#8ee6a0';
            ctx.font = 'bold 100px Georgia';
            ctx.fillText(String(hits), 256, 165);

            this.survivalHitsTexture.needsUpdate = true;
        }

        // ==========================================
        // ACTUALIZAR CUADRO DE ERRORES
        // ==========================================

        if (this.survivalMissesContext) {
            const ctx = this.survivalMissesContext;

            ctx.clearRect(0, 0, 512, 256);

            ctx.fillStyle = '#343b38';
            ctx.fillRect(0, 0, 512, 256);

            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';

            ctx.fillStyle = '#f5f1d8';
            ctx.font = 'bold 42px Georgia';
            ctx.fillText('ERRORES', 256, 65);

            ctx.fillStyle = '#ff9999';
            ctx.font = 'bold 100px Georgia';
            ctx.fillText(String(misses), 256, 165);

            this.survivalMissesTexture.needsUpdate = true;
        }
    }


    createPlayer() {
        this.player = new THREE.Group();

        const body = new THREE.Mesh(
            new THREE.BoxGeometry(1.5, 0.55, 2.1),
            new THREE.MeshStandardMaterial({
                color: 0xff668e,
                roughness: 0.35
            })
        );

        body.position.y = 0.65;
        body.castShadow = true;
        this.player.add(body);

        const cabin = new THREE.Mesh(
            new THREE.BoxGeometry(1.05, 0.65, 1),
            new THREE.MeshStandardMaterial({
                color: 0x9be7ff,
                metalness: 0.1,
                roughness: 0.25
            })
        );

        cabin.position.set(0, 1.2, -0.1);
        cabin.castShadow = true;
        this.player.add(cabin);

        // Ruedas
        for (const x of [-0.82, 0.82]) {
            for (const z of [-0.65, 0.65]) {
                const wheel = new THREE.Mesh(
                    new THREE.CylinderGeometry(0.3, 0.3, 0.2, 20),
                    new THREE.MeshStandardMaterial({
                        color: 0x333344
                    })
                );

                wheel.rotation.z = Math.PI / 2;
                wheel.position.set(x, 0.3, z);
                wheel.castShadow = true;
                this.player.add(wheel);
            }
        }

        this.player.position.set(0, 0, 4);
        this.scene.add(this.player);
    }

    start() {
        this.animate();
    }

    startWorld(world) {

    // Limpiar una montaña rusa anterior.
    if (this.coasterMarkers) {
        this.scene.remove(this.coasterMarkers);
        this.coasterMarkers = null;
    }

    if (this.coasterLine) {
        this.scene.remove(this.coasterLine);
        this.coasterLine.geometry.dispose();
        this.coasterLine.material.dispose();
        this.coasterLine = null;
    }
    
    if (this.coaster) {
        this.scene.remove(this.coaster.group);
        this.coaster = null;
    }

    this.world = world;
    this.elapsed = 0;
    this.distance = 0;
    if (this.chronoMarkers) {
        this.chronoMarkers.clear();
    }
    this.paused = false;
    this.chronoRunning = world === 'chrono';
    this.player.position.set(0, 0, 4);
    this.player.rotation.set(0, 0, 0);
    this.player.visible = true;

    if (this.environment) {
        this.environment.visible =
            world === 'chrono';
    }

    // ESCENARIO DEL MUNDO 03: LABORATORIO
    if (world === 'survival') {
        this.player.visible = false;

        this.scene.background = new THREE.Color(0x77776e);
        this.scene.fog = new THREE.Fog(0x77776e, 45, 110);
        
        // CÁMARA A DISTANCIA INTERMEDIA DEL PIZARRÓN
        this.camera.position.set(0, 5.8, -1);
        this.camera.lookAt(0, 5.3, -13.38);

        this.camera.fov = 52;
        this.camera.near = 0.1;
        this.camera.far = 150;
        this.camera.updateProjectionMatrix();
    }

    if (world === 'chrono' || world === 'curve') {
        this.scene.background = new THREE.Color(0x9be7ff);
        this.scene.fog = new THREE.Fog(0x9be7ff, 35, 100);
    }

    if (this.laboratory) {
        this.laboratory.visible = world === 'survival';
    }

    // Ocultar árboles y nubes en el laboratorio.
    const showNature = world !== 'survival';

    if (this.trees) {
        this.trees.forEach(tree => {
            tree.visible = showNature;
        });
    }

    if (this.decorations) {
        this.decorations.forEach(cloud => {
            cloud.visible = showNature;
        });
    }

    // Ocultar árboles y nubes durante el Mundo 03.
    for (const decoration of this.decorations) {
        decoration.visible = world !== 'survival';
    }

    this.scene.traverse(object => {
        if (object.isGroup && object.children.length > 0) {
            if (
                object.children.some(child =>
                    child.geometry instanceof THREE.CylinderGeometry
                ) &&
                object.name !== 'NexusLaboratory'
            ) {
                // No modificar otros objetos del escenario.
            }
        }
    });

    if (world === 'chrono') {
        this.camera.position.set(0, 7, 14);
        this.camera.lookAt(0, 1, 0);
    }

    if (world === 'curve') {
        this.coaster = buildRollerCoaster(this.scene);

        this.coasterPoints = [];
        this.coasterProgress = 0;
        this.coasterMode = 'placing';
        this.player.visible = false;

        this.coasterMarkers = new THREE.Group();
        this.scene.add(this.coasterMarkers);

        // Cámara lateral para mostrar la montaña rusa horizontalmente.
        this.camera.position.set(45, 21, -9.5);
        this.camera.lookAt(0, 9, -9.5);

        this.camera.fov = 55;
        this.camera.near = 0.1;
        this.camera.far = 300;
        this.camera.updateProjectionMatrix();
    }
}

    
    onSurvivalBoardClick(event) {
        console.log('1. CLIC DETECTADO', this.world);

        if (
            this.world !== 'survival' ||
            !this.survivalBoardMesh ||
            !this.survivalOptionHitAreas
        ) {
            console.log('2. FALLÓ LA VALIDACIÓN');
            return;
        }

        const rect = this.renderer.domElement.getBoundingClientRect();

        this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

        this.raycaster.setFromCamera(this.mouse, this.camera);

        const hits = this.raycaster.intersectObject(
            this.survivalBoardMesh
        );

        console.log('3. INTERSECCIONES:', hits.length);

        if (!hits.length) return;

        const uv = hits[0].uv;

        const canvasX = uv.x * this.survivalBoardCanvas.width;
        const canvasY = (1 - uv.y) * this.survivalBoardCanvas.height;

        console.log('4. COORDENADAS:', canvasX, canvasY);
        console.log('5. ÁREAS:', this.survivalOptionHitAreas);

        const selected = this.survivalOptionHitAreas.find(area =>
            canvasX >= area.x &&
            canvasX <= area.x + area.width &&
            canvasY >= area.y &&
            canvasY <= area.y + area.height
        );

        console.log('6. RESPUESTA SELECCIONADA:', selected);

        if (selected) {
            window.dispatchEvent(
                new CustomEvent('survivalBoardAnswer', {
                    detail: { index: selected.index }
                })
            );
        }
    }


    onCoasterClick(event) {
    if (
        this.world !== 'curve' ||
        this.coasterMode !== 'placing' ||
        !this.coaster
    ) {
        return;
    }

    const rect = this.renderer.domElement.getBoundingClientRect();

    this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.mouse, this.camera);

    const hits = this.raycaster.intersectObject(
        this.coaster.clickSurface
    );

    if (!hits.length) return;

    const clickedPoint = hits[0].point;

    // Buscar el punto más cercano sobre la trayectoria central.
    let closestPoint = null;
    let closestT = 0;
    let minimumDistance = Infinity;

    for (let i = 0; i <= 1000; i++) {
        const t = i / 1000;
        const point = this.coaster.curve.getPointAt(t);

        const distance = point.distanceTo(clickedPoint);

        if (distance < minimumDistance) {
            minimumDistance = distance;
            closestPoint = point;
            closestT = t;
        }
    }

    // Evitar colocar dos puntos prácticamente en el mismo lugar.
    const duplicated = this.coasterPoints.some(
        point => Math.abs(point.t - closestT) < 0.025
    );

    if (duplicated) return;

    const marker = new THREE.Mesh(
        new THREE.SphereGeometry(0.38, 20, 16),
        new THREE.MeshStandardMaterial({
            color: 0xff1744,
            emissive: 0xff002b,
            emissiveIntensity: 2
        })
    );

    marker.position.copy(closestPoint);
    marker.position.y += 0.45;
    marker.castShadow = true;

    this.coasterMarkers.add(marker);

    this.coasterPoints.push({
        t: closestT,
        position: closestPoint.clone(),
        marker
    });

    window.dispatchEvent(
    new CustomEvent('nexusPointPlaced')
);

    window.dispatchEvent(
        new CustomEvent('nexusPointPlaced')
    );

    const counter = document.getElementById('coasterPointCount');

    if (counter) {
        counter.textContent = this.coasterPoints.length;
    }

    console.log(
        `Punto ${this.coasterPoints.length} colocado`,
        closestPoint
    );
}



startCoasterRide() {
    if (
        this.coasterPoints.length < 3 ||
        this.coasterMode !== 'placing'
    ) {
        console.warn('Necesitas colocar al menos 3 puntos.');
        return;
    }

    // Ordenar los puntos según su posición en la pista original.
    const orderedPoints = [...this.coasterPoints]
        .sort((a, b) => a.t - b.t);

    const startT = orderedPoints[0].t;
    const endT = orderedPoints[orderedPoints.length - 1].t;
    const originalCurve = this.coaster.curve;
    const span = endT - startT;

    // Usar exactamente la curva original de los rieles.
    this.coasterPath = {
        getPointAt: (progress) => {
            const t = startT + span * progress;
            return originalCurve.getPointAt(t);
        },

        getTangentAt: (progress) => {
            const t = startT + span * progress;
            return originalCurve.getTangentAt(t);
        },

        getLength: () => {
            let length = 0;
            let previous = originalCurve.getPointAt(startT);

            for (let i = 1; i <= 300; i++) {
                const t = startT + span * (i / 300);
                const current = originalCurve.getPointAt(t);

                length += previous.distanceTo(current);
                previous = current;
            }

            return length;
        }
    };

    // Dibujar la trayectoria exacta que seguirá el carrito.
    const pathPoints = Array.from(
        { length: 301 },
        (_, i) => this.coasterPath.getPointAt(i / 300)
    );

    this.coasterLineGeometry = new THREE.BufferGeometry()
        .setFromPoints(pathPoints);

    this.coasterLineSegments = 300;
    this.coasterLineGeometry.setDrawRange(0, 0);

    this.coasterLine = new THREE.Line(
        this.coasterLineGeometry,
        new THREE.LineBasicMaterial({
            color: 0xffd600
        })
    );

    this.scene.add(this.coasterLine);

    this.coasterProgress = 0;
    this.coasterMode = 'riding';
    this.player.visible = true;
    this.elapsed = 0;
    this.distance = 0;
    window.dispatchEvent(new CustomEvent('coasterStarted'));

    console.log('¡Comienza el recorrido sobre los rieles originales!');
}



    togglePause() {
        this.paused = !this.paused;
        return this.paused;
    }

   markPoint() {
        if (this.world !== 'chrono' || !this.chronoRunning) {
            return null;
        }

        const marker = new THREE.Mesh(
            new THREE.CircleGeometry(0.18, 24),
            new THREE.MeshBasicMaterial({
                color: 0xff0000,
                side: THREE.DoubleSide
            })
        );

        // Colocar el punto sobre la carretera,
        // justo debajo de la posición del carrito.
        marker.rotation.x = -Math.PI / 2;

        marker.position.set(
            this.player.position.x,
            -0.085,
            this.player.position.z
        );

        this.chronoMarkers.add(marker);

        return {
            time: this.elapsed,
            position: this.distance
        };
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        const delta = Math.min(this.clock.getDelta(), 0.05);

        if (!this.paused) {
            this.update(delta);
        }

        this.renderer.render(this.scene, this.camera);
    }

   
    update(delta) {
        // Animación de las nubes.
        for (const cloud of this.decorations) {
            cloud.position.x += delta * 0.25;

            if (cloud.position.x > 38) {
                cloud.position.x = -38;
            }
        }

        // MUNDO 01: CHRONO RUSH.
        if (this.world === 'chrono' && this.chronoRunning) {

            this.elapsed += delta;

            this.distance =
                2 * this.elapsed +
                0.5 * this.elapsed * this.elapsed;

            this.player.position.z = 4 - this.elapsed * 2;

            // Evitar que el carrito salga de la carretera.
            if (this.player.position.z < -85) {
                this.player.position.z = -85;
                this.chronoRunning = false;
            }

            this.camera.position.z = this.player.position.z + 11;

            this.camera.lookAt(
                0,
                0.8,
                this.player.position.z - 5
            );
        }

        // MUNDO 02: CURVE BUILDER.
        if (
            this.world === 'curve' &&
            this.coasterMode === 'riding' &&
            this.coasterPath
        ) {
            this.coasterProgress = Math.min(
                this.coasterProgress + delta * this.coasterSpeed,
                1
            );

            const progress = this.coasterProgress;

            const position = this.coasterPath.getPointAt(progress);
            const tangent = this.coasterPath.getTangentAt(progress);

            // Movimiento del carrito.
            this.player.position.copy(position);
            this.player.position.y += 0.45;

            this.player.lookAt(
                position.clone().add(tangent)
            );

            // Tiempo y distancia.
            this.elapsed += delta;
            this.distance =
                this.coasterPath.getLength() * progress;

            // Dibujar la línea amarilla progresivamente.
            if (this.coasterLineGeometry) {
                const visiblePoints = Math.max(
                    2,
                    Math.floor(
                        progress * this.coasterLineSegments
                    )
                );

                this.coasterLineGeometry.setDrawRange(
                    0,
                    visiblePoints
                );
            }

            // Cámara siguiendo al carrito.
            const cameraTarget = new THREE.Vector3(
                position.x,
                position.y + 9,
                position.z + 13
            );

            this.camera.position.lerp(cameraTarget, 0.035);
            this.camera.lookAt(position);

            // Final del recorrido.
            if (progress >= 1) {
                this.coasterMode = 'finished';

                console.log('¡Recorrido terminado!');

                window.dispatchEvent(
                    new CustomEvent('coasterFinished')
                );
            }
        
        }
    }


    onResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();

        this.renderer.setSize(
            window.innerWidth,
            window.innerHeight
        );
    }
}
