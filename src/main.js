import { Game } from './game/Game.js';
import './style.css';

const $ = id => document.getElementById(id);

// ==================================
// NEXUS - SISTEMA DE SONIDOS
// ==================================

let audioContext = null;
let soundEnabled = true;



// AUDIOS DE LOS RECORRIDOS
const chronoAudio = new Audio(
    new URL('./public/sounds/mundo_1.mp3', import.meta.url).href
);

const coasterAudio = new Audio(
    new URL('./public/sounds/mundo_2.mp3', import.meta.url).href
);

const ambientAudio = new Audio(
    new URL('./public/sounds/ambiente.mp3', import.meta.url).href
);

const survivalAudio = new Audio(
    new URL('./public/sounds/mundo_3.mp3', import.meta.url).href
);

survivalAudio.loop = true;
survivalAudio.volume = 0.30;

let ambientStarted = false;

ambientAudio.loop = true;
ambientAudio.volume = 0.25;

chronoAudio.loop = true;
coasterAudio.loop = true;

chronoAudio.volume = 1.0;
coasterAudio.volume = 0.35;

function stopVehicleAudios() {
    chronoAudio.pause();
    chronoAudio.currentTime = 0;

    coasterAudio.pause();
    coasterAudio.currentTime = 0;
}

function playVehicleAudio(world) {
    if (!soundEnabled) return;

    stopVehicleAudios();

    const audio = world === 'chrono'
        ? chronoAudio
        : coasterAudio;

    audio.currentTime = 0;
    audio.play().catch(error => {
        console.warn('No se pudo reproducir el audio:', error);
    });
}

function initAudio() {
    if (!audioContext) {
        audioContext = new (
            window.AudioContext ||
            window.webkitAudioContext
        )();
    }

    if (audioContext.state === 'suspended') {
        audioContext.resume();
    }
}

function playTone(frequency, duration, type = 'sine', volume = 0.08) {
    if (!soundEnabled) return;

    initAudio();

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(
        frequency,
        audioContext.currentTime
    );

    gain.gain.setValueAtTime(volume, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(
        0.001,
        audioContext.currentTime + duration
    );

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);
}

// Sonido de botones
function playButtonSound() {
    playTone(650, 0.09, 'sine', 0.06);
}

// MOTOR DEL CARRITO - MUNDO 01
let engineOscillator = null;
let engineGain = null;
let engineFilter = null;



function startChronoEngine() {
    if (!soundEnabled || engineOscillator) return;

    initAudio();

    engineOscillator = audioContext.createOscillator();
    engineFilter = audioContext.createBiquadFilter();
    engineGain = audioContext.createGain();

    engineOscillator.type = 'triangle';

    engineOscillator.frequency.setValueAtTime(
        65,
        audioContext.currentTime
    );

    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 110;
    engineFilter.Q.value = 0.4;

    engineGain.gain.setValueAtTime(
        0.008,
        audioContext.currentTime
    );

    engineOscillator.connect(engineFilter);
    engineFilter.connect(engineGain);
    engineGain.connect(audioContext.destination);

    engineOscillator.start();
}



function stopChronoEngine() {
    if (!engineOscillator) return;

    engineGain.gain.setTargetAtTime(
        0,
        audioContext.currentTime,
        0.15
    );

    engineOscillator.stop(audioContext.currentTime + 0.6);

    engineOscillator = null;
    engineGain = null;
    engineFilter = null;
}

// Entrar al NEXUS
function playNexusEnterSound() {
    playTone(523, 0.10, 'sine', 0.06);
    setTimeout(() => playTone(784, 0.13, 'sine', 0.06), 90);
}

// Entrar a un mundo
function playWorldEnterSound() {
    playTone(440, 0.08, 'sine', 0.05);
    setTimeout(() => playTone(660, 0.12, 'sine', 0.06), 80);
}

// Colocar puntos rojos
function playPointSound() {
    playTone(880, 0.07, 'sine', 0.045);
    setTimeout(() => playTone(1175, 0.09, 'sine', 0.04), 55);
}

// Respuesta correcta
function playCorrectSound() {
    playTone(660, 0.12);
    setTimeout(() => playTone(880, 0.18), 100);
}

// Respuesta incorrecta
function playWrongSound() {
    playTone(260, 0.2, 'triangle', 0.07);
}


// Resultados
function playResultsSound() {
    [523, 659, 784].forEach((frequency, index) => {
        setTimeout(() => playTone(frequency, 0.3), index * 160);
    });
}

// Pantalla final
function playVictorySound() {
    const melody = [523, 659, 784, 1047, 784, 1047];

    melody.forEach((frequency, index) => {
        setTimeout(() => {
            playTone(frequency, 0.35, 'sine', 0.09);
        }, index * 220);
    });
}


