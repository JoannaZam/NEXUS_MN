# NEXUS — Laboratorio numérico arcade

## Requisitos
- Node.js LTS
- Navegador moderno con WebGL

## Instalación
```bash
npm install
npm run dev
```
Abre la URL local que muestre Vite (normalmente http://localhost:5173).

## Controles
- W A S D o flechas: mover
- Shift: correr
- Espacio: saltar y, durante Chrono Rush, registrar un instante

## Métodos incluidos en esta base
- Derivadas: diferencias hacia adelante, hacia atrás y central (`src/mathematics/derivatives.js`).
- Integración: rectángulo de punto medio, trapecio y Simpson 1/3 (`src/mathematics/integrations.js`).

Esta es la primera base funcional. La siguiente etapa es mejorar el personaje, añadir animaciones, dibujar las aproximaciones geométricas en el mundo 3D y añadir música/efectos.
