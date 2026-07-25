use std::fs;
use std::path::{Component, Path, PathBuf};

#[derive(Debug, serde::Serialize)]
pub struct PortablePaths {
    root: String,
    data: String,
    logs: String,
    output: String,
}

fn portable_root_from_exe(exe_path: &Path) -> Result<PathBuf, String> {
    exe_path
        .parent()
        .map(Path::to_path_buf)
        .ok_or_else(|| "Unable to resolve portable root from executable path.".to_string())
}

fn current_portable_root() -> Result<PathBuf, String> {
    if cfg!(debug_assertions) {
        std::env::current_dir().map_err(|err| err.to_string())
    } else {
        let exe_path = std::env::current_exe().map_err(|err| err.to_string())?;
        portable_root_from_exe(&exe_path)
    }
}

fn portable_paths_for(root: &Path) -> PortablePaths {
    PortablePaths {
        root: root.to_string_lossy().to_string(),
        data: root.join("data").to_string_lossy().to_string(),
        logs: root.join("logs").to_string_lossy().to_string(),
        output: root.join("output").to_string_lossy().to_string(),
    }
}

fn ensure_portable_dirs_at(root: &Path) -> Result<PortablePaths, String> {
    for directory in ["data", "logs", "output"] {
        fs::create_dir_all(root.join(directory)).map_err(|err| err.to_string())?;
    }

    Ok(portable_paths_for(root))
}

fn portable_file_path(root: &Path, relative_path: &str) -> Result<PathBuf, String> {
    let path = Path::new(relative_path);

    if path.is_absolute() {
        return Err("Portable file path must be relative.".to_string());
    }

    for component in path.components() {
        if !matches!(component, Component::Normal(_)) {
            return Err("Portable file path contains invalid components.".to_string());
        }
    }

    Ok(root.join(path))
}

#[tauri::command]
fn get_portable_paths() -> Result<PortablePaths, String> {
    let root = current_portable_root()?;
    ensure_portable_dirs_at(&root)
}

#[tauri::command]
fn read_binary_file(path: String) -> Result<Vec<u8>, String> {
    fs::read(path).map_err(|err| err.to_string())
}

#[tauri::command]
fn write_binary_file(path: String, bytes: Vec<u8>) -> Result<(), String> {
    let path = PathBuf::from(path);

    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|err| err.to_string())?;
    }

    fs::write(path, bytes).map_err(|err| err.to_string())
}

#[tauri::command]
fn path_exists(path: String) -> bool {
    PathBuf::from(path).exists()
}

#[tauri::command]
fn read_portable_text_file(relative_path: String) -> Result<String, String> {
    let root = current_portable_root()?;
    ensure_portable_dirs_at(&root)?;
    let path = portable_file_path(&root, &relative_path)?;
    fs::read_to_string(path).map_err(|err| err.to_string())
}

#[tauri::command]
fn write_portable_text_file(relative_path: String, content: String) -> Result<(), String> {
    let root = current_portable_root()?;
    ensure_portable_dirs_at(&root)?;
    let path = portable_file_path(&root, &relative_path)?;

    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|err| err.to_string())?;
    }

    fs::write(path, content).map_err(|err| err.to_string())
}

#[tauri::command]
fn write_probe_file(file_name: String, content: String) -> Result<String, String> {
    let root = current_portable_root()?;
    ensure_portable_dirs_at(&root)?;

    let path = root.join("logs").join(file_name);
    fs::write(&path, content).map_err(|err| err.to_string())?;
    Ok(path.to_string_lossy().to_string())
}

#[tauri::command]
fn read_probe_file(file_name: String) -> Result<String, String> {
    let root = current_portable_root()?;
    let path = root.join("logs").join(file_name);
    fs::read_to_string(path).map_err(|err| err.to_string())
}

pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            get_portable_paths,
            read_binary_file,
            write_binary_file,
            path_exists,
            read_portable_text_file,
            write_portable_text_file,
            write_probe_file,
            read_probe_file
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

#[cfg(test)]
mod tests {
    use super::{ensure_portable_dirs_at, portable_file_path, portable_root_from_exe};

    #[test]
    fn resolves_portable_root_from_exe_path() {
        let exe_path = std::path::PathBuf::from(r"C:\Tools\Pixel\excel-pixel-art-tool.exe");
        let root = portable_root_from_exe(&exe_path).expect("root should resolve");
        assert_eq!(root, std::path::PathBuf::from(r"C:\Tools\Pixel"));
    }

    #[test]
    fn resolves_portable_root_from_release_exe_path() {
        let exe_path = std::path::PathBuf::from(
            r"C:\Tools\Pixel\dist-portable\ExcelPixelArtTool\excel-pixel-art-tool.exe",
        );
        let root = portable_root_from_exe(&exe_path).expect("root should resolve");
        assert_eq!(
            root,
            std::path::PathBuf::from(r"C:\Tools\Pixel\dist-portable\ExcelPixelArtTool")
        );
    }

    #[test]
    fn creates_portable_directories() {
        let root = std::env::temp_dir().join(format!(
            "excel_pixel_art_tool_test_{}",
            std::process::id()
        ));

        let paths = ensure_portable_dirs_at(&root).expect("directories should be created");

        assert!(root.join("data").is_dir());
        assert!(root.join("logs").is_dir());
        assert!(root.join("output").is_dir());
        assert!(paths.data.ends_with("data"));
        assert!(paths.logs.ends_with("logs"));
        assert!(paths.output.ends_with("output"));

        std::fs::remove_dir_all(root).expect("temporary directory should be removed");
    }

    #[test]
    fn rejects_portable_paths_outside_root() {
        let root = std::path::PathBuf::from(r"C:\Tools\Pixel");

        assert!(portable_file_path(&root, r"data\config.json").is_ok());
        assert!(portable_file_path(&root, r"..\outside.json").is_err());
        assert!(portable_file_path(&root, r"C:\outside.json").is_err());
    }
}