const game = new Game();

window.addEventListener('nexusPointPlaced', () => {
    playPointSound();
});

// Seleccionar respuestas directamente desde el pizarrón 3D.
window.addEventListener('survivalBoardAnswer', event => {
    const index = event.detail.index;

    const buttons = $('survivalOptions').querySelectorAll('button');

    if (buttons[index] && !buttons[index].disabled) {
        buttons[index].click();
    }
});


async function enterFullscreen() {
    try {
        if (!document.fullscreenElement) {
            await document.documentElement.requestFullscreen();
        }
    } catch (error) {
        console.warn('No se pudo activar pantalla completa:', error);
    }
}


game.start();

$('loading')?.classList.add('hidden');

const menu = $('menu');
const hub = $('hub');
const panel = $('worldPanel');
const hud = $('hud');
const worldContent = $('worldContent');

let currentWorld = null;
let points = [];


// NEXUS SURVIVAL
let survivalTime = 180;
let survivalCorrect = 0;
let survivalWrong = 0;
let survivalInterval = null;
let survivalActive = false;
let survivalQuestions = [];
let survivalQuestionIndex = 0;

const survivalQuestionBank = [
    {
        question: '¿Qué representa la derivada de una función?',
        options: [
            'El área bajo la curva',
            'La razón de cambio instantánea',
            'El valor máximo de la función',
            'La distancia total'
        ],
        answer: 1
    },
    {
        question: '¿Qué representa una integral definida?',
        options: [
            'Una pendiente',
            'Una velocidad',
            'El área acumulada bajo una curva',
            'Una raíz'
        ],
        answer: 2
    },
    {
        question: '¿Cuál es la derivada de x²?',
        options: ['x', '2x', 'x³', '2'],
        answer: 1
    },
    {
        question: '¿Qué método utiliza rectángulos para aproximar áreas?',
        options: [
            'Método de Euler',
            'Método de Simpson',
            'Regla del trapecio',
            'Regla del rectángulo'
        ],
        answer: 3
    },
    {
        question: '¿Qué calcula la regla del trapecio?',
        options: [
            'Una aproximación de una integral',
            'Una derivada exacta',
            'Una raíz cuadrada',
            'Una pendiente máxima'
        ],
        answer: 0
    },
    {
        question: '¿Cuál es la derivada de una constante?',
        options: ['1', 'La constante', '0', 'x'],
        answer: 2
    },
    {
        question: '¿Qué indica una derivada positiva?',
        options: [
            'La función está creciendo',
            'La función es constante',
            'La función está decreciendo',
            'La función no existe'
        ],
        answer: 0
    },
    {
        question: '¿Cuál es la integral de 2x?',
        options: ['2', 'x² + C', '2x²', 'x + C'],
        answer: 1
    },
    {
        question: '¿Qué representa el diferencial dx?',
        options: [
            'Un cambio infinitesimal en x',
            'Una constante',
            'Una derivada completa',
            'Un área'
        ],
        answer: 0
    },
    {
        question: '¿Qué método aproxima una integral usando parábolas?',
        options: [
            'Euler',
            'Rectángulos',
            'Simpson',
            'Diferencias hacia adelante'
        ],
        answer: 2
    },
    {
        question: '¿Cuál es la derivada de 3x + 5?',
        options: ['5', '3', '3x', '8'],
        answer: 1
    },  
    {
        question: '¿Qué sucede cuando la derivada es cero?',
        options: [
            'Siempre hay un máximo',
            'La función puede tener un punto crítico',
            'La función desaparece',
            'La integral es cero'
        ],
        answer: 1
    },
    {
        question: '¿Cuál es la derivada de x³?',
        options: ['3x', 'x²', '3x²', '3x³'],
        answer: 2
    },
    {
        question: '¿Cuál es la integral indefinida de 4?',
        options: ['4 + C', '4x + C', 'x⁴ + C', '0'],
        answer: 1
    },
    {
        question: '¿Qué indica una derivada negativa?',
        options: [
            'La función está creciendo',
            'La función está decreciendo',
            'La función es constante',
            'La función no existe'
        ],
        answer: 1
    },
    {
        question: '¿Qué representa f(x + h) en diferencias hacia adelante?',
        options: [
            'El valor de la función en un punto cercano',
            'La integral de la función',
            'La derivada exacta',
            'El valor máximo'
        ],
        answer: 0
    },
    {
        question: '¿Para qué se utiliza el método de Euler?',
        options: [
            'Calcular áreas exactas',
            'Aproximar soluciones de ecuaciones diferenciales',
            'Encontrar raíces cuadradas',
            'Calcular límites infinitos'
        ],
        answer: 1
    },
    {
        question: '¿Cuál es la derivada de 5x²?',
        options: ['5x', '10x', '10x²', '2x'],
        answer: 1
    },
    {
        question: '¿Qué representa una integral definida?',
        options: [
            'Una pendiente instantánea',
            'Una tasa de cambio',
            'Una acumulación neta entre dos límites',
            'Un punto crítico'
        ],
        answer: 2
    },
    {
        question: '¿Qué sucede si aumentamos los subintervalos en la regla del trapecio?',
        options: [
            'La aproximación generalmente mejora',
            'La integral siempre vale cero',
            'Desaparece la función',
            'La aproximación siempre empeora'
        ],
        answer: 0
    }

];



