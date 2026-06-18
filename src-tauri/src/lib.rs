use std::sync::Mutex;
use tauri::{
    menu::{MenuBuilder, MenuEvent},
    tray::TrayIconBuilder,
    Emitter, Manager, State, WebviewWindow,
};

const MENU_PAUSE: &str = "pause";
const MENU_PARTY: &str = "party";
const MENU_INVENTORY: &str = "inventory";
const MENU_SKILLS: &str = "skills";
const MENU_RUNES: &str = "runes";
const MENU_CUBE: &str = "cube";
const MENU_ACHIEVEMENTS: &str = "achievements";
const MENU_MARKET: &str = "market";
const MENU_PETS: &str = "pets";
const MENU_PORTAL: &str = "portal";
const MENU_MAILBOX: &str = "mailbox";
const MENU_STASH: &str = "stash";
const MENU_STATS: &str = "stats";
const MENU_SETTINGS: &str = "settings";
const MENU_MONITOR: &str = "monitor";
const MENU_QUIT: &str = "quit";
const OVERLAY_BAND_HEIGHT: f64 = 260.0;
const INTERACTIVE_BAND_HEIGHT: f64 = 640.0;

// 현재 오버레이가 올라간 모니터 인덱스(available_monitors 기준)
struct MonitorSel(Mutex<usize>);
struct OverlayMode(Mutex<bool>);

#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {}! You've been greeted from Rust!", name)
}

// 패널 열고 닫을 때: active=true 면 640px 조작창, false 면 260px 하단 dock.
// 하단 띠 자체는 직접 클릭 가능해야 하므로 커서 이벤트는 항상 받는다.
#[tauri::command]
fn set_overlay_interactive(
    window: WebviewWindow,
    sel: State<'_, MonitorSel>,
    mode: State<'_, OverlayMode>,
    active: bool,
) -> tauri::Result<()> {
    let index = *sel.0.lock().expect("monitor sel lock");
    *mode.0.lock().expect("overlay mode lock") = active;
    place_overlay(&window, index, active)?;
    window.set_ignore_cursor_events(false)?;
    if active {
        let _ = window.set_focus();
    }
    Ok(())
}

// 다음 모니터로 오버레이를 이동시키고 새 인덱스를 반환.
#[tauri::command]
fn cycle_monitor(
    window: WebviewWindow,
    sel: State<'_, MonitorSel>,
    mode: State<'_, OverlayMode>,
) -> Result<usize, String> {
    let active = *mode.0.lock().expect("overlay mode lock");
    advance_monitor(&window, &sel, active).map_err(|e| e.to_string())
}

fn advance_monitor(
    window: &WebviewWindow,
    sel: &State<'_, MonitorSel>,
    active: bool,
) -> tauri::Result<usize> {
    let count = window.available_monitors()?.len().max(1);
    let index = {
        let mut guard = sel.0.lock().expect("monitor sel lock");
        *guard = (*guard + 1) % count;
        *guard
    };
    place_overlay(window, index, active)?;
    Ok(index)
}

fn configure_overlay(app: &mut tauri::App) -> tauri::Result<()> {
    if let Some(window) = app.get_webview_window("main") {
        place_overlay(&window, 0, false)?;
        window.set_ignore_cursor_events(false)?;
    }
    Ok(())
}

// macOS NSWindow 에 직접 setFrame: NSScreen.visibleFrame 하단 띠에 정확히 배치.
// tauri set_position 의 멀티모니터 좌표 변환 오차를 우회한다(Cocoa bottom-left 직접 사용).
fn place_overlay(window: &WebviewWindow, index: usize, active: bool) -> tauri::Result<()> {
    use cocoa::base::id;
    use cocoa::foundation::{NSPoint, NSRect, NSSize};
    use objc::{class, msg_send, sel, sel_impl};

    let ns_win = window.ns_window()? as id;
    unsafe {
        let screens: id = msg_send![class!(NSScreen), screens];
        let count: usize = msg_send![screens, count];
        if count == 0 {
            return Ok(());
        }
        let screen: id = msg_send![screens, objectAtIndex: index % count];
        let vf: NSRect = msg_send![screen, visibleFrame];
        let frame = NSRect::new(
            NSPoint::new(vf.origin.x, overlay_bottom_y(vf.origin.y)),
            NSSize::new(vf.size.width, overlay_band_height(vf.size.height, active)),
        );
        let _: () = msg_send![ns_win, setFrame: frame display: true];
        let _: () = msg_send![ns_win, setIgnoresMouseEvents: false];
        patch_accepts_first_mouse(ns_win);
    }
    Ok(())
}

