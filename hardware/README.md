# hardware

This folder is for device notes and MQTT test scripts. The hardware engineers own it. If the firmware already lives in another repository, keep it there, and add a link to it in this file.

## How a device talks to the platform

Each device sends a reading about every 60 seconds to a hosted MQTT broker over GSM. The backend reads the messages from the broker.

- Readings topic: `sg/devices/<serial>/readings`, QoS 1.
- Status topic: `sg/devices/<serial>/status`. The device publishes `online` when it connects, and sets a last will message of `offline`.
- Each device has its own broker username and password. An admin gets them when the device is registered on the platform.

The full message format is in the [API contract doc](https://claude.ai/artifact/X5a1w5naKjQAEDTiXu2Wkj), in the section "Readings and alerts". Make sure that the firmware sends exactly that format.

Do not commit broker passwords to this repository. It is public.