function showScreen(screen) {
    [menu, hub, panel].forEach(element => {
        element.classList.add('hidden');
    });

    screen.classList.remove('hidden');

    // Activar fondo abstracto solo en menú y HUB.
    $('app').classList.toggle(
        'show-abstract-background',
        screen === menu || screen === hub
    );
}


function toast(message) {
    const element = $('toast');
    element.textContent = message;
    element.classList.remove('hidden');

    clearTimeout(toast.timer);

    toast.timer = setTimeout(() => {
        element.classList.add('hidden');
    }, 2500);
}

$('startButton').addEventListener('click', () => {
    playButtonSound();

    ambientStarted = true;

    if (soundEnabled) {
        ambientAudio.play().catch(error => {
            console.warn('No se pudo reproducir el sonido de ambiente:', error);
        });
    }

    showScreen(hub);
});

$('homeButton').addEventListener('click', event => {
    event.preventDefault();

    hud.classList.add('hidden');
    game.world = 'menu';
    showScreen(menu);
});

$('backToMenu').addEventListener('click', () => {
    playButtonSound();
    showScreen(menu);
});

$('backToHub').addEventListener('click', () => {
    playButtonSound();

    hud.classList.add('hidden');
    game.world = 'menu';
    showScreen(hub);
});


$('soundButton').addEventListener('click', () => {
    soundEnabled = !soundEnabled;

    $('soundButton').textContent = soundEnabled ? '♫' : '🔇';

    if (soundEnabled) {
        playButtonSound();

        if (ambientStarted) {
            ambientAudio.play().catch(error => {
                console.warn('No se pudo reanudar el sonido de ambiente:', error);
            });
        }
    } else {
        ambientAudio.pause();
    }

    toast(soundEnabled ? 'Sonido activado' : 'Sonido desactivado');
});

document.querySelectorAll('[data-world]').forEach(button => {
    button.addEventListener('click', () => {
        playWorldEnterSound();
        openWorld(button.dataset.world);
    });
});

