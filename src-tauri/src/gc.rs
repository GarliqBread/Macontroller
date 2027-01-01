use std::ffi::CStr;

const MAX_GC_CONTROLLERS: usize = 4;

#[repr(C)]
#[derive(Clone, Copy)]
struct RawGcSnapshot {
    connected: i32,
    name: [std::os::raw::c_char; 128],
    category: [std::os::raw::c_char; 64],
    battery_level: f32,
    battery_state: i32,
    has_motion: i32,
    has_haptics: i32,
    buttons: u32,
    left_trigger: f32,
    right_trigger: f32,
    left_x: f32,
    left_y: f32,
    right_x: f32,
    right_y: f32,
}

#[repr(C)]
#[derive(Clone, Copy)]
struct RawGcSnapshotList {
    count: i32,
    items: [RawGcSnapshot; MAX_GC_CONTROLLERS],
}

extern "C" {
    fn gc_bridge_init();
    fn gc_bridge_poll_all(out_list: *mut RawGcSnapshotList);
}

#[derive(Clone, Debug)]
pub struct GcState {
    pub name: String,
    pub category: String,
    pub battery_percent: Option<u8>,
    pub battery_state: &'static str,
    pub has_motion: bool,
    pub has_haptics: bool,
    pub buttons: u32,
    pub left_trigger: f32,
    pub right_trigger: f32,
    pub left_x: f32,
    pub left_y: f32,
    pub right_x: f32,
    pub right_y: f32,
}

pub const GC_BUTTON_BITS: &[(&str, u32)] = &[
    ("South", 1 << 0),
    ("East", 1 << 1),
    ("West", 1 << 2),
    ("North", 1 << 3),
    ("DPadUp", 1 << 4),
    ("DPadDown", 1 << 5),
    ("DPadLeft", 1 << 6),
    ("DPadRight", 1 << 7),
    ("LeftTrigger", 1 << 8),
    ("RightTrigger", 1 << 9),
    ("LeftThumb", 1 << 10),
    ("RightThumb", 1 << 11),
    ("Select", 1 << 12),
    ("Start", 1 << 13),
    ("Mode", 1 << 14),
];

pub fn init() {
    unsafe { gc_bridge_init() }
}

fn empty_raw() -> RawGcSnapshot {
    RawGcSnapshot {
        connected: 0,
        name: [0; 128],
        category: [0; 64],
        battery_level: -1.0,
        battery_state: -1,
        has_motion: 0,
        has_haptics: 0,
        buttons: 0,
        left_trigger: 0.0,
        right_trigger: 0.0,
        left_x: 0.0,
        left_y: 0.0,
        right_x: 0.0,
        right_y: 0.0,
    }
}

pub fn poll_all() -> Vec<GcState> {
    let mut raw_list = RawGcSnapshotList {
        count: 0,
        items: [empty_raw(); MAX_GC_CONTROLLERS],
    };
    unsafe {
        gc_bridge_poll_all(&mut raw_list);
    }
    let count = (raw_list.count.max(0) as usize).min(MAX_GC_CONTROLLERS);
    let mut out = Vec::with_capacity(count);
    for raw in raw_list.items.iter().take(count) {
        if raw.connected == 0 {
            continue;
        }
        let name = unsafe { CStr::from_ptr(raw.name.as_ptr()) }
            .to_string_lossy()
            .into_owned();
        let category = unsafe { CStr::from_ptr(raw.category.as_ptr()) }
            .to_string_lossy()
            .into_owned();
        let battery_percent = if raw.battery_level >= 0.0 && raw.battery_level <= 1.0 {
            Some((raw.battery_level * 100.0).round().clamp(0.0, 100.0) as u8)
        } else {
            None
        };
        let battery_state = match raw.battery_state {
            0 => "discharging",
            1 => "charging",
            2 => "full",
            _ => "unknown",
        };

        out.push(GcState {
            name,
            category,
            battery_percent,
            battery_state,
            has_motion: raw.has_motion != 0,
            has_haptics: raw.has_haptics != 0,
            buttons: raw.buttons,
            left_trigger: raw.left_trigger,
            right_trigger: raw.right_trigger,
            left_x: raw.left_x,
            left_y: raw.left_y,
            right_x: raw.right_x,
            right_y: raw.right_y,
        });
    }
    out
}
