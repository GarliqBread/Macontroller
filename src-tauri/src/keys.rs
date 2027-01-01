use enigo::Key;

pub const ANSI_D: u32 = 0x02;

fn macos_ansi_keycode(c: char) -> Option<u32> {
    Some(match c {
        'a' => 0x00,
        's' => 0x01,
        'd' => ANSI_D,
        'f' => 0x03,
        'h' => 0x04,
        'g' => 0x05,
        'z' => 0x06,
        'x' => 0x07,
        'c' => 0x08,
        'v' => 0x09,
        'b' => 0x0B,
        'q' => 0x0C,
        'w' => 0x0D,
        'e' => 0x0E,
        'r' => 0x0F,
        'y' => 0x10,
        't' => 0x11,
        '1' => 0x12,
        '2' => 0x13,
        '3' => 0x14,
        '4' => 0x15,
        '6' => 0x16,
        '5' => 0x17,
        '=' => 0x18,
        '9' => 0x19,
        '7' => 0x1A,
        '-' => 0x1B,
        '8' => 0x1C,
        '0' => 0x1D,
        ']' => 0x1E,
        'o' => 0x1F,
        'u' => 0x20,
        '[' => 0x21,
        'i' => 0x22,
        'p' => 0x23,
        'l' => 0x25,
        'j' => 0x26,
        '\'' => 0x27,
        'k' => 0x28,
        ';' => 0x29,
        '\\' => 0x2A,
        ',' => 0x2B,
        '/' => 0x2C,
        'n' => 0x2D,
        'm' => 0x2E,
        '.' => 0x2F,
        '`' => 0x32,
        _ => return None,
    })
}

pub fn parse_modifier(name: &str) -> Option<Key> {
    match name.trim().to_ascii_lowercase().as_str() {
        "meta" | "command" | "cmd" => Some(Key::Meta),
        "shift" => Some(Key::Shift),
        "alt" | "option" => Some(Key::Option),
        "control" | "ctrl" => Some(Key::Control),
        _ => None,
    }
}

pub fn parse_key(name: &str) -> Option<Key> {
    let n = name.trim().to_ascii_lowercase();
    if n.is_empty() {
        return None;
    }
    Some(match n.as_str() {
        "enter" | "return" => Key::Return,
        "escape" | "esc" => Key::Escape,
        "space" => Key::Space,
        "tab" => Key::Tab,
        "backspace" => Key::Backspace,
        "delete" | "del" => Key::Delete,
        "home" => Key::Home,
        "end" => Key::End,
        "pageup" => Key::PageUp,
        "pagedown" => Key::PageDown,
        "up" => Key::UpArrow,
        "down" => Key::DownArrow,
        "left" => Key::LeftArrow,
        "right" => Key::RightArrow,
        "shift" => Key::Shift,
        "lshift" => Key::LShift,
        "rshift" => Key::RShift,
        "control" | "ctrl" => Key::Control,
        "lcontrol" | "lctrl" => Key::LControl,
        "rcontrol" | "rctrl" => Key::RControl,
        "alt" | "option" => Key::Option,
        "meta" | "command" | "cmd" => Key::Meta,
        "capslock" => Key::CapsLock,
        "f1" => Key::F1,
        "f2" => Key::F2,
        "f3" => Key::F3,
        "f4" => Key::F4,
        "f5" => Key::F5,
        "f6" => Key::F6,
        "f7" => Key::F7,
        "f8" => Key::F8,
        "f9" => Key::F9,
        "f10" => Key::F10,
        "f11" => Key::F11,
        "f12" => Key::F12,
        "f13" => Key::F13,
        "f14" => Key::F14,
        "f15" => Key::F15,
        "f16" => Key::F16,
        "f17" => Key::F17,
        "f18" => Key::F18,
        "f19" => Key::F19,
        "f20" => Key::F20,
        s if s.chars().count() == 1 => {
            // No Key::Unicode fallback: enigo presses "A" for characters it can't find.
            return macos_ansi_keycode(s.chars().next()?).map(Key::Other);
        }
        _ => return None,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn maps_special_and_ansi_keys() {
        assert_eq!(parse_key("space"), Some(Key::Space));
        assert_eq!(parse_key("enter"), Some(Key::Return));
        assert_eq!(parse_key("f12"), Some(Key::F12));
        assert_eq!(parse_modifier("meta"), Some(Key::Meta));
        assert_eq!(parse_modifier("shift"), Some(Key::Shift));
        assert_eq!(parse_key(""), None);
        assert_eq!(parse_key("z"), Some(Key::Other(0x06)));
        assert_eq!(parse_key("c"), Some(Key::Other(0x08)));
        assert_eq!(parse_key("-"), Some(Key::Other(0x1B)));
        assert_eq!(parse_key("–"), None);
    }
}