function openWorld(world) {
    panel.classList.remove('playing');
    enterFullscreen();
    currentWorld = world;
    hud.classList.add('hidden');

    game.world = 'menu';

    
if (world === 'chrono') {
    worldContent.innerHTML = `
        <div class="curve-instructions-overlay" id="chronoInstructionsOverlay">
            <div class="curve-instructions-card">

                <button class="curve-close-button"
                        id="closeChronoInstructions"
                        aria-label="Cerrar instrucciones">
                    ×
                </button>

                <p class="eyebrow">MUNDO 01 · DERIVACIÓN NUMÉRICA</p>

                <h1>CHRONO RUSH 🏎️</h1>

                <p>
                    ¡Acelera! Registra diferentes puntos de tu recorrido
                    y descubre la velocidad instantánea de tu vehículo.
                </p>

                <div class="curve-instruction-step">
                    <span>01</span>
                    <div>
                        <strong>Inicia tu recorrido</strong>
                        <p>El carrito avanzará automáticamente por la carretera.</p>
                    </div>
                </div>

                <div class="curve-instruction-step">
                    <span>02</span>
                    <div>
                        <strong>Registra tus puntos</strong>
                        <p>Presiona ESPACIO mientras avanzas para guardar los datos.</p>
                    </div>
                </div>

                <div class="curve-instruction-step">
                    <span>03</span>
                    <div>
                        <strong>Consulta tus resultados</strong>
                        <p>Presiona ENTER cuando termines para comparar los tres métodos de derivación.</p>
                    </div>
                </div>

                <button class="action-button" id="readyChronoButton">
                    🏁 ¡ESTOY LISTO!
                </button>
            </div>
        </div>

        <div class="curve-mini-hud hidden" id="chronoMiniHud">
            <span>🏎️ CHRONO RUSH</span>
            <span>ESPACIO · REGISTRAR PUNTO</span>
            <span>ENTER · FINALIZAR</span>
        </div>
    `;

    const closeInstructions = () => {
        $('chronoInstructionsOverlay').classList.add('hidden');
        $('chronoMiniHud').classList.remove('hidden');

        startExpedition('chrono');
        playVehicleAudio('chrono');
    };

    $('closeChronoInstructions').addEventListener(
        'click',
        closeInstructions
    );

    $('readyChronoButton').addEventListener('click', () => {
        playButtonSound();
        closeInstructions();
    });

    
    } else if (world === 'curve') {
    worldContent.innerHTML = `
        <div class="curve-instructions-overlay" id="curveInstructionsOverlay">
            <div class="curve-instructions-card">
                <button class="curve-close-button"
                        id="closeCurveInstructions"
                        aria-label="Cerrar instrucciones">
                    ×
                </button>

                <p class="eyebrow">MUNDO 02 · INTEGRACIÓN NUMÉRICA</p>

                <h1>CURVE BUILDER 🎢</h1>

                <p>
                    ¡Construye y recorre tu propia experiencia matemática!
                </p>

                <div class="curve-instruction-step">
                    <span>01</span>
                    <div>
                        <strong>Coloca tus puntos</strong>
                        <p>Haz clic sobre los rieles para colocar al menos 3 puntos rojos.</p>
                    </div>
                </div>

                <div class="curve-instruction-step">
                    <span>02</span>
                    <div>
                        <strong>Inicia el recorrido</strong>
                        <p>Cuando estés listo, presiona ENTER para que el carrito recorra la pista.</p>
                    </div>
                </div>

                <div class="curve-instruction-step">
                    <span>03</span>
                    <div>
                        <strong>Consulta tus resultados</strong>
                        <p>Al terminar, compara los métodos de integración numérica.</p>
                    </div>
                </div>

                <button class="action-button" id="readyCurveButton">
                    ¡ESTOY LISTO!
                </button>
            </div>
        </div>

        <div class="curve-mini-hud hidden" id="curveMiniHud">
            <span>🎢 CURVE BUILDER</span>
            <span>PUNTOS: <strong id="coasterPointCount">0</strong></span>
            <span>ENTER · INICIAR RECORRIDO</span>
        </div>
    `;

    $('closeCurveInstructions').addEventListener('click', () => {
        $('curveInstructionsOverlay').classList.add('hidden');
        $('curveMiniHud').classList.remove('hidden');
    });

    $('readyCurveButton').addEventListener('click', () => {
        playButtonSound();

        $('curveInstructionsOverlay').classList.add('hidden');
        $('curveMiniHud').classList.remove('hidden');
    });


    } else {
        worldContent.innerHTML = `
            <div class="survival-intro" id="survivalIntro">
                <div class="survival-intro-card">

                    <p class="eyebrow">NEXUS · MUNDO 03</p>

                    <h1>NEXUS SURVIVAL</h1>

                    <p>
                        Bienvenido al laboratorio.
                        Pon a prueba tus conocimientos sobre
                        derivación e integración numérica.
                    </p>

                    <div class="curve-instruction-step">
                        <span>01</span>
                        <div>
                            <strong>Resuelve conceptos</strong>
                            <p>Contesta preguntas aleatorias sobre los métodos numéricos.</p>
                        </div>
                    </div>

                    <div class="curve-instruction-step">
                        <span>02</span>
                        <div>
                            <strong>Sobrevive</strong>
                            <p>La dificultad aumentará conforme avances.</p>
                        </div>
                    </div>

                    <button id="startSurvival" class="action-button">
                        ENTRAR AL DESAFÍO
                    </button>

                </div>

                <div id="survivalChallenge" class="survival-challenge hidden">
                    <div class="survival-game-card">

                        <div class="survival-stats">
                            <span>⏱ TIEMPO</span>
                            <strong id="survivalClock">03:00</strong>

                            <span>✓ ACIERTOS</span>
                            <strong id="survivalHits">0</strong>

                            <span>✕ ERRORES</span>
                            <strong id="survivalMisses">0</strong>
                        </div>

                        <p id="survivalQuestionNumber">PREGUNTA 01</p>

                        <h2 id="survivalQuestion">
                            Preparando desafío...
                        </h2>

                        <div id="survivalOptions"></div>

                        <p id="survivalFeedback"></p>

                    </div>
                </div>
            </div>
        `;

        $('startSurvival').addEventListener('click', () => {
            playButtonSound();

            $('survivalIntro').classList.add('hidden');
            startSurvivalChallenge();
        });
    }

    if (world === 'curve') {
        game.startWorld('curve');
        panel.classList.add('playing');

    } else if (world === 'survival') {
        startExpedition('survival');
        panel.classList.remove('playing');

    } else {
        panel.classList.remove('playing');
    }

    showScreen(panel);
}

