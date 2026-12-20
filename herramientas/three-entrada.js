/*
 * Entrada para empaquetar three.js en vendor/three.min.js (formato clásico, sin módulos).
 * Entry used to bundle three.js into vendor/three.min.js (classic script, no modules).
 *
 * Los navegadores bloquean los módulos ES abiertos desde file://, así que la app carga un solo
 * archivo clásico que deja todo en window.THREE. Solo se usa al desarrollar: ver preparar.sh.
 * Browsers block ES modules opened from file://, so the app loads one classic file that puts
 * everything on window.THREE. Development only: see preparar.sh.
 *
 * Para sumar un complemento de three/addons, agrégalo aquí y vuelve a correr preparar.sh.
 * To add a three/addons module, export it here and run preparar.sh again.
 */
export * from 'three';
export { OrbitControls } from 'three/addons/controls/OrbitControls.js';
export { TransformControls } from 'three/addons/controls/TransformControls.js';
export { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
export { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