unsafe fn patch_accepts_first_mouse(ns_win: cocoa::base::id) {
    use cocoa::base::{id, nil};
    use objc::{msg_send, runtime::*, sel, sel_impl};
    use std::os::raw::c_char;

    unsafe extern "C" fn accepts_first_mouse(_: &Object, _: Sel, _: id) -> BOOL {
        YES
    }

    unsafe fn patch_view(view: id, imp: Imp, types: *const c_char) {
        if view == nil {
            return;
        }
        let cls = object_getClass(view as *const Object) as *mut Class;
        let selector = Sel::register("acceptsFirstMouse:");
        if class_addMethod(cls, selector, imp, types) == NO {
            let method = class_getInstanceMethod(cls, selector);
            if !method.is_null() {
                method_setImplementation(method as *mut Method, imp);
            }
        }
        let subviews: id = msg_send![view, subviews];
        let count: usize = msg_send![subviews, count];
        for index in 0..count {
            let child: id = msg_send![subviews, objectAtIndex: index];
            patch_view(child, imp, types);
        }
    }

    let content: id = msg_send![ns_win, contentView];
    let imp: Imp = std::mem::transmute(
        accepts_first_mouse as unsafe extern "C" fn(&Object, Sel, id) -> BOOL,
    );
    patch_view(content, imp, b"B@:@\0".as_ptr() as *const c_char);
}

fn overlay_bottom_y(visible_origin_y: f64) -> f64 {
    visible_origin_y
}

fn overlay_band_height(visible_height: f64, active: bool) -> f64 {
    let target = if active {
        INTERACTIVE_BAND_HEIGHT
    } else {
        OVERLAY_BAND_HEIGHT
    };
    target.min(visible_height.max(0.0))
}

fn setup_tray(app: &mut tauri::App) -> tauri::Result<()> {
    let menu = MenuBuilder::new(app)
        .text(MENU_PAUSE, "일시정지/재개 (⌘⇧P)")
        .separator()
        .text(MENU_PARTY, "파티 보기")
        .text(MENU_INVENTORY, "인벤토리 열기")
        .text(MENU_SKILLS, "스킬 열기")
        .text(MENU_RUNES, "룬 트리 열기")
        .text(MENU_CUBE, "큐브 열기")
        .text(MENU_ACHIEVEMENTS, "업적 열기")
        .text(MENU_MARKET, "거래소 열기")
        .text(MENU_PETS, "펫 열기")
        .text(MENU_PORTAL, "포탈 열기")
        .text(MENU_MAILBOX, "우편함 열기")
        .text(MENU_STASH, "보관함 열기")
        .text(MENU_STATS, "통계 열기")
        .text(MENU_SETTINGS, "설정 열기")
        .text(MENU_MONITOR, "모니터 전환 (⌘⇧])")
        .separator()
        .text(MENU_QUIT, "종료 (⌘⇧Q)")
        .build()?;
    TrayIconBuilder::new()
        .icon(tauri::include_image!("./icons/32x32.png"))
        .icon_as_template(true)
        .tooltip("TBH RPG · 패널 ⌘⇧M · 모니터 ⌘⇧] · 종료 ⌘⇧Q")
        .menu(&menu)
        .show_menu_on_left_click(true)
        .on_menu_event(handle_tray_menu)
        .build(app)?;
    Ok(())
}

fn handle_tray_menu(app: &tauri::AppHandle, event: MenuEvent) {
    match event.id().as_ref() {
        MENU_PAUSE => emit_pause(app),
        MENU_PARTY => emit_panel(app, MENU_PARTY),
        MENU_INVENTORY => emit_panel(app, MENU_INVENTORY),
        MENU_SKILLS => emit_panel(app, MENU_SKILLS),
        MENU_RUNES => emit_panel(app, MENU_RUNES),
        MENU_CUBE => emit_panel(app, MENU_CUBE),
        MENU_ACHIEVEMENTS => emit_panel(app, MENU_ACHIEVEMENTS),
        MENU_MARKET => emit_panel(app, MENU_MARKET),
        MENU_PETS => emit_panel(app, MENU_PETS),
        MENU_PORTAL => emit_panel(app, MENU_PORTAL),
        MENU_MAILBOX => emit_panel(app, MENU_MAILBOX),
        MENU_STASH => emit_panel(app, MENU_STASH),
        MENU_STATS => emit_panel(app, MENU_STATS),
        MENU_SETTINGS => emit_panel(app, MENU_SETTINGS),
        MENU_MONITOR => cycle_from_app(app),
        MENU_QUIT => quit_app(app),
        _ => {}
    }
}