function startExpedition(world) {
    currentWorld = world;
    points = [];

    game.startWorld(world);
    panel.classList.toggle('playing', world === 'curve');

    showScreen(panel);
    // Mostrar el HUD inferior únicamente en el mundo 03.
    hud.classList.add('hidden');

    $('hudWorld').textContent = world === 'chrono'
        ? 'CHRONO RUSH'
        : 'NEXUS';

    toast('¡Expedición iniciada!');

    if (world === 'chrono') {
        const markButton = $('markPoint');

        if (markButton) {
            markButton.disabled = false;
        }
    }
}


function startSurvivalChallenge() {
    clearInterval(survivalInterval);

    survivalTime = 180;
    survivalCorrect = 0;
    survivalWrong = 0;
    survivalQuestionIndex = 0;
    survivalActive = true;

    if (soundEnabled) {
        survivalAudio.currentTime = 0;
        survivalAudio.play().catch(error => {
            console.warn('No se pudo reproducir el audio del Mundo 3:', error);
        });
    }

    // Barajar preguntas.
    survivalQuestions = [...survivalQuestionBank]
        .sort(() => Math.random() - 0.5);

    updateSurvivalHUD();
    showSurvivalQuestion();

    survivalInterval = setInterval(() => {
        if (!survivalActive) return;

        survivalTime--;

        updateSurvivalHUD();

        if (survivalTime <= 0) {
            finishSurvivalChallenge();
        }
    }, 1000);
}


