use std::env;
use std::path::PathBuf;
use std::process::Command;

fn main() {
    println!("cargo:rerun-if-changed=src/gc_bridge.m");
    let out_dir = PathBuf::from(env::var("OUT_DIR").expect("OUT_DIR not set"));
    let obj = out_dir.join("gc_bridge.o");
    let lib = out_dir.join("libgc_bridge.a");

    let status = Command::new("clang")
        .args([
            "-fobjc-arc",
            "-O2",
            "-Wall",
            "-Wextra",
            "-c",
            "src/gc_bridge.m",
            "-o",
            obj.to_str().unwrap(),
        ])
        .status()
        .expect("failed to invoke clang for gc_bridge.m");
    assert!(status.success(), "clang failed to compile src/gc_bridge.m");

    let status = Command::new("ar")
        .args(["rcs", lib.to_str().unwrap(), obj.to_str().unwrap()])
        .status()
        .expect("failed to invoke ar for libgc_bridge.a");
    assert!(status.success(), "ar failed to archive libgc_bridge.a");

    println!("cargo:rustc-link-search=native={}", out_dir.display());
    println!("cargo:rustc-link-lib=static=gc_bridge");
    println!("cargo:rustc-link-lib=framework=GameController");
    println!("cargo:rustc-link-lib=framework=Foundation");

    tauri_build::build()
}