fn cycle_from_app(app: &tauri::AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let sel = app.state::<MonitorSel>();
        let mode = app.state::<OverlayMode>();
        let active = *mode.0.lock().expect("overlay mode lock");
        if let Ok(index) = advance_monitor(&window, &sel, active) {
            let _ = app.emit("monitor_changed", index);
        }
    }
}

fn emit_panel(app: &tauri::AppHandle, panel: &str) {
    let _ = app.emit("toggle_panel", panel);
}

fn emit_pause(app: &tauri::AppHandle) {
    let _ = app.emit("toggle_pause", ());
}

fn quit_app(app: &tauri::AppHandle) {
    let _ = app.emit("tray_quit", ());
    app.exit(0);
}

// 포커스가 다른 앱에 있어도 종료·패널·모니터 전환을 전역 단축키로 보장.
fn setup_shortcuts(app: &tauri::App) -> Result<(), Box<dyn std::error::Error>> {
    #[cfg(desktop)]
    {
        use tauri_plugin_global_shortcut::{
            Code, GlobalShortcutExt, Modifiers, Shortcut, ShortcutState,
        };

        let mods = Modifiers::SUPER | Modifiers::SHIFT;
        let quit_sc = Shortcut::new(Some(mods), Code::KeyQ);
        let panel_sc = Shortcut::new(Some(mods), Code::KeyM);
        let pause_sc = Shortcut::new(Some(mods), Code::KeyP);
        let monitor_sc = Shortcut::new(Some(mods), Code::BracketRight);
        let quit_h = quit_sc.clone();
        let panel_h = panel_sc.clone();
        let pause_h = pause_sc.clone();
        let monitor_h = monitor_sc.clone();

        app.handle().plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(move |app, shortcut, event| {
                    if event.state() != ShortcutState::Pressed {
                        return;
                    }
                    if shortcut == &quit_h {
                        let _ = app.emit("tray_quit", ());
                        app.exit(0);
                    } else if shortcut == &panel_h {
                        let _ = app.emit("toggle_panel", "party");
                    } else if shortcut == &pause_h {
                        let _ = app.emit("toggle_pause", ());
                    } else if shortcut == &monitor_h {
                        cycle_from_app(app);
                    }
                })
                .build(),
        )?;

        let shortcuts = app.global_shortcut();
        shortcuts.register(quit_sc)?;
        shortcuts.register(panel_sc)?;
        shortcuts.register(pause_sc)?;
        shortcuts.register(monitor_sc)?;
    }
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            greet,
            set_overlay_interactive,
            cycle_monitor
        ])
        .setup(|app| {
            app.manage(MonitorSel(Mutex::new(0)));
            app.manage(OverlayMode(Mutex::new(false)));
            configure_overlay(app)?;
            setup_tray(app)?;
            setup_shortcuts(app)?;
            // 윈도우 생성 직후 set_size/position 이 비동기로 미반영되므로, 잠시 뒤 본체(index 0)에 재배치.
            let handle = app.handle().clone();
            std::thread::spawn(move || {
                std::thread::sleep(std::time::Duration::from_millis(700));
                if let Some(window) = handle.get_webview_window("main") {
                    let sel = handle.state::<MonitorSel>();
                    let mode = handle.state::<OverlayMode>();
                    let index = *sel.0.lock().expect("monitor sel lock");
                    let active = *mode.0.lock().expect("overlay mode lock");
                    let _ = place_overlay(&window, index, active);
                }
            });
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn overlay_starts_at_visible_bottom() {
        assert_eq!(overlay_bottom_y(42.0), 42.0);
    }

    #[test]
    fn overlay_height_is_taskbar_band() {
        assert_eq!(overlay_band_height(900.0, false), OVERLAY_BAND_HEIGHT);
        assert_eq!(overlay_band_height(180.0, false), 180.0);
    }

    #[test]
    fn interactive_overlay_expands_for_panels() {
        assert_eq!(overlay_band_height(900.0, true), INTERACTIVE_BAND_HEIGHT);
        assert_eq!(overlay_band_height(500.0, true), 500.0);
    }
}
