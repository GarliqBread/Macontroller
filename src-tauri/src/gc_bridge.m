#import <Foundation/Foundation.h>
#import <GameController/GameController.h>
#include <stdint.h>
#include <string.h>

#define MAX_GC_CONTROLLERS 4

typedef struct {
    int32_t connected;
    char name[128];
    char category[64];
    float battery_level;
    int32_t battery_state;
    int32_t has_motion;
    int32_t has_haptics;
    uint32_t buttons;
    float left_trigger;
    float right_trigger;
    float left_x;
    float left_y;
    float right_x;
    float right_y;
} GcSnapshot;

typedef struct {
    int32_t count;
    GcSnapshot items[MAX_GC_CONTROLLERS];
} GcSnapshotList;

static id<NSObject> background_activity;

void gc_bridge_init(void) {
    background_activity = [[NSProcessInfo processInfo]
        beginActivityWithOptions:NSActivityUserInitiatedAllowingIdleSystemSleep
                          reason:@"Translating controller input in the background"];
    dispatch_async(dispatch_get_main_queue(), ^{
        if (@available(macOS 11.3, *)) {
            GCController.shouldMonitorBackgroundEvents = YES;
        }
        [[NSNotificationCenter defaultCenter]
            addObserverForName:GCControllerDidConnectNotification
                        object:nil
                         queue:nil
                    usingBlock:^(__unused NSNotification *note) {}];
        [[NSNotificationCenter defaultCenter]
            addObserverForName:GCControllerDidDisconnectNotification
                        object:nil
                         queue:nil
                    usingBlock:^(__unused NSNotification *note) {}];
        [GCController startWirelessControllerDiscoveryWithCompletionHandler:nil];
    });
}

static void copy_nsstring(NSString *str, char *dst, size_t dst_size) {
    if (!str || dst_size == 0) return;
    const char *utf8 = [str UTF8String];
    if (utf8) {
        strncpy(dst, utf8, dst_size - 1);
        dst[dst_size - 1] = '\0';
    }
}

static void fill_snapshot(GCController *chosen, GcSnapshot *out) {
    memset(out, 0, sizeof(GcSnapshot));
    out->battery_level = -1.0f;
    out->battery_state = -1;
    if (!chosen) return;

    out->connected = 1;

    NSString *name = chosen.vendorName;
    if (!name || name.length == 0) {
        name = chosen.productCategory;
    }
    if (!name || name.length == 0) {
        name = @"Game Controller";
    }
    copy_nsstring(name, out->name, sizeof(out->name));

    if (@available(macOS 10.15, *)) {
        if (chosen.productCategory && chosen.productCategory.length > 0) {
            copy_nsstring(chosen.productCategory, out->category, sizeof(out->category));
        }
    }

    if (@available(macOS 11.0, *)) {
        GCDeviceBattery *battery = chosen.battery;
        if (battery) {
            out->battery_level = battery.batteryLevel;
            switch (battery.batteryState) {
                case GCDeviceBatteryStateDischarging:
                    out->battery_state = 0;
                    break;
                case GCDeviceBatteryStateCharging:
                    out->battery_state = 1;
                    break;
                case GCDeviceBatteryStateFull:
                    out->battery_state = 2;
                    break;
                default:
                    out->battery_state = -1;
                    break;
            }
        }
        out->has_haptics = (chosen.haptics != nil) ? 1 : 0;
    }

    out->has_motion = (chosen.motion != nil) ? 1 : 0;

    uint32_t mask = 0;
    GCExtendedGamepad *gp = chosen.extendedGamepad;
    if (gp) {
        if (gp.buttonA.pressed) mask |= (1u << 0);
        if (gp.buttonB.pressed) mask |= (1u << 1);
        if (gp.buttonX.pressed) mask |= (1u << 2);
        if (gp.buttonY.pressed) mask |= (1u << 3);

        if (gp.dpad.up.pressed)    mask |= (1u << 4);
        if (gp.dpad.down.pressed)  mask |= (1u << 5);
        if (gp.dpad.left.pressed)  mask |= (1u << 6);
        if (gp.dpad.right.pressed) mask |= (1u << 7);

        if (gp.leftShoulder.pressed)  mask |= (1u << 8);
        if (gp.rightShoulder.pressed) mask |= (1u << 9);

        if (@available(macOS 10.14.1, *)) {
            if (gp.leftThumbstickButton && gp.leftThumbstickButton.pressed)  mask |= (1u << 10);
            if (gp.rightThumbstickButton && gp.rightThumbstickButton.pressed) mask |= (1u << 11);
        }
        if (@available(macOS 10.15, *)) {
            if (gp.buttonOptions && gp.buttonOptions.pressed) mask |= (1u << 12);
            if (gp.buttonMenu && gp.buttonMenu.pressed)       mask |= (1u << 13);
        }
        if (@available(macOS 11.0, *)) {
            if (gp.buttonHome && gp.buttonHome.pressed) mask |= (1u << 14);
        }

        out->left_trigger  = gp.leftTrigger.value;
        out->right_trigger = gp.rightTrigger.value;
        out->left_x  = gp.leftThumbstick.xAxis.value;
        out->left_y  = gp.leftThumbstick.yAxis.value;
        out->right_x = gp.rightThumbstick.xAxis.value;
        out->right_y = gp.rightThumbstick.yAxis.value;
    } else if (chosen.microGamepad) {
        GCMicroGamepad *mg = chosen.microGamepad;
        if (mg.buttonA.pressed) mask |= (1u << 0);
        if (mg.buttonX.pressed) mask |= (1u << 2);
        if (mg.dpad.up.pressed)    mask |= (1u << 4);
        if (mg.dpad.down.pressed)  mask |= (1u << 5);
        if (mg.dpad.left.pressed)  mask |= (1u << 6);
        if (mg.dpad.right.pressed) mask |= (1u << 7);
    }

    out->buttons = mask;
}

void gc_bridge_poll_all(GcSnapshotList *out_list) {
    if (!out_list) return;
    memset(out_list, 0, sizeof(GcSnapshotList));

    @autoreleasepool {
        NSArray<GCController *> *controllers = [GCController controllers];
        if (!controllers || controllers.count == 0) {
            return;
        }

        int32_t idx = 0;
        for (GCController *c in controllers) {
            if (idx >= MAX_GC_CONTROLLERS) break;
            fill_snapshot(c, &out_list->items[idx]);
            idx++;
        }
        out_list->count = idx;
    }
}
