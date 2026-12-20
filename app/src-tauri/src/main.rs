// lighting-diagram — app de escritorio (Tauri). GPL-3.0.
// Sin consola en Windows al abrir la app compilada.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    lighting_diagram_lib::run()
}