function updateSurvivalHUD() {
    const minutes = Math.floor(survivalTime / 60);
    const seconds = survivalTime % 60;

    $('survivalClock').textContent =
        `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

    $('survivalHits').textContent = survivalCorrect;
    $('survivalMisses').textContent = survivalWrong;

    // Actualizar los elementos 3D del laboratorio.
    if (game.updateSurvivalDisplays) {
        game.updateSurvivalDisplays(
            survivalTime,
            survivalCorrect,
            survivalWrong
        );
    }
}


function showSurvivalQuestion() {
    if (!survivalActive) return;

    // Finalizar al responder las 20 preguntas.
    if (survivalQuestionIndex >= survivalQuestions.length) {
        finishSurvivalChallenge();
        return;
    }

    const question = survivalQuestions[survivalQuestionIndex];

    $('survivalQuestionNumber').textContent =
        `PREGUNTA ${survivalQuestionIndex + 1}`;

    $('survivalQuestion').textContent = question.question;
    $('survivalFeedback').textContent = '';

    // Mostrar la pregunta en el pizarrón 3D, si el método existe.
    if (typeof game.updateSurvivalBoard === 'function') {
        game.updateSurvivalBoard(
            question.question,
            survivalQuestionIndex + 1,
            question.options
        );
    }

    const options = $('survivalOptions');
    options.innerHTML = '';

    question.options.forEach((option, index) => {
        const button = document.createElement('button');

        button.className = 'survival-option';
        button.textContent = option;
        button.addEventListener('click', playButtonSound);

        button.addEventListener('click', () => {
            if (!survivalActive) return;

            if (index === question.answer) {
                survivalCorrect++;
                playCorrectSound();
                $('survivalFeedback').textContent =
                    '¡CORRECTO! +1 PUNTO';
                $('survivalFeedback').className = 'correct-feedback';
            } else {
                survivalWrong++;
                playWrongSound();
                $('survivalFeedback').textContent =
                    'RESPUESTA INCORRECTA';
                $('survivalFeedback').className = 'wrong-feedback';
            }

            options.querySelectorAll('button').forEach(btn => {
                btn.disabled = true;
            });

            survivalQuestionIndex++;
            updateSurvivalHUD();

            setTimeout(() => {
                if (!survivalActive) return;

                if (survivalQuestionIndex >= survivalQuestions.length) {
                    finishSurvivalChallenge();
                    return;
                }

                showSurvivalQuestion();
            }, 650);
        });

        options.appendChild(button);
    });
}


window.addEventListener('keydown', event => {
    if (!survivalActive) return;

    const number = Number(event.key);

    if (number >= 1 && number <= 4) {
        const buttons = $('survivalOptions').querySelectorAll('button');

        if (buttons[number - 1] && !buttons[number - 1].disabled) {
            buttons[number - 1].click();
        }
    }
});



function finishSurvivalChallenge() {
    if (!survivalActive) return;

    survivalActive = false;
    clearInterval(survivalInterval);

    survivalAudio.pause();
    survivalAudio.currentTime = 0;

    const victory = survivalCorrect >= 10 &&
    survivalQuestionIndex >= survivalQuestions.length;

    // Mostrar resultados directamente en el pizarrón.
    game.updateSurvivalBoard(
        victory ? '¡DESAFÍO SUPERADO!' : 'TIEMPO AGOTADO',
        0,
        [
            `RESPUESTAS CORRECTAS: ${survivalCorrect}`,
            `RESPUESTAS INCORRECTAS: ${survivalWrong}`,
            victory ? '¡BUEN TRABAJO!' : '¡SIGUE PRACTICANDO!'
        ]
    );

    // Actualizar los indicadores 3D.
    game.updateSurvivalDisplays(
        survivalTime,
        survivalCorrect,
        survivalWrong
    );

    // Ocultar cualquier interfaz HTML.
    $('survivalIntro').classList.add('hidden');
    $('survivalChallenge').classList.add('hidden');

    toast(
        victory
            ? '¡Desafío superado!'
            : 'Tiempo agotado. Puedes volver a intentarlo.'
    );

        setTimeout(() => {
            showFinalScreen();
        }, 2500);
}



function registerPoint() {
    const data = game.markPoint();

    const h = 0.1;
    const t = data.time;

    // s(t) = 2t + 0.5t²
    const position = time => 2 * time + 0.5 * time * time;

    const forward = (position(t + h) - position(t)) / h;
    const backward = (position(t) - position(Math.max(0, t - h))) /
        (t > 0 ? Math.min(h, t) : h);

    const central = t >= h
        ? (position(t + h) - position(t - h)) / (2 * h)
        : forward;

    points.push({
        time: t,
        distance: data.position,
        forward,
        backward,
        central
    });

    const localTime = $('localTime');
    const localDistance = $('localDistance');
    const localPoints = $('localPoints');

    if (localTime) {
        localTime.textContent = `${t.toFixed(2)} s`;
    }

    if (localDistance) {
        localDistance.textContent = `${data.position.toFixed(2)} m`;
    }

    if (localPoints) {
        localPoints.textContent = points.length;
    }

    toast(`¡Punto ${points.length} registrado!`);

    if (points.length >= 2) {
        const last = points[points.length - 1];

        toast(
            `Punto ${points.length}: velocidad central ${last.central.toFixed(2)} m/s`
        );
    }
}

// CONTROLES DEL MUNDO 01
window.addEventListener('keydown', event => {

    if (currentWorld !== 'chrono') return;

    // ESPACIO: registrar punto
    if (event.code === 'Space') {
        event.preventDefault();

        if (event.repeat || !game.chronoRunning) return;

        playPointSound();
        registerPoint();
    }

    // ENTER: finalizar y guardar resultados
    if (event.code === 'Enter') {
        event.preventDefault();

        if (!game.chronoRunning) return;

        // Detener la carrera
        game.chronoRunning = false;

        // Detener audio del recorrido
        stopVehicleAudios();

        // Mostrar resultados con los puntos registrados
        window.dispatchEvent(
            new CustomEvent('chronoFinished')
        );
    }

});

function showChronoResults() {
    playResultsSound();

    panel.classList.remove('playing');

    const rows = points.map((point, index) => `
        <tr>
            <td>${index + 1}</td>
            <td>${point.time.toFixed(2)} s</td>
            <td>${point.distance.toFixed(2)} m</td>
            <td>${point.forward.toFixed(2)} m/s</td>
            <td>${point.backward.toFixed(2)} m/s</td>
            <td>${point.central.toFixed(2)} m/s</td>
        </tr>
    `).join('');

    worldContent.innerHTML = `
        <div class="curve-results-overlay">
            <div class="curve-results-card">

                <p class="eyebrow">
                    NEXUS · MUNDO 01 COMPLETADO
                </p>

                <h1>¡CARRERA COMPLETADA! 🏁</h1>

                <p class="curve-results-description">
                    Has terminado CHRONO RUSH.
                    Estos son los resultados de tu recorrido.
                </p>

                <div class="curve-results-stats">

                    <div>
                        <span>PUNTOS REGISTRADOS</span>
                        <strong>${points.length}</strong>
                    </div>

                    <div>
                        <span>TIEMPO FINAL</span>
                        <strong>${game.elapsed.toFixed(2)} s</strong>
                    </div>

                    <div>
                        <span>DISTANCIA FINAL</span>
                        <strong>${game.distance.toFixed(2)} m</strong>
                    </div>

                </div>

                <h2>Resultados de derivación numérica</h2>

                <div class="curve-table-wrapper">
                    <table class="curve-results-table">

                        <thead>
                            <tr>
                                <th>PUNTO</th>
                                <th>TIEMPO</th>
                                <th>DISTANCIA</th>
                                <th>HACIA ADELANTE</th>
                                <th>HACIA ATRÁS</th>
                                <th>CENTRAL</th>
                            </tr>
                        </thead>

                        <tbody>
                            ${rows || `
                                <tr>
                                    <td colspan="6">
                                        No se registraron puntos.
                                    </td>
                                </tr>
                            `}
                        </tbody>

                    </table>
                </div>

                <button id="continueChrono" class="action-button">
                    MUNDO 02
                </button>

            </div>
        </div>
    `;

    $('continueChrono').addEventListener('click', () => {
        playButtonSound();
        openWorld('curve');
    });
}

window.addEventListener(
    'chronoFinished',
    showChronoResults
);

function calculateAllAreas() {
    const n = 10;

    const a = 0;
    const b = Math.PI;
    const h = (b - a) / n;

    const f = x => 1 + 0.4 * Math.sin(x);

    // MÉTODO DE RECTÁNGULOS
    let rectangle = 0;

    for (let i = 0; i < n; i++) {
        rectangle += f(a + (i + 0.5) * h) * h;
    }

    // MÉTODO DE TRAPECIOS
    let trapezoid = (f(a) + f(b)) / 2;

    for (let i = 1; i < n; i++) {
        trapezoid += f(a + i * h);
    }

    trapezoid *= h;

    // MÉTODO DE SIMPSON 1/3
    let simpson = f(a) + f(b);

    for (let i = 1; i < n; i++) {
        simpson += (i % 2 === 0 ? 2 : 4) * f(a + i * h);
    }

    simpson *= h / 3;

    return {
        rectangle,
        trapezoid,
        simpson,
        divisions: n
    };
}


function showCurveResults() {
    stopVehicleAudios();
    playResultsSound();

    const results = calculateAllAreas();
    const pointCount = game.coasterPoints.length;

    // Preparar los puntos reales de la montaña rusa.
    const graphPoints = [...game.coasterPoints]
        .sort((a, b) => a.t - b.t)
        .map((point, index) => ({
            x: index + 1,
            y: point.position.y.toFixed(2)
        }));

    panel.classList.remove('playing');
    document.body.classList.add('curve-results-active');

    worldContent.innerHTML = `
        <div class="curve-results-overlay">

            <div class="curve-results-card">

                <p class="eyebrow">NEXUS · MUNDO 02 COMPLETADO</p>

                <h1>¡RECORRIDO COMPLETADO! 🏆</h1>

                <p class="curve-results-description">
                    Has terminado tu recorrido por la montaña rusa.
                    Estos son los resultados de tu actividad.
                </p>

                <div class="curve-results-stats">
                    <div>
                        <span>PUNTOS COLOCADOS</span>
                        <strong>${pointCount}</strong>
                    </div>

                    <div>
                        <span>TIEMPO DEL RECORRIDO</span>
                        <strong>${game.elapsed.toFixed(2)} s</strong>
                    </div>

                    <div>
                        <span>DISTANCIA RECORRIDA</span>
                        <strong>${game.distance.toFixed(2)} m</strong>
                    </div>
                </div>

                <div class="coaster-graph-section">
                    <h2>Tu montaña rusa en una gráfica</h2>

                    <p>
                        Observa cómo cambia la altura en cada punto
                        que colocaste durante el recorrido.
                    </p>

                    <div class="coaster-graph">
                        <svg id="coasterResultsGraph"
                            viewBox="0 0 600 260"
                            preserveAspectRatio="xMidYMid meet">
                        </svg>
                    </div>

                    <div class="coaster-graph-legend">
                        <span>● Puntos colocados</span>
                        <span>━ Trayectoria</span>
                    </div>
                </div>

                <div class="curve-table-wrapper">
                    <table class="curve-results-table">
                        <thead>
                            <tr>
                                <th>MÉTODO</th>
                                <th>RESULTADO</th>
                            </tr>
                        </thead>

                        <tbody>
                            <tr>
                                <td>Rectángulos</td>
                                <td>${results.rectangle.toFixed(6)} u²</td>
                            </tr>

                            <tr>
                                <td>Trapecios</td>
                                <td>${results.trapezoid.toFixed(6)} u²</td>
                            </tr>

                            <tr>
                                <td>Simpson 1/3</td>
                                <td>${results.simpson.toFixed(6)} u²</td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                <p class="curve-results-note">
                    Compara los resultados y observa cómo cambia
                    la aproximación del área según el método utilizado.
                </p>

                <button id="continueWorld3" class="action-button">
                    MUNDO 03
                </button>

            </div>
        </div>
    `;

    const svg = document.getElementById('coasterResultsGraph');
    if (svg && graphPoints.length > 0) {
        const width = 600;
        const height = 260;
        const padding = 45;

        const values = graphPoints.map(p => Number(p.y));

        const minY = Math.min(...values) - 1;
        const maxY = Math.max(...values) + 1;

        const x = i =>
            padding + i / Math.max(graphPoints.length - 1, 1)
            * (width - padding * 2);

        const y = value =>
            height - padding -
            ((value - minY) / (maxY - minY))
            * (height - padding * 2);

        const linePoints = graphPoints.map((p, i) =>
            `${x(i)},${y(Number(p.y))}`
        ).join(' ');

        svg.innerHTML = `
            <line x1="${padding}" y1="${padding}"
                x2="${padding}" y2="${height - padding}"
                stroke="#777" stroke-width="2"/>

            <line x1="${padding}" y1="${height - padding}"
                x2="${width - padding}" y2="${height - padding}"
                stroke="#777" stroke-width="2"/>

            ${[0, 1, 2, 3].map(i => {
                const value = minY + (maxY - minY) * i / 3;
                return `
                    <line x1="${padding}" y1="${y(value)}"
                        x2="${width-padding}" y2="${y(value)}"
                        stroke="#dce2eb" stroke-dasharray="4 5"/>
                    <text x="${padding-10}" y="${y(value)+4}"
                        text-anchor="end" fill="#777"
                        font-size="11">${value.toFixed(1)}</text>
                `;
            }).join('')}

            <polyline points="${linePoints}"
                    fill="none"
                    stroke="#6955e8"
                    stroke-width="4"
                    stroke-linecap="round"
                    stroke-linejoin="round"/>

            ${graphPoints.map((p, i) => `
                <circle cx="${x(i)}" cy="${y(Number(p.y))}"
                        r="6" fill="#ff8eaa"
                        stroke="white" stroke-width="2"/>
                <text x="${x(i)}" y="${y(Number(p.y))-12}"
                    text-anchor="middle"
                    fill="#514968"
                    font-size="11"
                    font-weight="bold">${i + 1}</text>
            `).join('')}

            <text x="${width/2}" y="${height-5}"
                text-anchor="middle" fill="#514968"
                font-size="12">Puntos del recorrido</text>
        `;
    }

    $('continueWorld3').addEventListener('click', () => {
        playButtonSound();

        document.body.classList.remove('curve-results-active');

        openWorld('survival');
    });
}

window.addEventListener('coasterFinished', showCurveResults);
window.addEventListener('coasterStarted', () => {
    playVehicleAudio('coaster');
});


function showFinalScreen() {
    playVictorySound();

    document.body.classList.remove('curve-results-active');

    hud.classList.add('hidden');
    panel.classList.remove('playing');

    game.world = 'menu';

    worldContent.innerHTML = `
        <div class="nexus-final-overlay">
            <div class="nexus-final-card">

                <div class="final-star">✦</div>

                <p class="eyebrow">NEXUS · MISIÓN COMPLETADA</p>

                <h1>¡LO LOGRASTE!</h1>

                <h2>Has conquistado el multiverso matemático</h2>

                <p>
                    Completaste los tres mundos de NEXUS.
                    Cada recorrido, cada desafío y cada descubrimiento
                    te acercaron a dominar las leyes del movimiento.
                </p>

                <div class="final-stats">
                    <div>
                        <strong>03</strong>
                        <span>MUNDOS</span>
                    </div>
                    <div>
                        <strong>${survivalCorrect}</strong>
                        <span>ACIERTOS</span>
                    </div>
                    <div>
                        <strong>100%</strong>
                        <span>EXPLORACIÓN</span>
                    </div>
                </div>

                <h3>¡GRACIAS POR EXPLORAR NEXUS!</h3>

                <button id="finalHomeButton" class="action-button">
                    VOLVER AL INICIO ✦
                </button>

            </div>
        </div>
    `;

    $('finalHomeButton').addEventListener('click', () => {
        playButtonSound();

        hud.classList.add('hidden');
        game.world = 'menu';
        showScreen(menu);
    });
}


$('pauseButton').addEventListener('click', () => {
    const paused = game.togglePause();

    $('pauseButton').textContent = paused ? '▶' : 'Ⅱ';

    toast(paused ? 'Juego pausado' : '¡Continuamos!');
});

// Actualización del HUD
function updateHUD() {
    if (currentWorld === 'chrono' && !game.paused) {
        $('hudTime').textContent = `${game.elapsed.toFixed(2)} s`;
        $('hudPosition').textContent = `${game.distance.toFixed(2)} m`;
    }

    requestAnimationFrame(updateHUD);
}

updateHUD();

console.log('NEXUS listo');






