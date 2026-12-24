---
title: "Adaptive Smart Camera on an SoC FPGA"
summary: "A live camera on the DE25-Nano (Agilex 5): an INT8 CNN engine in the FPGA fabric, and ARM software that decides where and when it looks. Accepted at IEEE ICCA 2026."
featured: true
order: 5
tags: ["Verilog", "Agilex 5 SoC FPGA", "PyTorch", "C", "OpenCV"]
cover: ./cover.jpg
coverAlt: "The DE25-Nano FPGA board from above in its acrylic case, with the OV5647 camera module on its ribbon cable and power and HDMI connected."
metrics:
  - value: "7.15×"
    label: "faster than portable C on one A76 core"
  - value: "25"
    label: "pictures tracked at once, 1080p at 30 fps"
---

FPGA accelerators for neural networks are usually judged by speed and dataset accuracy,
rarely by how often a camera built around them is right. This project, built with two
teammates for the EEN 527 course on a Terasic DE25-Nano, builds that camera and measures
it. The FPGA fabric receives the camera stream, drives the HDMI output and runs a small
INT8 CNN. The ARM cores of the same chip choose which parts of each frame the CNN
classifies, and when a label is shown.

![Live HDMI view of twelve printed pictures, each boxed. Eleven carry a green label such as dog, truck or horse; one deer is boxed in yellow with a question mark because the camera is unsure. The status line reads FIND 12/12, 62.5 fps.](./live-view.png)

The network was trained in PyTorch with quantization-aware training on CIFAR-10. It scores
79.00% on the 10,000 test images, and the engine's predictions matched the integer
reference model on every one of them. Each picture the camera finds is cropped,
colour-corrected and averaged down to 32×32 pixels before it is classified.

![The path of one picture: the 1920 by 1080 camera frame, the found box of 186 pixels, a 128-pixel window inside it, the colour-corrected 32 by 32 input of Mode H and the 16 by 16 input of Mode L.](./pipeline.png)

Including data transfers, the hybrid classifies an image 7.15 times faster than the same
network in portable C on one Cortex-A76 core. That C baseline is not hand-optimised, and
the transfers still take 64% of the hybrid's time, so a DMA path is the clear next step.

![Bar chart of time per image on a log scale. In Mode H: 19,171 microseconds in C on an A55 core, 6,408.9 on an A76 core, 895.8 for the hybrid end to end and 288.47 for the engine alone.](./time-per-image.png)

The software around the engine mattered as much as the engine. On the same recorded clips
with the hardware unchanged, switching from following motion to locating each picture cut
the frames locked on a wrong class from 26.0% to 1.6%. With 25 printed pictures in view, a
correct label was shown 78% of the time on average over eight runs.

The work is described in "Hardware-Accelerated Adaptive Camera Control for CNN Inference
on an SoC FPGA", accepted at the 2026 International Conference on Computer and
Applications (IEEE ICCA 2026).
