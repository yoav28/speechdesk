fn main() {
    // Track the macOS plist even before it exists so privacy key additions
    // force a rebuild of the standalone executable.
    println!("cargo:rerun-if-changed=Info.plist");
    tauri_build::build()
}
