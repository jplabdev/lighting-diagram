// lighting-diagram — app de escritorio (Tauri). GPL-3.0.
// La app es la misma interfaz web (index.html y js/). Este lado nativo solo abre la ventana y suma:
// diálogos de Guardar/Abrir (dialog), escribir archivos (fs), abrir enlaces en el navegador (opener) y
// abrir un esquema .ldiagram con doble clic desde el Explorador o el gestor de archivos (una sola instancia de la app) y
// actualizarse sola con versiones firmadas (updater). Los permisos exactos están en capabilities/default.json.


use std::sync::Mutex;
use tauri::{Emitter, Manager};

/// Archivo con el que se abrió la app (doble clic), hasta que la interfaz lo pida.
struct Inicial(Mutex<Option<(String, String)>>);

/// Lee un esquema pasado por la línea de comandos: solo .ldiagram o .json y de hasta 512 KB.
fn leer(ruta: &str) -> Option<(String, String)> {
    let p = std::path::Path::new(ruta);
    let ext = p.extension()?.to_str()?.to_ascii_lowercase();
    if ext != "ldiagram" && ext != "json" {
        return None;
    }
    if std::fs::metadata(p).ok()?.len() > 512 * 1024 {
        return None;
    }
    let texto = std::fs::read_to_string(p).ok()?;
    Some((p.file_name()?.to_string_lossy().into_owned(), texto))
}

fn de_args(args: &[String]) -> Option<(String, String)> {
    args.iter().skip(1).find_map(|a| leer(a))
}

/// La interfaz pregunta al arrancar si la app se abrió con un archivo: (nombre, contenido).
#[tauri::command]
fn archivo_inicial(estado: tauri::State<Inicial>) -> Option<(String, String)> {
    estado.0.lock().ok()?.take()
}

/* ---------- Actualizaciones firmadas ----------
 * La app pregunta en las direcciones de plugins.updater.endpoints (tauri.conf.json) si hay una versión nueva,
 * baja el instalador, comprueba su firma con la llave pública de llave-actualizaciones.pub y lo instala.
 * Mientras ese archivo diga PENDIENTE (todavía no hay llave), no se busca nada: la interfaz usa el aviso de siempre.
 */
const LLAVE: &str = include_str!("../llave-actualizaciones.pub");

fn llave() -> Option<&'static str> {
    let l = LLAVE.trim();
    if l.is_empty() || l.starts_with("PENDIENTE") { None } else { Some(l) }
}

/// La versión encontrada, esperando a que la persona acepte instalarla.
struct Pendiente(Mutex<Option<tauri_plugin_updater::Update>>);

#[derive(serde::Serialize)]
struct Nueva {
    version: String,
    actual: String,
    notas: Option<String>,
}

/// Busca una versión nueva firmada. Ok(None) = ya es la última. Err("sin-llave") = esta compilación no se actualiza sola.
#[tauri::command]
async fn buscar_actualizacion(app: tauri::AppHandle, pendiente: tauri::State<'_, Pendiente>) -> Result<Option<Nueva>, String> {
    use tauri_plugin_updater::UpdaterExt;
    if llave().is_none() {
        return Err("sin-llave".into());
    }
    // En Linux el actualizador solo puede reemplazar el AppImage. Instalada con .deb o .rpm, se usa el aviso de siempre.
    #[cfg(target_os = "linux")]
    if std::env::var_os("APPIMAGE").is_none() {
        return Err("sin-llave".into());
    }
    let hay = app.updater().map_err(|e| e.to_string())?.check().await.map_err(|e| e.to_string())?;
    let datos = hay.as_ref().map(|u| Nueva { version: u.version.clone(), actual: u.current_version.clone(), notas: u.body.clone() });
    *pendiente.0.lock().map_err(|_| "ocupado".to_string())? = hay;
    Ok(datos)
}

/// Baja e instala la versión encontrada (avisa el avance con el evento «actualizacion-avance»: [bajado, total]).
/// En Windows el instalador cierra la app y la vuelve a abrir; en Linux (AppImage) se reinicia aquí.
#[tauri::command]
async fn instalar_actualizacion(app: tauri::AppHandle, pendiente: tauri::State<'_, Pendiente>) -> Result<(), String> {
    let hay = pendiente.0.lock().map_err(|_| "ocupado".to_string())?.take();
    let Some(u) = hay else { return Err("No hay una versión nueva pendiente; busca otra vez.".into()) };
    let aviso = app.clone();
    let mut bajado: u64 = 0;
    u.download_and_install(
        move |trozo, total| {
            bajado += trozo as u64;
            let _ = aviso.emit_to("main", "actualizacion-avance", (bajado, total));
        },
        || {},
    )
    .await
    .map_err(|e| e.to_string())?;
    app.restart();
}

/// Linux: WebKitGTK con el driver propietario de NVIDIA (sobre todo en Wayland) puede abrir la ventana en blanco.
/// Solo si hay driver de NVIDIA y nadie lo pidió ya, se apaga ese modo de dibujo (DMABUF); Intel y AMD (Mesa) quedan igual.
/// Para forzarlo de otra forma: WEBKIT_DISABLE_DMABUF_RENDERER=0 (o 1) antes de abrir la app.
#[cfg(target_os = "linux")]
fn ajustar_webkit() {
    if std::env::var_os("WEBKIT_DISABLE_DMABUF_RENDERER").is_none() && std::path::Path::new("/proc/driver/nvidia/version").exists() {
        std::env::set_var("WEBKIT_DISABLE_DMABUF_RENDERER", "1");
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    #[cfg(target_os = "linux")]
    ajustar_webkit();
    let inicial = de_args(&std::env::args().collect::<Vec<_>>());
    tauri::Builder::default()
        // Si la app ya está abierta y se hace doble clic en otro esquema, se manda a la ventana abierta.
        .plugin(tauri_plugin_single_instance::init(|app, args, _cwd| {
            if let Some(w) = app.get_webview_window("main") {
                let _ = w.unminimize();
                let _ = w.set_focus();
            }
            if let Some(a) = de_args(&args) {
                let _ = app.emit_to("main", "abrir-archivo", a);
            }
        }))
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(match llave() {
            Some(l) => tauri_plugin_updater::Builder::new().pubkey(l).build(),
            None => tauri_plugin_updater::Builder::new().build(),
        })
        .manage(Inicial(Mutex::new(inicial)))
        .manage(Pendiente(Mutex::new(None)))
        .setup(|app| {
            let _ = app;
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            archivo_inicial,
            buscar_actualizacion,
            instalar_actualizacion,
        ])
        .run(tauri::generate_context!())
        .expect("no se pudo iniciar lighting-diagram");
}
